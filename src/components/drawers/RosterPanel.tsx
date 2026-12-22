import { MONUMENT } from '../../engine/types';
import { usePlanner } from '../../state/PlannerContext';
import { cellColor } from '../../utils/cellColors';
import { fmtPct, plural } from '../../utils/formatters';

/** Who is in which cell. */
export function RosterPanel() {
  const { analysis, project } = usePlanner();
  if (!analysis.clustered) return <p className="text-[12.5px] text-slate-600">Run Rank Order Clustering in Step 2 to form cells.</p>;
  const { layout, grouping } = analysis.clustered;
  const machine = (id: string) => project.machines.find((m) => m.id === id)?.name ?? id;
  const shared = layout.columns.filter((c) => c.cell === MONUMENT);
  return (
    <div className="flex flex-wrap gap-x-10 gap-y-4">
      {grouping.perCell.map((c) => (
        <div key={c.cell} className="w-64">
          <h3 className="text-[13px] font-semibold" style={{ color: cellColor(c.cell) }}>Cell {c.cell + 1}</h3>
          <p className="text-[12px] text-slate-500">{fmtPct(c.densityPct)} of its boxes hold a 1, {plural(c.voids, 'void')}</p>
          <p className="mt-1 text-[12.5px] text-slate-700"><b className="font-semibold">Machines:</b> {layout.columns.filter((x) => x.cell === c.cell).map((x) => machine(x.machineId) + (x.duplicate ? ' (duplicate)' : '')).join(', ')}</p>
          <p className="mt-1 text-[12.5px] text-slate-700"><b className="font-semibold">Parts:</b> {layout.rows.filter((r) => r.cell === c.cell).map((r) => r.partId).join(', ')}</p>
        </div>
      ))}
      {shared.length > 0 && (
        <div className="w-64">
          <h3 className="text-[13px] font-semibold" style={{ color: cellColor(MONUMENT) }}>Shared monuments</h3>
          <p className="mt-1 text-[12.5px] text-slate-700">{shared.map((x) => machine(x.machineId)).join(', ')}</p>
        </div>
      )}
    </div>
  );
}
