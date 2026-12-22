/**
 * Tabular import / export. Accepts text pasted from Excel (tabs) or a .csv file
 * (commas or semicolons), in either of two shapes:
 *
 *  Matrix — one row per part, one column per machine. A cell may be
 *    `1` / `x`          the part visits the machine
 *    `4.5/30`           run min per unit / changeover min per batch
 *    `2:4.5/30`         the same, as the 2nd step of the routing
 *  Routing list — one row per step: Part, Machine, [Seq], [Run], [Setup], [Volume]…
 */
import type { Machine, Op, Part, Project } from './types';
import { DEFAULT_RUN_MIN, DEFAULT_SETUP_MIN } from './ops';
import { nonNeg, num, round } from './math';

export interface ImportResult {
  parts: Part[];
  machines: Machine[];
  shape: 'matrix' | 'routing list';
  warnings: string[];
}

type Field = 'part' | 'name' | 'volume' | 'value' | 'batch' | 'bay' | 'machine' | 'seq' | 'run' | 'setup';
const HEADERS: Record<Field, RegExp> = {
  part: /^(part|sku|item|product|part ?(id|no|number|#)|sku ?(id|no)?)$/,
  name: /^(name|description|part ?name|desc)$/,
  volume: /^(annual ?)?(volume|qty|quantity|demand|units)( ?(\/|per) ?(yr|year))?$|^annual (volume|demand|qty)$/,
  value: /^(unit )?(value|price|revenue)( ?(\/|per) ?unit)?$|^unit (value|price|revenue)$/,
  batch: /^(batch|lot)( ?size| ?qty)?$/,
  bay: /^(bay|department|dept|current ?bay)$/,
  machine: /^(machine|process|work ?cent(re|er)|resource|machine ?(id|name))$/,
  seq: /^(seq|sequence|step|op|op ?(no|number|#))$/,
  run: /^(run|cycle|run ?min|cycle ?time|run ?time)( ?\(?min\)?)?( ?\/ ?unit)?$/,
  setup: /^(setup|set-up|changeover|c\/o|setup ?min)( ?time)?( ?\(?min\)?)?$/,
};

/** Split delimited text, honouring "quoted, cells". */
export function splitTable(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const head = clean.split('\n').find((l) => l.trim()) ?? '';
  const count = (d: string) => head.split(d).length;
  const delim = ['\t', ';', ','].reduce((a, b) => (count(b) > count(a) ? b : a), '\t');
  const rows: string[][] = [[]];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    if (quoted) {
      if (ch === '"' && clean[i + 1] === '"') (cell += '"'), (i += 1);
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell.trim() === '') (quoted = true), (cell = '');
    else if (ch === delim || ch === '\n') {
      rows[rows.length - 1].push(cell.trim());
      cell = '';
      if (ch === '\n') rows.push([]);
    } else cell += ch;
  }
  rows[rows.length - 1].push(cell.trim());
  return rows.filter((r) => r.some((c) => c !== ''));
}

const fieldOf = (h: string): Field | null => (Object.keys(HEADERS) as Field[]).find((f) => HEADERS[f].test(h.trim().toLowerCase().replace(/[_.]/g, ' '))) ?? null;
/** "12,400" and "£45.50" are numbers people really paste. */
const amount = (s: string | undefined, fallback: number): number => nonNeg((s ?? '').replace(/[£$€\s]/g, '').replace(/,(?=\d{3}\b)/g, ''), fallback);

/** One matrix cell → routing step; null = not visited, undefined = unreadable. */
export function parseCell(raw: string): { seq: number | null; run: number; setup: number } | null | undefined {
  const s = raw.trim().toLowerCase();
  if (s === '' || s === '0' || s === '-' || s === '.' || s === 'n' || s === 'no') return null;
  if (['1', 'x', 'y', 'yes', '✓', '•'].includes(s)) return { seq: null, run: DEFAULT_RUN_MIN, setup: DEFAULT_SETUP_MIN };
  const m = /^(?:(\d+)\s*:\s*)?(\d*\.?\d+)\s*\/\s*(\d*\.?\d+)$/.exec(s);
  return m ? { seq: m[1] ? Number(m[1]) : null, run: num(m[2]), setup: num(m[3]) } : undefined;
}

export function importTable(text: string, known: readonly Machine[] = []): ImportResult | { error: string } {
  const rows = splitTable(text);
  if (rows.length < 2) return { error: 'Paste a header row and at least one part.' };
  const fields = rows[0].map(fieldOf);
  const col = (f: Field) => fields.indexOf(f);
  const partCol = col('part') >= 0 ? col('part') : 0;
  const isList = col('machine') >= 0;
  const warnings: string[] = [];
  const parts = new Map<string, Part>();
  const machines = new Map<string, Machine>();
  const steps = new Map<string, { op: Op; seq: number }[]>();

  const machineFor = (label: string): string => {
    const hit = known.find((m) => m.name.toLowerCase() === label.toLowerCase() || m.id.toLowerCase() === label.toLowerCase());
    const id = hit?.id ?? label;
    if (!machines.has(id)) machines.set(id, hit ?? { id, name: label, qty: 1, capex: 50_000, uptimePct: 90, rftPct: 98, monumentCandidate: /heat|furnace|paint|plat(e|ing)|anodi|coat|autoclave/i.test(label) });
    return id;
  };
  const get = (r: string[], f: Field) => (col(f) >= 0 ? r[col(f)] : undefined);
  const partFor = (r: string[]): string | null => {
    const id = r[partCol];
    if (!id) return null;
    if (!parts.has(id)) {
      const bay = Math.round(amount(get(r, 'bay'), 0));
      parts.set(id, { id, name: get(r, 'name') || id, annualVolume: amount(get(r, 'volume'), 500), unitValue: amount(get(r, 'value'), 0), batchSize: Math.max(1, amount(get(r, 'batch'), 25)), ops: [], ...(bay ? { bay } : {}) });
    }
    return id;
  };
  const push = (id: string, op: Op, seq: number) => {
    const list = steps.get(id) ?? [];
    if (list.some((s) => s.op.machineId === op.machineId)) warnings.push(`${id} visits ${op.machineId} twice; the first visit was kept.`);
    else steps.set(id, [...list, { op, seq }]);
  };

  if (isList) {
    rows.slice(1).forEach((r, i) => {
      const id = partFor(r);
      const label = r[col('machine')];
      if (!id || !label) return;
      push(id, { machineId: machineFor(label), runMin: amount(get(r, 'run'), DEFAULT_RUN_MIN), setupMin: amount(get(r, 'setup'), DEFAULT_SETUP_MIN) }, amount(get(r, 'seq'), i));
    });
  } else {
    const machineCols = rows[0].map((h, j) => ({ h, j })).filter(({ h, j }) => h !== '' && j !== partCol && !fields[j]);
    if (!machineCols.length) return { error: 'No machine columns found. Put one machine per column after the part details.' };
    const ids = machineCols.map(({ h }) => machineFor(h));
    for (const r of rows.slice(1)) {
      const seen = r[partCol] ? parts.has(r[partCol]) : false;
      const id = partFor(r);
      if (!id) continue;
      if (seen) warnings.push(`${id} appears more than once; its rows were merged.`);
      machineCols.forEach(({ h, j }, k) => {
        const c = parseCell(r[j] ?? '');
        if (c === undefined) warnings.push(`${id} × ${h}: “${r[j]}” was not understood and was skipped.`);
        else if (c) push(id, { machineId: ids[k], runMin: c.run, setupMin: c.setup }, c.seq ?? k + 1);
      });
    }
  }
  for (const [id, list] of steps) (parts.get(id) as Part).ops = list.sort((a, b) => a.seq - b.seq).map((s) => s.op);
  if (!parts.size || !machines.size) return { error: 'No parts with machines were found in that text.' };
  return { parts: [...parts.values()], machines: [...machines.values()], shape: isList ? 'routing list' : 'matrix', warnings };
}

/** Matrix-shaped CSV that `importTable` reads back without loss of routings or times. */
export function exportCsv(p: Project): string {
  const q = (s: string | number) => (/[",;\n\t]/.test(String(s)) ? `"${String(s).replace(/"/g, '""')}"` : String(s));
  const head = ['Part', 'Name', 'Annual volume', 'Unit value', 'Batch size', 'Bay', ...p.machines.map((m) => m.name)];
  const body = p.parts.map((x) => [
    x.id, x.name, x.annualVolume, x.unitValue, x.batchSize, x.bay ?? '',
    ...p.machines.map((m) => {
      const i = x.ops.findIndex((o) => o.machineId === m.id);
      return i < 0 ? '' : `${i + 1}:${round(x.ops[i].runMin, 3)}/${round(x.ops[i].setupMin, 3)}`;
    }),
  ]);
  return [head, ...body].map((r) => r.map(q).join(',')).join('\n');
}
