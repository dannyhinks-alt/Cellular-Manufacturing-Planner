import type { CellCapacity, MachineLoad } from '../../engine/capacity';
import { MONUMENT } from '../../engine/types';
import { cellLabel } from '../../engine/vsmExport';
import { TIP } from '../../content/tips';
import { exportCell } from '../../state/fileActions';
import { usePlanner } from '../../state/PlannerContext';
import { cellColor } from '../../utils/cellColors';
import { fmtHours, fmtNum, fmtPct, fmtSeconds, plural } from '../../utils/formatters';
import { Button } from '../ui/Button';
import { LoadBar } from './LoadBar';

function Fact({ label, value, tip, testId }: { label: string; value: string; tip: string; testId?: string }) {
  return (
    <div data-tip={tip} tabIndex={0}>
      <dt className="text-[11.5px] text-slate-500">{label}</dt>
      <dd className="tnum text-[17px] leading-tight font-semibold text-slate-900" data-testid={testId}>{value}</dd>
    </div>
  );
}

function verdict(m: MachineLoad, target: number): { text: string; cls: string } {
  if (!m.partIds.length) return { text: 'Not used', cls: 'text-slate-500' };
  if (m.smed.loadPct > 100) return { text: '✕ Overloaded', cls: 'text-red-700' };
  if (m.smed.loadPct > target) return { text: '▲ Over ceiling', cls: 'text-amber-800' };
  return { text: '✓ OK', cls: 'text-emerald-700' };
}

function MachineRow({ m, target, smedOn }: { m: MachineLoad; target: number; smedOn: boolean }) {
  const { select } = usePlanner();
  const v = verdict(m, target);
  const saved = m.base.machinesNeeded - m.smed.machinesNeeded;
  return (
    <tr className="border-b border-slate-100">
      <th scope="row" className="py-1 pr-3 text-left font-normal">
        <button type="button" onClick={() => select({ kind: 'machine', id: m.machine.id })} data-tip="Edit this machine" className="touch-target py-1 text-left font-semibold text-slate-900 hover:underline">
          {m.machine.name}{m.column.duplicate && <span className="font-normal text-slate-500"> (duplicate)</span>}
        </button>
      </th>
      <td className="pr-3 text-right font-semibold whitespace-nowrap text-slate-900">{fmtPct(m.smed.loadPct)}{smedOn && <span className="font-normal text-slate-500"> was {fmtPct(m.base.loadPct)}</span>}</td>
      <td className="pr-6"><LoadBar load={m.smed} target={target} /></td>
      <td className="pr-3 text-right whitespace-nowrap">{fmtNum(m.smed.machinesNeeded)} of {fmtNum(m.installed)}{saved > 0 && <span className="text-emerald-700"> (−{saved})</span>}</td>
      {smedOn && <td className="pr-3 text-right whitespace-nowrap">{fmtHours(m.hoursFreed)}</td>}
      <td className={`font-semibold whitespace-nowrap ${v.cls}`}>{v.text}</td>
    </tr>
  );
}

/** One formed cell (or the shared monuments) with its pace and machine load. */
export function CellPanel({ cell }: { cell: CellCapacity }) {
  const store = usePlanner();
  const s = store.project.settings;
  const shared = cell.cell === MONUMENT;
  const smedOn = s.smedPct > 0;
  return (
    <section className="border-t-4 pt-3" style={{ borderColor: cellColor(cell.cell) }} data-testid={shared ? 'cap-shared' : `cap-cell-${cell.cell + 1}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-[16px] font-semibold text-slate-900">{cellLabel(cell.cell)}</h2>
          <p className="max-w-[70ch] text-[12.5px] text-slate-600">{plural(cell.partIds.length, 'part')}: {cell.partIds.join(', ') || 'none'}</p>
        </div>
        {!shared && <Button kind="primary" onClick={() => exportCell(store, cell.cell)} disabled={!cell.partIds.length} tip={TIP.exportVsm} data-testid={`export-vsm-${cell.cell + 1}`}>Export .vsm.json</Button>}
      </div>
      <dl className="mt-3 mb-2 flex flex-wrap gap-x-8 gap-y-3">
        <Fact label="Takt time" value={fmtSeconds(cell.taktSec)} tip={TIP.takt} testId="takt" />
        <Fact label="Demand per day" value={fmtNum(cell.dailyDemand, 1)} tip="Annual volume of the family ÷ working days." />
        <Fact label="Work content per unit" value={fmtSeconds(cell.workContentSec)} tip="Run time through these machines for an average unit, weighted by demand." />
        <Fact label="Operators at takt" value={fmtNum(cell.operators, 1)} tip={TIP.operators} />
        {cell.peak && <Fact label="Busiest machine" value={`${cell.peak.machine.name} ${fmtPct(cell.peak.smed.loadPct)}`} tip="The machine that will limit this cell first." />}
      </dl>
      <div className="overflow-x-auto">
        <table className="tnum w-full min-w-[620px] max-w-5xl table-fixed text-left text-[12.5px] text-slate-700">
          <thead className="border-b border-slate-200 text-[11.5px] text-slate-500">
            <tr>
              <th className="w-[170px] py-1.5 font-medium sm:w-[30%]">Machine</th>
              <th className={`pr-3 text-right font-medium ${smedOn ? 'w-[120px]' : 'w-[60px]'}`}>Load</th>
              <th className="font-medium" data-tip={TIP.load}>Run + C/O load</th>
              <th className="w-[100px] pr-3 text-right font-medium" data-tip={TIP.needed}>Needed</th>
              {smedOn && <th className="w-[100px] pr-3 text-right font-medium" data-tip="Changeover hours per year removed by the SMED reduction.">Freed / year</th>}
              <th className="w-[110px] font-medium">Status</th>
            </tr>
          </thead>
          <tbody>{cell.machines.map((m) => <MachineRow key={m.column.key} m={m} target={s.targetLoadPct} smedOn={smedOn} />)}</tbody>
        </table>
      </div>
    </section>
  );
}
