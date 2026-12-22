import type { ReactNode } from 'react';
import type { LayoutResult } from '../../engine/analyse';
import { TIP } from '../../content/tips';
import { usePlanner } from '../../state/PlannerContext';
import { fmtNum, fmtPct } from '../../utils/formatters';

interface Row {
  id: string;
  label: string;
  tip: string;
  get: (r: LayoutResult) => number;
  fmt: (v: number) => string;
  better: 'up' | 'down' | null;
}

export const KPI_ROWS: Row[] = [
  { id: 'gamma', label: 'Grouping Efficiency Γ', tip: TIP.gamma, get: (r) => r.grouping.gammaPct, fmt: (v) => fmtPct(v), better: 'up' },
  { id: 'exceptions', label: 'Exceptions', tip: TIP.exceptions, get: (r) => r.grouping.exceptions, fmt: (v) => fmtNum(v), better: 'down' },
  { id: 'voids', label: 'Voids', tip: TIP.voids, get: (r) => r.grouping.voids, fmt: (v) => fmtNum(v), better: 'down' },
  { id: 'moves', label: 'Inter-cell moves', tip: TIP.moves, get: (r) => r.travel.interCellMoves, fmt: (v) => fmtNum(v), better: 'down' },
  { id: 'monument', label: 'Monument moves', tip: TIP.monumentMoves, get: (r) => r.travel.monumentMoves, fmt: (v) => fmtNum(v), better: null },
  { id: 'trips', label: 'Batch trips / year', tip: TIP.trips, get: (r) => r.travel.annualTrips, fmt: (v) => fmtNum(v), better: 'down' },
];

const same = (row: Row, a: number, b: number) => row.fmt(a) === row.fmt(b);
const tone = (row: Row, before: number, after: number): string => {
  if (!row.better || same(row, before, after)) return 'text-slate-900';
  return (after > before) === (row.better === 'up') ? 'text-emerald-700' : 'text-red-700';
};

/** One line of headline numbers. After clustering, each shows where it started. */
export function KpiStrip({ children }: { children?: ReactNode }) {
  const { analysis, view, step } = usePlanner();
  const after = analysis.clustered;
  const showRaw = !after || (view === 'raw' && step === 2);
  const now = showRaw ? analysis.raw : after;
  return (
    <div className="no-scrollbar flex shrink-0 items-center gap-5 overflow-x-auto border-b border-slate-100 px-3 py-2 sm:px-4" data-testid="kpi-strip">
      {KPI_ROWS.map((k) => {
        const v = k.get(now);
        const before = k.get(analysis.raw);
        return (
          <div key={k.id} className="shrink-0" data-tip={k.tip} tabIndex={0} data-testid={`kpi-${k.id}`}>
            <div className="text-[11.5px] text-slate-500">{k.label}</div>
            <div className="tnum flex items-baseline gap-1.5">
              <span className={`text-[18px] leading-tight font-semibold ${showRaw ? 'text-slate-900' : tone(k, before, v)}`} data-testid={`kpi-${k.id}-value`}>{k.fmt(v)}</span>
              {!showRaw && !same(k, before, v) && <span className="text-[11.5px] text-slate-500">was {k.fmt(before)}</span>}
            </div>
          </div>
        );
      })}
      {children && <div className="ml-auto shrink-0 pl-2">{children}</div>}
    </div>
  );
}
