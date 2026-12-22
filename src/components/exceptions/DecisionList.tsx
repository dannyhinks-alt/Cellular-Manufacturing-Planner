import { reopen } from '../../engine/ops';
import { usePlanner } from '../../state/PlannerContext';
import { Button } from '../ui/Button';
import { doneLabel } from './ExceptionCard';

/** Every decision in force, each with its own way back. */
export function DecisionList() {
  const { analysis, commit } = usePlanner();
  if (!analysis.decisions.length) return <p className="text-[12.5px] text-slate-600">No decisions yet.</p>;
  return (
    <ul className="divide-y divide-slate-100" data-testid="decision-list">
      {analysis.decisions.map((d) => (
        <li key={d.key} className="flex items-center justify-between gap-3 py-1.5">
          <div className="min-w-0 text-[12.5px]">
            <div className="font-semibold text-slate-900">{d.machineName}</div>
            <div className="text-slate-600">
              {d.status === 'spare' ? 'Duplicate not needed now: the part shares a cell with this machine' : `${doneLabel(d.kind)}${d.cell === null ? '' : ` in Cell ${d.cell + 1}`}`}
              {d.partIds.length > 0 && ` for ${d.partIds.join(', ')}`}
            </div>
          </div>
          <Button aria-label={`Reopen ${d.machineName}`} tip="Withdraw this decision, so the exception comes back." data-testid="reopen" onClick={() => commit((p) => reopen(p, d.resolutions))}>Reopen</Button>
        </li>
      ))}
    </ul>
  );
}
