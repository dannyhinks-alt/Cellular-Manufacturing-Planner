import { useState } from 'react';
import { usePlanner } from '../../state/PlannerContext';
import { DecisionList } from '../exceptions/DecisionList';
import { DeltaTable } from './DeltaTable';
import { OutsidePanel } from './OutsidePanel';
import { RosterPanel } from './RosterPanel';

type DrawerId = 'delta' | 'roster' | 'decisions' | 'outside';
const DRAWERS: { id: DrawerId; label: string; tip: string }[] = [
  { id: 'delta', label: 'Before vs. After', tip: 'Every measure before and after clustering.' },
  { id: 'roster', label: 'Cell Roster', tip: 'Which parts and machines are in each cell.' },
  { id: 'decisions', label: 'Decisions', tip: 'Every exception decision, with a way to reopen it.' },
  { id: 'outside', label: 'Parts Outside Cells', tip: 'Parts held back by the P-Q filter.' },
];

/** Summaries stay COLLAPSED by default so the workspace keeps the screen. */
export function BottomBar() {
  const [open, setOpen] = useState<DrawerId | null>(null);
  const { analysis } = usePlanner();
  const count: Partial<Record<DrawerId, number>> = { decisions: analysis.decisions.length, outside: analysis.excluded.length };
  return (
    <footer className="shrink-0 border-t border-slate-200 bg-white" data-testid="bottombar">
      {open && (
        <div className="max-h-[42vh] overflow-auto border-b border-slate-100 px-3 py-3 sm:px-4" data-testid={`drawer-${open}`}>
          <div className={open === 'delta' || open === 'decisions' ? 'max-w-2xl' : ''}>
            {open === 'delta' && <DeltaTable />}
            {open === 'roster' && <RosterPanel />}
            {open === 'decisions' && <DecisionList />}
            {open === 'outside' && <OutsidePanel />}
          </div>
        </div>
      )}
      <nav className="no-scrollbar flex items-center gap-1.5 overflow-x-auto px-2 py-1.5" aria-label="Summary drawers">
        {DRAWERS.map((d) => (
          <button
            key={d.id}
            type="button"
            aria-pressed={open === d.id}
            aria-expanded={open === d.id}
            data-tip={d.tip}
            data-testid={`toggle-${d.id}`}
            onClick={() => setOpen(open === d.id ? null : d.id)}
            className={`touch-target h-8 shrink-0 rounded-md px-2.5 text-[12px] font-semibold whitespace-nowrap ${open === d.id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
          >
            {d.label}{count[d.id] ? ` (${count[d.id]})` : ''}
            <span aria-hidden className="ml-1 text-[10px] opacity-70">{open === d.id ? '▾' : '▴'}</span>
          </button>
        ))}
      </nav>
    </footer>
  );
}
