/** Step 4 — find every off-diagonal exception and price the three ways out. */
import type { Layout, Machine, Part, ResolutionKind, Settings } from './types';
import { makePlacer } from './matrix';
import { batchesPerYear, movesFor } from './travel';
import { hoursOn, machineHoursPerYear, machinesFor } from './capacity';
import { clamp, nonNeg, safeDiv, sum } from './math';

export interface ExceptionItem {
  key: string;
  partId: string;
  machineId: string;
  partCell: number;
  homeCell: number;
  /** Batch trips per year that disappear if this step moves into the part's own cell. */
  tripsSaved: number;
}

/** All exceptions one cell has on one machine — a single duplicate fixes the whole group. */
export interface ExceptionGroup {
  key: string;
  machineId: string;
  machineName: string;
  partCell: number;
  homeCell: number;
  items: ExceptionItem[];
  tripsSaved: number;
  travelSaved: number;
  unitsToBuy: number;
  capex: number;
  /** Years for the travel saving to repay the duplicate; null when it never does. */
  paybackYears: number | null;
  dupLoadPct: number;
  cellsSharing: number;
  recommended: ResolutionKind;
  reason: string;
}

export const PAYBACK_LIMIT_YEARS = 3;

export function detectExceptions(layout: Layout, parts: readonly Part[], machines: readonly Machine[], s: Settings): ExceptionGroup[] {
  const placer = makePlacer(layout);
  const byId = new Map(parts.map((p) => [p.id, p]));
  const home = new Map(layout.columns.filter((c) => !c.duplicate).map((c) => [c.machineId, c.cell]));
  const groups = new Map<string, ExceptionItem[]>();

  for (const row of layout.rows) {
    const part = byId.get(row.partId);
    if (!part) continue;
    for (const op of part.ops) {
      const at = placer.place(part.id, op.machineId);
      if (!at || at.at !== 'cell' || at.cell === row.cell) continue;
      const now = movesFor(part, placer);
      const then = movesFor(part, placer, (m) => (m === op.machineId ? { at: 'cell', cell: row.cell, columnKey: 'dup' } : undefined));
      const saved = Math.max(0, now.inter + now.monument - then.inter - then.monument) * batchesPerYear(part);
      const key = `${op.machineId}@${row.cell}`;
      const item: ExceptionItem = { key: `${part.id}|${op.machineId}`, partId: part.id, machineId: op.machineId, partCell: row.cell, homeCell: home.get(op.machineId) ?? 0, tripsSaved: saved };
      groups.set(key, [...(groups.get(key) ?? []), item]);
    }
  }

  const cellsUsing = (machineId: string) => new Set(parts.filter((p) => p.ops.some((o) => o.machineId === machineId)).map((p) => placer.cellOf(p.id))).size;

  return [...groups.entries()]
    .map(([key, items]) => {
      const machine = machines.find((m) => m.id === items[0].machineId) as Machine;
      return priceGroup(key, items, machine, items.map((i) => byId.get(i.partId) as Part), s, cellsUsing(machine.id));
    })
    .sort((a, b) => b.tripsSaved - a.tripsSaved || b.items.length - a.items.length);
}

function priceGroup(key: string, items: ExceptionItem[], machine: Machine, parts: Part[], s: Settings, cellsSharing: number): ExceptionGroup {
  const { run, setup } = hoursOn(parts, machine.id);
  const hours = run + setup * (1 - clamp(s.smedPct, 0, 100) / 100);
  const perUnit = machineHoursPerYear(s, machine.uptimePct);
  const unitsToBuy = Math.max(1, machinesFor(hours, perUnit, s.targetLoadPct));
  const tripsSaved = sum(items.map((i) => i.tripsSaved));
  const travelSaved = tripsSaved * nonNeg(s.costPerTrip);
  const capex = unitsToBuy * nonNeg(machine.capex);
  const paybackYears = capex === 0 ? 0 : travelSaved > 0 ? capex / travelSaved : null;
  const base = { key, machineId: machine.id, machineName: machine.name, partCell: items[0].partCell, homeCell: items[0].homeCell, items, tripsSaved, travelSaved, unitsToBuy, capex, paybackYears, dupLoadPct: safeDiv(hours, perUnit * unitsToBuy) * 100, cellsSharing };
  return { ...base, ...advise(machine, paybackYears, cellsSharing) };
}

function advise(m: Machine, payback: number | null, cells: number): { recommended: ResolutionKind; reason: string } {
  if (m.monumentCandidate) return { recommended: 'monument', reason: `${m.name} is a process that cannot sensibly be split, so share it and manage its queue.` };
  if (payback !== null && payback <= PAYBACK_LIMIT_YEARS) return { recommended: 'duplicate', reason: `The travel saved repays a second ${m.name} within ${PAYBACK_LIMIT_YEARS} years.` };
  if (cells >= 3) return { recommended: 'monument', reason: `${cells} cells need ${m.name} and a duplicate is slow to pay back, so share one.` };
  return { recommended: 'outsource', reason: `Too little travel is saved to justify another ${m.name}; buy the step in or design it out.` };
}
