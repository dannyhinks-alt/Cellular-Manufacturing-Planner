import { usePlanner } from '../../state/PlannerContext';
import { PQ_LABEL } from '../../utils/cellColors';
import { fmtNum } from '../../utils/formatters';
import { Button } from '../ui/Button';

/** Parts the P–Q filter keeps out of the matrix. */
export function OutsidePanel() {
  const { analysis, setStep } = usePlanner();
  const { excluded, pq } = analysis;
  if (!excluded.length) return <p className="text-[12.5px] text-slate-600">Every part is in the matrix. Use the filter in Step 1 to hold some back.</p>;
  return (
    <div>
      <ul className="columns-1 gap-8 text-[12.5px] text-slate-700 sm:columns-2 lg:columns-3">
        {excluded.map((p) => (
          <li key={p.id} className="py-0.5"><b className="font-semibold text-slate-900">{p.id}</b> {p.name}: {PQ_LABEL[pq.classOf[p.id] ?? 'stranger']}, {fmtNum(p.annualVolume)} a year</li>
        ))}
      </ul>
      <Button className="mt-2" onClick={() => setStep(1)}>Change the filter</Button>
    </div>
  );
}
