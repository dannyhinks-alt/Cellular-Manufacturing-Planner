import { usePlanner } from '../../state/PlannerContext';
import { DeltaTable } from '../drawers/DeltaTable';
import { Legend } from './Legend';
import { MatrixGrid } from './MatrixGrid';

/** Before and after, side by side (stacked on narrow screens). */
export function DeltaView() {
  const { analysis } = usePlanner();
  const { raw, clustered, parts, machines } = analysis;
  if (!clustered) return null;
  const panel = 'min-w-0 max-w-full';
  return (
    <div className="p-3 sm:p-4" data-testid="delta-view">
      <div className="flex flex-col gap-8 xl:flex-row xl:items-start">
        <section className={panel}>
          <h2 className="mb-2 text-[14px] font-semibold text-slate-900">Before: raw matrix</h2>
          <div className="overflow-x-auto pb-2"><MatrixGrid testId="matrix-before" result={raw} parts={parts} machines={machines} /></div>
        </section>
        <section className={panel}>
          <h2 className="mb-2 text-[14px] font-semibold text-slate-900">After: clustered cells</h2>
          <div className="overflow-x-auto pb-2"><MatrixGrid testId="matrix-after" result={clustered} parts={parts} machines={machines} /></div>
        </section>
      </div>
      <div className="mt-4 mb-6"><Legend /></div>
      <div className="max-w-2xl"><DeltaTable /></div>
    </div>
  );
}
