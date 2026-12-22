import type { CellMark } from '../../engine/types';
import { BAY_COLOR, cellColor, EXCEPTION_COLOR, MONUMENT_COLOR, wash } from '../../utils/cellColors';
import { MARKS } from './marks';

const SHOW: CellMark[] = ['one', 'exception', 'void', 'monument', 'moved', 'outsourced'];
const style = (m: CellMark, base: string): React.CSSProperties =>
  m === 'one' ? { background: base, color: '#fff' }
  : m === 'exception' ? { background: EXCEPTION_COLOR, color: '#fff' }
  : m === 'monument' ? { background: MONUMENT_COLOR, color: '#fff' }
  : m === 'void' ? { background: wash(base), color: '#475569' }
  : { color: '#475569', boxShadow: 'inset 0 0 0 1px #94a3b8' };

export function Legend({ raw = false }: { raw?: boolean }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-slate-600" aria-label="Matrix legend">
      {(raw ? SHOW.slice(0, 3) : SHOW).map((m) => (
        <li key={m} className="flex items-center gap-1.5">
          <span className="grid h-5 w-5 place-items-center rounded text-[11px] font-bold" style={style(m, raw ? BAY_COLOR : cellColor(0))} aria-hidden>{MARKS[m].glyph}</span>
          {raw && m === 'one' ? 'In its bay' : MARKS[m].label}
        </li>
      ))}
    </ul>
  );
}
