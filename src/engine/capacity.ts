/** Step 5 — cell takt time, machine load, machines needed and the SMED what-if. */
import type { Column, Layout, Machine, Part, Settings } from './types';
import { MONUMENT } from './types';
import { makePlacer, opOf } from './matrix';
import { batchesPerYear } from './travel';
import { clamp, nonNeg, safeDiv, sum } from './math';

export interface LoadCase {
  runHours: number;
  setupHours: number;
  loadPct: number;
  runPct: number;
  setupPct: number;
  machinesNeeded: number;
}

export interface MachineLoad {
  column: Column;
  machine: Machine;
  partIds: string[];
  installed: number;
  hoursPerUnit: number;
  /** With today's changeovers. */
  base: LoadCase;
  /** With the SMED reduction applied. */
  smed: LoadCase;
  hoursFreed: number;
}

export interface CellCapacity {
  /** 0-based cell, or MONUMENT for the shared-resource group. */
  cell: number;
  partIds: string[];
  annualDemand: number;
  dailyDemand: number;
  taktSec: number;
  /** Demand-weighted run time through the cell, seconds per unit. */
  workContentSec: number;
  operators: number;
  machines: MachineLoad[];
  peak: MachineLoad | null;
}

/** Working seconds per day = shifts × (shift length − breaks). */
export function secondsPerDay(s: Settings): number {
  return nonNeg(s.shifts) * Math.max(0, nonNeg(s.hoursPerShift) * 3600 - nonNeg(s.breakMinutes) * 60);
}

/** Productive hours one unit of a machine offers per year, after uptime losses. */
export function machineHoursPerYear(s: Settings, uptimePct: number): number {
  return ((secondsPerDay(s) * nonNeg(s.daysPerYear)) / 3600) * (clamp(uptimePct, 0, 100) / 100);
}

/** Smallest whole number of machines that keeps load at or under the planning ceiling. */
export function machinesFor(hours: number, hoursPerUnit: number, targetLoadPct: number): number {
  const usable = hoursPerUnit * (clamp(targetLoadPct, 1, 100) / 100);
  if (hours <= 0 || usable <= 0) return 0;
  return Math.max(1, Math.ceil(hours / usable - 1e-9));
}

function loadCase(runHours: number, setupHours: number, installed: number, hoursPerUnit: number, target: number): LoadCase {
  const avail = Math.max(1, installed) * hoursPerUnit;
  const runPct = safeDiv(runHours, avail) * 100;
  const setupPct = safeDiv(setupHours, avail) * 100;
  return { runHours, setupHours, runPct, setupPct, loadPct: runPct + setupPct, machinesNeeded: machinesFor(runHours + setupHours, hoursPerUnit, target) };
}

/** Run and changeover hours per year that `parts` put on one machine. */
export function hoursOn(parts: readonly Part[], machineId: string): { run: number; setup: number } {
  let run = 0;
  let setup = 0;
  for (const p of parts) {
    const op = opOf(p, machineId);
    if (!op) continue;
    run += (nonNeg(p.annualVolume) * nonNeg(op.runMin)) / 60;
    setup += (batchesPerYear(p) * nonNeg(op.setupMin)) / 60;
  }
  return { run, setup };
}

export function measureCapacity(layout: Layout, parts: readonly Part[], machines: readonly Machine[], s: Settings): CellCapacity[] {
  const placer = makePlacer(layout);
  const machineById = new Map(machines.map((m) => [m.id, m]));
  const keep = 1 - clamp(s.smedPct, 0, 100) / 100;
  const spd = secondsPerDay(s);

  const loadOf = (column: Column): MachineLoad | null => {
    const machine = machineById.get(column.machineId);
    if (!machine) return null;
    const users = parts.filter((p) => {
      const at = opOf(p, column.machineId) && placer.place(p.id, column.machineId);
      return !!at && at.at !== 'outsourced' && at.columnKey === column.key;
    });
    const { run, setup } = hoursOn(users, column.machineId);
    const hoursPerUnit = machineHoursPerYear(s, machine.uptimePct);
    const installed = column.duplicate ? Math.max(1, machinesFor(run + setup * keep, hoursPerUnit, s.targetLoadPct)) : Math.max(1, Math.round(nonNeg(machine.qty, 1)));
    const base = loadCase(run, setup, installed, hoursPerUnit, s.targetLoadPct);
    const smed = loadCase(run, setup * keep, installed, hoursPerUnit, s.targetLoadPct);
    return { column, machine, partIds: users.map((p) => p.id), installed, hoursPerUnit, base, smed, hoursFreed: setup * (1 - keep) };
  };

  const groups = [...Array.from({ length: layout.cells }, (_, i) => i), ...(layout.columns.some((c) => c.cell === MONUMENT) ? [MONUMENT] : [])];
  return groups.map((cell) => {
    const loads = layout.columns.filter((c) => c.cell === cell).map(loadOf).filter((x): x is MachineLoad => x !== null);
    const own = cell === MONUMENT ? parts.filter((p) => loads.some((l) => l.partIds.includes(p.id))) : parts.filter((p) => placer.cellOf(p.id) === cell);
    const annualDemand = sum(own.map((p) => nonNeg(p.annualVolume)));
    const dailyDemand = safeDiv(annualDemand, nonNeg(s.daysPerYear));
    const workContentSec = safeDiv(sum(loads.map((l) => l.base.runHours)) * 3600, annualDemand);
    return {
      cell,
      partIds: own.map((p) => p.id),
      annualDemand,
      dailyDemand,
      taktSec: safeDiv(spd, dailyDemand),
      workContentSec,
      operators: safeDiv(workContentSec * dailyDemand, spd),
      machines: loads,
      peak: loads.reduce<MachineLoad | null>((a, b) => (!a || b.smed.loadPct > a.smed.loadPct ? b : a), null),
    };
  });
}
