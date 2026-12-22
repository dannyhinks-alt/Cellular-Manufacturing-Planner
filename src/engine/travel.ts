/** Inter-cell travel: every time a routing hands over to a different cell, a batch has to move. */
import type { Layout, OpPlace, Part, Settings } from './types';
import { makePlacer, type Placer } from './matrix';
import { nonNeg, safeDiv } from './math';

export interface Travel {
  /** Cell → cell hand-overs, one pass of every routing. */
  interCellMoves: number;
  /** Hand-overs to or from a shared monument, one pass of every routing. */
  monumentMoves: number;
  /** All batch trips per year (moves × batches). The Inter-Cell Travel Score. */
  annualTrips: number;
  annualKm: number;
  annualCost: number;
}

export const batchesPerYear = (p: Part): number => safeDiv(nonNeg(p.annualVolume), Math.max(1, nonNeg(p.batchSize, 1)));

const spot = (p: OpPlace): string | null => (p.at === 'cell' ? `c${p.cell}` : p.at === 'monument' ? `m${p.columnKey}` : null);

/** Hand-overs in one pass of a part's routing. Bought-in / designed-out steps are skipped. */
export function movesFor(part: Part, placer: Placer, override?: (machineId: string) => OpPlace | undefined): { inter: number; monument: number } {
  let prev: string | null = null;
  let inter = 0;
  let monument = 0;
  for (const op of part.ops) {
    const place = override?.(op.machineId) ?? placer.place(part.id, op.machineId);
    const at = place && spot(place);
    if (!at) continue;
    if (prev !== null && at !== prev) {
      if (at[0] === 'm' || prev[0] === 'm') monument += 1;
      else inter += 1;
    }
    prev = at;
  }
  return { inter, monument };
}

export function measureTravel(layout: Layout, parts: readonly Part[], s: Settings): Travel {
  const placer = makePlacer(layout);
  let interCellMoves = 0;
  let monumentMoves = 0;
  let annualTrips = 0;
  for (const p of parts) {
    const m = movesFor(p, placer);
    interCellMoves += m.inter;
    monumentMoves += m.monument;
    annualTrips += (m.inter + m.monument) * batchesPerYear(p);
  }
  return { interCellMoves, monumentMoves, annualTrips, annualKm: (annualTrips * nonNeg(s.tripMetres)) / 1000, annualCost: annualTrips * nonNeg(s.costPerTrip) };
}
