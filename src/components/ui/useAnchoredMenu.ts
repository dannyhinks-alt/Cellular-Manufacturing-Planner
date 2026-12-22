import { useEffect, useRef, useState } from 'react';

/**
 * Dropdown menu state for a trigger in the top bar. The panel uses `position: fixed`
 * (style = `pos`) so the horizontally scrollable bar (overflow-x: auto) can never
 * clip it; it follows its trigger on scroll / resize, and closes on an outside
 * pointer-down (mouse or touch) or Escape.
 */
export function useAnchoredMenu(width: number, onClosed?: () => void) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const ref = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const closed = useRef(onClosed);
  closed.current = onClosed;

  const place = () => {
    const r = trigger.current?.getBoundingClientRect();
    if (r) setPos({ top: r.bottom + 4, left: Math.max(8, Math.min(r.left, window.innerWidth - width - 8)) });
  };
  const close = () => {
    setOpen(false);
    closed.current?.();
  };
  const toggle = () => {
    if (open) return close();
    place();
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', place);
    document.addEventListener('scroll', place, true);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', place);
      document.removeEventListener('scroll', place, true);
    };
  });

  return { open, pos, ref, trigger, toggle, close };
}
