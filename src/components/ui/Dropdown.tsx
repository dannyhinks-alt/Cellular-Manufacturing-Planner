import type { ReactNode } from 'react';
import { useAnchoredMenu } from './useAnchoredMenu';

interface Props {
  label: ReactNode;
  tip: string;
  width?: number;
  children: (close: () => void) => ReactNode;
  testId?: string;
}

/** Top-bar dropdown: trigger + fixed-viewport panel (never clipped by the scrollable header). */
export function Dropdown({ label, tip, width = 280, children, testId }: Props) {
  const m = useAnchoredMenu(width);
  return (
    <div ref={m.ref} className="relative shrink-0">
      <button
        ref={m.trigger}
        type="button"
        onClick={m.toggle}
        aria-haspopup="menu"
        aria-expanded={m.open}
        data-tip={tip}
        data-testid={testId}
        className="touch-target inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-md border border-slate-200 bg-white px-2.5 text-[12.5px] font-medium text-slate-700 hover:bg-slate-50"
      >
        {label}
        <span aria-hidden className="text-[10px] text-slate-400">▾</span>
      </button>
      {m.open && (
        <div
          role="menu"
          data-testid={testId ? `${testId}-panel` : undefined}
          style={{ position: 'fixed', top: m.pos.top, left: m.pos.left, width }}
          className="no-print z-[60] max-h-[70vh] animate-fade-in overflow-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-pop"
        >
          {children(m.close)}
        </div>
      )}
    </div>
  );
}

interface ItemProps {
  onClick: () => void;
  label: string;
  hint?: string;
  danger?: boolean;
  disabled?: boolean;
  kbd?: string;
}

export function MenuItem({ onClick, label, hint, danger, disabled, kbd }: ItemProps) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      onClick={onClick}
      className={`touch-target flex w-full flex-col items-start rounded-lg px-2.5 py-2 text-left hover:bg-slate-50 disabled:opacity-40 ${danger ? 'text-red-700' : 'text-slate-800'}`}
    >
      <span className="flex w-full items-center justify-between gap-2 text-[12.5px] font-medium">
        {label}
        {kbd && <kbd className="rounded border border-slate-200 px-1 font-mono text-[10px] text-slate-400">{kbd}</kbd>}
      </span>
      {hint && <span className="mt-0.5 text-[11px] leading-snug text-slate-500">{hint}</span>}
    </button>
  );
}

export const MenuSep = () => <div className="my-1 h-px bg-slate-100" />;
