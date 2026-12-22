import { useEffect, useState } from 'react';

interface Tip {
  text: string;
  x: number;
  y: number;
  below: boolean;
}

/**
 * Universal plain-English hover coaching: ONE fixed-position tooltip serves
 * every element carrying a `data-tip` attribute (HTML or SVG), on hover or
 * keyboard focus. Fixed positioning means it is never clipped by the canvas.
 */
export function TooltipLayer() {
  const [tip, setTip] = useState<Tip | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const show = (el: Element) => {
      const text = el.getAttribute('data-tip');
      if (!text) return;
      const r = el.getBoundingClientRect();
      const below = r.top < 120;
      const x = Math.min(window.innerWidth - 150, Math.max(150, r.left + r.width / 2));
      setTip({ text, x, y: below ? r.bottom + 8 : r.top - 8, below });
    };
    const onOver = (e: Event) => {
      const el = (e.target as Element | null)?.closest?.('[data-tip]');
      clearTimeout(timer);
      // A tap already does something on a control, so its tip would only be in the way.
      const touch = (e as PointerEvent).pointerType === 'touch';
      if (!el || (touch && el.closest('button, select, input, label, [role="button"]'))) return setTip(null);
      timer = setTimeout(() => show(el), 260);
    };
    const onFocus = (e: Event) => (e.target as Element | null)?.matches?.(':focus-visible') && onOver(e);
    const hide = () => {
      clearTimeout(timer);
      setTip(null);
    };
    document.addEventListener('pointerover', onOver);
    document.addEventListener('focusin', onFocus);
    document.addEventListener('pointerdown', hide);
    document.addEventListener('scroll', hide, true);
    return () => {
      document.removeEventListener('pointerover', onOver);
      document.removeEventListener('focusin', onFocus);
      document.removeEventListener('pointerdown', hide);
      document.removeEventListener('scroll', hide, true);
    };
  }, []);
  if (!tip) return null;
  return (
    <div
      role="tooltip"
      style={{ position: 'fixed', left: tip.x, top: tip.y, transform: `translate(-50%, ${tip.below ? '0' : '-100%'})` }}
      className="pointer-events-none z-[90] max-w-[280px] animate-fade-in rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11.5px] leading-snug text-white shadow-pop"
    >
      {tip.text}
    </div>
  );
}
