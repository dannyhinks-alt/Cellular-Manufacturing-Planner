/**
 * 1-click export of a formed cell to Lean-VSM's `.vsm.json`.
 *
 * Current = the cell's parts on the same machines run batch-and-queue (push,
 * today's changeovers). Future = one-piece flow inside the cell with the SMED
 * reduction applied. Per-unit times are demand-weighted across the family, so
 * a step's C/O-per-unit + run time reproduces this planner's machine load.
 */
import type { Analysis } from './analyse';
import type { CellCapacity, MachineLoad } from './capacity';
import type { Part, Project } from './types';
import { MONUMENT } from './types';
import type { VsmBuffer, VsmMap, VsmProject, VsmStep } from './vsmTypes';
import { batchesPerYear } from './travel';
import { makePlacer, opOf } from './matrix';
import { slug } from './persistence';
import { clamp, nonNeg, round, safeDiv, sum } from './math';

interface StepSource {
  load: MachineLoad;
  users: Part[];
  /** Average routing position, 0 (first) – 1 (last). */
  position: number;
}

const buffer = (kind: VsmBuffer['kind'], wip: number, label: string): VsmBuffer => ({
  kind,
  wip: Math.max(0, Math.round(nonNeg(wip))),
  maxCap: kind === 'push' || kind === 'flow' ? 0 : Math.max(1, Math.ceil(nonNeg(wip))),
  label,
  signalSource: kind === 'push' ? 'push' : 'pull',
});

/** Machines the family visits — its own cell plus shared monuments and foreign cells — in routing order. */
function sourcesFor(a: Analysis, family: Part[]): StepSource[] {
  if (!a.clustered) return [];
  const placer = makePlacer(a.clustered.layout);
  const loads = a.capacity.flatMap((c) => c.machines);
  return loads
    .map((load) => {
      const users = family.filter((p) => {
        const at = opOf(p, load.machine.id) && placer.place(p.id, load.machine.id);
        return !!at && at.at !== 'outsourced' && at.columnKey === load.column.key;
      });
      const position = safeDiv(sum(users.map((p) => safeDiv(p.ops.findIndex((o) => o.machineId === load.machine.id), Math.max(1, p.ops.length - 1)))), users.length);
      return { load, users, position };
    })
    .filter((s) => s.users.length > 0)
    .sort((x, y) => x.position - y.position);
}

function buildMap(p: Project, cell: CellCapacity, family: Part[], sources: StepSource[], state: 'current' | 'future', cellName: string): VsmMap {
  const s = p.settings;
  const future = state === 'future';
  const keep = future ? 1 - clamp(s.smedPct, 0, 100) / 100 : 1;
  const volume = cell.annualDemand;
  const batches = sum(family.map(batchesPerYear));
  const batch = Math.max(1, safeDiv(volume, batches, 1));
  const steps: VsmStep[] = sources.map(({ load, users }, i) => {
    const own = load.column.cell === cell.cell;
    const run = safeDiv(sum(users.map((x) => nonNeg(x.annualVolume) * nonNeg(opOf(x, load.machine.id)?.runMin))), volume);
    const setup = safeDiv(sum(users.map((x) => batchesPerYear(x) * nonNeg(opOf(x, load.machine.id)?.setupMin))), batches);
    const place = own ? cellName : load.column.cell === MONUMENT ? 'Shared monument' : `Cell ${load.column.cell + 1}`;
    const flows = future && own && i > 0 && sources[i - 1].load.column.cell === cell.cell;
    const inbound = i === 0 ? buffer(future ? 'supermarket' : 'push', batch, 'Raw material') : flows ? buffer('flow', 0, 'One-piece flow') : future ? buffer('fifo', batch, `FIFO to ${load.machine.name}`) : buffer('push', batch, 'Batch queue');
    return {
      id: `step_${i + 1}`,
      name: load.column.duplicate ? `${load.machine.name} (duplicate)` : load.machine.name,
      owner: place,
      kind: 'shopfloor',
      vaTime: { value: round(run, 4), unit: 'min' },
      nvaTime: { value: 0, unit: 'min' },
      ftes: load.installed,
      pctCA: load.machine.rftPct,
      changeover: { value: round(setup * keep, 4), unit: 'min' },
      uptime: load.machine.uptimePct,
      batchSize: round(batch, 4),
      cadence: { value: 0, unit: 'days' },
      system: '',
      variants: Math.max(1, users.length),
      notes: `Family average over ${users.length} of ${family.length} parts: ${users.map((x) => x.id).join(', ')}.`,
      inbound,
    };
  });
  return {
    title: `${p.title} — ${cellName}`,
    mode: 'manufacturing',
    customer: { name: 'Next process / customer', dailyDemand: round(cell.dailyDemand, 4), shifts: nonNeg(s.shifts), hoursPerShift: nonNeg(s.hoursPerShift), breakMinutes: nonNeg(s.breakMinutes), notes: `Part family: ${family.map((x) => `${x.id} ${x.name}`).join('; ')}` },
    supplier: { name: 'Raw material supplier', notes: 'WIP figures are one average batch per queue. Replace them with a shop-floor count.' },
    control: { name: 'Production Control', system: 'ERP' },
    steps,
    finishedGoods: buffer(future ? 'supermarket' : 'push', batch, 'Finished parts'),
    infoFlows: [
      { id: 'info_orders', targetId: 'customer', kind: 'electronic', label: 'Daily orders', fromControl: false },
      { id: 'info_mrp', targetId: 'supplier', kind: 'electronic', label: 'Weekly MRP', fromControl: true },
      ...(steps.length ? [{ id: 'info_schedule', targetId: steps[0].id, kind: 'manual' as const, label: future ? 'Cell schedule' : 'Daily schedule', fromControl: true }] : []),
    ],
    reworkLoops: [],
    supplierShipment: { label: '1× Weekly', icon: 'truck' },
    customerShipment: { label: '1× Daily', icon: 'truck' },
    kaizens: smedBurst(future ? 0 : s.smedPct, steps),
  };
}

function smedBurst(smedPct: number, steps: VsmStep[]): VsmMap['kaizens'] {
  const worst = steps.reduce<VsmStep | null>((a, b) => (!a || b.changeover.value > a.changeover.value ? b : a), null);
  if (!worst || smedPct <= 0 || worst.changeover.value <= 0) return [];
  return [{ id: 'kz_smed', targetId: worst.id, title: `SMED −${Math.round(smedPct)}%`, description: `Cut the ${worst.name} changeover by ${Math.round(smedPct)}% as planned in the cell design.` }];
}

export const cellLabel = (cell: number): string => (cell === MONUMENT ? 'Shared monuments' : `Cell ${cell + 1}`);

/** Build the Lean-VSM project for one formed cell; null when that cell does not exist. */
export function exportCellVsm(p: Project, a: Analysis, cellIndex: number): VsmProject | null {
  const cell = a.capacity.find((c) => c.cell === cellIndex && c.cell !== MONUMENT);
  if (!cell || !cell.partIds.length) return null;
  const family = a.parts.filter((x) => cell.partIds.includes(x.id));
  const sources = sourcesFor(a, family);
  const name = cellLabel(cellIndex);
  return { version: 1, current: buildMap(p, cell, family, sources, 'current', name), future: buildMap(p, cell, family, sources, 'future', name), baselineLocked: true };
}

export const vsmFileName = (p: Project, cellIndex: number): string => `${slug(p.title, 'cell-study')}-cell-${cellIndex + 1}.vsm.json`;
