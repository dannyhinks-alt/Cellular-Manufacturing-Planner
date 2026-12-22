/** Cell identity colours. Fixed order, CVD-checked; red is reserved for exceptions and violet for monuments. */
import { MONUMENT, type Layout } from '../engine/types';

const CELL = ['#2370cd', '#c2500f', '#00876b', '#946200', '#c0407c', '#3d7a12', '#475569', '#334155'];
export const MONUMENT_COLOR = '#6a4ce2';
export const EXCEPTION_COLOR = '#cf2e2f';

export const cellColor = (cell: number): string => (cell === MONUMENT ? MONUMENT_COLOR : CELL[Math.min(cell, CELL.length - 1)] ?? CELL[0]);
/** Today's bays are not cells, so the raw view stays neutral and colour arrives with clustering. */
export const BAY_COLOR = '#475569';
export const groupColor = (kind: Layout['kind'], cell: number): string => (kind === 'raw' ? BAY_COLOR : cellColor(cell));
/** A pale wash of any colour, for block backgrounds. */
export const wash = (color: string, pct = 12): string => `color-mix(in srgb, ${color} ${pct}%, white)`;
export const cellTint = (cell: number): string => wash(cellColor(cell));

/** Ordered ramp: most → least volume. */
export const PQ_COLOR = { runner: '#0e3d7e', repeater: '#2370cd', stranger: '#84b9f3' } as const;
export const PQ_LABEL = { runner: 'Runner', repeater: 'Repeater', stranger: 'Stranger' } as const;
