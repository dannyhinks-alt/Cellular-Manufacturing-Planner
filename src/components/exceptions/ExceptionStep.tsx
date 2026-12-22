import { resolveAll } from '../../engine/autoResolve';
import { TIP } from '../../content/tips';
import { usePlanner } from '../../state/PlannerContext';
import { fmtMoney, plural } from '../../utils/formatters';
import { KpiStrip } from '../matrix/KpiStrip';
import { Legend } from '../matrix/Legend';
import { MatrixGrid } from '../matrix/MatrixGrid';
import { NotClustered } from '../matrix/EmptyStates';
import { Button } from '../ui/Button';
import { DecisionList } from './DecisionList';
import { ExceptionCard } from './ExceptionCard';

/** Step 4 of PFA — clear the off-diagonal 1s with the live matrix alongside. */
export function ExceptionStep() {
  const { analysis, project, commit, notify } = usePlanner();
  const { clustered, exceptions, parts, machines } = analysis;
  if (!clustered)
    return (
      <div className="min-h-0 flex-1 overflow-auto">
        <NotClustered onRun={() => commit((p) => ({ ...p, clustered: true }))} />
      </div>
    );
  const open = clustered.grouping.exceptions;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <KpiStrip />
      <div className="flex min-h-0 flex-1 flex-col overflow-auto lg:flex-row lg:overflow-hidden" data-testid="workspace-scroll">
        <section className="shrink-0 border-slate-200 p-3 sm:p-4 lg:w-[400px] lg:overflow-y-auto lg:border-r" aria-label="Exception resolver">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-semibold text-slate-900" data-testid="open-count">{open ? `${plural(open, 'exception')} to resolve` : '✓ No unresolved exceptions'}</h2>
            {exceptions.length > 0 && (
              <Button kind="primary" tip={TIP.resolveAll} data-testid="resolve-all" onClick={() => (commit(resolveAll), notify('Recommended decisions applied. Undo to reverse them.', 'good'))}>Apply all recommended</Button>
            )}
          </div>
          {exceptions.length > 0 && <ul>{exceptions.map((g) => <ExceptionCard key={g.key} group={g} />)}</ul>}
          <h2 className="mt-5 mb-1 text-[14px] font-semibold text-slate-900">Decisions made</h2>
          <DecisionList />
          {analysis.duplicatesBought > 0 && <p className="mt-2 text-[12.5px] text-slate-700">Duplicate CapEx: <b className="tnum font-semibold" data-testid="total-capex">{fmtMoney(analysis.capex, project.settings.currency)}</b> for {plural(analysis.duplicatesBought, 'machine')}.</p>}
        </section>
        <section className="min-w-0 p-3 sm:p-4 lg:flex-1 lg:overflow-auto" aria-label="Live matrix">
          <div className="overflow-x-auto lg:w-max lg:overflow-visible"><MatrixGrid testId="matrix" result={clustered} parts={parts} machines={machines} /></div>
          <div className="mt-4"><Legend /></div>
        </section>
      </div>
    </div>
  );
}
