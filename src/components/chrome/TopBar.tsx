import { TIP } from '../../content/tips';
import { usePlanner } from '../../state/PlannerContext';
import type { Step } from '../../state/usePlannerStore';
import { Button } from '../ui/Button';
import { Slicer, type SlicerOption } from '../ui/Slicer';
import { ClearMenu, FileMenu, TemplatesMenu } from './Menus';

interface Props {
  onGuide: () => void;
  onKpi: () => void;
  onImport: () => void;
  onConflict: () => void;
}

const STEPS: SlicerOption<Step>[] = [
  { value: 1, label: '1. P-Q Pareto', tip: TIP.step1 },
  { value: 2, label: '2. Matrix & ROC Clustering', tip: TIP.step2 },
  { value: 3, label: '3. Exception Resolver', tip: TIP.step3 },
  { value: 4, label: '4. Cell Takt & Capacity', tip: TIP.step4 },
];

function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="h-7 w-7 shrink-0" aria-hidden>
      <rect width="32" height="32" rx="7" fill="#0f172a" />
      <rect x="5" y="5" width="8" height="8" rx="1.5" fill="#5c9ff0" />
      <rect x="12" y="12" width="8" height="8" rx="1.5" fill="#f08a4b" />
      <rect x="19" y="19" width="8" height="8" rx="1.5" fill="#2fc4a2" />
    </svg>
  );
}

/** Two one-line rows that scroll sideways when narrow. Every menu panel is viewport-fixed, so nothing is clipped. */
export function TopBar({ onGuide, onKpi, onImport, onConflict }: Props) {
  const { project, step, setStep, undo, redo, canUndo, canRedo, fileName, commit } = usePlanner();
  return (
    <header className="shrink-0 border-b border-slate-200 bg-white" data-testid="topbar">
      <div className="no-scrollbar flex h-12 items-center gap-1.5 overflow-x-auto px-2 sm:px-3" data-testid="topbar-row">
        <Logo />
        <div className="mr-1 hidden min-w-0 leading-tight lg:block">
          <input
            aria-label="Study title"
            data-tip="Click to rename this study. The name is used for saved files."
            value={project.title}
            onChange={(e) => commit((p) => ({ ...p, title: e.target.value }), 'title')}
            className="w-64 truncate rounded bg-transparent text-[13px] font-semibold text-slate-900 hover:bg-slate-50"
          />
          <div className="w-64 truncate text-[11px] text-slate-500">{fileName ?? 'Not saved to a file yet'}</div>
        </div>
        <FileMenu onConflict={onConflict} onImport={onImport} />
        <TemplatesMenu />
        <ClearMenu />
        <Button onClick={undo} disabled={!canUndo} aria-label="Undo" tip={TIP.undo} className="min-w-8">↶</Button>
        <Button onClick={redo} disabled={!canRedo} aria-label="Redo" tip={TIP.redo} className="min-w-8">↷</Button>
        <div className="ml-auto flex shrink-0 items-center gap-1.5 pl-2">
          <Button kind="primary" onClick={onGuide} tip={TIP.guide} data-testid="btn-guide">? How It Works</Button>
          <Button onClick={onKpi} tip={TIP.kpi} data-testid="btn-kpi">KPI &amp; Algorithm Guide</Button>
        </div>
      </div>
      <nav className="no-scrollbar flex items-center overflow-x-auto border-t border-slate-100 px-2 py-1 sm:px-3" aria-label="Workflow steps">
        <Slicer label="Workflow step" value={step} options={STEPS} onChange={setStep} testId="step-slicer" dark />
      </nav>
    </header>
  );
}
