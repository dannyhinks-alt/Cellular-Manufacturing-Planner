/** The whole 5-step pipeline as one pure function, so every edit ripples end to end. */
import type { Layout, Machine, Part, Project, Resolution, ResolutionKind } from './types';
import { activeParts, analysePq, type PqResult } from './pq';
import { clusterParts, rawLayout, type ClusterRun } from './cluster';
import { measureGrouping, type Grouping } from './grouping';
import { measureTravel, type Travel } from './travel';
import { detectExceptions, type ExceptionGroup } from './exceptions';
import { measureCapacity, type CellCapacity } from './capacity';
import { makePlacer } from './matrix';
import { nonNeg, sum } from './math';

export interface LayoutResult {
  layout: Layout;
  grouping: Grouping;
  travel: Travel;
}

/** One decision as the user made it. A duplicate serves a whole cell, so its parts are grouped. */
export interface Decision {
  key: string;
  kind: ResolutionKind;
  machineName: string;
  partIds: string[];
  /** Cell that receives the duplicate; null for the other kinds. */
  cell: number | null;
  /** 'spare' = the part now sits in the machine's own cell, so no duplicate is bought. */
  status: 'active' | 'spare';
  resolutions: Resolution[];
}

export interface Analysis {
  pq: PqResult;
  parts: Part[];
  excluded: Part[];
  machines: Machine[];
  raw: LayoutResult;
  clustered: LayoutResult | null;
  run: ClusterRun | null;
  exceptions: ExceptionGroup[];
  decisions: Decision[];
  capacity: CellCapacity[];
  /** Cost of every duplicate machine bought. */
  capex: number;
  duplicatesBought: number;
}

const resultOf = (layout: Layout, parts: Part[], p: Project): LayoutResult => ({
  layout,
  grouping: measureGrouping(layout, parts),
  travel: measureTravel(layout, parts, p.settings),
});

function decisionsOf(p: Project, layout: Layout): Decision[] {
  const placer = makePlacer(layout);
  const inScope = new Set(layout.rows.map((r) => r.partId));
  const names = new Map(p.machines.map((m) => [m.id, m.name]));
  const out = new Map<string, Decision>();
  for (const r of p.resolutions) {
    if (r.kind !== 'monument' && !inScope.has(r.partId)) continue;
    const cell = r.kind === 'duplicate' ? placer.cellOf(r.partId) : null;
    const key = `${r.kind}|${r.machineId}|${r.kind === 'outsource' ? r.partId : (cell ?? '')}`;
    const bought = r.kind !== 'duplicate' || layout.columns.some((c) => c.duplicate && c.machineId === r.machineId && c.cell === cell);
    const d = out.get(key) ?? { key, kind: r.kind, machineName: names.get(r.machineId) ?? r.machineId, partIds: [], cell, status: bought ? 'active' : 'spare', resolutions: [] };
    if (r.kind !== 'monument') d.partIds.push(r.partId);
    d.resolutions.push(r);
    out.set(key, d);
  }
  return [...out.values()];
}

export function analyse(p: Project): Analysis {
  const pq = analysePq(p.parts, p.pq);
  const parts = activeParts(p.parts, pq, p.pq.filter);
  const chosen = new Set(parts.map((x) => x.id));
  // Machines nobody in scope visits would only show as empty columns.
  const machines = p.machines.filter((m) => parts.some((x) => x.ops.some((o) => o.machineId === m.id)) || p.pq.filter === 'all');
  const run = p.clustered ? clusterParts(parts, machines, p.resolutions, p.cellCount) : null;
  const target = run?.layout.cells ?? (p.cellCount === 'auto' ? 3 : p.cellCount);
  const raw = resultOf(rawLayout(parts, machines, target), parts, p);
  const clustered = run ? resultOf(run.layout, parts, p) : null;
  const capacity = run ? measureCapacity(run.layout, parts, machines, p.settings) : [];
  const dups = capacity.flatMap((c) => c.machines).filter((m) => m.column.duplicate);
  return {
    pq,
    parts,
    excluded: p.parts.filter((x) => !chosen.has(x.id)),
    machines,
    raw,
    clustered,
    run,
    exceptions: run ? detectExceptions(run.layout, parts, machines, p.settings) : [],
    decisions: run ? decisionsOf(p, run.layout) : [],
    capacity,
    capex: sum(dups.map((d) => d.installed * nonNeg(d.machine.capex))),
    duplicatesBought: sum(dups.map((d) => d.installed)),
  };
}
