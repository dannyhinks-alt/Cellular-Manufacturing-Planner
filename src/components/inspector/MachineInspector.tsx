import type { Machine } from '../../engine/types';
import { decide, patchMachine, removeMachine, reopen } from '../../engine/ops';
import { TIP } from '../../content/tips';
import { usePlanner } from '../../state/PlannerContext';
import { fmtNum, fmtPct } from '../../utils/formatters';
import { ResolveButtons } from '../exceptions/ExceptionCard';
import { Button } from '../ui/Button';
import { NumField, Section, Stat, TextField } from '../ui/Fields';

export function MachineInspector({ machine }: { machine: Machine }) {
  const { analysis, project, commit, select } = usePlanner();
  const set = (patch: Partial<Omit<Machine, 'id'>>, tag: string) => commit((p) => patchMachine(p, machine.id, patch), `${machine.id}:${tag}`);
  const load = analysis.capacity.flatMap((c) => c.machines).find((m) => m.machine.id === machine.id && !m.column.duplicate);
  const groups = analysis.exceptions.filter((g) => g.machineId === machine.id);
  const shared = project.resolutions.find((r) => r.kind === 'monument' && r.machineId === machine.id);
  return (
    <>
      <div className="grid grid-cols-3 gap-2 px-4 pt-3 pb-1">
        <Stat label="Parts" value={fmtNum(project.parts.filter((p) => p.ops.some((o) => o.machineId === machine.id)).length)} />
        <Stat label="Load" value={load ? fmtPct(load.smed.loadPct) : '—'} tip={TIP.load} />
        <Stat label="Needed" value={load ? fmtNum(load.smed.machinesNeeded) : '—'} tip={TIP.needed} />
      </div>
      <div className="grid grid-cols-2 gap-3 px-4 py-3">
        <div className="col-span-2"><TextField label="Name" value={machine.name} onChange={(name) => set({ name }, 'name')} /></div>
        <NumField label="Installed" value={machine.qty} min={1} onChange={(q) => set({ qty: Math.max(1, Math.round(q)) }, 'qty')} tip="How many of these you have." />
        <NumField label="CapEx for one more" suffix={project.settings.currency} value={machine.capex} step={1000} onChange={(capex) => set({ capex }, 'capex')} tip="Used to price a duplicate machine." testId="machine-capex" />
        <NumField label="Uptime" suffix="%" value={machine.uptimePct} min={1} onChange={(v) => set({ uptimePct: Math.min(100, v) }, 'up')} tip="Share of available time the machine can run." />
        <NumField label="Right first time" suffix="%" value={machine.rftPct} min={1} onChange={(v) => set({ rftPct: Math.min(100, v) }, 'rft')} tip="Carried into the .vsm.json export." />
        <NumField label="Bay today" value={machine.bay ?? 0} onChange={(b) => set({ bay: Math.round(b) || undefined }, 'bay')} tip="The department this machine stands in now. 0 means none." />
        <label className="flex items-end gap-2 pb-1.5 text-[12.5px] text-slate-700" data-tip="Tick for furnaces, paint lines and other processes that cannot sensibly be split. The resolver will then recommend sharing it.">
          <input type="checkbox" className="h-5 w-5 accent-slate-900" checked={machine.monumentCandidate} onChange={(e) => set({ monumentCandidate: e.target.checked }, 'mon')} />
          Cannot be split
        </label>
      </div>
      {project.clustered && (
        <Section title="Exceptions on this machine">
          {shared ? (
            <div className="flex items-center justify-between gap-2 text-[12.5px] text-slate-700">Shared monument, outside every cell.<Button onClick={() => commit((p) => reopen(p, [shared]))}>Return to cells</Button></div>
          ) : groups.length ? (
            groups.map((g) => (
              <div key={g.key} className="mb-3">
                <p className="mb-1.5 text-[12.5px] text-slate-700">{g.items.map((i) => i.partId).join(', ')} from Cell {g.partCell + 1}. {g.reason}</p>
                <ResolveButtons group={g} />
              </div>
            ))
          ) : (
            <div className="flex items-center justify-between gap-2 text-[12.5px] text-slate-700">None open.<Button tip={TIP.monument} onClick={() => commit((p) => decide(p, { kind: 'monument', machineId: machine.id }))}>Make shared</Button></div>
          )}
        </Section>
      )}
      <div className="px-4 pt-2 pb-5"><Button className="text-red-700" onClick={() => (commit((p) => removeMachine(p, machine.id)), select(null))} tip="Remove this machine and its routing steps. You can undo it.">Delete machine</Button></div>
    </>
  );
}
