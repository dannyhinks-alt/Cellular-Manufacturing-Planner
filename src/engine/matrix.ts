/** Binary Part × Machine incidence, and where each `1` lands under a layout. */
import type { CellMark, Column, Layout, OpPlace, Part, Project, Resolution } from './types';
import { MONUMENT } from './types';

export const opOf = (part: Part, machineId: string) => part.ops.find((o) => o.machineId === machineId);
export const hasOp = (part: Part, machineId: string): boolean => part.ops.some((o) => o.machineId === machineId);

/** rows[i][j] = part i visits machine j. */
export function incidence(parts: readonly Part[], machineIds: readonly string[]): boolean[][] {
  return parts.map((p) => {
    const set = new Set(p.ops.map((o) => o.machineId));
    return machineIds.map((m) => set.has(m));
  });
}

export const findDecision = (rs: readonly Resolution[], partId: string, machineId: string): Resolution | undefined =>
  rs.find((r) => r.kind === 'monument' && r.machineId === machineId) ??
  rs.find((r) => r.kind !== 'monument' && r.machineId === machineId && r.partId === partId);

/** Drop decisions that point at a deleted part, machine or routing step. */
export function pruneResolutions(p: Project): Project {
  const parts = new Map(p.parts.map((x) => [x.id, x]));
  const machines = new Set(p.machines.map((m) => m.id));
  const keep = p.resolutions.filter((r) => {
    if (!machines.has(r.machineId)) return false;
    if (r.kind === 'monument') return true;
    const part = parts.get(r.partId);
    return !!part && hasOp(part, r.machineId);
  });
  return keep.length === p.resolutions.length ? p : { ...p, resolutions: keep };
}

/** Fast lookup of where every operation runs under one layout. */
export interface Placer {
  cellOf: (partId: string) => number;
  place: (partId: string, machineId: string) => OpPlace | null;
}

export function makePlacer(layout: Layout): Placer {
  const cell = new Map(layout.rows.map((r) => [r.partId, r.cell]));
  const home = new Map(layout.columns.filter((c) => !c.duplicate).map((c) => [c.machineId, c]));
  const dup = new Map(layout.columns.filter((c) => c.duplicate).map((c) => [`${c.machineId}@${c.cell}`, c]));
  const outsourced = new Set(layout.resolutions.filter((r) => r.kind === 'outsource').map((r) => `${r.partId}|${r.machineId}`));
  const cellOf = (partId: string) => cell.get(partId) ?? 0;
  return {
    cellOf,
    place(partId, machineId) {
      const col = home.get(machineId);
      if (!col) return null;
      if (col.cell === MONUMENT) return { at: 'monument', columnKey: col.key };
      if (outsourced.has(`${partId}|${machineId}`)) return { at: 'outsourced' };
      const own = dup.get(`${machineId}@${cellOf(partId)}`);
      const use = own ?? col;
      return { at: 'cell', cell: use.cell, columnKey: use.key };
    },
  };
}

/** What to draw at one (part, column) intersection. */
export function markAt(part: Part, column: Column, placer: Placer): CellMark {
  const inside = placer.cellOf(part.id) === column.cell;
  if (!hasOp(part, column.machineId)) return column.cell !== MONUMENT && inside ? 'void' : 'empty';
  const place = placer.place(part.id, column.machineId);
  if (!place) return 'empty';
  if (place.at === 'monument') return 'monument';
  if (place.at === 'outsourced') return column.duplicate ? 'empty' : 'outsourced';
  if (place.columnKey !== column.key) return column.duplicate ? 'empty' : 'moved';
  return inside ? 'one' : 'exception';
}
