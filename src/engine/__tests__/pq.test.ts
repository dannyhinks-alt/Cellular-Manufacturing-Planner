import { describe, expect, it } from 'vitest';
import { analyse } from '../analyse';
import { analysePq, normaliseCuts } from '../pq';
import { DEFAULT_PQ } from '../persistence';
import { flagship } from '../templates';
import { bin } from './helpers';

const withVolumes = (v: number[]) => bin(v.map(() => '11')).parts.map((p, i) => ({ ...p, annualVolume: v[i] }));

describe('P–Q analysis', () => {
  it('classes a part by where its bar starts on the cumulative curve', () => {
    const r = analysePq(withVolumes([10, 50, 5, 30, 5]), { ...DEFAULT_PQ, runnerCut: 60, repeaterCut: 90 });
    expect(r.rows.map((x) => [x.partId, x.cls])).toEqual([['P2', 'runner'], ['P4', 'runner'], ['P1', 'repeater'], ['P3', 'stranger'], ['P5', 'stranger']]);
    expect(r.rows.at(-1)!.cumPct).toBeCloseTo(100, 8);
    expect(r.classes.reduce((t, c) => t + c.count, 0)).toBe(5);
  });

  it('can rank by revenue instead of volume', () => {
    const parts = withVolumes([100, 10]).map((p, i) => ({ ...p, unitValue: i ? 500 : 1 }));
    expect(analysePq(parts, DEFAULT_PQ).rows[0].partId).toBe('P1');
    expect(analysePq(parts, { ...DEFAULT_PQ, metric: 'revenue' }).rows[0].partId).toBe('P2');
  });

  it('treats parts with no demand as Strangers', () => {
    expect(analysePq(withVolumes([0, 0]), DEFAULT_PQ).rows.every((r) => r.cls === 'stranger' && r.cumPct === 0)).toBe(true);
  });

  it('keeps the two cut-offs in order', () => {
    expect(normaliseCuts(70, 40)).toEqual({ runnerCut: 70, repeaterCut: 70 });
    expect(normaliseCuts(-5, 500)).toEqual({ runnerCut: 0, repeaterCut: 100 });
  });

  it('the filter decides which parts reach the matrix', () => {
    const run = (filter: 'all' | 'repeaters' | 'runners-repeaters') => analyse({ ...flagship(), pq: { ...DEFAULT_PQ, filter } });
    const [all, both, reps] = [run('all'), run('runners-repeaters'), run('repeaters')];
    expect([all.parts.length, both.parts.length, reps.parts.length]).toEqual([14, 11, 7]);
    expect(both.excluded.map((p) => p.id).sort()).toEqual(['P-204', 'P-304', 'P-305']);
    expect(reps.clustered!.layout.rows).toHaveLength(7);
  });
});
