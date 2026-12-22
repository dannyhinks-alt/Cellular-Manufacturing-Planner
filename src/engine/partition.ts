/**
 * Step 3b — draw the cell boundaries on a ROC-ordered matrix.
 *
 * Γ = (e − e0) / (e + ev) is a ratio, so the best set of contiguous diagonal
 * blocks is found exactly with Dinkelbach's method: for a trial λ, a dynamic
 * programme maximises (1 + λ)·inside − λ·area over every pair of cut points.
 */

export interface Block {
  rows: [number, number];
  cols: [number, number];
}

export interface Assignment {
  rowCell: number[];
  colCell: number[];
  cells: number;
}

/** Γ as a 0–1 fraction for any row/column assignment (contiguous or not). */
export function efficacy(m: readonly (readonly boolean[])[], a: Assignment): number {
  let inside = 0;
  let ones = 0;
  let area = 0;
  const colsIn = new Array<number>(a.cells).fill(0);
  for (const c of a.colCell) colsIn[c] += 1;
  m.forEach((row, i) => {
    area += colsIn[a.rowCell[i]] ?? 0;
    row.forEach((v, j) => {
      if (!v) return;
      ones += 1;
      if (a.colCell[j] === a.rowCell[i]) inside += 1;
    });
  });
  const denom = ones + area - inside;
  return denom > 0 ? inside / denom : 0;
}

/** Row positions a boundary may use. Very long part lists are sampled so the search stays instant. */
function rowCuts(P: number, max = 80): number[] {
  if (P <= max) return Array.from({ length: P + 1 }, (_, i) => i);
  return Array.from({ length: max + 1 }, (_, i) => Math.round((i * P) / max));
}

function prefix(m: readonly (readonly boolean[])[], P: number, M: number): number[][] {
  const s = Array.from({ length: P + 1 }, () => new Array<number>(M + 1).fill(0));
  for (let i = 0; i < P; i += 1) for (let j = 0; j < M; j += 1) s[i + 1][j + 1] = s[i][j + 1] + s[i + 1][j] - s[i][j] + (m[i][j] ? 1 : 0);
  return s;
}

/** Best split of an already-ordered matrix into exactly `k` diagonal blocks. */
export function bestBlocks(m: readonly (readonly boolean[])[], k: number, minRows = 1, minCols = 1): Block[] | null {
  const P = m.length;
  const M = m[0]?.length ?? 0;
  if (k < 1 || P < k * minRows || M < k * minCols) return null;
  const s = prefix(m, P, M);
  const ones = s[P][M];
  const inside = (a: number, b: number, c: number, d: number) => s[b][d] - s[a][d] - s[b][c] + s[a][c];
  let lambda = 0;
  let best: Block[] | null = null;
  for (let it = 0; it < 25; it += 1) {
    const blocks = solve(P, M, k, minRows, minCols, (a, b, c, d) => (1 + lambda) * inside(a, b, c, d) - lambda * (b - a) * (d - c));
    if (!blocks) return best;
    const ins = blocks.reduce((t, x) => t + inside(x.rows[0], x.rows[1], x.cols[0], x.cols[1]), 0);
    const area = blocks.reduce((t, x) => t + (x.rows[1] - x.rows[0]) * (x.cols[1] - x.cols[0]), 0);
    const denom = ones + area - ins;
    const next = denom > 0 ? ins / denom : 0;
    if (best && next <= lambda + 1e-12) return best;
    best = blocks;
    lambda = next;
  }
  return best;
}

function solve(P: number, M: number, k: number, minR: number, minC: number, score: (a: number, b: number, c: number, d: number) => number): Block[] | null {
  const cuts = rowCuts(P);
  const R = cuts.length - 1;
  const W = M + 1;
  const size = (R + 1) * W;
  let prev = new Float64Array(size).fill(-Infinity);
  prev[0] = 0;
  const from: Int32Array[] = [];
  for (let n = 1; n <= k; n += 1) {
    const cur = new Float64Array(size).fill(-Infinity);
    const back = new Int32Array(size).fill(-1);
    for (let b = 1; b <= R; b += 1)
      for (let d = n * minC; d <= M - (k - n) * minC; d += 1) {
        if (n === k && (b !== R || d !== M)) continue;
        for (let a = 0; a < b; a += 1) {
          if (cuts[b] - cuts[a] < minR) break;
          for (let c = (n - 1) * minC; c <= d - minC; c += 1) {
            const base = prev[a * W + c];
            if (base === -Infinity) continue;
            const v = base + score(cuts[a], cuts[b], c, d);
            if (v > cur[b * W + d] + 1e-12) {
              cur[b * W + d] = v;
              back[b * W + d] = a * W + c;
            }
          }
        }
      }
    from.push(back);
    prev = cur;
  }
  let at = R * W + M;
  if (prev[at] === -Infinity) return null;
  const out: Block[] = [];
  for (let n = k - 1; n >= 0; n -= 1) {
    const p = from[n][at];
    out.unshift({ rows: [cuts[Math.floor(p / W)], cuts[Math.floor(at / W)]], cols: [p % W, at % W] });
    at = p;
  }
  return out;
}
