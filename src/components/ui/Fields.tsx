import { useEffect, useState, type ReactNode } from 'react';

const box = 'h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-[12.5px] text-slate-800 focus:border-blue-500';

export function Label({ text, tip, children }: { text: string; tip?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 flex items-center gap-1 text-[11px] font-medium text-slate-500" data-tip={tip}>
        {text}
        {tip && <span aria-hidden className="text-slate-300">ⓘ</span>}
      </span>
      {children}
    </label>
  );
}

interface NumProps {
  label: string;
  value: number;
  onChange: (v: number) => void;
  tip?: string;
  step?: number;
  min?: number;
  suffix?: string;
  testId?: string;
}

/** Numeric input that keeps the user's in-progress text but only emits finite numbers. */
export function NumField({ label, value, onChange, tip, step = 1, min = 0, suffix, testId }: NumProps) {
  const [text, setText] = useState(String(value));
  useEffect(() => {
    if (Number(text) !== value) setText(String(Number.isFinite(value) ? +value.toFixed(4) : 0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <Label text={suffix ? `${label} (${suffix})` : label} tip={tip}>
      <input
        type="number"
        inputMode="decimal"
        step={step}
        min={min}
        value={text}
        data-testid={testId}
        className={`${box} tnum`}
        onChange={(e) => {
          setText(e.target.value);
          const n = Number(e.target.value);
          if (e.target.value !== '' && Number.isFinite(n)) onChange(Math.max(min, n));
        }}
      />
    </Label>
  );
}

export function TextField({ label, value, onChange, tip }: { label: string; value: string; onChange: (v: string) => void; tip?: string }) {
  return (
    <Label text={label} tip={tip}>
      <input type="text" value={value} className={box} onChange={(e) => onChange(e.target.value)} />
    </Label>
  );
}

export function SelectField<T extends string>({ label, value, options, onChange, tip }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; tip?: string }) {
  return (
    <Label text={label} tip={tip}>
      <select value={value} className={box} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Label>
  );
}

/** − n + stepper with large touch targets (trolleys, cards). */
export function Stepper({ label, value, onChange, tip, min = 0, testId }: { label: string; value: number; onChange: (v: number) => void; tip?: string; min?: number; testId?: string }) {
  const btn = 'touch-target h-8 w-9 rounded-md border border-slate-200 bg-white text-[15px] font-semibold text-slate-700 hover:bg-slate-50';
  return (
    <Label text={label} tip={tip}>
      <div className="flex items-center gap-1.5">
        <button type="button" className={btn} aria-label={`Decrease ${label}`} onClick={() => onChange(Math.max(min, value - 1))}>−</button>
        <span className="tnum min-w-10 text-center text-[15px] font-semibold text-slate-900" data-testid={testId}>{value}</span>
        <button type="button" className={btn} aria-label={`Increase ${label}`} onClick={() => onChange(value + 1)}>+</button>
      </div>
    </Label>
  );
}

export function Section({ title, children, right }: { title: string; children: ReactNode; right?: ReactNode }) {
  return (
    <section className="border-t border-slate-100 px-4 py-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{title}</h3>
        {right}
      </div>
      {children}
    </section>
  );
}

export function Stat({ label, value, tip, tone }: { label: string; value: string; tip?: string; tone?: 'red' | 'amber' | 'green' }) {
  const c = tone === 'red' ? 'text-red-700' : tone === 'amber' ? 'text-amber-700' : tone === 'green' ? 'text-emerald-700' : 'text-slate-900';
  return (
    <div className="rounded-lg bg-slate-50 px-2.5 py-1.5" data-tip={tip}>
      <div className="text-[10.5px] text-slate-500">{label}</div>
      <div className={`tnum text-[13px] font-semibold ${c}`}>{value}</div>
    </div>
  );
}
