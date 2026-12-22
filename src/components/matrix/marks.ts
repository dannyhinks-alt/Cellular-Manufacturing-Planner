import type { CellMark } from '../../engine/types';

export interface MarkInfo {
  glyph: string;
  label: string;
  tip: string;
}

/** How each matrix box reads. Glyph + label carry the meaning, so colour is never the only cue. */
export const MARKS: Record<CellMark, MarkInfo> = {
  one: { glyph: '1', label: 'In its cell', tip: 'made inside its own cell' },
  exception: { glyph: '!', label: 'Exception', tip: 'exception: the part has to leave its cell for this step' },
  void: { glyph: '·', label: 'Void', tip: 'void: this machine is in the cell but the part does not use it' },
  monument: { glyph: 'M', label: 'Shared monument', tip: 'done on a shared monument' },
  moved: { glyph: '→', label: 'Moved to a duplicate', tip: 'now done on the duplicate in the part’s own cell' },
  outsourced: { glyph: '×', label: 'Outsourced / redesigned', tip: 'outsourced or designed out' },
  empty: { glyph: '', label: 'Not visited', tip: 'not visited' },
};
