import { CITE } from './citations';
import type { KpiCardData } from './kpiTypes';

export const KPI_CAPACITY: KpiCardData[] = [
  {
    id: 'takt', group: 'Takt & capacity', title: 'Takt time',
    what: 'The pace the customer sets. If takt is 8 minutes, the cell must finish a good part every 8 minutes.',
    formula: 'Takt = available working seconds per day ÷ units needed per day',
    when: 'To pace and staff a cell, and to test whether any single machine is too slow.',
    traps: 'Takt is demand, not capability. Do not take breakdowns or changeovers out of available time here; they belong in machine load.',
    cites: [CITE.rother],
  },
  {
    id: 'load', group: 'Takt & capacity', title: 'Run + changeover load %',
    what: 'How much of a machine’s available year is taken by running parts and by changing over between them.',
    formula: 'Load = (Σ volume × run min + Σ batches × changeover min) ÷ 60 ÷ (days × shifts × net hours × uptime × machines) × 100',
    when: 'To check that a cell that looks right on the matrix can actually do the work.',
    traps: 'Do not plan to 100%. As load nears 100%, queues grow without limit. The default ceiling is 85%.',
    cites: [CITE.hopp],
  },
  {
    id: 'machines', group: 'Takt & capacity', title: 'Machines needed',
    what: 'The smallest whole number of machines that keeps load at or under your planning ceiling.',
    formula: 'Machines = round up [required hours ÷ (hours per machine × ceiling %)]',
    when: 'To size a new cell, or to show a cell is one machine short.',
    traps: 'Before buying, test a changeover reduction. SMED often frees the capacity of the machine you were about to order.',
    cites: [CITE.hopp, CITE.shingo],
  },
  {
    id: 'smed', group: 'Takt & capacity', title: 'SMED setup reduction',
    what: 'Single-Minute Exchange of Die: move changeover work outside machine stoppage and simplify what is left.',
    formula: 'New changeover = old × (1 − reduction %); batch size at the same changeover hours = old × (1 − reduction %)',
    when: 'When changeover is a visible slice of load, or large batches are driving WIP and lead time.',
    traps: 'Do not bank the freed hours as output nobody ordered. Spend them on more changeovers and smaller batches.',
    cites: [CITE.shingo],
  },
  {
    id: 'operators', group: 'Takt & capacity', title: 'Operators at takt',
    what: 'How many people the cell needs if each run minute is attended.',
    formula: 'Operators = work content per unit ÷ takt',
    when: 'For a first look at staffing and how well work will balance.',
    traps: 'Machine time is not always operator time. If machines run unattended, time the manual work and expect fewer people.',
    cites: [CITE.rother],
  },
  {
    id: 'vsm', group: 'Takt & capacity', title: 'Cell export to .vsm.json',
    what: 'Turns a formed cell into a value stream map. Current state shows batch-and-queue; future state shows one-piece flow with your SMED reduction.',
    formula: 'Per-unit times are averaged across the part family, weighted by demand',
    when: 'To carry on in Lean-VSM, or to add the cell as one box in Enterprise-VSM-Control.',
    traps: 'WIP is set to one average batch per queue because this app does not know your shop-floor count. Replace it before quoting lead time.',
    cites: [CITE.rother],
  },
];
