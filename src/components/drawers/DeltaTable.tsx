import { usePlanner } from '../../state/PlannerContext';
import { TIP } from '../../content/tips';
import { fmtDelta, fmtMoney, fmtNum, fmtPct } from '../../utils/formatters';
import { KPI_ROWS } from '../matrix/KpiStrip';

/** Every headline measure, before and after. */
export function DeltaTable() {
  const { analysis, project } = usePlanner();
  const { raw, clustered, capex } = analysis;
  if (!clustered) return <p className="text-[12.5px] text-slate-600">Run Rank Order Clustering in Step 2 to compare before and after.</p>;
  const cur = project.settings.currency;
  const extra = [
    { label: 'Grouping efficiency η (original index)', tip: 'Chandrasekharan & Rajagopalan’s index, for comparison with published studies.', a: raw.grouping.etaPct, b: clustered.grouping.etaPct, fmt: (v: number) => fmtPct(v), pct: true },
    { label: 'Machine utilisation of the grouping', tip: TIP.mu, a: raw.grouping.machineUtilPct, b: clustered.grouping.machineUtilPct, fmt: (v: number) => fmtPct(v), pct: true },
    { label: 'Travel distance, km / year', tip: 'Batch trips × distance per trip.', a: raw.travel.annualKm, b: clustered.travel.annualKm, fmt: (v: number) => fmtNum(v), pct: false },
  ];
  const rows = [
    ...KPI_ROWS.map((k) => ({ label: k.label, tip: k.tip, a: k.get(raw), b: k.get(clustered), fmt: k.fmt, pct: k.id === 'gamma' })),
    ...extra,
  ];
  const saved = raw.travel.annualCost - clustered.travel.annualCost;
  return (
    <div>
      <table className="tnum w-full text-left text-[12.5px]" data-testid="delta-table">
        <thead className="border-b border-slate-200 text-[11.5px] text-slate-500">
          <tr><th className="py-1.5 font-medium">Measure</th><th className="text-right font-medium">Before</th><th className="text-right font-medium">After</th><th className="text-right font-medium">Change</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className="border-b border-slate-100" data-tip={r.tip}>
              <th scope="row" className="py-1.5 pr-2 font-normal text-slate-700">{r.label}</th>
              <td className="text-right text-slate-600">{r.fmt(r.a)}</td>
              <td className="text-right font-semibold text-slate-900">{r.fmt(r.b)}</td>
              <td className="pl-2 text-right whitespace-nowrap text-slate-700">{fmtDelta(r.b - r.a, r.pct ? 'pct' : 'count')}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-[12.5px] text-slate-700">
        {saved >= 0 ? 'Travel cost falls by' : 'Travel cost rises by'} <b className="font-semibold">{fmtMoney(Math.abs(saved), cur)} a year</b>
        {capex > 0 ? <> for <b className="font-semibold">{fmtMoney(capex, cur)}</b> of duplicate machines.</> : '.'}
      </p>
    </div>
  );
}
