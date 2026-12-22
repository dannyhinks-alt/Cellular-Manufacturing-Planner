import type { ReactNode } from 'react';
import { usePlanner } from '../../state/PlannerContext';
import { MachineInspector } from './MachineInspector';
import { OpInspector } from './OpInspector';
import { PartInspector } from './PartInspector';
import { SettingsInspector } from './SettingsInspector';

/**
 * Detail panel. Renders NOTHING when nothing is selected, so the workspace keeps
 * 100% width. Side panel from 768px; bottom sheet (≤ 75vh) below that.
 */
export function Inspector() {
  const { selection, project } = usePlanner();
  if (!selection) return null;
  if (selection.kind === 'settings') return <Shell title="Shift & cost settings"><SettingsInspector /></Shell>;
  if (selection.kind === 'part') {
    const part = project.parts.find((p) => p.id === selection.id);
    return part ? <Shell title={`Part ${part.id}`}><PartInspector key={part.id} part={part} /></Shell> : null;
  }
  if (selection.kind === 'machine') {
    const machine = project.machines.find((m) => m.id === selection.id);
    return machine ? <Shell title={machine.name}><MachineInspector key={machine.id} machine={machine} /></Shell> : null;
  }
  const part = project.parts.find((p) => p.id === selection.partId);
  const machine = project.machines.find((m) => m.id === selection.machineId);
  return part && machine ? <Shell title={`${part.id} × ${machine.name}`}><OpInspector key={`${part.id}|${machine.id}`} part={part} machine={machine} /></Shell> : null;
}

function Shell({ title, children }: { title: string; children: ReactNode }) {
  const { select } = usePlanner();
  return (
    <aside
      data-testid="inspector"
      aria-label={title}
      className="fixed inset-x-0 bottom-0 z-40 max-h-[75vh] animate-rise overflow-y-auto rounded-t-2xl border-t border-slate-200 bg-white shadow-pop md:static md:max-h-none md:w-[340px] md:shrink-0 md:animate-none md:rounded-none md:border-t-0 md:border-l md:shadow-none"
    >
      <header className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-4 py-2 backdrop-blur">
        <h2 className="truncate text-[14px] font-semibold text-slate-900">{title}</h2>
        <button type="button" onClick={() => select(null)} aria-label="Close details" data-testid="inspector-close" className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-slate-200 text-[15px] text-slate-700 hover:bg-slate-100">✕</button>
      </header>
      {children}
    </aside>
  );
}
