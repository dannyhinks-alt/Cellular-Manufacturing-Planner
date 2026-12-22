import { describe, expect, it } from 'vitest';
import { analyse } from '../analyse';
import { clusterParts, maxCellsFor } from '../cluster';
import { bestBlocks, efficacy } from '../partition';
import { rankOrderCluster } from '../roc';
import { bin } from './helpers';

const grid = (rows: string[]) => rows.map((r) => [...r].map((c) => c === '1'));

describe('Rank Order Clustering', () => {
  it('matches the textbook 2^n weights, row by row and column by column', () => {
    const m = grid(['10010', '01101', '10010', '01100', '01001']);
    const r = rankOrderCluster(m);
    expect(r.converged).toBe(true);
    const weight = (bits: boolean[]) => bits.reduce((t, b) => t * 2 + (b ? 1 : 0), 0);
    const rows = r.rowOrder.map((i) => weight(r.colOrder.map((j) => m[i][j])));
    const cols = r.colOrder.map((j) => weight(r.rowOrder.map((i) => m[i][j])));
    expect(rows).toEqual([...rows].sort((a, b) => b - a));
    expect(cols).toEqual([...cols].sort((a, b) => b - a));
  });

  it('converges to a perfect diagonal when perfect families are shuffled together', () => {
    const a = analyse(bin(['1001000', '0100100', '0010011', '1001000', '0100100', '0010011', '1001000', '0100100', '0010011']));
    expect(a.clustered?.layout.cells).toBe(3);
    expect(a.clustered?.grouping).toMatchObject({ gammaPct: 100, etaPct: 100, exceptions: 0, voids: 0 });
    const cells = a.clustered!.layout.rows.map((r) => r.cell);
    expect(cells).toEqual([...cells].sort((x, y) => x - y));
  });

  it('keeps every part and machine exactly once, whatever the input', () => {
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let t = 0; t < 40; t += 1) {
      const P = 1 + Math.floor(rnd() * 14);
      const M = 1 + Math.floor(rnd() * 9);
      const p = bin(Array.from({ length: P }, () => Array.from({ length: M }, () => (rnd() < 0.35 ? '1' : '0')).join('')));
      const { layout } = clusterParts(p.parts, p.machines, [], 'auto');
      expect(new Set(layout.rows.map((r) => r.partId)).size).toBe(P);
      expect(new Set(layout.columns.map((c) => c.machineId)).size).toBe(M);
      for (let c = 0; c < layout.cells; c += 1) {
        expect(layout.rows.some((r) => r.cell === c)).toBe(true);
        expect(layout.columns.some((x) => x.cell === c)).toBe(true);
      }
    }
  });

  it('orders more machines than 2^n arithmetic can hold', () => {
    const n = 70;
    const m = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => j === n - 1 - i));
    const r = rankOrderCluster(m);
    expect(r.converged).toBe(true);
    expect(r.rowOrder.map((i, k) => m[i][r.colOrder[k]]).every(Boolean)).toBe(true);
  });

  it('honours a forced number of cells and caps impossible ones', () => {
    const p = bin(['1100', '1100', '0011', '0011']);
    expect(clusterParts(p.parts, p.machines, [], 1).layout.cells).toBe(1);
    expect(clusterParts(p.parts, p.machines, [], 4).layout.cells).toBe(4);
    expect(clusterParts(p.parts, p.machines, [], 99).layout.cells).toBe(maxCellsFor(4, 4));
  });
});

describe('cell boundary search', () => {
  it('finds the same optimum as brute force over every pair of cuts', () => {
    const m = grid(['11000', '11100', '01000', '00110', '00111', '00011']);
    let best = 0;
    for (let r = 1; r < 6; r += 1)
      for (let c = 1; c < 5; c += 1)
        best = Math.max(best, efficacy(m, { cells: 2, rowCell: m.map((_, i) => (i < r ? 0 : 1)), colCell: [0, 1, 2, 3, 4].map((j) => (j < c ? 0 : 1)) }));
    const blocks = bestBlocks(m, 2)!;
    const at = (k: 'rows' | 'cols', i: number) => blocks.findIndex((b) => i >= b[k][0] && i < b[k][1]);
    expect(efficacy(m, { cells: 2, rowCell: m.map((_, i) => at('rows', i)), colCell: [0, 1, 2, 3, 4].map((j) => at('cols', j)) })).toBeCloseTo(best, 10);
  });

  it('reaches the true optimum on almost every small matrix, checked exhaustively', () => {
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let hits = 0;
    const runs = 60;
    for (let t = 0; t < runs; t += 1) {
      const rows = Array.from({ length: 7 }, (_, i) => Array.from({ length: 5 }, (_, j) => (rnd() < ((i < 4) === (j < 3) ? 0.75 : 0.2) ? '1' : '0')).join(''));
      const m = grid(rows);
      let best = 0;
      for (let r = 1; r < 127; r += 1)
        for (let c = 1; c < 31; c += 1) {
          const rowCell = m.map((_, i) => (r >> i) & 1);
          const colCell = [0, 1, 2, 3, 4].map((j) => (c >> j) & 1);
          const big = (xs: number[]) => [0, 1].every((v) => xs.filter((x) => x === v).length >= 2);
          if (big(rowCell) && big(colCell)) best = Math.max(best, efficacy(m, { cells: 2, rowCell, colCell }));
        }
      const p = bin(rows);
      const found = clusterParts(p.parts, p.machines, [], 2).tried[0].gammaPct / 100;
      expect(found).toBeGreaterThan(best * 0.9);
      if (found > best - 1e-9) hits += 1;
    }
    expect(hits / runs).toBeGreaterThanOrEqual(0.95);
  });

  it('stays quick on a large shop', () => {
    const p = bin(Array.from({ length: 200 }, (_, i) => Array.from({ length: 40 }, (_, j) => (j % 8 === i % 8 ? '1' : '0')).join('')));
    const t = Date.now();
    const { layout } = clusterParts(p.parts, p.machines, [], 'auto');
    expect(layout.cells).toBe(8);
    expect(Date.now() - t).toBeLessThan(5000);
  });
});
