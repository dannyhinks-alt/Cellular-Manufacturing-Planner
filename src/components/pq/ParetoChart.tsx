import { useLayoutEffect, useRef, useState } from 'react';
import type { PqResult } from '../../engine/pq';
import type { PqConfig } from '../../engine/types';
import { fmtNum, fmtPct } from '../../utils/formatters';
import { PQ_COLOR, PQ_LABEL } from '../../utils/cellColors';
import { usePlanner } from '../../state/PlannerContext';

const H = 300;
const TOP = 14;
const LEFT = 44;
const BASE = 48;
const RIGHT = 92;
const y = (pct: number) => TOP + H - (pct / 100) * H;

/**
 * Cumulative Pareto on ONE axis: each bar starts where the previous one ended,
 * so its height is the part's share and the staircase is the cumulative curve.
 * A part's class is simply the band its bar starts in.
 */
export function ParetoChart({ pq, cfg, valueLabel }: { pq: PqResult; cfg: PqConfig; valueLabel: (v: number) => string }) {
  const { select, selection } = usePlanner();
  const n = pq.rows.length;
  const box = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(900);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setRoom(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const slot = Math.max(17, Math.min(64, (room - LEFT - RIGHT) / Math.max(1, n)));
  const width = LEFT + slot * n + RIGHT;
  const bar = Math.min(40, slot - Math.min(6, slot * 0.25));
  const cuts = [
    { at: cfg.runnerCut, label: 'Runner' },
    { at: cfg.repeaterCut, label: 'Repeater' },
  ];
  return (
    <div ref={box} className="overflow-x-auto" data-testid="pareto">
      <svg width={width} height={TOP + H + BASE} role="img" aria-label={`Cumulative Pareto of ${n} parts. The table below lists every value.`}>
        {[0, 25, 50, 75, 100].map((t) => (
          <g key={t}>
            <line x1={LEFT} x2={width - RIGHT} y1={y(t)} y2={y(t)} stroke="#e2e8f0" />
            <text x={LEFT - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#64748b" className="tnum">{fmtPct(t)}</text>
          </g>
        ))}
        {pq.rows.map((r, i) => {
          const x = LEFT + i * slot + (slot - bar) / 2;
          const start = r.cumPct - r.sharePct;
          const h = Math.max(2, (r.sharePct / 100) * H);
          const on = selection?.kind === 'part' && selection.id === r.partId;
          const go = () => select({ kind: 'part', id: r.partId });
          return (
            <g
              key={r.partId}
              role="button"
              tabIndex={0}
              aria-label={`${r.partId} ${r.name}, ${PQ_LABEL[r.cls]}`}
              data-tip={`${r.partId} ${r.name}: ${valueLabel(r.value)}, ${fmtPct(r.sharePct, 1)} of the total, ${fmtPct(r.cumPct, 1)} cumulative. ${PQ_LABEL[r.cls]}.`}
              onClick={go}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), go())}
              className="cursor-pointer"
            >
              <rect x={LEFT + i * slot} y={TOP} width={slot} height={H + BASE} fill="transparent" />
              {i > 0 && <line x1={x - (slot - bar)} x2={x} y1={y(start)} y2={y(start)} stroke="#94a3b8" />}
              <rect x={x} y={y(r.cumPct)} width={bar} height={h} rx={3} fill={PQ_COLOR[r.cls]} stroke={on ? '#0f172a' : 'none'} strokeWidth={2} />
              <text x={x + bar / 2} y={TOP + H + 14} fontSize="11" fill={on ? '#0f172a' : '#475569'} textAnchor="end" transform={`rotate(-45 ${x + bar / 2} ${TOP + H + 14})`}>{r.partId}</text>
            </g>
          );
        })}
        {cuts.map((c) => (
          <g key={c.label} pointerEvents="none">
            <line x1={LEFT} x2={width - RIGHT} y1={y(c.at)} y2={y(c.at)} stroke="#0f172a" strokeDasharray="5 4" />
            <text x={width - RIGHT + 6} y={y(c.at) + 4} fontSize="11" fontWeight="600" fill="#0f172a">{c.label} {fmtNum(c.at)}%</text>
          </g>
        ))}
      </svg>
    </div>
  );
}
