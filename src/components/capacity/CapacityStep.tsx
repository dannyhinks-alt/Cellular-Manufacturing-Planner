import { TIP } from '../../content/tips';
import { usePlanner } from '../../state/PlannerContext';
import { fmtHours, fmtPct, plural } from '../../utils/formatters';
import { NotClustered } from '../matrix/EmptyStates';
import { Button } from '../ui/Button';
import { CellPanel } from './CellPanel';
import { LoadLegend } from './LoadBar';

/** Step 5 of PFA — can each cell keep pace with demand? */
export function CapacityStep() {
  const { analysis, project, commit, select, setStep } = usePlanner();
  const s = project.settings;
  if (!analysis.clustered)
    return (
      <div className="min-h-0 flex-1 overflow-auto">
        <NotClustered onRun={() => commit((p) => ({ ...p, clustered: true }))} />
      </div>
    );
  const loads = analysis.capacity.flatMap((c) => c.machines);
  const freed = loads.reduce((t, m) => t + m.hoursFreed, 0);
  const avoided = loads.reduce((t, m) => t + m.base.machinesNeeded - m.smed.machinesNeeded, 0);
  const over = loads.filter((m) => m.smed.loadPct > s.targetLoadPct).length;
  const open = analysis.clustered.grouping.exceptions;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-1.5 border-b border-slate-100 px-3 py-2 sm:px-4">
        <label className="flex w-full items-center gap-2 text-[12.5px] text-slate-700 sm:w-auto" data-tip={TIP.smed}>
          <span className="font-medium whitespace-nowrap">SMED setup reduction</span>
          <input type="range" min={0} max={90} step={5} value={s.smedPct} data-testid="smed" onChange={(e) => commit((p) => ({ ...p, settings: { ...p.settings, smedPct: Number(e.target.value) } }), 'smed')} className="touch-target h-8 min-w-0 flex-1 accent-slate-900 sm:w-44" />
          <span className="tnum w-9 text-right font-semibold" data-testid="smed-value">{fmtPct(s.smedPct)}</span>
        </label>
        <Button onClick={() => select({ kind: 'settings' })} tip={TIP.settings} data-testid="btn-settings">Shift &amp; cost settings</Button>
        <p className="text-[12.5px] text-slate-700" data-testid="smed-impact">
          {s.smedPct > 0
            ? `Frees ${fmtHours(freed)} a year${avoided > 0 ? ` and avoids ${plural(avoided, 'machine')}` : ''}, or lets batches shrink ${fmtPct(s.smedPct)} for the same changeover hours.`
            : over > 0 ? `${plural(over, 'machine')} over the ${fmtPct(s.targetLoadPct)} ceiling. Try a SMED reduction.` : `Every machine is within the ${fmtPct(s.targetLoadPct)} ceiling.`}
        </p>
      </div>
      <div className="min-h-0 flex-1 overflow-auto px-3 py-4 sm:px-4" data-testid="workspace-scroll">
        {open > 0 && (
          <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg bg-amber-50 px-3 py-2 text-[12.5px] text-amber-900">
            <span>{plural(open, 'exception')} still open, so some load sits in another cell.</span>
            <Button tip="Go back to Step 3 and decide how each exception is handled." onClick={() => setStep(3)}>Resolve exceptions</Button>
          </div>
        )}
        <div className="mb-5"><LoadLegend /></div>
        <div className="flex flex-col gap-9 pb-6">{analysis.capacity.map((c) => <CellPanel key={c.cell} cell={c} />)}</div>
      </div>
    </div>
  );
}
