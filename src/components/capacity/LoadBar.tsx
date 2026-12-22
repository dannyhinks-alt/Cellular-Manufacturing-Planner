import type { LoadCase } from '../../engine/capacity';
import { fmtPct } from '../../utils/formatters';

const RUN = '#2370cd';
const SETUP = '#f0a35e';

/** Run + changeover load on a 0–100% track with the planning ceiling marked. */
export function LoadBar({ load, target }: { load: LoadCase; target: number }) {
  const scale = Math.max(100, load.loadPct);
  const w = (v: number) => `${(v / scale) * 100}%`;
  return (
    <div className="relative h-3 w-full min-w-28 overflow-hidden rounded bg-slate-100" role="img" aria-label={`Run ${fmtPct(load.runPct)}, changeover ${fmtPct(load.setupPct)}, ceiling ${fmtPct(target)}`} data-tip={`Run ${fmtPct(load.runPct, 1)} + changeover ${fmtPct(load.setupPct, 1)} = ${fmtPct(load.loadPct, 1)}. The line marks your ${fmtPct(target)} ceiling.`}>
      <div className="absolute inset-y-0 left-0" style={{ width: w(load.runPct), background: RUN }} />
      <div className="absolute inset-y-0 border-l-2 border-white" style={{ left: w(load.runPct), width: w(load.setupPct), background: SETUP }} />
      <div className="absolute inset-y-0 w-0.5 bg-slate-900" style={{ left: w(target) }} />
    </div>
  );
}

export function LoadLegend() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-slate-600">
      <li className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm" style={{ background: RUN }} aria-hidden />Run time</li>
      <li className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm" style={{ background: SETUP }} aria-hidden />Changeover (C/O)</li>
      <li className="flex items-center gap-1.5"><span className="h-3 w-0.5 bg-slate-900" aria-hidden />Planning ceiling</li>
    </ul>
  );
}
