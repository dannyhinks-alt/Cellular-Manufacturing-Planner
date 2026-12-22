/**
 * Step 3a — Rank Order Clustering (King, 1980).
 *
 * King reads each row as a binary word (weights 2^(n−1) … 2^0), sorts rows by
 * that value, does the same for columns, and repeats until nothing moves.
 * Comparing the words left-to-right gives the identical order without the
 * 2^n overflow that limits the textbook arithmetic to ~50 machines.
 */

export interface RocResult {
  rowOrder: number[];
  colOrder: number[];
  iterations: number;
  converged: boolean;
}

const MAX_ITERATIONS = 60;

/** Descending binary-word order of `order`, reading bits along `along`. Stable. */
function rank(order: number[], along: number[], bit: (i: number, j: number) => boolean): number[] {
  return order
    .map((i, pos) => ({ i, pos }))
    .sort((a, b) => {
      for (const j of along) {
        const x = bit(a.i, j);
        const y = bit(b.i, j);
        if (x !== y) return x ? -1 : 1;
      }
      return a.pos - b.pos;
    })
    .map((x) => x.i);
}

const same = (a: number[], b: number[]): boolean => a.every((v, i) => v === b[i]);

export function rankOrderCluster(m: readonly (readonly boolean[])[], cols = m[0]?.length ?? 0): RocResult {
  let rowOrder = m.map((_, i) => i);
  let colOrder = Array.from({ length: cols }, (_, j) => j);
  for (let it = 1; it <= MAX_ITERATIONS; it += 1) {
    const r = rank(rowOrder, colOrder, (i, j) => !!m[i][j]);
    const c = rank(colOrder, r, (j, i) => !!m[i][j]);
    const done = same(r, rowOrder) && same(c, colOrder);
    rowOrder = r;
    colOrder = c;
    if (done) return { rowOrder, colOrder, iterations: it, converged: true };
  }
  return { rowOrder, colOrder, iterations: MAX_ITERATIONS, converged: false };
}
