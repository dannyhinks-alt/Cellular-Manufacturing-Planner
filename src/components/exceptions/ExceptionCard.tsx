import type { ExceptionGroup } from '../../engine/exceptions';
import type { ResolutionKind } from '../../engine/types';
import { resolveGroup } from '../../engine/ops';
import { TIP } from '../../content/tips';
import { usePlanner } from '../../state/PlannerContext';
import { cellColor } from '../../utils/cellColors';
import { fmtMoney, fmtNum, fmtPct, fmtYears, plural } from '../../utils/formatters';
import { Button } from '../ui/Button';

export const OPTIONS: { kind: ResolutionKind; label: string; done: string; tip: string }[] = [
  { kind: 'duplicate', label: 'Duplicate Machine', done: 'Duplicate machine', tip: TIP.duplicate },
  { kind: 'monument', label: 'Shared Monument', done: 'Shared monument', tip: TIP.monument },
  { kind: 'outsource', label: 'Outsource / Redesign', done: 'Outsourced / redesigned', tip: TIP.outsource },
];
export const doneLabel = (k: ResolutionKind): string => OPTIONS.find((o) => o.kind === k)?.done ?? k;

export const CellTag = ({ cell }: { cell: number }) => (
  <span className="font-semibold whitespace-nowrap" style={{ color: cellColor(cell) }}>Cell {cell + 1}</span>
);

/** The three 1-click ways out. The recommended one is filled. */
export function ResolveButtons({ group, onDone }: { group: ExceptionGroup; onDone?: () => void }) {
  const { commit, notify } = usePlanner();
  return (
    <div className="flex flex-wrap gap-1.5">
      {OPTIONS.map((o) => (
        <Button
          key={o.kind}
          kind={o.kind === group.recommended ? 'accent' : 'plain'}
          tip={o.tip}
          data-testid={`resolve-${o.kind}`}
          onClick={() => {
            commit((p) => resolveGroup(p, group, o.kind));
            notify(`${group.machineName}: ${o.done.toLowerCase()}. Cells recalculated.`, 'good');
            onDone?.();
          }}
        >
          {o.label}
        </Button>
      ))}
    </div>
  );
}

/** One machine that parts of one cell have to leave for. */
export function ExceptionCard({ group }: { group: ExceptionGroup }) {
  const { project, commit, notify, select } = usePlanner();
  const cur = project.settings.currency;
  const many = group.items.length > 1;
  return (
    <li className="border-b border-slate-200 py-4 first:pt-0" data-testid="exception-card">
      <h3 className="text-[14px] font-semibold text-slate-900">{group.machineName}</h3>
      <p className="mt-0.5 text-[12.5px] text-slate-600">
        {plural(group.items.length, 'part')} from <CellTag cell={group.partCell} /> must visit <CellTag cell={group.homeCell} />
      </p>
      <dl className="tnum mt-2.5 grid grid-cols-3 gap-x-3 gap-y-2 text-[13px]">
        <div data-tip={TIP.trips}><dt className="text-[11.5px] text-slate-500">Travel saved</dt><dd className="font-semibold text-slate-900">{fmtMoney(group.travelSaved, cur)}/yr</dd><dd className="text-[11.5px] text-slate-500">{plural(Math.round(group.tripsSaved), 'trip')}</dd></div>
        <div data-tip="Cost of the extra machine or machines this cell would need."><dt className="text-[11.5px] text-slate-500">Duplicate CapEx</dt><dd className="font-semibold text-slate-900">{fmtMoney(group.capex, cur)}</dd><dd className="text-[11.5px] text-slate-500">{fmtNum(group.unitsToBuy)} × at {fmtPct(group.dupLoadPct)} load</dd></div>
        <div data-tip={TIP.payback}><dt className="text-[11.5px] text-slate-500">Payback</dt><dd className="font-semibold text-slate-900">{fmtYears(group.paybackYears)}</dd></div>
      </dl>
      <p className="mt-2.5 mb-2 text-[12.5px] leading-snug text-slate-700"><b className="font-semibold">Recommended:</b> {group.reason}</p>
      <ResolveButtons group={group} />
      {many && (
        <details className="mt-2">
          <summary className="touch-target inline-flex cursor-pointer items-center rounded py-1 text-[12.5px] font-medium text-slate-600 hover:text-slate-900" data-tip="Decide part by part instead of all at once."><span aria-hidden className="mr-1">▸</span>Decide part by part</summary>
          <ul className="mt-1 divide-y divide-slate-100">
            {group.items.map((i) => (
              <li key={i.key} className="flex flex-wrap items-center justify-between gap-1.5 py-1.5">
                <button type="button" data-tip="Open this routing step: run time, changeover and decision." className="touch-target text-left text-[12.5px] font-semibold text-slate-800 hover:underline" onClick={() => select({ kind: 'op', partId: i.partId, machineId: i.machineId })}>{i.partId}</button>
                <Button
                  tip={TIP.outsource}
                  onClick={() => {
                    commit((p) => resolveGroup(p, { machineId: group.machineId, items: [i] }, 'outsource'));
                    notify(`${i.partId}: ${group.machineName} step outsourced or redesigned.`, 'good');
                  }}
                >
                  Outsource / Redesign
                </Button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </li>
  );
}
