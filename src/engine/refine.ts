/**
 * Step 3c — clean up after ROC. A stray exception can drag a row or column to
 * the wrong end of a ROC matrix (its best-known weakness), so parts and machines
 * are moved, then swapped in pairs, for as long as Γ improves.
 */
import { efficacy, type Assignment } from './partition';

const EPS = 1e-9;

function improveOnce(m: readonly (readonly boolean[])[], a: Assignment, side: 'rowCell' | 'colCell', min: number, best: number): number {
  const list = a[side];
  const count = new Array<number>(a.cells).fill(0);
  for (const c of list) count[c] += 1;
  let score = best;
  for (let i = 0; i < list.length; i += 1) {
    const home = list[i];
    if (count[home] <= min) continue;
    let to = home;
    for (let c = 0; c < a.cells; c += 1) {
      if (c === home) continue;
      list[i] = c;
      const s = efficacy(m, a);
      if (s > score + EPS) {
        score = s;
        to = c;
      }
    }
    list[i] = to;
    if (to !== home) {
      count[home] -= 1;
      count[to] += 1;
    }
  }
  return score;
}

/** Pair swaps escape traps that single moves cannot, but cost n² — skipped on very large matrices. */
const SWAP_LIMIT = 1600;

function swapOnce(m: readonly (readonly boolean[])[], a: Assignment, side: 'rowCell' | 'colCell', best: number): number {
  const list = a[side];
  let score = best;
  for (let i = 0; i < list.length; i += 1)
    for (let j = i + 1; j < list.length; j += 1) {
      if (list[i] === list[j]) continue;
      [list[i], list[j]] = [list[j], list[i]];
      const s = efficacy(m, a);
      if (s > score + EPS) score = s;
      else [list[i], list[j]] = [list[j], list[i]];
    }
  return score;
}

/** Hill-climb Γ by moving one part or machine at a time. Never empties a cell. */
export function refine(m: readonly (readonly boolean[])[], start: Assignment, minRows: number, minCols: number): { assignment: Assignment; score: number } {
  const a: Assignment = { cells: start.cells, rowCell: [...start.rowCell], colCell: [...start.colCell] };
  const swaps = m.length * a.colCell.length <= SWAP_LIMIT;
  let score = efficacy(m, a);
  for (let pass = 0; pass < 30; pass += 1) {
    const before = score;
    score = improveOnce(m, a, 'colCell', minCols, score);
    score = improveOnce(m, a, 'rowCell', minRows, score);
    if (score > before + EPS) continue;
    if (swaps) score = swapOnce(m, a, 'rowCell', swapOnce(m, a, 'colCell', score));
    if (score <= before + EPS) break;
  }
  return { assignment: a, score };
}
