import { useMemo, useState } from 'react';
import { importTable } from '../../engine/csv';
import { parseProjectText } from '../../engine/persistence';
import { pickFile } from '../../state/fileIO';
import { usePlanner } from '../../state/PlannerContext';
import { plural } from '../../utils/formatters';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

const EXAMPLE = `Part\tName\tAnnual volume\tUnit value\tBatch size\tLathe\tMill\tGrinder\tFurnace
A-1\tShaft\t4000\t32\t100\t1\t\t1\t1
A-2\tSpindle\t2500\t58\t50\t1:4.5/40\t\t2:3/30\t
B-1\tHousing\t1800\t120\t30\t\t1:12/60\t\t
B-2\tBracket\t3200\t21\t100\t\t1\t\t`;

/** Paste from Excel, or load .csv / .json. Shows what was understood before anything changes. */
export function ImportModal({ onClose }: { onClose: () => void }) {
  const { project, commit, replaceProject, setStep, setView, select, notify } = usePlanner();
  const [text, setText] = useState('');
  const result = useMemo(() => (text.trim() ? importTable(text, project.machines) : null), [text, project.machines]);
  const good = result && !('error' in result) ? result : null;

  const load = async () => {
    const file = await pickFile('.csv,.tsv,.txt,.json,text/csv,application/json');
    if (!file) return;
    const body = await file.text();
    if (/\.json$/i.test(file.name)) {
      const p = parseProjectText(body);
      if (!p) return notify('That .json file is not a cell study.', 'bad');
      replaceProject(p);
      notify(`Imported ${file.name}`, 'good');
      return onClose();
    }
    setText(body);
  };
  const apply = () => {
    if (!good) return;
    commit((p) => ({ ...p, parts: good.parts, machines: good.machines, resolutions: [], clustered: false, cellCount: 'auto', pq: { ...p.pq, filter: 'all' } }));
    select(null);
    setStep(2);
    setView('raw');
    notify(`Imported ${plural(good.parts.length, 'part')} and ${plural(good.machines.length, 'machine')}. Next: run ROC.`, 'good');
    onClose();
  };

  return (
    <Modal wide title="Import CSV / table" subtitle="Replaces the parts and machines in this study. You can undo it." onClose={onClose} testId="import-modal">
      <div className="mb-3 flex flex-wrap gap-2">
        <Button kind="primary" onClick={load} data-testid="import-file">Choose a .csv or .json file</Button>
        <Button onClick={() => setText(EXAMPLE)} tip="Fill the box with a small table you can copy the layout from." data-testid="import-example">Show an example</Button>
      </div>
      <label className="block text-[12.5px] font-medium text-slate-700">
        Or paste cells from a spreadsheet
        <textarea value={text} onChange={(e) => setText(e.target.value)} data-testid="import-text" rows={9} spellCheck={false} wrap="off" className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 font-mono text-[12px] leading-relaxed text-slate-900" />
      </label>

      <div className="mt-2 min-h-10" aria-live="polite">
        {result && 'error' in result && <p className="text-[13px] font-medium text-red-700" data-testid="import-error">✕ {result.error}</p>}
        {good && (
          <div data-testid="import-summary">
            <p className="text-[13px] font-medium text-emerald-800">✓ Read as a {good.shape}: {plural(good.parts.length, 'part')}, {plural(good.machines.length, 'machine')} ({good.machines.map((m) => m.name).join(', ')})</p>
            {good.warnings.length > 0 && (
              <ul className="mt-1 list-disc pl-5 text-[12.5px] text-amber-800">
                {good.warnings.slice(0, 6).map((w) => <li key={w}>{w}</li>)}
                {good.warnings.length > 6 && <li>and {good.warnings.length - 6} more</li>}
              </ul>
            )}
          </div>
        )}
      </div>
      <Button kind="accent" className="mt-2" disabled={!good} onClick={apply} data-testid="import-apply">Import and replace matrix</Button>

      <h3 className="mt-6 text-[14px] font-semibold text-slate-900">Two layouts work</h3>
      <div className="mt-2 grid gap-5 text-[13px] leading-relaxed text-slate-700 sm:grid-cols-2">
        <div>
          <b className="font-semibold text-slate-900">Matrix.</b> One row per part, one column per machine. Optional columns: Name, Annual volume, Unit value, Batch size, Bay. Fill a machine box with:
          <ul className="mt-1 list-disc pl-5">
            <li><code>1</code> or <code>x</code>: visits the machine (5 min run and 30 min changeover are assumed)</li>
            <li><code>4.5/30</code>: run minutes per unit / changeover minutes per batch</li>
            <li><code>2:4.5/30</code>: the same, as the second step of the routing</li>
          </ul>
        </div>
        <div>
          <b className="font-semibold text-slate-900">Routing list.</b> One row per step with the columns Part and Machine. Optional: Seq, Run, Setup, Annual volume, Unit value, Batch size.
          <p className="mt-2">Without sequence numbers, steps run in the order the machines are listed. Inter-cell moves depend on sequence, so add it if you have it.</p>
        </div>
      </div>
    </Modal>
  );
}
