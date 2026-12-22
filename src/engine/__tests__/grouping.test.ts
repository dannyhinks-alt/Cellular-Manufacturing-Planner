import { describe, expect, it } from 'vitest';
import { analyse } from '../analyse';
import { electronics, flagship, flagshipPractice, valves } from '../templates';
import { bin } from './helpers';

describe('Grouping Efficiency Γ', () => {
  it('follows (e − e0) ÷ (e + ev) on a hand-worked example', () => {
    // Cell 1: P1 P2 × M1 M2 (one void). Cell 2: P3 P4 × M3 M4, with P3 also visiting M1.
    const a = analyse({ ...bin(['1100', '1000', '1011', '0011']), cellCount: 2 });
    const g = a.clustered!.grouping;
    expect(g).toMatchObject({ ones: 8, exceptions: 1, voids: 1, inside: 7, area: 8 });
    expect(g.gammaPct).toBeCloseTo((7 / 9) * 100, 8);
    expect(g.machineUtilPct).toBeCloseTo(87.5, 8);
    expect(g.etaPct).toBeCloseTo((0.5 * (7 / 8) + 0.5 * (7 / 8)) * 100, 8);
  });

  it('is measured in 0–100 points', () => {
    for (const t of [flagship(), valves(), electronics()]) {
      const g = analyse(t).clustered!.grouping;
      expect(g.gammaPct).toBeGreaterThan(1);
      expect(g.gammaPct).toBeLessThanOrEqual(100);
    }
  });
});

describe('flagship training dataset', () => {
  it('is 14 SKUs × 8 machines: raw Γ 42% with 11 exceptions', () => {
    const p = flagship();
    expect([p.parts.length, p.machines.length]).toEqual([14, 8]);
    const { raw } = analyse(p);
    expect(Math.round(raw.grouping.gammaPct)).toBe(42);
    expect(raw.grouping.exceptions).toBe(11);
  });

  it('clusters to 3 cells + a shared furnace: Γ 89%, 0 unresolved exceptions', () => {
    const { clustered, exceptions, capex } = analyse(flagship());
    expect(clustered!.layout.cells).toBe(3);
    expect(Math.round(clustered!.grouping.gammaPct)).toBe(89);
    expect(clustered!.grouping.exceptions).toBe(0);
    expect(exceptions).toHaveLength(0);
    expect(clustered!.layout.columns.filter((c) => c.cell === -1).map((c) => c.machineId)).toEqual(['HTF']);
    expect(capex).toBe(18_000);
  });

  it('ships a practice copy with nothing decided', () => {
    const p = flagshipPractice();
    expect(p.clustered).toBe(false);
    const a = analyse({ ...p, clustered: true });
    expect(a.clustered!.layout.cells).toBe(3);
    expect(a.clustered!.grouping.exceptions).toBe(5);
  });
});

describe('other starter datasets', () => {
  it('valves: 20 × 10 brownfield that improves on today’s departments', () => {
    const p = valves();
    expect([p.parts.length, p.machines.length]).toEqual([20, 10]);
    const a = analyse(p);
    expect(a.clustered!.grouping.gammaPct).toBeGreaterThan(a.raw.grouping.gammaPct + 40);
    expect(new Set(a.exceptions.map((g) => g.recommended))).toEqual(new Set(['monument', 'duplicate', 'outsource']));
  });
  it('electronics: 12 × 7 greenfield with no bays', () => {
    const p = electronics();
    expect([p.parts.length, p.machines.length]).toEqual([12, 7]);
    expect(p.parts.every((x) => x.bay === undefined)).toBe(true);
    const a = analyse(p);
    expect(a.raw.layout.cells).toBe(a.clustered!.layout.cells);
    expect(a.clustered!.grouping.gammaPct).toBeGreaterThan(a.raw.grouping.gammaPct);
  });
});
