/**
 * The ONE shared formatter module. Percentages are stored as 0–100 POINTS
 * everywhere in the engine, so `fmtPct(95)` → "95%" — never multiplied again
 * (no "9,500%"). All formatters are NaN-safe and render "—" for bad input.
 */

const cache = new Map<number, Intl.NumberFormat>();
const nf = (dp: number): Intl.NumberFormat => {
  const hit = cache.get(dp) ?? new Intl.NumberFormat('en-GB', { minimumFractionDigits: 0, maximumFractionDigits: dp });
  cache.set(dp, hit);
  return hit;
};
const ok = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export const fmtNum = (v: number, dp = 0): string => (ok(v) ? nf(dp).format(v) : '—');

/** Value already in 0–100 points → "95%". Γ, load, uptime and shares all use this. */
export const fmtPct = (points: number, dp = 0): string => (ok(points) ? `${nf(dp).format(points)}%` : '—');

/** Takt and cycle times, adaptive: 45 s, 8.3 min, 1.6 h. Zero demand has no takt → "—". */
export function fmtSeconds(s: number): string {
  if (!ok(s) || s <= 0) return '—';
  if (s < 120) return `${nf(s < 10 ? 1 : 0).format(s)} s`;
  if (s < 7200) return `${nf(1).format(s / 60)} min`;
  return `${nf(1).format(s / 3600)} h`;
}

export const fmtHours = (h: number): string => (ok(h) ? `${nf(h !== 0 && Math.abs(h) < 10 ? 1 : 0).format(h)} h` : '—');

export const fmtMoney = (v: number, currency = '£'): string => (ok(v) ? `${v < 0 ? '−' : ''}${currency}${nf(0).format(Math.abs(v))}` : '—');

export function fmtYears(y: number | null): string {
  if (y === null || !ok(y)) return 'never';
  if (y > 50) return '50+ yrs';
  return `${nf(1).format(y)} yrs`;
}

/** Signed change: "+47%" (points), "−11". */
export function fmtDelta(v: number, unit: 'pct' | 'count' = 'count'): string {
  if (!ok(v)) return '—';
  const body = unit === 'pct' ? `${nf(0).format(Math.abs(v))} pts` : nf(0).format(Math.abs(v));
  if (/^0(\D|$)/.test(body)) return '±0';
  return `${v > 0 ? '+' : '−'}${body}`;
}

export const plural = (n: number, one: string, many = `${one}s`): string => `${fmtNum(n)} ${n === 1 ? one : many}`;
