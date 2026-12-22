import { useState } from 'react';
import type { CellCount } from '../../engine/types';
import { MAX_CELLS, maxCellsFor } from '../../engine/cluster';
import { addMachine, addPart, toggleOp } from '../../engine/ops';
import { TIP } from '../../content/tips';
import { exportMatrixCsv } from '../../state/fileActions';
import { usePlanner } from '../../state/PlannerContext';
import type { ViewMode } from '../../state/usePlannerStore';
import { fmtPct } from '../../utils/formatters';
import { Button } from '../ui/Button';
import { Slicer } from '../ui/Slicer';
import { DeltaView } from './DeltaView';
import { Findings } from './Findings';
import { EmptyMatrix, NotClustered } from './EmptyStates';
import { KpiStrip } from './KpiStrip';
import { Legend } from './Legend';
import { MatrixGrid } from './MatrixGrid';

const VIEWS: { value: ViewMode; label: string; tip: string }[] = [
  { value: 'raw', label: 'Raw Matrix', tip: TIP.viewRaw },
  { value: 'clustered', label: 'Clustered Cells', tip: TIP.viewClustered },
  { value: 'delta', label: 'Before vs. After Delta', tip: TIP.viewDelta },
];

function CellCountPicker() {
  const { analysis, project, commit } = usePlanner();
  const max = maxCellsFor(analysis.parts.length, analysis.machines.length);
  const tried = new Map(analysis.run?.tried.map((t) => [t.cells, t.gammaPct]));
  const set = (v: string) => commit((p) => ({ ...p, cellCount: (v === 'auto' ? 'auto' : Number(v)) as CellCount }));
  return (
    <label className="flex shrink-0 items-center gap-1.5 text-[12px] font-medium text-slate-600" data-tip={TIP.cellCount}>
      Cells
      <select value={String(project.cellCount)} onChange={(e) => set(e.target.value)} data-testid="cell-count" className="touch-target h-8 rounded-md border border-slate-200 bg-white px-1.5 text-[12.5px] font-semibold text-slate-800">
        <option value="auto">Auto{analysis.run ? ` (${analysis.run.layout.cells})` : ''}</option>
        {Array.from({ length: Math.min(MAX_CELLS, max) }, (_, i) => i + 1).map((n) => (
          <option key={n} value={n}>{n}{project.cellCount === 'auto' && tried.has(n) ? ` · Γ ${fmtPct(tried.get(n) as number)}` : ''}</option>
        ))}
      </select>
    </label>
  );
}

/** Steps 2 & 3 of PFA: the incidence matrix and Rank Order Clustering. */
export function MatrixStep({ onImport }: { onImport: () => void }) {
  const store = usePlanner();
  const { analysis, project, view, setView, commit, select, selection, notify } = store;
  const [mode, setMode] = useState<'inspect' | 'edit'>('inspect');
  const { parts, machines, raw, clustered } = analysis;
  const run = () => {
    commit((p) => ({ ...p, clustered: true }));
    setView('clustered');
    notify('Rank Order Clustering finished.', 'good');
  };
  const add = (fn: typeof addPart, kind: 'part' | 'machine') => {
    const { project: next, id } = fn(project);
    commit(() => next);
    if (!clustered) setView('raw');
    select({ kind, id });
  };
  const empty = !parts.length || !machines.length;
  const shown = view === 'raw' ? raw : clustered;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="no-scrollbar flex shrink-0 items-center gap-2 overflow-x-auto border-b border-slate-100 px-2 py-1.5 sm:px-3" data-testid="matrix-toolbar">
        <Slicer label="Matrix view" value={view} options={VIEWS} onChange={setView} testId="view-slicer" />
        {project.clustered ? <CellCountPicker /> : <Button kind="accent" onClick={run} disabled={empty} tip={TIP.runRoc} data-testid="run-roc">Run ROC clustering</Button>}
        {view !== 'delta' && (
          <Slicer
            label="Click mode"
            value={mode}
            onChange={setMode}
            testId="mode-slicer"
            options={[{ value: 'inspect', label: 'Inspect', tip: TIP.modeInspect }, { value: 'edit', label: 'Edit 1s', tip: TIP.modeEdit }]}
          />
        )}
        <Button onClick={() => add(addPart, 'part')} tip={TIP.addPart}>+ Part</Button>
        <Button onClick={() => add(addMachine, 'machine')} tip={TIP.addMachine}>+ Machine</Button>
        <Button onClick={onImport} tip={TIP.importCsv} data-testid="btn-import">Import CSV</Button>
        <Button onClick={() => exportMatrixCsv(store)} disabled={empty} tip={TIP.exportCsv}>Export CSV</Button>
      </div>
      {!empty && <KpiStrip />}
      <div className="min-h-0 flex-1 overflow-auto" data-testid="workspace-scroll">
        {empty ? (
          <EmptyMatrix onImport={onImport} />
        ) : view !== 'raw' && !clustered ? (
          <NotClustered onRun={run} />
        ) : view === 'delta' ? (
          <DeltaView />
        ) : (
          shown && (
            <div className="flex w-max min-w-full items-start gap-12 p-3 sm:p-4">
              <div>
                <MatrixGrid testId="matrix" result={shown} parts={parts} machines={machines} editing={mode === 'edit'} onEdit={(a, b) => commit((p) => toggleOp(p, a, b))} />
                <div className="sticky left-3 mt-4 w-max max-w-[min(calc(100vw-1.5rem),36rem)] sm:left-4"><Legend raw={view === 'raw'} /></div>
              </div>
              {view === 'clustered' && !selection && <Findings />}
            </div>
          )
        )}
      </div>
    </div>
  );
}
