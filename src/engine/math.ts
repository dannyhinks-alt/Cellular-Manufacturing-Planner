/** NaN-safe numeric helpers shared by every engine module. Pure TypeScript. */

/** Coerce anything to a finite number (fallback when NaN / Infinity / non-numeric). */
export function num(v: unknown, fallback = 0): number {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  return Number.isFinite(n) ? n : fallback;
}

/** Finite, non-negative number. */
export const nonNeg = (v: unknown, fallback = 0): number => Math.max(0, num(v, fallback));

export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, num(v, lo)));

/** Division that never yields NaN / Infinity: returns `fallback` when the divisor is ~0. */
export function safeDiv(a: number, b: number, fallback = 0): number {
  const x = num(a);
  const y = num(b);
  if (Math.abs(y) < 1e-12) return fallback;
  const r = x / y;
  return Number.isFinite(r) ? r : fallback;
}

export const round = (v: number, dp = 2): number => {
  const f = 10 ** dp;
  return Math.round(num(v) * f) / f;
};

/** Short unique-enough id with a readable prefix. */
export function uid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;
}

export const sum = (xs: readonly number[]): number => xs.reduce((t, x) => t + num(x), 0);
