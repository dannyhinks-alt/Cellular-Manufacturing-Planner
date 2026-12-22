import { useEffect, type ReactNode } from 'react';

interface Props {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
  testId?: string;
}

const backBtn =
  'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg font-semibold focus-visible:outline-2 focus-visible:outline-offset-2';

/**
 * Accessible modal shell (bottom sheet on mobile, centred card on desktop).
 * The dialog itself is the scroll container, so:
 *  - the header (title + `← Back to Workspace` / `✕`) is `sticky top-0` and NEVER scrolls off screen;
 *  - on mobile a `sticky bottom-0` footer keeps a high-contrast `← Back to Workspace` button in reach
 *    from anywhere in a long guide.
 * Closes on Escape, backdrop tap, or either Back button.
 */
export function Modal({ title, subtitle, onClose, children, wide, testId }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-900/40 sm:items-center sm:p-4" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        data-testid={testId}
        className={`relative max-h-[92vh] w-full animate-rise overflow-y-auto overscroll-contain rounded-t-2xl bg-white shadow-pop sm:rounded-2xl ${wide ? 'sm:max-w-5xl' : 'sm:max-w-lg'}`}
      >
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 py-2.5 backdrop-blur sm:px-5" data-testid="modal-header">
          <div className="min-w-0">
            <h2 className="truncate text-[15px] font-semibold text-slate-900">{title}</h2>
            {subtitle && <p className="mt-0.5 line-clamp-2 text-[12px] text-slate-500">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Back to Workspace (close)"
            data-testid="modal-close"
            className={`${backBtn} h-10 w-10 border border-slate-200 bg-white sm:w-auto sm:px-2.5 text-[13px] text-slate-800 hover:bg-slate-100 focus-visible:outline-blue-600`}
          >
            <span className="hidden sm:inline">← Back to Workspace</span>
            <span aria-hidden className="text-[16px] leading-none">✕</span>
          </button>
        </header>

        <div className="px-4 py-4 sm:px-5">{children}</div>

        <footer className="sticky bottom-0 z-20 border-t border-slate-200 bg-white/95 px-4 py-2.5 backdrop-blur sm:hidden" data-testid="modal-footer">
          <button
            type="button"
            onClick={onClose}
            data-testid="modal-back-footer"
            className={`${backBtn} h-11 w-full bg-slate-900 text-[14px] text-white hover:bg-slate-700 focus-visible:outline-blue-600`}
          >
            ← Back to Workspace
          </button>
        </footer>
      </div>
    </div>
  );
}
