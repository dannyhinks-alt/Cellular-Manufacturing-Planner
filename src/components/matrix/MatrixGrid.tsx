import { useCallback, useMemo } from 'react';
import type { LayoutResult } from '../../engine/analyse';
import type { Column, Machine, Part } from '../../engine/types';
import { MONUMENT } from '../../engine/types';
import { makePlacer, markAt } from '../../engine/matrix';
import { groupColor, PQ_LABEL } from '../../utils/cellColors';
import { usePlanner } from '../../state/PlannerContext';
import { groupName } from './groupName';
import { MatrixCell } from './MatrixCell';

interface Props {
  result: LayoutResult;
  parts: Part[];
  machines: Machine[];
  editing?: boolean;
  onEdit?: (partId: string, machineId: string) => void;
  testId: string;
}

/** Consecutive columns that belong to the same cell. */
function spans(columns: Column[]): { cell: number; count: number; key: string }[] {
  const out: { cell: number; count: number; key: string }[] = [];
  for (const c of columns) {
    const last = out.at(-1);
    if (last && last.cell === c.cell) last.count += 1;
    else out.push({ cell: c.cell, count: 1, key: c.key });
  }
  return out;
}

export function MatrixGrid({ result, parts, machines, editing = false, onEdit, testId }: Props) {
  const { analysis, selection, select } = usePlanner();
  const { layout } = result;
  const { rows, columns } = layout;
  const placer = useMemo(() => makePlacer(layout), [layout]);
  const partById = useMemo(() => new Map(parts.map((p) => [p.id, p])), [parts]);
  const machineById = useMemo(() => new Map(machines.map((m) => [m.id, m])), [machines]);
  const label = (cell: number) => groupName(layout.kind, cell, parts);

  const headHeight = Math.min(180, 28 + 6.4 * Math.max(8, ...columns.map((c) => (machineById.get(c.machineId)?.name.length ?? 0) + (c.duplicate ? 7 : 0))));

  const pick = useCallback(
    (partId: string, machineId: string) => {
      if (editing && onEdit) onEdit(partId, machineId);
      else select({ kind: 'op', partId, machineId });
    },
    [editing, onEdit, select],
  );

  return (
    <table className="matrix" data-testid={testId}>
      <thead>
        <tr>
          <th className="sticky left-0 z-10 bg-white" />
          {spans(columns).map((s) => (
            <th key={s.key} colSpan={s.count} className="px-0.5 pb-1 text-center text-[11px] font-bold whitespace-nowrap" style={{ color: groupColor(layout.kind, s.cell) }}>
              {s.cell === MONUMENT ? <span title="Shared monuments">Shared</span> : label(s.cell)}
            </th>
          ))}
        </tr>
        <tr>
          <th scope="col" className="sticky left-0 z-10 bg-white px-2 pb-1.5 text-left align-bottom text-[11px] font-medium text-slate-500">Part</th>
          {columns.map((c) => {
            const m = machineById.get(c.machineId);
            const on = selection?.kind === 'machine' && selection.id === c.machineId;
            return (
              <th key={c.key} scope="col" className="p-0 align-bottom">
                <button
                  type="button"
                  onClick={() => select({ kind: 'machine', id: c.machineId })}
                  data-tip={`${m?.name ?? c.machineId}${c.duplicate ? ' (duplicate bought for this cell)' : ''}. Click to edit the machine.`}
                  className={`mx-auto flex w-9 items-center justify-start rounded text-[11.5px] font-medium hover:bg-slate-100 ${on ? 'bg-slate-200' : ''} text-slate-700`}
                  style={{ flexDirection: 'column-reverse', height: headHeight }}
                >
                  <span className="vertical mb-2 truncate" style={{ maxHeight: headHeight - 10 }}>{m?.name ?? c.machineId}{c.duplicate ? ' (dup.)' : ''}</span>
                </button>
              </th>
            );
          })}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => {
          const part = partById.get(r.partId);
          if (!part) return null;
          const top = rows[i - 1]?.cell !== r.cell;
          const bottom = rows[i + 1]?.cell !== r.cell;
          const color = groupColor(layout.kind, r.cell);
          const on = selection?.kind === 'part' && selection.id === part.id;
          return (
            <tr key={part.id}>
              <th scope="row" className="sticky left-0 z-10 bg-white p-0 text-left font-normal">
                <button
                  type="button"
                  onClick={() => select({ kind: 'part', id: part.id })}
                  data-tip={`${part.name}: ${PQ_LABEL[analysis.pq.classOf[part.id] ?? 'stranger']}. Click to edit volume, batch and routing.`}
                  className={`flex h-9 w-28 items-center gap-1.5 border-l-4 pr-2 pl-1.5 text-left hover:bg-slate-50 sm:w-48 ${on ? 'bg-slate-100' : ''}`}
                  style={{ borderColor: color }}
                >
                  <span className="shrink-0 text-[12px] font-semibold text-slate-900">{part.id}</span>
                  <span className="truncate text-[11.5px] text-slate-500">{part.name}</span>
                </button>
              </th>
              {columns.map((c, j) => (
                <MatrixCell
                  key={c.key}
                  partId={part.id}
                  partName={part.name}
                  machineId={c.machineId}
                  machineName={machineById.get(c.machineId)?.name ?? c.machineId}
                  mark={markAt(part, c, placer)}
                  color={color}
                  inside={c.cell === r.cell}
                  top={top}
                  bottom={bottom}
                  left={columns[j - 1]?.cell !== c.cell}
                  right={columns[j + 1]?.cell !== c.cell}
                  selected={selection?.kind === 'op' && selection.partId === part.id && selection.machineId === c.machineId}
                  editing={editing}
                  onPick={pick}
                />
              ))}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
