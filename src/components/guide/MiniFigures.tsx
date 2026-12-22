import { cellColor, cellTint, EXCEPTION_COLOR, MONUMENT_COLOR, PQ_COLOR } from '../../utils/cellColors';

const S = 20;

/** Tiny matrices drawn from text: a b = cell 1 / 2, ! exception, . void, m monument, x plain 1. */
function Mini({ rows, blocks = [], label }: { rows: string[]; blocks?: { r: number; c: number; h: number; w: number; cell: number }[]; label: string }) {
  const fill: Record<string, string> = { a: cellColor(0), b: cellColor(1), '!': EXCEPTION_COLOR, m: MONUMENT_COLOR, x: '#64748b' };
  const glyph: Record<string, string> = { a: '1', b: '1', x: '1', '!': '!', m: 'M', '.': '·' };
  const w = rows[0].length * S;
  const h = rows.length * S;
  return (
    <svg viewBox={`-2 -2 ${w + 4} ${h + 4}`} className="w-full max-w-[170px]" role="img" aria-label={label}>
      <rect width={w} height={h} fill="#f8fafc" />
      {blocks.map((b) => (
        <rect key={b.cell} x={b.c * S} y={b.r * S} width={b.w * S} height={b.h * S} fill={cellTint(b.cell)} stroke={cellColor(b.cell)} strokeWidth={2} />
      ))}
      {rows.flatMap((row, i) =>
        [...row].map((ch, j) =>
          ch === ' ' ? null : (
            <g key={`${i}-${j}`}>
              {fill[ch] && <rect x={j * S + 2.5} y={i * S + 2.5} width={S - 5} height={S - 5} rx={3} fill={fill[ch]} />}
              <text x={j * S + S / 2} y={i * S + S / 2 + 4} fontSize="11" fontWeight="700" textAnchor="middle" fill={fill[ch] ? '#fff' : '#475569'}>{glyph[ch]}</text>
            </g>
          ),
        ),
      )}
    </svg>
  );
}

function Stairs() {
  const v = [30, 24, 17, 11, 8, 5, 3, 2];
  let cum = 0;
  return (
    <svg viewBox="0 0 170 112" className="w-full max-w-[170px]" role="img" aria-label="Cumulative Pareto split into Runners, Repeaters and Strangers">
      {v.map((x, i) => {
        const start = cum;
        cum += x;
        const cls = start < 50 ? 'runner' : start < 90 ? 'repeater' : 'stranger';
        return <rect key={i} x={6 + i * 20} y={106 - cum} width={15} height={x} rx={2} fill={PQ_COLOR[cls]} />;
      })}
      <line x1={0} x2={170} y1={56} y2={56} stroke="#0f172a" strokeDasharray="4 3" />
      <line x1={0} x2={170} y1={16} y2={16} stroke="#0f172a" strokeDasharray="4 3" />
    </svg>
  );
}

function TaktBars() {
  const loads = [62, 48, 78];
  return (
    <svg viewBox="0 0 170 100" className="w-full max-w-[170px]" role="img" aria-label="Three machines, each with run time plus changeover below the planning ceiling">
      {loads.map((l, i) => (
        <g key={i}>
          <rect x={0} y={10 + i * 28} width={160} height={16} rx={3} fill="#f1f5f9" />
          <rect x={0} y={10 + i * 28} width={(l - 12) * 1.6} height={16} rx={3} fill="#2370cd" />
          <rect x={(l - 12) * 1.6 + 2} y={10 + i * 28} width={12 * 1.6} height={16} rx={2} fill="#f0a35e" />
        </g>
      ))}
      <line x1={136} x2={136} y1={2} y2={92} stroke="#0f172a" strokeWidth={2} />
    </svg>
  );
}

const BLOCKS = [{ r: 0, c: 0, h: 3, w: 3, cell: 0 }, { r: 3, c: 3, h: 3, w: 3, cell: 1 }];

export function GuideFigure({ n }: { n: number }) {
  if (n === 1) return <Stairs />;
  if (n === 2) return <Mini label="Raw matrix with 1s scattered everywhere" rows={['x x  x', ' x x x', 'x x x ', ' x xx ', 'xx   x', '   x x']} />;
  if (n === 3) return <Mini label="Clustered matrix with two diagonal cells, one exception and one void" blocks={BLOCKS} rows={['aaa   ', 'aa. ! ', 'aaa   ', '   bbb', '   bbb', '   .bb']} />;
  if (n === 4) return <Mini label="The exception replaced by a duplicate machine inside cell 1, with a shared monument alongside" blocks={[{ r: 0, c: 0, h: 3, w: 4, cell: 0 }, { r: 3, c: 4, h: 3, w: 3, cell: 1 }]} rows={['aaa.   m', 'aa.a    ', 'aaa.   m', '    bbbm', '    bbb ', '    .bbm']} />;
  return <TaktBars />;
}
