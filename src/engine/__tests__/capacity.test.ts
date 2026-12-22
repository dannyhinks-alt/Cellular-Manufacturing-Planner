import { describe, expect, it } from 'vitest';
import { analyse } from '../analyse';
import { machinesFor } from '../capacity';
import { exportCellVsm, vsmFileName } from '../vsmExport';
import { flagship } from '../templates';
import type { Project } from '../types';
import { badNumbers, bin } from './helpers';

const smed = (p: Project, smedPct: number): Project => ({ ...p, settings: { ...p.settings, smedPct } });
/** One cell, one machine: 1000 units × 5 min + 20 batches × 30 min. */
const one = (): Project => {
  const p = bin(['1']);
  return { ...p, cellCount: 1, settings: { ...p.settings, daysPerYear: 200, shifts: 1, hoursPerShift: 8, breakMinutes: 60, targetLoadPct: 85 } };
};

describe('cell takt, load and machines', () => {
  it('matches a hand calculation', () => {
    const c = analyse(one()).capacity[0];
    expect(c.dailyDemand).toBeCloseTo(5, 10);
    expect(c.taktSec).toBeCloseTo((7 * 3600) / 5, 8);
    const m = c.machines[0];
    expect(m.hoursPerUnit).toBeCloseTo(200 * 7 * 0.9, 8);
    expect(m.base.runHours).toBeCloseTo((1000 * 5) / 60, 8);
    expect(m.base.setupHours).toBeCloseTo((20 * 30) / 60, 8);
    expect(m.base.loadPct).toBeCloseTo(((1000 * 5 + 20 * 30) / 60 / 1260) * 100, 8);
    expect(c.operators).toBeCloseTo((5 * 5) / 420, 8);
  });

  it('rounds machines up at the planning ceiling', () => {
    expect(machinesFor(85, 100, 85)).toBe(1);
    expect(machinesFor(85.1, 100, 85)).toBe(2);
    expect(machinesFor(0, 100, 85)).toBe(0);
    expect(machinesFor(10, 0, 85)).toBe(0);
  });

  it('SMED cuts changeover hours only, and can avoid a machine', () => {
    const p = one();
    // 85% ceiling = 1071 h. Run 900 h + changeover 300 h needs two; halving changeover needs one.
    const heavy = { ...p, parts: [{ ...p.parts[0], annualVolume: 10_800, batchSize: 18, ops: [{ machineId: 'M1', runMin: 5, setupMin: 30 }] }] };
    const m = analyse(smed(heavy, 50)).capacity[0].machines[0];
    expect(m.base).toMatchObject({ machinesNeeded: 2 });
    expect(m.smed).toMatchObject({ machinesNeeded: 1 });
    expect(m.smed.runHours).toBeCloseTo(m.base.runHours, 10);
    expect(m.hoursFreed).toBeCloseTo(150, 8);
  });

  it('spreads every routing hour across cells exactly once', () => {
    const p = flagship();
    const total = p.parts.reduce((t, x) => t + x.ops.reduce((s, o) => s + (x.annualVolume * o.runMin) / 60, 0), 0);
    const placed = analyse(p).capacity.flatMap((c) => c.machines).reduce((t, m) => t + m.base.runHours, 0);
    expect(placed).toBeCloseTo(total, 6);
  });
});

describe('.vsm.json cell export', () => {
  const p = smed(flagship(), 50);
  const a = analyse(p);

  it('has every field Lean-VSM needs to open the file', () => {
    const v = JSON.parse(JSON.stringify(exportCellVsm(p, a, 0)));
    expect(v.version).toBe(1);
    expect(v.baselineLocked).toBe(true);
    for (const m of [v.current, v.future]) {
      expect(Array.isArray(m.steps) && Array.isArray(m.infoFlows) && Array.isArray(m.kaizens) && Array.isArray(m.reworkLoops)).toBe(true);
      expect(m.mode).toBe('manufacturing');
      expect(m.customer.dailyDemand).toBeCloseTo(a.capacity[0].dailyDemand, 3);
      expect(m.finishedGoods.kind).toBeTruthy();
      const ids = new Set(['customer', 'supplier', ...m.steps.map((s: { id: string }) => s.id)]);
      expect(m.infoFlows.every((f: { targetId: string }) => ids.has(f.targetId))).toBe(true);
      expect(badNumbers(m)).toEqual([]);
    }
    expect(vsmFileName(p, 0)).toBe('precision-rotational-prismatic-shop-cell-1.vsm.json');
  });

  it('keeps routing order, the duplicate machine and the shared furnace', () => {
    const v = exportCellVsm(p, a, 0)!;
    expect(v.current.steps.map((s) => s.name)).toEqual(['CNC Turning Centre', 'Drill & Tap Centre (duplicate)', 'Heat Treat Furnace', 'Cylindrical Grinder']);
    expect(v.current.steps[2].owner).toBe('Shared monument');
    expect(v.future!.steps[1].inbound.kind).toBe('flow');
    expect(v.current.steps.every((s) => s.inbound.kind === 'push')).toBe(true);
  });

  it('reproduces this planner’s machine load through the Lean-VSM cycle-time formula', () => {
    for (const [state, key] of [['current', 'base'], ['future', 'smed']] as const) {
      const m = exportCellVsm(p, a, 0)![state]!;
      const c = m.customer;
      const takt = (c.shifts * (c.hoursPerShift * 3600 - c.breakMinutes * 60)) / c.dailyDemand;
      for (const step of m.steps.filter((s) => s.owner === 'Cell 1')) {
        const ct = ((step.vaTime.value + step.changeover.value / step.batchSize) * 60) / (step.uptime / 100);
        const load = a.capacity[0].machines.find((x) => step.name.startsWith(x.machine.name))!;
        expect((ct / step.ftes / takt) * 100).toBeCloseTo(load[key].loadPct, 1);
      }
    }
  });

  it('returns null for a cell that does not exist', () => {
    expect(exportCellVsm(p, a, 9)).toBeNull();
    expect(exportCellVsm(p, a, -1)).toBeNull();
  });
});
