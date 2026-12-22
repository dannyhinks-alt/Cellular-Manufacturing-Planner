import { useMemo } from 'react';
import { analyse } from '../../engine/analyse';
import { flagship } from '../../engine/templates';
import { CHOICES, GUIDE_STEPS } from '../../content/guideContent';
import { usePlanner } from '../../state/PlannerContext';
import { fmtNum, fmtPct } from '../../utils/formatters';
import { Legend } from '../matrix/Legend';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { GuideFigure } from './MiniFigures';

/** "? How It Works": the five steps, with pictures, for someone new to PFA. */
export function MethodGuide({ onClose }: { onClose: () => void }) {
  const { setStep } = usePlanner();
  const demo = useMemo(() => analyse(flagship()), []);
  const after = demo.clustered;
  return (
    <Modal wide title="Methodology & Schematic Guide" subtitle="From a list of routings to working cells, in five steps" onClose={onClose} testId="guide-modal">
      <p className="max-w-[68ch] text-[14px] leading-relaxed text-slate-700">
        In a job shop, parts wander between departments and wait at each one. Cellular manufacturing groups parts that need the same machines and puts those machines together, so a part is finished in one place. Production Flow Analysis finds those groups from your existing routings.
      </p>
      <ol className="mt-5 divide-y divide-slate-200 border-y border-slate-200" data-testid="guide-steps">
        {GUIDE_STEPS.map((s) => (
          <li key={s.n} className="flex flex-col gap-4 py-5 sm:flex-row sm:gap-7">
            <div className="grid w-full shrink-0 place-items-start sm:w-[180px]"><GuideFigure n={s.n} /></div>
            <div className="min-w-0">
              <h3 className="text-[15px] font-semibold text-slate-900">{s.n}. {s.title}</h3>
              <p className="mt-1.5 max-w-[62ch] text-[13.5px] leading-relaxed text-slate-700">{s.body}</p>
              <p className="mt-2 max-w-[62ch] text-[13.5px] leading-relaxed text-slate-700"><b className="font-semibold text-slate-900">Try it:</b> {s.try}</p>
              <Button className="mt-2.5" onClick={() => (setStep(s.go), onClose())}>Go to this step</Button>
            </div>
          </li>
        ))}
      </ol>

      <h3 className="mt-6 text-[15px] font-semibold text-slate-900">Reading the matrix</h3>
      <div className="mt-2.5"><Legend /></div>

      <h3 className="mt-6 text-[15px] font-semibold text-slate-900">Which way out of an exception?</h3>
      <p className="mt-1 text-[13.5px] text-slate-700">Ask these in order and stop at the first yes.</p>
      <ol className="mt-2 divide-y divide-slate-100">
        {CHOICES.map((c) => (
          <li key={c.a} className="py-2.5 text-[13.5px] sm:flex sm:gap-6">
            <span className="block text-slate-700 sm:w-1/2">{c.q}</span>
            <span className="block sm:w-1/2"><b className="font-semibold text-slate-900">{c.a}.</b> <span className="text-slate-700">{c.why}</span></span>
          </li>
        ))}
      </ol>

      {after && (
        <>
          <h3 className="mt-6 text-[15px] font-semibold text-slate-900">Worked example: Precision Rotational &amp; Prismatic Shop</h3>
          <p className="mt-1.5 mb-2 max-w-[68ch] text-[13.5px] leading-relaxed text-slate-700">
            Fourteen parts and eight machines in two bays score Γ {fmtPct(demo.raw.grouping.gammaPct)} with {fmtNum(demo.raw.grouping.exceptions)} exceptions. Clustering finds {fmtNum(after.layout.cells)} cells. Sharing the furnace and giving the shaft cell its own drill lifts Γ to {fmtPct(after.grouping.gammaPct)} with {fmtNum(after.grouping.exceptions)} unresolved exceptions. The furnace still causes {fmtNum(after.travel.monumentMoves)} planned moves, so its queue needs managing.
          </p>
        </>
      )}
    </Modal>
  );
}
