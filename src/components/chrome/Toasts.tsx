import { usePlanner } from '../../state/PlannerContext';

const TONE = { bad: 'bg-red-700', good: 'bg-emerald-700', info: 'bg-slate-900' } as const;

export function Toasts() {
  const { toasts } = usePlanner();
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-16 z-[80] flex flex-col items-center gap-2 px-3" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`max-w-md animate-fade-in rounded-lg px-3 py-2 text-[12.5px] font-medium text-white shadow-pop ${TONE[t.tone]}`}>
          {t.text}
        </div>
      ))}
    </div>
  );
}
