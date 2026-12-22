/** Step 1 — P–Q (Product–Quantity) analysis: Runners, Repeaters, Strangers. */
import type { Part, PqClass, PqConfig, PqFilter } from './types';
import { clamp, nonNeg, safeDiv, sum } from './math';

export interface PqRow {
  partId: string;
  name: string;
  value: number;
  sharePct: number;
  cumPct: number;
  cls: PqClass;
}

export interface PqClassSummary {
  cls: PqClass;
  count: number;
  skuPct: number;
  valuePct: number;
}

export interface PqResult {
  rows: PqRow[];
  total: number;
  classes: PqClassSummary[];
  classOf: Record<string, PqClass>;
}

export const annualRevenue = (p: Part): number => nonNeg(p.annualVolume) * nonNeg(p.unitValue);
export const pqValue = (p: Part, metric: PqConfig['metric']): number => (metric === 'revenue' ? annualRevenue(p) : nonNeg(p.annualVolume));

/** Keep the two sliders ordered: 0 ≤ runner ≤ repeater ≤ 100. */
export function normaliseCuts(runnerCut: number, repeaterCut: number): { runnerCut: number; repeaterCut: number } {
  const r = clamp(runnerCut, 0, 100);
  return { runnerCut: r, repeaterCut: clamp(Math.max(r, nonNeg(repeaterCut)), 0, 100) };
}

/**
 * Rank parts high → low and walk the cumulative curve. A part belongs to the
 * band in which its bar STARTS, so the part that straddles a cut-off stays in
 * the higher class. Parts with no demand are always Strangers.
 */
export function analysePq(parts: readonly Part[], cfg: PqConfig): PqResult {
  const { runnerCut, repeaterCut } = normaliseCuts(cfg.runnerCut, cfg.repeaterCut);
  const ranked = parts.map((p, i) => ({ p, i, v: pqValue(p, cfg.metric) })).sort((a, b) => b.v - a.v || a.i - b.i);
  const total = sum(ranked.map((x) => x.v));
  let running = 0;
  const rows: PqRow[] = ranked.map(({ p, v }) => {
    const before = safeDiv(running, total) * 100;
    running += v;
    const cls: PqClass = v <= 0 ? 'stranger' : before < runnerCut - 1e-9 ? 'runner' : before < repeaterCut - 1e-9 ? 'repeater' : 'stranger';
    return { partId: p.id, name: p.name, value: v, sharePct: safeDiv(v, total) * 100, cumPct: safeDiv(running, total) * 100, cls };
  });
  const classes = (['runner', 'repeater', 'stranger'] as const).map((cls) => {
    const own = rows.filter((r) => r.cls === cls);
    return { cls, count: own.length, skuPct: safeDiv(own.length, rows.length) * 100, valuePct: sum(own.map((r) => r.sharePct)) };
  });
  return { rows, total, classes, classOf: Object.fromEntries(rows.map((r) => [r.partId, r.cls])) };
}

export function passesFilter(cls: PqClass | undefined, filter: PqFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'repeaters') return cls === 'repeater';
  return cls === 'repeater' || cls === 'runner';
}

/** Parts that carry forward from Step 1 into the matrix, in list order. */
export function activeParts(parts: readonly Part[], pq: PqResult, filter: PqFilter): Part[] {
  return parts.filter((p) => passesFilter(pq.classOf[p.id], filter));
}
