import { TIP } from '../../content/tips';
import { usePlanner } from '../../state/PlannerContext';
import { starterFor } from '../../engine/templates';
import { Button } from '../ui/Button';

export function EmptyMatrix({ onImport }: { onImport: () => void }) {
  const { project, replaceProject, commit, analysis } = usePlanner();
  const filtered = project.parts.length > 0 && analysis.parts.length === 0;
  return (
    <div className="max-w-lg p-5 sm:p-8" data-testid="empty-matrix">
      <h2 className="text-[16px] font-semibold text-slate-900">{filtered ? 'The P-Q filter leaves no parts' : 'The matrix is empty'}</h2>
      <p className="mt-1.5 text-[13.5px] leading-relaxed text-slate-600">
        {filtered ? 'No part falls in the classes you chose in Step 1. Include every part, or move the cut-offs.' : 'Paste your routings from a spreadsheet, load the starter dataset, or use “+ Part” and “+ Machine” above to build it by hand.'}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {filtered ? (
          <Button kind="primary" onClick={() => commit((p) => ({ ...p, pq: { ...p.pq, filter: 'all' } }))}>Include all parts</Button>
        ) : (
          <>
            <Button kind="primary" onClick={onImport}>Import CSV / table</Button>
            <Button onClick={() => replaceProject(starterFor(project.templateId))}>Load starter dataset</Button>
          </>
        )}
      </div>
    </div>
  );
}

export function NotClustered({ onRun }: { onRun: () => void }) {
  return (
    <div className="max-w-lg p-5 sm:p-8" data-testid="not-clustered">
      <h2 className="text-[16px] font-semibold text-slate-900">No cells yet</h2>
      <p className="mt-1.5 text-[13.5px] leading-relaxed text-slate-600">
        Rank Order Clustering sorts the rows and columns until the 1s gather along the diagonal, then draws a boundary around each part family and its machines.
      </p>
      <Button kind="accent" className="mt-4" onClick={onRun} tip={TIP.runRoc} data-testid="run-roc-empty">Run ROC clustering</Button>
    </div>
  );
}
