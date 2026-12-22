/**
 * `.pfa-cells.json` serialisation + defensive parsing. Pure: file pickers live
 * in src/state. Every number passes a NaN guard and every reference is checked,
 * so a hand-edited or truncated file can never poison the maths.
 */
import type { Machine, Op, Part, PqConfig, Project, Resolution, Settings } from './types';
import { pruneResolutions } from './matrix';
import { clamp, nonNeg, num } from './math';
import { normaliseCuts } from './pq';

export const DEFAULT_SETTINGS: Settings = {
  currency: '£',
  daysPerYear: 230,
  shifts: 2,
  hoursPerShift: 8,
  breakMinutes: 40,
  targetLoadPct: 85,
  smedPct: 0,
  tripMetres: 80,
  costPerTrip: 40,
};
export const DEFAULT_PQ: PqConfig = { metric: 'volume', runnerCut: 50, repeaterCut: 95, filter: 'all' };

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const str = (v: unknown, fallback = ''): string => (typeof v === 'string' && v.trim() ? v : typeof v === 'number' ? String(v) : fallback);
const bayOf = (v: unknown): { bay?: number } => (num(v) >= 1 ? { bay: Math.round(num(v)) } : {});
const uniqueBy = <T extends { id: string }>(xs: T[]): T[] => [...new Map(xs.map((x) => [x.id, x])).values()];

function parseMachine(raw: unknown, i: number): Machine {
  const m = obj(raw);
  const id = str(m.id, `M${i + 1}`);
  return {
    id,
    name: str(m.name, id),
    qty: Math.max(1, Math.round(nonNeg(m.qty, 1))),
    capex: nonNeg(m.capex),
    uptimePct: clamp(num(m.uptimePct, 90), 1, 100),
    rftPct: clamp(num(m.rftPct, 98), 1, 100),
    monumentCandidate: Boolean(m.monumentCandidate),
    ...bayOf(m.bay),
  };
}

function parsePart(raw: unknown, i: number, machines: Set<string>): Part {
  const p = obj(raw);
  const id = str(p.id, `P-${i + 1}`);
  const seen = new Set<string>();
  const ops: Op[] = [];
  for (const r of arr(p.ops)) {
    const o = obj(r);
    const machineId = str(o.machineId);
    if (!machines.has(machineId) || seen.has(machineId)) continue;
    seen.add(machineId);
    ops.push({ machineId, runMin: nonNeg(o.runMin), setupMin: nonNeg(o.setupMin) });
  }
  return { id, name: str(p.name, id), annualVolume: nonNeg(p.annualVolume), unitValue: nonNeg(p.unitValue), batchSize: Math.max(1, nonNeg(p.batchSize, 1)), ops, ...bayOf(p.bay) };
}

function parseSettings(raw: unknown): Settings {
  const s = obj(raw);
  const d = DEFAULT_SETTINGS;
  return {
    currency: str(s.currency, d.currency).slice(0, 4),
    daysPerYear: clamp(num(s.daysPerYear, d.daysPerYear), 0, 366),
    shifts: clamp(num(s.shifts, d.shifts), 0, 4),
    hoursPerShift: clamp(num(s.hoursPerShift, d.hoursPerShift), 0, 24),
    breakMinutes: nonNeg(s.breakMinutes, d.breakMinutes),
    targetLoadPct: clamp(num(s.targetLoadPct, d.targetLoadPct), 1, 100),
    smedPct: clamp(num(s.smedPct, d.smedPct), 0, 95),
    tripMetres: nonNeg(s.tripMetres, d.tripMetres),
    costPerTrip: nonNeg(s.costPerTrip, d.costPerTrip),
  };
}

function parsePq(raw: unknown): PqConfig {
  const q = obj(raw);
  return {
    metric: q.metric === 'revenue' ? 'revenue' : 'volume',
    ...normaliseCuts(num(q.runnerCut, DEFAULT_PQ.runnerCut), num(q.repeaterCut, DEFAULT_PQ.repeaterCut)),
    filter: q.filter === 'repeaters' || q.filter === 'runners-repeaters' ? q.filter : 'all',
  };
}

function parseResolution(raw: unknown): Resolution | null {
  const r = obj(raw);
  const machineId = str(r.machineId);
  const partId = str(r.partId);
  if (!machineId) return null;
  if (r.kind === 'monument') return { kind: 'monument', machineId };
  if ((r.kind === 'duplicate' || r.kind === 'outsource') && partId) return { kind: r.kind, machineId, partId };
  return null;
}

/** Validate an unknown JSON value into a Project; null when it is not one. */
export function parseProject(raw: unknown): Project | null {
  const p = obj(raw);
  if (!Array.isArray(p.parts) || !Array.isArray(p.machines)) return null;
  const machines = uniqueBy(p.machines.map(parseMachine));
  const ids = new Set(machines.map((m) => m.id));
  const count = num(p.cellCount, 0);
  return pruneResolutions({
    kind: 'pfa-cells',
    version: 1,
    title: str(p.title, 'Untitled cell study'),
    templateId: str(p.templateId, 'flagship'),
    parts: uniqueBy(p.parts.map((x, i) => parsePart(x, i, ids))),
    machines,
    settings: parseSettings(p.settings),
    pq: parsePq(p.pq),
    clustered: Boolean(p.clustered),
    cellCount: count >= 1 ? Math.min(8, Math.round(count)) : 'auto',
    resolutions: arr(p.resolutions).map(parseResolution).filter((r): r is Resolution => r !== null),
  });
}

export function parseProjectText(text: string): Project | null {
  try {
    return parseProject(JSON.parse(text));
  } catch {
    return null;
  }
}

export const serialiseProject = (p: Project): string => JSON.stringify(p, null, 2);

export const slug = (s: string, fallback: string): string => s.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || fallback;
export const projectFileName = (p: Project): string => `${slug(p.title, 'cell-study')}.pfa-cells.json`;
