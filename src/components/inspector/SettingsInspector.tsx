import type { Settings } from '../../engine/types';
import { usePlanner } from '../../state/PlannerContext';
import { NumField, Section, TextField } from '../ui/Fields';

export function SettingsInspector() {
  const { project, commit } = usePlanner();
  const s = project.settings;
  const set = (patch: Partial<Settings>, tag: string) => commit((p) => ({ ...p, settings: { ...p.settings, ...patch } }), `set:${tag}`);
  return (
    <>
      <div className="grid grid-cols-2 gap-3 px-4 py-3">
        <NumField label="Working days / year" value={s.daysPerYear} onChange={(v) => set({ daysPerYear: Math.min(366, v) }, 'days')} />
        <NumField label="Shifts / day" value={s.shifts} onChange={(v) => set({ shifts: Math.min(4, v) }, 'shifts')} />
        <NumField label="Hours / shift" step={0.5} value={s.hoursPerShift} onChange={(v) => set({ hoursPerShift: Math.min(24, v) }, 'hours')} />
        <NumField label="Breaks" suffix="min / shift" value={s.breakMinutes} onChange={(breakMinutes) => set({ breakMinutes }, 'breaks')} />
        <NumField label="Load ceiling" suffix="%" value={s.targetLoadPct} min={1} onChange={(v) => set({ targetLoadPct: Math.min(100, v) }, 'target')} tip="Plan machines at or below this load. 85% leaves room for variation." />
      </div>
      <Section title="Inter-cell travel">
        <div className="grid grid-cols-2 gap-3">
          <NumField label="Cost per trip" suffix={s.currency} value={s.costPerTrip} onChange={(costPerTrip) => set({ costPerTrip }, 'cost')} tip="Full cost of moving one batch once: handling, paperwork and queue. This is your estimate and it drives payback." testId="cost-per-trip" />
          <NumField label="Distance per trip" suffix="m" value={s.tripMetres} onChange={(tripMetres) => set({ tripMetres }, 'metres')} />
          <TextField label="Currency" value={s.currency} onChange={(v) => set({ currency: v.slice(0, 4) }, 'cur')} />
        </div>
      </Section>
    </>
  );
}
