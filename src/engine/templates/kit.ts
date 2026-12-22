/** Small helpers that keep the starter datasets readable. */
import type { Machine, Op, Part, Project } from '../types';
import { DEFAULT_PQ, DEFAULT_SETTINGS } from '../persistence';

/** `route('CNC 4.5/40 > GRD 3/30')` → routing steps: run min per unit / changeover min per batch. */
export function route(text: string): Op[] {
  return text.split('>').map((s) => {
    const [machineId, times] = s.trim().split(/\s+/);
    const [run, setup] = times.split('/').map(Number);
    return { machineId, runMin: run, setupMin: setup };
  });
}

/** [id, name, annual volume, unit value, batch size, routing, today's bay] */
export type PartRowSpec = [string, string, number, number, number, string, number?];
export const partsFrom = (rows: PartRowSpec[]): Part[] =>
  rows.map(([id, name, annualVolume, unitValue, batchSize, r, bay]) => ({ id, name, annualVolume, unitValue, batchSize, ops: route(r), ...(bay ? { bay } : {}) }));

/** [id, name, installed, capex per extra unit, uptime %, RFT %, today's bay, monument?] */
export type MachineSpec = [string, string, number, number, number, number, number?, boolean?];
export const machinesFrom = (rows: MachineSpec[]): Machine[] =>
  rows.map(([id, name, qty, capex, uptimePct, rftPct, bay, monument]) => ({ id, name, qty, capex, uptimePct, rftPct, monumentCandidate: Boolean(monument), ...(bay ? { bay } : {}) }));

export function project(templateId: string, title: string, parts: Part[], machines: Machine[], patch: Partial<Project> = {}): Project {
  return {
    kind: 'pfa-cells',
    version: 1,
    title,
    templateId,
    parts,
    machines,
    settings: { ...DEFAULT_SETTINGS },
    pq: { ...DEFAULT_PQ },
    clustered: true,
    cellCount: 'auto',
    resolutions: [],
    ...patch,
  };
}
