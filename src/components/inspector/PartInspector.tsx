import type { Part } from '../../engine/types';
import { moveOp, patchPart, removePart, toggleOp } from '../../engine/ops';
import { batchesPerYear } from '../../engine/travel';
import { hasOp } from '../../engine/matrix';
import { usePlanner } from '../../state/PlannerContext';
import { PQ_LABEL } from '../../utils/cellColors';
import { fmtNum } from '../../utils/formatters';
import { Button } from '../ui/Button';
import { NumField, Section, Stat, TextField } from '../ui/Fields';

export function PartInspector({ part }: { part: Part }) {
  const { analysis, project, commit, select } = usePlanner();
  const set = (patch: Partial<Omit<Part, 'id' | 'ops'>>, tag: string) => commit((p) => patchPart(p, part.id, patch), `${part.id}:${tag}`);
  const cell = analysis.clustered?.layout.rows.find((r) => r.partId === part.id)?.cell;
  const name = (id: string) => project.machines.find((m) => m.id === id)?.name ?? id;
  const free = project.machines.filter((m) => !hasOp(part, m.id));
  return (
    <>
      <div className="grid grid-cols-3 gap-2 px-4 pt-3 pb-1">
        <Stat label="Class" value={PQ_LABEL[analysis.pq.classOf[part.id] ?? 'stranger']} />
        <Stat label="Cell" value={cell === undefined ? 'None' : `Cell ${cell + 1}`} />
        <Stat label="Batches / year" value={fmtNum(batchesPerYear(part), 1)} />
      </div>
      <div className="grid grid-cols-2 gap-3 px-4 py-3">
        <div className="col-span-2"><TextField label="Name" value={part.name} onChange={(name) => set({ name }, 'name')} /></div>
        <NumField label="Annual volume" value={part.annualVolume} onChange={(annualVolume) => set({ annualVolume }, 'vol')} tip="Units per year." testId="part-volume" />
        <NumField label="Batch size" value={part.batchSize} min={1} onChange={(batchSize) => set({ batchSize }, 'batch')} tip="Units made between changeovers, and moved together." />
        <NumField label="Unit value" suffix={project.settings.currency} value={part.unitValue} onChange={(unitValue) => set({ unitValue }, 'value')} tip="Revenue per unit. Used when ranking by revenue." />
        <NumField label="Bay today" value={part.bay ?? 0} onChange={(b) => set({ bay: Math.round(b) || undefined }, 'bay')} tip="The department that makes this part now. 0 means none. The raw view uses bays only when every part and machine has one." />
      </div>
      <Section title="Routing">
        {part.ops.length === 0 && <p className="text-[12.5px] text-slate-600">No steps yet. Add the first machine below.</p>}
        <ol className="divide-y divide-slate-100">
          {part.ops.map((o, i) => (
            <li key={o.machineId} className="flex items-center gap-1 py-1">
              <button type="button" onClick={() => select({ kind: 'op', partId: part.id, machineId: o.machineId })} data-tip="Edit run time and changeover" className="touch-target min-w-0 flex-1 py-1 text-left text-[12.5px] hover:underline">
                <span className="tnum mr-1.5 text-slate-500">{i + 1}</span><span className="font-semibold text-slate-900">{name(o.machineId)}</span>
                <span className="tnum block pl-4 text-[11.5px] text-slate-500">{fmtNum(o.runMin, 2)} min run, {fmtNum(o.setupMin, 1)} min C/O</span>
              </button>
              <Button aria-label={`Move ${name(o.machineId)} earlier`} tip="Earlier in the routing" disabled={i === 0} onClick={() => commit((p) => moveOp(p, part.id, o.machineId, -1))}>↑</Button>
              <Button aria-label={`Move ${name(o.machineId)} later`} tip="Later in the routing" disabled={i === part.ops.length - 1} onClick={() => commit((p) => moveOp(p, part.id, o.machineId, 1))}>↓</Button>
              <Button aria-label={`Remove ${name(o.machineId)}`} tip="Remove this step" onClick={() => commit((p) => toggleOp(p, part.id, o.machineId))}>✕</Button>
            </li>
          ))}
        </ol>
        {free.length > 0 && (
          <select aria-label="Add a routing step" value="" onChange={(e) => e.target.value && commit((p) => toggleOp(p, part.id, e.target.value))} className="touch-target mt-2 h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-[12.5px]">
            <option value="">+ Add a step…</option>
            {free.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        )}
      </Section>
      <div className="px-4 pt-1 pb-5"><Button className="text-red-700" onClick={() => (commit((p) => removePart(p, part.id)), select(null))} tip="Remove this part. You can undo it.">Delete part</Button></div>
    </>
  );
}
