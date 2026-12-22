export interface SlicerOption<T extends string | number> {
  value: T;
  label: string;
  tip: string;
}

interface Props<T extends string | number> {
  label: string;
  value: T;
  options: SlicerOption<T>[];
  onChange: (v: T) => void;
  testId?: string;
  dark?: boolean;
}

/** Segmented slicer: ≥ 36px on touch, aria-pressed, focus ring and a hover tip on every pill. */
export function Slicer<T extends string | number>({ label, value, options, onChange, testId, dark }: Props<T>) {
  return (
    <div role="group" aria-label={label} data-testid={testId} className="flex w-max shrink-0 rounded-lg bg-slate-100 p-0.5">
      {options.map((o) => {
        const on = o.value === value;
        const active = dark ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 shadow-sm';
        return (
          <button key={o.value} type="button" aria-pressed={on} data-tip={o.tip} onClick={() => onChange(o.value)} className={`touch-target h-7 shrink-0 whitespace-nowrap rounded-md px-2.5 text-[12px] font-semibold ${on ? active : 'text-slate-600 hover:text-slate-900'}`}>
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
