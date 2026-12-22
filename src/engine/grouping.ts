/**
 * Grouping quality of a layout.
 *
 *   Γ  = (e − e0) ÷ (e + ev) × 100          headline "Grouping Efficiency Γ"
 *   η  = [½·MU + ½·(off-diagonal zeros ÷ off-diagonal area)] × 100
 *   MU = ones inside the cells ÷ cell area × 100   (machine utilisation)
 *
 * e  = in-house routing steps, e0 = exceptions, ev = voids. Shared monuments
 * and outsourced steps sit outside the cells and are left out of every term.
 * η is Chandrasekharan & Rajagopalan's original index (weight q = 0.5); Γ is the
 * stricter form that also penalises exceptions in proportion to the work.
 */
import type { Layout, Part } from './types';
import { MONUMENT } from './types';
import { makePlacer, markAt } from './matrix';
import { safeDiv } from './math';

export interface Grouping {
  gammaPct: number;
  etaPct: number;
  machineUtilPct: number;
  ones: number;
  inside: number;
  exceptions: number;
  voids: number;
  area: number;
  perCell: { cell: number; parts: number; machines: number; inside: number; voids: number; densityPct: number }[];
}

const ETA_WEIGHT = 0.5;

export function measureGrouping(layout: Layout, parts: readonly Part[]): Grouping {
  const placer = makePlacer(layout);
  const byId = new Map(parts.map((p) => [p.id, p]));
  const cols = layout.columns.filter((c) => c.cell !== MONUMENT);
  const perCell = Array.from({ length: layout.cells }, (_, cell) => ({ cell, parts: 0, machines: cols.filter((c) => c.cell === cell).length, inside: 0, voids: 0, densityPct: 0 }));
  let exceptions = 0;
  let rows = 0;
  for (const r of layout.rows) {
    const part = byId.get(r.partId);
    if (!part) continue;
    rows += 1;
    const own = perCell[r.cell];
    if (own) own.parts += 1;
    for (const c of cols) {
      const mark = markAt(part, c, placer);
      if (mark === 'exception') exceptions += 1;
      else if (c.cell === r.cell && own) {
        if (mark === 'one') own.inside += 1;
        else own.voids += 1;
      }
    }
  }
  for (const c of perCell) c.densityPct = safeDiv(c.inside, c.inside + c.voids) * 100;
  const inside = perCell.reduce((t, c) => t + c.inside, 0);
  const voids = perCell.reduce((t, c) => t + c.voids, 0);
  const ones = inside + exceptions;
  const area = inside + voids;
  const off = rows * cols.length - area;
  const machineUtil = safeDiv(inside, area);
  const offZeros = off > 0 ? (off - exceptions) / off : ones > 0 ? 1 : 0;
  return {
    gammaPct: safeDiv(ones - exceptions, ones + voids) * 100,
    etaPct: area > 0 ? (ETA_WEIGHT * machineUtil + (1 - ETA_WEIGHT) * offZeros) * 100 : 0,
    machineUtilPct: machineUtil * 100,
    ones,
    inside,
    exceptions,
    voids,
    area,
    perCell,
  };
}
