import type { PqFilter, PqMetric } from '../../engine/types';
import { normaliseCuts } from '../../engine/pq';
import { TIP } from '../../content/tips';
import { usePlanner } from '../../state/PlannerContext';
import { PQ_COLOR, PQ_LABEL } from '../../utils/cellColors';
import { fmtMoney, fmtNum, fmtPct, plural } from '../../utils/formatters';
import { Button } from '../ui/Button';
import { Slicer } from '../ui/Slicer';
import { ParetoChart } from './ParetoChart';

const METRICS: { value: PqMetric; label: string; tip: string }[] = [
  { value: 'volume', label: 'Volume', tip: TIP.metricVolume },
  { value: 'revenue', label: 'Revenue', tip: TIP.metricRevenue },
];
const FILTERS: { value: PqFilter; label: string; tip: string }[] = [
  { value: 'all', label: 'All Parts', tip: TIP.filterAll },
  { value: 'repeaters', label: 'Repeaters Only', tip: TIP.filterRepeaters },
  { value: 'runners-repeaters', label: 'Runners + Repeaters', tip: TIP.filterRunnersRepeaters },
];
const ROUTE = { runner: 'Consider a dedicated flow line', repeater: 'Best candidates for a cell', stranger: 'Keep in a flexible job shop' } as const;

function Cut({ label, value, tip, onChange, testId }: { label: string; value: number; tip: string; onChange: (v: number) => void; testId: string }) {
  return (
    <label className="flex w-full items-center gap-2 text-[12.5px] text-slate-700 sm:w-auto" data-tip={tip}>
      <span className="w-28 font-medium sm:w-auto">{label}</span>
      <input type="range" min={0} max={100} step={1} value={value} data-testid={testId} onChange={(e) => onChange(Number(e.target.value))} className="touch-target h-8 flex-1 accent-slate-900 sm:w-40" />
      <span className="tnum w-10 text-right font-semibold">{fmtPct(value)}</span>
    </label>
  );
}

/** Step 1 — P–Q analysis: rank, set the cut-offs, choose what goes forward. */
export function PqStep() {
  const { project, analysis, commit, setStep, select } = usePlanner();
  const { pq: cfg, settings } = project;
  const { pq } = analysis;
  const patch = (x: Partial<typeof cfg>, tag?: string) => commit((p) => ({ ...p, pq: { ...p.pq, ...x } }), tag);
  const value = (v: number) => (cfg.metric === 'revenue' ? `${fmtMoney(v, settings.currency)} a year` : `${fmtNum(v)} units a year`);
  const included = new Set(analysis.parts.map((p) => p.id));

  if (!project.parts.length)
    return (
      <div className="max-w-lg flex-1 p-5 sm:p-8">
        <h2 className="text-[16px] font-semibold text-slate-900">No parts yet</h2>
        <p className="mt-1.5 mb-4 text-[13.5px] text-slate-600">Add or import parts in Step 2, then come back to rank them.</p>
        <Button kind="primary" onClick={() => setStep(2)}>Go to the matrix</Button>
      </div>
    );

  return (
    <div className="min-h-0 flex-1 overflow-auto" data-testid="workspace-scroll">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-slate-100 px-3 py-2 sm:px-4">
        <Slicer label="Rank by" value={cfg.metric} options={METRICS} onChange={(metric) => patch({ metric })} testId="metric-slicer" />
        <Cut label="Runner cut-off" value={cfg.runnerCut} tip={TIP.runnerCut} testId="cut-runner" onChange={(v) => patch(normaliseCuts(v, cfg.repeaterCut), 'cut')} />
        <Cut label="Repeater cut-off" value={cfg.repeaterCut} tip={TIP.repeaterCut} testId="cut-repeater" onChange={(v) => patch(normaliseCuts(Math.min(v, cfg.runnerCut), v), 'cut')} />
      </div>

      <div className="flex flex-col gap-6 px-3 py-4 sm:px-4 xl:flex-row">
        <div className="min-w-0 max-w-[1040px] flex-1">
          <h2 className="mb-2 text-[14px] font-semibold text-slate-900">Cumulative share of annual {cfg.metric}</h2>
          <ParetoChart pq={pq} cfg={cfg} valueLabel={value} />
        </div>
        <div className="shrink-0 xl:w-80">
          <h2 className="mb-2 text-[14px] font-semibold text-slate-900">Part classes</h2>
          <ul className="divide-y divide-slate-100 border-y border-slate-100">
            {pq.classes.map((c) => (
              <li key={c.cls} className="flex gap-3 py-2.5" data-testid={`class-${c.cls}`}>
                <span className="mt-1 h-3.5 w-3.5 shrink-0 rounded" style={{ background: PQ_COLOR[c.cls] }} aria-hidden />
                <div>
                  <div className="text-[13.5px] font-semibold text-slate-900">{PQ_LABEL[c.cls]}s: {plural(c.count, 'part')}</div>
                  <div className="text-[12.5px] text-slate-600">{fmtPct(c.skuPct)} of parts, {fmtPct(c.valuePct)} of {cfg.metric}</div>
                  <div className="text-[12.5px] text-slate-600">{ROUTE[c.cls]}</div>
                </div>
              </li>
            ))}
          </ul>
          <h2 className="mt-5 mb-2 text-[14px] font-semibold text-slate-900">Send to the matrix</h2>
          <div className="no-scrollbar overflow-x-auto"><Slicer label="Parts to cluster" value={cfg.filter} options={FILTERS} onChange={(filter) => patch({ filter })} testId="filter-slicer" /></div>
          <p className="mt-2 mb-3 text-[12.5px] text-slate-600" data-testid="included-count">{fmtNum(included.size)} of {plural(project.parts.length, 'part')} will be clustered.</p>
          <Button kind="primary" tip="Go to Step 2 with the parts selected above." onClick={() => setStep(2)}>Continue to the matrix</Button>
        </div>
      </div>

      <div className="overflow-x-auto px-3 pb-6 sm:px-4">
        <table className="w-full min-w-[560px] max-w-4xl text-left text-[12.5px]" data-testid="pq-table">
          <thead className="border-b border-slate-200 text-[11.5px] text-slate-500">
            <tr><th className="py-1.5 font-medium">Part</th><th className="font-medium">Class</th><th className="text-right font-medium">Annual {cfg.metric}</th><th className="text-right font-medium">Share</th><th className="text-right font-medium">Cumulative</th><th className="pl-4 font-medium">In matrix</th></tr>
          </thead>
          <tbody className="tnum">
            {pq.rows.map((r) => (
              <tr key={r.partId} className="border-b border-slate-100">
                <td className="py-0.5"><button type="button" className="touch-target py-1 text-left hover:underline" onClick={() => select({ kind: 'part', id: r.partId })} data-tip="Edit this part"><b className="font-semibold text-slate-900">{r.partId}</b> <span className="text-slate-600">{r.name}</span></button></td>
                <td><span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: PQ_COLOR[r.cls] }} aria-hidden />{PQ_LABEL[r.cls]}</span></td>
                <td className="text-right">{cfg.metric === 'revenue' ? fmtMoney(r.value, settings.currency) : fmtNum(r.value)}</td>
                <td className="text-right">{fmtPct(r.sharePct, 1)}</td>
                <td className="text-right">{fmtPct(r.cumPct, 1)}</td>
                <td className="pl-4">{included.has(r.partId) ? 'Yes' : 'No'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
