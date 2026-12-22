import { useState } from 'react';
import { KPI_CARDS } from '../../content/kpiCards';
import { KPI_GROUPS, type KpiCardData, type KpiGroup } from '../../content/kpiTypes';
import { Modal } from '../ui/Modal';
import { Slicer } from '../ui/Slicer';

function Part({ label, children }: { label: string; children: string }) {
  return (
    <div>
      <dt className="text-[12px] font-semibold text-slate-900">{label}</dt>
      <dd className="mt-0.5 text-[13px] leading-relaxed text-slate-700">{children}</dd>
    </div>
  );
}

function Card({ card }: { card: KpiCardData }) {
  return (
    <article className="rounded-xl border border-slate-200 p-4" data-testid="kpi-card">
      <h3 className="mb-2.5 text-[15px] font-semibold text-slate-900">{card.title}</h3>
      <dl className="space-y-2.5">
        <Part label="What it is">{card.what}</Part>
        <div>
          <dt className="text-[12px] font-semibold text-slate-900">Formula</dt>
          <dd className="mt-1 rounded-md bg-slate-100 px-2.5 py-2 text-[12.5px] leading-relaxed text-slate-900">{card.formula}</dd>
        </div>
        <Part label="When to use">{card.when}</Part>
        <Part label="When NOT to use (common traps)">{card.traps}</Part>
      </dl>
      <ul className="mt-3 space-y-1 border-t border-slate-100 pt-2 text-[11.5px] leading-snug text-slate-500">{card.cites.map((c) => <li key={c}>{c}</li>)}</ul>
    </article>
  );
}

export function KpiGuide({ onClose }: { onClose: () => void }) {
  const [group, setGroup] = useState<KpiGroup | 'All'>('All');
  const cards = KPI_CARDS.filter((c) => group === 'All' || c.group === group);
  return (
    <Modal wide title="KPI & Algorithm Guide" subtitle="What each number means, how it is worked out, and where it misleads" onClose={onClose} testId="kpi-modal">
      <div className="no-scrollbar mb-4 overflow-x-auto">
        <Slicer label="Topic" value={group} onChange={setGroup} options={[{ value: 'All' as const, label: 'All', tip: 'Show every card.' }, ...KPI_GROUPS.map((g) => ({ value: g, label: g, tip: `Show only ${g} cards.` }))]} />
      </div>
      <div className="grid items-start gap-4 md:grid-cols-2">{cards.map((c) => <Card key={c.id} card={c} />)}</div>
    </Modal>
  );
}
