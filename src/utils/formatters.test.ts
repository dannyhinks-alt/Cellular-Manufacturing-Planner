import { describe, expect, it } from 'vitest';
import { analyse } from '../engine/analyse';
import { flagship } from '../engine/templates';
import { KPI_CARDS } from '../content/kpiCards';
import { fmtDelta, fmtHours, fmtMoney, fmtNum, fmtPct, fmtSeconds, fmtYears } from './formatters';

describe('shared formatters', () => {
  it('prints 0–100 points once: 95 → 95%, never 9,500%', () => {
    expect(fmtPct(95)).toBe('95%');
    expect(fmtPct(analyse(flagship()).clustered!.grouping.gammaPct)).toBe('89%');
    expect(fmtPct(analyse(flagship()).raw.grouping.gammaPct)).toBe('42%');
  });
  it('shows a dash for anything that is not a number', () => {
    for (const f of [fmtPct, fmtNum, fmtSeconds, fmtHours, fmtDelta]) for (const v of [NaN, Infinity]) expect(f(v)).toBe('—');
    expect(fmtMoney(NaN)).toBe('—');
    expect(fmtSeconds(0)).toBe('—');
  });
  it('picks readable units', () => {
    expect([fmtSeconds(45), fmtSeconds(498), fmtSeconds(7920)]).toEqual(['45 s', '8.3 min', '2.2 h']);
    expect([fmtYears(null), fmtYears(2.37), fmtYears(400)]).toEqual(['never', '2.4 yrs', '50+ yrs']);
    expect([fmtDelta(47.4, 'pct'), fmtDelta(-11), fmtDelta(0.2)]).toEqual(['+47 pts', '−11', '±0']);
    expect(fmtMoney(-1234)).toBe('−£1,234');
  });
});

describe('KPI & Algorithm Guide', () => {
  it('fills in every section of every card, with a citation', () => {
    expect(KPI_CARDS.length).toBeGreaterThanOrEqual(16);
    for (const c of KPI_CARDS) {
      for (const s of [c.what, c.formula, c.when, c.traps]) expect(s.length).toBeGreaterThan(15);
      expect(c.cites.length).toBeGreaterThan(0);
    }
    const all = KPI_CARDS.flatMap((c) => c.cites).join(' ');
    for (const who of ['Burbidge', 'King', 'Chandrasekharan', 'Hopp', 'Shingo', 'Rother']) expect(all).toContain(who);
  });
});
