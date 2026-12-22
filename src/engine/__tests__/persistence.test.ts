import { describe, expect, it } from 'vitest';
import { analyse } from '../analyse';
import { applyClear } from '../clearOps';
import { exportCsv, importTable, parseCell, splitTable } from '../csv';
import { initHistory, pushHistory, redo, undo } from '../history';
import { parseProject, parseProjectText, projectFileName, serialiseProject } from '../persistence';
import { electronics, flagship, starterFor, TEMPLATES, valves } from '../templates';

describe('.pfa-cells.json round trip', () => {
  it('is lossless for every starter dataset, results included', () => {
    for (const t of TEMPLATES) {
      const p = t.build();
      const back = parseProjectText(serialiseProject(p));
      expect(back).toEqual(p);
      expect(analyse(back!)).toEqual(analyse(p));
    }
    expect(projectFileName(flagship())).toBe('precision-rotational-prismatic-shop.pfa-cells.json');
  });

  it('refuses files that are not cell studies', () => {
    for (const t of ['', 'nonsense', '[]', 'null', '{"version":1,"current":{"steps":[]}}']) expect(parseProjectText(t)).toBeNull();
  });

  it('repairs hostile or half-written values', () => {
    const p = parseProject({
      parts: [{ id: 'A', annualVolume: 'NaN', batchSize: 0, ops: [{ machineId: 'X', runMin: -5 }, { machineId: 'ghost' }, { machineId: 'X' }] }, { id: 'A' }, null],
      machines: [{ id: 'X', qty: -3, uptimePct: 900 }, 7],
      settings: { shifts: null, targetLoadPct: 0 },
      resolutions: [{ kind: 'duplicate', machineId: 'ghost', partId: 'A' }, { kind: 'bogus', machineId: 'X' }, 5],
      cellCount: 'lots',
      clustered: true,
    })!;
    expect(new Set(p.parts.map((x) => x.id)).size).toBe(p.parts.length);
    expect(p.machines[0]).toMatchObject({ qty: 1, uptimePct: 100 });
    expect(p.resolutions).toEqual([]);
    expect(p.cellCount).toBe('auto');
    expect(() => analyse(p)).not.toThrow();
  });
});

describe('CSV / table import', () => {
  it('reads back its own export: parts, routings, times and results', () => {
    for (const p of [flagship(), valves(), electronics()]) {
      const r = importTable(exportCsv(p), p.machines);
      if ('error' in r) throw new Error(r.error);
      expect(r.warnings).toEqual([]);
      expect(r.parts).toEqual(p.parts);
      expect(r.machines).toEqual(p.machines);
    }
  });

  it('reads a plain 1 / blank matrix pasted from Excel', () => {
    const r = importTable('Part\tAnnual volume\tLathe\tMill\nA\t1,200\t1\t\nB\t300\t\tx\n');
    if ('error' in r) throw new Error(r.error);
    expect(r.shape).toBe('matrix');
    expect(r.parts.map((p) => [p.annualVolume, p.ops.map((o) => o.machineId)])).toEqual([[1200, ['Lathe']], [300, ['Mill']]]);
  });

  it('reads a routing list and puts the steps in sequence', () => {
    const r = importTable('Part;Machine;Seq;Run;Setup;Volume\nA;Grind;20;3;40;900\nA;Turn;10;4.5;30;900\nB;Turn;10;2;15;50');
    if ('error' in r) throw new Error(r.error);
    expect(r.shape).toBe('routing list');
    expect(r.parts[0]).toMatchObject({ annualVolume: 900, ops: [{ machineId: 'Turn', runMin: 4.5, setupMin: 30 }, { machineId: 'Grind', runMin: 3, setupMin: 40 }] });
  });

  it('understands cell notation and reports what it cannot read', () => {
    expect(parseCell('2:4.5/30')).toEqual({ seq: 2, run: 4.5, setup: 30 });
    expect(parseCell('0')).toBeNull();
    expect(parseCell('maybe')).toBeUndefined();
    const r = importTable('Part,Lathe,Mill\nA,1,maybe');
    expect('warnings' in r && r.warnings).toHaveLength(1);
    expect(splitTable('a,"b, ""c""",d')).toEqual([['a', 'b, "c"', 'd']]);
    for (const t of ['', 'Part', 'Part,Name\nA,Shaft']) expect('error' in importTable(t)).toBe(true);
  });
});

describe('clear / reset and undo', () => {
  const p = flagship();
  it('offers four distinct options', () => {
    expect(applyClear(p, 'clustering', starterFor)).toMatchObject({ clustered: false, resolutions: [], parts: p.parts });
    const v = applyClear(p, 'volumes', starterFor);
    expect(v.parts.every((x) => x.annualVolume === 0 && x.ops.every((o) => o.runMin === 0 && o.setupMin === 0))).toBe(true);
    expect(v.resolutions).toEqual(p.resolutions);
    expect(applyClear(p, 'matrix', starterFor)).toMatchObject({ parts: [], machines: [], clustered: false });
    expect(applyClear({ ...valves(), parts: [] }, 'reset', starterFor)).toEqual(valves());
  });
  it('each one can be undone and redone', () => {
    const h = pushHistory(initHistory(p), applyClear(p, 'matrix', starterFor));
    expect(undo(h).present).toBe(p);
    expect(redo(undo(h)).present.parts).toEqual([]);
  });
});
