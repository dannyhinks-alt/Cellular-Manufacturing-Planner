import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Kind = 'primary' | 'plain' | 'danger' | 'accent';
const KIND: Record<Kind, string> = {
  primary: 'bg-slate-900 text-white hover:bg-slate-700',
  accent: 'bg-blue-700 text-white hover:bg-blue-800',
  plain: 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
  danger: 'bg-red-600 text-white hover:bg-red-700',
};

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  kind?: Kind;
  tip?: string;
  children: ReactNode;
}

export function Button({ kind = 'plain', tip, className = '', children, ...rest }: Props) {
  return (
    <button type="button" data-tip={tip} {...rest} className={`touch-target inline-flex h-8 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-md px-2.5 text-[12.5px] font-semibold disabled:opacity-40 ${KIND[kind]} ${className}`}>
      {children}
    </button>
  );
}
