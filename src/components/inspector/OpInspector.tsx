import type { Machine, Part } from '../../engine/types';
import { makePlacer, opOf } from '../../engine/matrix';
import { patchOp, toggleOp, reopen } from '../../engine/ops';
import { batchesPerYear } from '../../engine/travel';
import { usePlanner } from '../../state/PlannerContext';
import { fmtHours, plural } from '../../utils/formatters';
import { doneLabel, ResolveButtons } from '../exceptions/ExceptionCard';
import { Button } from '../ui/Button';
import { NumField, Section } from '../ui/Fields';

export function OpInspector({ part, machine }: { part: Part; machine: Machine }) {
  const { analysis, commit, select } = usePlanner();
  const op = opOf(part, machine.id);
  if (!op)
    return (
      <div className="px-4 py-4">
        <p className="mb-3 text-[13px] leading-relaxed text-slate-700">{part.name} does not visit the {machine.name}.</p>
        <Button kind="primary" onClick={() => commit((p) => toggleOp(p, part.id, machine.id))}>Add this step</Button>
      </div>
    );
  const layout = analysis.clustered?.layout;
  const inScope = layout?.rows.some((r) => r.partId === part.id);
  const place = layout && inScope ? makePlacer(layout).place(part.id, machine.id) : null;
  const group = analysis.exceptions.find((g) => g.machineId === machine.id && g.items.some((i) => i.partId === part.id));
  const decision = analysis.decisions.find((d) => d.resolutions.some((r) => r.machineId === machine.id && (r.kind === 'monument' || r.partId === part.id)));
  const hours = (part.annualVolume * op.runMin + batchesPerYear(part) * op.setupMin) / 60;
  const where = !place ? null : place.at === 'monument' ? 'Done on a shared monument.' : place.at === 'outsourced' ? 'Outsourced or designed out.' : group ? `Exception: the part lives in Cell ${group.partCell + 1}, this machine in Cell ${group.homeCell + 1}.` : `Done inside Cell ${place.cell + 1}.`;
  return (
    <>
      <p className="px-4 pt-3 text-[13px] text-slate-700">Step {part.ops.indexOf(op) + 1} of {plural(part.ops.length, 'step')} for {part.name}. Uses {fmtHours(hours)} a year. {where}</p>
      <div className="grid grid-cols-2 gap-3 px-4 py-3">
        <NumField label="Run time" suffix="min / unit" step={0.1} value={op.runMin} onChange={(runMin) => commit((p) => patchOp(p, part.id, machine.id, { runMin }), `${part.id}:${machine.id}:run`)} testId="op-run" />
        <NumField label="Changeover" suffix="min / batch" value={op.setupMin} onChange={(setupMin) => commit((p) => patchOp(p, part.id, machine.id, { setupMin }), `${part.id}:${machine.id}:co`)} testId="op-setup" />
      </div>
      {group && (
        <Section title="Resolve this exception">
          <p className="mb-2 text-[12.5px] text-slate-700">{group.reason}</p>
          <ResolveButtons group={{ ...group, items: group.items.filter((i) => i.partId === part.id) }} />
        </Section>
      )}
      {decision && (
        <Section title="Decision">
          <div className="flex items-center justify-between gap-2 text-[12.5px] text-slate-700">{doneLabel(decision.kind)}<Button onClick={() => commit((p) => reopen(p, decision.resolutions))} tip="Remove this decision. The exception comes back.">Reopen</Button></div>
        </Section>
      )}
      <div className="flex flex-wrap gap-2 px-4 pt-1 pb-5">
        <Button onClick={() => select({ kind: 'part', id: part.id })}>Open part</Button>
        <Button onClick={() => select({ kind: 'machine', id: machine.id })}>Open machine</Button>
        <Button className="text-red-700" onClick={() => commit((p) => toggleOp(p, part.id, machine.id))} tip="Clear this 1 from the matrix.">Remove step</Button>
      </div>
    </>
  );
}
