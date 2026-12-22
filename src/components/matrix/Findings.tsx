import { usePlanner } from '../../state/PlannerContext';
import { fmtPct, plural } from '../../utils/formatters';
import { Button } from '../ui/Button';
import { RosterPanel } from '../drawers/RosterPanel';

/** Wide screens only: what clustering found, why this many cells, and what to do next. */
export function Findings() {
  const { analysis, project, setStep } = usePlanner();
  const { run, clustered } = analysis;
  if (!run || !clustered) return null;
  const open = clustered.grouping.exceptions;
  return (
    <aside className="hidden w-80 shrink-0 xl:block 2xl:w-[620px]" data-testid="findings" aria-label="What clustering found">
      <h2 className="text-[15px] font-semibold text-slate-900">{plural(clustered.layout.cells, 'cell')} found</h2>
      <p className="mt-1 mb-4 max-w-[60ch] text-[13px] leading-relaxed text-slate-700">
        ROC settled after {plural(run.rocIterations, 'pass', 'passes')}.
        {project.cellCount === 'auto' && run.tried.length > 1 && (
          <> Γ for each number of cells tried: {run.tried.map((t) => `${t.cells} → ${fmtPct(t.gammaPct)}`).join(', ')}. These are scored before duplicate machines are added.</>
        )}
      </p>
      <RosterPanel />
      <Button className="mt-5" tip={open ? 'Go to Step 3 and decide how each exception is handled.' : 'Go to Step 4 to size each cell against its takt time.'} kind={open ? 'accent' : 'primary'} onClick={() => setStep(open ? 3 : 4)}>{open ? `Resolve ${plural(open, 'exception')}` : 'Check takt and capacity'}</Button>
    </aside>
  );
}
