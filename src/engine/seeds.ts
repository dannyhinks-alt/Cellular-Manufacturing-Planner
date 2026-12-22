/**
 * A second starting point for the cell search, after Chandrasekharan &
 * Rajagopalan's "ideal seed" idea: pick k parts whose routings differ most,
 * gather similar parts around them, then give each machine to the family that
 * uses it most. It rescues matrices where one stray 1 misleads ROC.
 */
import type { Assignment } from './partition';

/** Share of machines two routings have in common, 0–1 (Jaccard). */
function similarity(a: readonly boolean[], b: readonly boolean[]): number {
  let both = 0;
  let either = 0;
  a.forEach((x, j) => {
    if (x && b[j]) both += 1;
    if (x || b[j]) either += 1;
  });
  return either ? both / either : 0;
}

/** Hand members from the largest cells to any that are short, so no cell starts empty. */
function topUp(list: number[], cells: number, min: number): void {
  for (let c = 0; c < cells; c += 1)
    while (list.filter((x) => x === c).length < min) {
      const size = Array.from({ length: cells }, (_, k) => list.filter((x) => x === k).length);
      const donor = size.indexOf(Math.max(...size));
      if (donor === c || size[donor] <= min) return;
      list[list.lastIndexOf(donor)] = c;
    }
}

export function seededStart(m: readonly (readonly boolean[])[], cols: number, k: number, first: number, minRows: number, minCols: number): Assignment {
  const seeds = [first];
  while (seeds.length < k) {
    let pick = -1;
    let least = Infinity;
    m.forEach((row, i) => {
      if (seeds.includes(i)) return;
      const near = Math.max(...seeds.map((s) => similarity(row, m[s])));
      if (near < least) {
        least = near;
        pick = i;
      }
    });
    if (pick < 0) break;
    seeds.push(pick);
  }
  const closest = (row: readonly boolean[]) => {
    const s = seeds.map((x) => similarity(row, m[x]));
    return s.indexOf(Math.max(...s));
  };
  const rowCell = m.map(closest);
  topUp(rowCell, k, minRows);
  const size = Array.from({ length: k }, (_, c) => Math.max(1, rowCell.filter((x) => x === c).length));
  const colCell = Array.from({ length: cols }, (_, j) => {
    const share = size.map((n, c) => m.filter((row, i) => row[j] && rowCell[i] === c).length / n);
    return share.indexOf(Math.max(...share));
  });
  topUp(colCell, k, minCols);
  return { cells: k, rowCell, colCell };
}
