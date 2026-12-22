/** Immutable edits to a Project. Every one returns the same reference when nothing changes. */
import type { Machine, Op, Part, Project, Resolution, ResolutionKind } from './types';
import { hasOp, pruneResolutions } from './matrix';
import type { ExceptionGroup } from './exceptions';

export const DEFAULT_RUN_MIN = 5;
export const DEFAULT_SETUP_MIN = 30;

const mapPart = (p: Project, id: string, fn: (x: Part) => Part): Project => ({ ...p, parts: p.parts.map((x) => (x.id === id ? fn(x) : x)) });

/** Flip a matrix cell. A new step is slotted into the routing in machine-list order. */
export function toggleOp(p: Project, partId: string, machineId: string): Project {
  const pos = new Map(p.machines.map((m, i) => [m.id, i]));
  return pruneResolutions(
    mapPart(p, partId, (x) => {
      if (hasOp(x, machineId)) return { ...x, ops: x.ops.filter((o) => o.machineId !== machineId) };
      const op: Op = { machineId, runMin: DEFAULT_RUN_MIN, setupMin: DEFAULT_SETUP_MIN };
      const at = x.ops.findIndex((o) => (pos.get(o.machineId) ?? 0) > (pos.get(machineId) ?? 0));
      const ops = [...x.ops];
      ops.splice(at < 0 ? ops.length : at, 0, op);
      return { ...x, ops };
    }),
  );
}

export const patchPart = (p: Project, id: string, patch: Partial<Omit<Part, 'id' | 'ops'>>): Project => mapPart(p, id, (x) => ({ ...x, ...patch }));

export const patchOp = (p: Project, partId: string, machineId: string, patch: Partial<Omit<Op, 'machineId'>>): Project =>
  mapPart(p, partId, (x) => ({ ...x, ops: x.ops.map((o) => (o.machineId === machineId ? { ...o, ...patch } : o)) }));

/** Move a routing step earlier (−1) or later (+1). */
export function moveOp(p: Project, partId: string, machineId: string, dir: -1 | 1): Project {
  return mapPart(p, partId, (x) => {
    const i = x.ops.findIndex((o) => o.machineId === machineId);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= x.ops.length) return x;
    const ops = [...x.ops];
    [ops[i], ops[j]] = [ops[j], ops[i]];
    return { ...x, ops };
  });
}

export const patchMachine = (p: Project, id: string, patch: Partial<Omit<Machine, 'id'>>): Project => ({ ...p, machines: p.machines.map((m) => (m.id === id ? { ...m, ...patch } : m)) });

function freshId(used: readonly string[], prefix: string): string {
  for (let n = used.length + 1; ; n += 1) {
    const id = `${prefix}${String(n).padStart(2, '0')}`;
    if (!used.includes(id)) return id;
  }
}

export function addPart(p: Project): { project: Project; id: string } {
  const id = freshId(p.parts.map((x) => x.id), 'P-');
  const bay = p.parts.at(-1)?.bay;
  const part: Part = { id, name: 'New part', annualVolume: 500, unitValue: 50, batchSize: 25, ops: [], ...(bay ? { bay } : {}) };
  return { project: { ...p, parts: [...p.parts, part] }, id };
}

export function addMachine(p: Project): { project: Project; id: string } {
  const id = freshId(p.machines.map((x) => x.id), 'M');
  const bay = p.machines.at(-1)?.bay;
  const m: Machine = { id, name: 'New machine', qty: 1, capex: 50_000, uptimePct: 90, rftPct: 98, monumentCandidate: false, ...(bay ? { bay } : {}) };
  return { project: { ...p, machines: [...p.machines, m] }, id };
}

export const removePart = (p: Project, id: string): Project => pruneResolutions({ ...p, parts: p.parts.filter((x) => x.id !== id) });

export const removeMachine = (p: Project, id: string): Project =>
  pruneResolutions({
    ...p,
    machines: p.machines.filter((m) => m.id !== id),
    parts: p.parts.map((x) => (hasOp(x, id) ? { ...x, ops: x.ops.filter((o) => o.machineId !== id) } : x)),
  });

/* ---------- Step 4: exception decisions ---------- */

const sameTarget = (a: Resolution, b: Resolution): boolean =>
  a.machineId === b.machineId && (a.kind === 'monument' || b.kind === 'monument' || a.partId === b.partId);

/** Record a decision, replacing any earlier one on the same step (or the whole machine for a monument). */
export function decide(p: Project, next: Resolution): Project {
  return { ...p, resolutions: [...p.resolutions.filter((r) => !sameTarget(r, next)), next] };
}

/** 1-click resolution for one exception or a whole machine-in-a-cell group. */
export function resolveGroup(p: Project, g: Pick<ExceptionGroup, 'machineId' | 'items'>, kind: ResolutionKind): Project {
  if (kind === 'monument') return decide(p, { kind, machineId: g.machineId });
  return g.items.reduce((acc, i) => decide(acc, { kind, machineId: i.machineId, partId: i.partId }), p);
}

/** Withdraw decisions, so their exceptions come back. */
export function reopen(p: Project, targets: readonly Resolution[]): Project {
  const hit = (r: Resolution) => targets.some((t) => t.kind === r.kind && sameTarget(t, r));
  return { ...p, resolutions: p.resolutions.filter((r) => !hit(r)) };
}
