/**
 * Step 3 — turn the routing matrix into Part-Family Machine Cells.
 *
 *   1. Set aside shared monuments; star (blank out) steps already resolved by a
 *      duplicate machine or an outsource / redesign decision.
 *   2. Rank Order Clustering pushes the 1s onto the diagonal.
 *   3. For each candidate number of cells: best contiguous blocks, then refine,
 *      plus a few seeded restarts. 'auto' keeps the cell count with the highest Γ.
 *   4. King's exception step: star the off-diagonal 1s, re-run ROC for the
 *      final display order, and append duplicate columns + monument columns.
 */
import type { CellCount, Column, Layout, Machine, Part, PartRow, Resolution } from './types';
import { MONUMENT } from './types';
import { findDecision, hasOp } from './matrix';
import { rankOrderCluster } from './roc';
import { bestBlocks, type Assignment } from './partition';
import { refine } from './refine';
import { seededStart } from './seeds';

export const MAX_CELLS = 8;
/** Seeded restarts are rationed by matrix size: all parts on small studies, one on very large ones. */
const SEED_BUDGET = 3000;

export interface ClusterRun {
  layout: Layout;
  rocIterations: number;
  /** Γ found for each cell count that was tried (0–100 points, before duplicate columns). */
  tried: { cells: number; gammaPct: number }[];
}

export function maxCellsFor(parts: number, machines: number): number {
  return Math.max(1, Math.min(MAX_CELLS, parts, machines));
}

function candidates(count: CellCount, P: number, M: number): number[] {
  const hard = maxCellsFor(P, M);
  if (count !== 'auto') return [Math.max(1, Math.min(hard, Math.round(count) || 1))];
  const soft = Math.max(1, Math.min(hard, Math.floor(P / 2), Math.floor(M / 2)));
  return Array.from({ length: soft }, (_, i) => i + 1);
}

function assignmentFor(m: boolean[][], P: number, M: number, k: number, order: { rowOrder: number[]; colOrder: number[] }) {
  const minR = P >= 2 * k ? 2 : 1;
  const minC = M >= 2 * k ? 2 : 1;
  const sorted = order.rowOrder.map((i) => order.colOrder.map((j) => m[i][j]));
  const blocks = bestBlocks(sorted, k, minR, minC) ?? bestBlocks(sorted, k);
  const a: Assignment = { cells: k, rowCell: new Array<number>(P).fill(0), colCell: new Array<number>(M).fill(0) };
  blocks?.forEach((b, c) => {
    for (let i = b.rows[0]; i < b.rows[1]; i += 1) a.rowCell[order.rowOrder[i]] = c;
    for (let j = b.cols[0]; j < b.cols[1]; j += 1) a.colCell[order.colOrder[j]] = c;
  });
  let best = refine(m, a, minR, minC);
  // Try a few seeded starts as well; ROC's own answer wins ties.
  const tries = k > 1 ? Math.min(P, Math.max(1, Math.floor(SEED_BUDGET / (P * M)))) : 0;
  for (let t = 0; t < tries; t += 1) {
    const next = refine(m, seededStart(m, M, k, Math.floor((t * P) / tries), minR, minC), minR, minC);
    if (next.score > best.score + 1e-9) best = next;
  }
  return best;
}

/** Final display order: ROC on the starred matrix, cells ordered by where their parts land. */
function displayOrder(m: boolean[][], M: number, a: Assignment): { rows: number[]; cols: number[]; rename: number[] } {
  const starred = m.map((row, i) => row.map((v, j) => v && a.rowCell[i] === a.colCell[j]));
  const roc = rankOrderCluster(starred, M);
  const first = Array.from({ length: a.cells }, (_, c) => roc.rowOrder.findIndex((i) => a.rowCell[i] === c));
  const cells = first.map((pos, c) => ({ c, pos: pos < 0 ? Infinity : pos })).sort((x, y) => x.pos - y.pos || x.c - y.c);
  const rename = new Array<number>(a.cells).fill(0);
  cells.forEach((x, n) => (rename[x.c] = n));
  const by = (order: number[], cellOf: number[]) => [...order].sort((x, y) => rename[cellOf[x]] - rename[cellOf[y]] || order.indexOf(x) - order.indexOf(y));
  return { rows: by(roc.rowOrder, a.rowCell), cols: by(roc.colOrder, a.colCell), rename };
}

export function clusterParts(parts: readonly Part[], machines: readonly Machine[], resolutions: readonly Resolution[], count: CellCount): ClusterRun {
  const monument = new Set(resolutions.filter((r) => r.kind === 'monument').map((r) => r.machineId));
  const work = machines.filter((x) => !monument.has(x.id));
  const P = parts.length;
  const M = work.length;
  const m = parts.map((p) => work.map((x) => hasOp(p, x.id) && !findDecision(resolutions, p.id, x.id)));
  const monumentCols: Column[] = machines.filter((x) => monument.has(x.id)).map((x) => ({ key: x.id, machineId: x.id, cell: MONUMENT, duplicate: false }));

  if (!P || !M) {
    const rows = parts.map((p) => ({ partId: p.id, cell: 0 }));
    const cols = work.map((x) => ({ key: x.id, machineId: x.id, cell: 0, duplicate: false }));
    return { layout: { kind: 'clustered', cells: P || M ? 1 : 0, rows, columns: [...cols, ...monumentCols], resolutions: [...resolutions] }, rocIterations: 0, tried: [] };
  }

  const roc = rankOrderCluster(m, M);
  const runs = candidates(count, P, M).map((k) => ({ k, ...assignmentFor(m, P, M, k, roc) }));
  const best = runs.reduce((a, b) => (b.score > a.score + 1e-9 ? b : a));
  const a = best.assignment;
  const order = displayOrder(m, M, a);

  const rows: PartRow[] = order.rows.map((i) => ({ partId: parts[i].id, cell: order.rename[a.rowCell[i]] }));
  const home: Column[] = order.cols.map((j) => ({ key: work[j].id, machineId: work[j].id, cell: order.rename[a.colCell[j]], duplicate: false }));
  const columns = withDuplicates(home, rows, resolutions, best.k);
  return {
    layout: { kind: 'clustered', cells: best.k, rows, columns: [...columns, ...monumentCols], resolutions: [...resolutions] },
    rocIterations: roc.iterations,
    tried: runs.map((r) => ({ cells: r.k, gammaPct: r.score * 100 })),
  };
}

/** Append one duplicate column per (machine, cell) that needs its own copy. */
function withDuplicates(home: Column[], rows: PartRow[], resolutions: readonly Resolution[], cells: number): Column[] {
  const partCell = new Map(rows.map((r) => [r.partId, r.cell]));
  const homeCell = new Map(home.map((c) => [c.machineId, c.cell]));
  const out: Column[] = [];
  for (let c = 0; c < cells; c += 1) {
    out.push(...home.filter((x) => x.cell === c));
    const added = new Set<string>();
    for (const r of resolutions) {
      if (r.kind !== 'duplicate' || added.has(r.machineId)) continue;
      if (partCell.get(r.partId) !== c || !homeCell.has(r.machineId) || homeCell.get(r.machineId) === c) continue;
      added.add(r.machineId);
      out.push({ key: `${r.machineId}@${c}`, machineId: r.machineId, cell: c, duplicate: true });
    }
  }
  return out;
}

/**
 * The "before" picture. Uses today's bays when every part and machine carries
 * one (brownfield); otherwise cuts the list, as it arrived, into equal blocks.
 */
export function rawLayout(parts: readonly Part[], machines: readonly Machine[], fallbackCells: number): Layout {
  const all = [...parts, ...machines];
  const hasBays = all.length > 0 && all.every((x) => typeof x.bay === 'number' && x.bay > 0);
  if (hasBays) {
    const bays = [...new Set(all.map((x) => x.bay as number))].sort((a, b) => a - b);
    const idx = (b?: number) => bays.indexOf(b as number);
    const byBay = <T extends { bay?: number }>(xs: readonly T[]) => [...xs].sort((x, y) => idx(x.bay) - idx(y.bay));
    return {
      kind: 'raw',
      cells: bays.length,
      rows: byBay(parts).map((p) => ({ partId: p.id, cell: idx(p.bay) })),
      columns: byBay(machines).map((x) => ({ key: x.id, machineId: x.id, cell: idx(x.bay), duplicate: false })),
      resolutions: [],
    };
  }
  const k = Math.max(1, Math.min(fallbackCells || 1, parts.length || 1, machines.length || 1));
  const cut = (i: number, n: number) => Math.min(k - 1, Math.floor((i * k) / Math.max(1, n)));
  return {
    kind: 'raw',
    cells: k,
    rows: parts.map((p, i) => ({ partId: p.id, cell: cut(i, parts.length) })),
    columns: machines.map((x, j) => ({ key: x.id, machineId: x.id, cell: cut(j, machines.length), duplicate: false })),
    resolutions: [],
  };
}
