import { describe, expect, it } from 'vitest';
import { analyse } from '../analyse';
import { resolveAll } from '../autoResolve';
import { applyClear } from '../clearOps';
import { decide } from '../ops';
import { flagship, starterFor, valves } from '../templates';
import type { CellCount, PqFilter, Project } from '../types';
import { exportCellVsm } from '../vsmExport';
import { badNumbers, bin } from './helpers';

const settings = (p: Project, s: Partial<Project['settings']>): Project => ({ ...p, settings: { ...p.settings, ...s } });
const ops = (p: Project, runMin: number, setupMin: number): Project => ({ ...p, parts: p.parts.map((x) => ({ ...x, ops: x.ops.map((o) => ({ ...o, runMin, setupMin })) })) });

const CASES: Record<string, Project> = {
  'empty matrix': applyClear(flagship(), 'matrix', starterFor),
  'parts but no machines': { ...flagship(), machines: [], parts: flagship().parts.map((p) => ({ ...p, ops: [] })) },
  'machines but no parts': { ...flagship(), parts: [] },
  'no routings': bin(['000', '000']),
  'every box filled': bin(['111', '111', '111']),
  'one part, one machine': bin(['1']),
  'zero demand and times': applyClear(flagship(), 'volumes', starterFor),
  'zero shifts': settings(flagship(), { shifts: 0 }),
  'zero days': settings(flagship(), { daysPerYear: 0 }),
  'breaks longer than the shift': settings(flagship(), { breakMinutes: 999 }),
  '100% SMED': settings(flagship(), { smedPct: 100 }),
  'zero batch size': { ...valves(), parts: valves().parts.map((p) => ({ ...p, batchSize: 0 })) },
  'NaN volumes': { ...valves(), parts: valves().parts.map((p) => ({ ...p, annualVolume: NaN, unitValue: NaN })) },
  'NaN times': ops(flagship(), NaN, NaN),
  'infinite times': ops(flagship(), Infinity, Infinity),
  'NaN settings': settings(flagship(), { hoursPerShift: NaN, costPerTrip: NaN, targetLoadPct: NaN, smedPct: NaN, tripMetres: NaN }),
  'every machine a monument': flagship().machines.reduce((p, m) => decide(p, { kind: 'monument', machineId: m.id }), flagship()),
  'every step outsourced': flagship().parts.reduce((p, x) => x.ops.reduce((q, o) => decide(q, { kind: 'outsource', machineId: o.machineId, partId: x.id }), p), flagship()),
};

describe('NaN sweep: no edge case may produce a bad number or a crash', () => {
  for (const [name, base] of Object.entries(CASES)) {
    it(name, () => {
      for (const filter of ['all', 'repeaters', 'runners-repeaters'] as PqFilter[])
        for (const cellCount of ['auto', 1, 3, 8] as CellCount[]) {
          const p: Project = { ...base, clustered: true, cellCount, pq: { ...base.pq, filter } };
          const a = analyse(p);
          // Ignore the raw inputs echoed back; every calculated figure must be finite.
          const { parts: _p, excluded: _e, machines: _m, capacity, ...rest } = a;
          expect(badNumbers(rest)).toEqual([]);
          expect(badNumbers(capacity.map((c) => ({ ...c, peak: null, machines: c.machines.map((m) => ({ ...m, machine: null })) })))).toEqual([]);
          for (const c of a.capacity) if (c.cell >= 0) expect(badNumbers(exportCellVsm(p, a, c.cell))).toEqual([]);
          expect(() => resolveAll(p)).not.toThrow();
        }
    });
  }
});
