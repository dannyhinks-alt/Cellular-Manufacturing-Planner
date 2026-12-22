import { memo } from 'react';
import type { CellMark } from '../../engine/types';
import { EXCEPTION_COLOR, MONUMENT_COLOR, wash } from '../../utils/cellColors';
import { MARKS } from './marks';

interface Props {
  partId: string;
  partName: string;
  machineId: string;
  machineName: string;
  mark: CellMark;
  /** Colour of the cell or bay this row belongs to. */
  color: string;
  inside: boolean;
  top: boolean;
  bottom: boolean;
  left: boolean;
  right: boolean;
  selected: boolean;
  editing: boolean;
  onPick: (partId: string, machineId: string) => void;
}

function skin(mark: CellMark, color: string): React.CSSProperties {
  switch (mark) {
    case 'one':
      return { background: color, color: '#fff' };
    case 'exception':
      return { background: EXCEPTION_COLOR, color: '#fff' };
    case 'monument':
      return { background: MONUMENT_COLOR, color: '#fff' };
    case 'void':
      return { color: '#475569' };
    case 'moved':
    case 'outsourced':
      return { color: '#475569', boxShadow: 'inset 0 0 0 1px #94a3b8' };
    default:
      return {};
  }
}

/** One Part × Machine box. */
export const MatrixCell = memo(function MatrixCell(p: Props) {
  // Inset shadows draw the cell boundary without changing the size of any box.
  const edges = [p.top && `inset 0 2px ${p.color}`, p.bottom && `inset 0 -2px ${p.color}`, p.left && `inset 2px 0 ${p.color}`, p.right && `inset -2px 0 ${p.color}`].filter(Boolean).join(', ');
  return (
    <td
      className="h-9 w-9 min-w-9 p-0"
      style={p.inside ? { background: wash(p.color), boxShadow: edges || undefined } : undefined}
    >
      <button
        type="button"
        data-mark={p.mark}
        aria-label={`${p.partId} on ${p.machineName}: ${MARKS[p.mark].tip}`}
        data-tip={`${p.partId} ${p.partName} × ${p.machineName}: ${MARKS[p.mark].tip}. ${p.editing ? 'Click to switch between 1 and blank.' : 'Click for details.'}`}
        onClick={() => p.onPick(p.partId, p.machineId)}
        className={`grid h-9 w-9 place-items-center p-[3px] hover:brightness-95 ${p.selected ? 'relative z-[1] outline-2 outline-slate-900' : ''}`}
      >
        <span className={`grid h-full w-full place-items-center rounded text-[13px] font-bold ${p.mark === 'empty' ? 'hover:bg-slate-100' : ''}`} style={skin(p.mark, p.color)}>
          {MARKS[p.mark].glyph}
        </span>
      </button>
    </td>
  );
});
