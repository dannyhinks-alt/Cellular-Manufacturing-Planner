import { describe, expect, it } from 'vitest';
import { analyse } from '../analyse';
import { resolveAll } from '../autoResolve';
import { decide, moveOp, removeMachine, removePart, reopen, resolveGroup, toggleOp } from '../ops';
import { electronics, flagship, flagshipPractice, valves } from '../templates';
import type { Project } from '../types';

const start = (): Project => ({ ...flagshipPractice(), clustered: true });
const group = (p: Project, m: string) => analyse(p).exceptions.find((g) => g.machineId === m)!;

describe('exception resolver', () => {
  it('prices a duplicate: CapEx against the inter-cell travel it saves', () => {
    const p = start();
    const g = group(p, 'DRL');
    expect(g.items.map((i) => i.partId).sort()).toEqual(['P-101', 'P-102', 'P-105']);
    // Each shaft leaves for the drill and comes back (or goes on to the furnace): count trips from the batches.
    const batches = 9000 / 180 + 4200 / 70 + 1800 / 45;
    expect(g.tripsSaved).toBeGreaterThan(0);
    expect(g.tripsSaved).toBeLessThanOrEqual(2 * batches);
    expect(g.travelSaved).toBeCloseTo(g.tripsSaved * p.settings.costPerTrip, 8);
    expect(g.capex).toBe(18_000);
    expect(g.paybackYears).toBeCloseTo(18_000 / g.travelSaved, 8);
    expect(g.recommended).toBe('duplicate');
  });

  it('duplicate: adds one column to the cell, clears its exceptions and cuts travel', () => {
    const p = start();
    const before = analyse(p);
    const after = analyse(resolveGroup(p, group(p, 'DRL'), 'duplicate'));
    expect(after.clustered!.grouping.exceptions).toBe(before.clustered!.grouping.exceptions - 3);
    expect(after.clustered!.layout.columns.filter((c) => c.duplicate).map((c) => c.machineId)).toEqual(['DRL']);
    expect(after.clustered!.travel.annualTrips).toBeLessThan(before.clustered!.travel.annualTrips);
    expect([after.capex, after.duplicatesBought]).toEqual([18_000, 1]);
  });

  it('travel saved by a duplicate equals the drop in annual travel', () => {
    const p = resolveGroup(start(), group(start(), 'HTF'), 'monument');
    const g = group(p, 'DRL');
    const drop = analyse(p).clustered!.travel.annualTrips - analyse(resolveGroup(p, g, 'duplicate')).clustered!.travel.annualTrips;
    expect(drop).toBeCloseTo(g.tripsSaved, 8);
  });

  it('monument: leaves every cell, stops counting as an exception, keeps its trips visible', () => {
    const p = start();
    const a = analyse(resolveGroup(p, group(p, 'HTF'), 'monument'));
    expect(a.exceptions.some((g) => g.machineId === 'HTF')).toBe(false);
    expect(a.clustered!.layout.columns.find((c) => c.machineId === 'HTF')?.cell).toBe(-1);
    expect(a.clustered!.travel.monumentMoves).toBe(8);
    expect(a.capacity.at(-1)!.machines[0].partIds).toHaveLength(6);
  });

  it('outsource: takes the step out of the matrix, the travel and the load', () => {
    const p = start();
    const a = analyse(resolveGroup(p, group(p, 'DRL'), 'outsource'));
    expect(a.clustered!.grouping.ones).toBe(39 - 3);
    const drill = a.capacity.flatMap((c) => c.machines).find((m) => m.machine.id === 'DRL')!;
    expect(drill.partIds.every((id) => id.startsWith('P-2'))).toBe(true);
    expect(a.capex).toBe(0);
  });

  it('working the practice set reaches the flagship answer: Γ 81% → 89%', () => {
    expect(Math.round(analyse(start()).clustered!.grouping.gammaPct)).toBe(81);
    const g = analyse(resolveAll(start())).clustered!.grouping;
    expect(Math.round(g.gammaPct)).toBe(89);
    expect(g.exceptions).toBe(0);
  });

  it('applying every recommendation always finishes with none open', () => {
    for (const t of [valves(), electronics(), start()]) expect(analyse(resolveAll(t)).exceptions).toHaveLength(0);
  });

  it('a decision replaces the earlier one on the same step, and reopening restores the exception', () => {
    let p = decide(start(), { kind: 'outsource', machineId: 'DRL', partId: 'P-101' });
    p = decide(p, { kind: 'duplicate', machineId: 'DRL', partId: 'P-101' });
    expect(p.resolutions).toHaveLength(1);
    p = decide(p, { kind: 'monument', machineId: 'DRL' });
    expect(p.resolutions).toEqual([{ kind: 'monument', machineId: 'DRL' }]);
    const solved = flagship();
    const drill = analyse(solved).decisions.find((d) => d.kind === 'duplicate')!;
    expect(drill.partIds).toHaveLength(3);
    expect(analyse(reopen(solved, drill.resolutions)).clustered!.grouping.exceptions).toBe(3);
  });

  it('drops decisions whose part, machine or step has gone', () => {
    expect(removePart(flagship(), 'P-101').resolutions).toHaveLength(3);
    expect(removeMachine(flagship(), 'DRL').resolutions).toEqual([{ kind: 'monument', machineId: 'HTF' }]);
    expect(toggleOp(flagship(), 'P-102', 'DRL').resolutions).toHaveLength(3);
  });

  it('routing order drives inter-cell moves', () => {
    const p = { ...flagship(), resolutions: [] };
    const first = analyse(moveOp(moveOp(p, 'P-105', 'DRL', -1), 'P-105', 'DRL', -1)).clustered!.travel.interCellMoves;
    expect(first).toBe(analyse(p).clustered!.travel.interCellMoves - 1);
  });
});
