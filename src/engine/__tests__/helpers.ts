import type { Machine, Part, Project } from '../types';
import { project } from '../templates/kit';

/** Build a study from binary rows, e.g. bin(['1100', '0011']). Every step: 5 min run, 30 min C/O. */
export function bin(rows: string[]): Project {
  const n = rows[0]?.length ?? 0;
  const machines: Machine[] = Array.from({ length: n }, (_, j) => ({ id: `M${j + 1}`, name: `Machine ${j + 1}`, qty: 1, capex: 10_000, uptimePct: 90, rftPct: 98, monumentCandidate: false }));
  const parts: Part[] = rows.map((r, i) => ({
    id: `P${i + 1}`, name: `Part ${i + 1}`, annualVolume: 1000, unitValue: 10, batchSize: 50,
    ops: [...r].flatMap((c, j) => (c === '1' ? [{ machineId: `M${j + 1}`, runMin: 5, setupMin: 30 }] : [])),
  }));
  return project('test', 'Test', parts, machines);
}

/** Every number anywhere in a value must be finite. Returns the paths that are not. */
export function badNumbers(v: unknown, path = '$'): string[] {
  if (typeof v === 'number') return Number.isFinite(v) ? [] : [`${path} = ${v}`];
  if (Array.isArray(v)) return v.flatMap((x, i) => badNumbers(x, `${path}[${i}]`));
  if (v && typeof v === 'object') return Object.entries(v).flatMap(([k, x]) => badNumbers(x, `${path}.${k}`));
  return [];
}
