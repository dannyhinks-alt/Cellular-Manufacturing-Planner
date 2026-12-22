/** The four Clear / Reset options. Each is a single undoable step. */
import type { Project } from './types';

export type ClearOp = 'clustering' | 'volumes' | 'matrix' | 'reset';

export const CLEAR_OPS: { op: ClearOp; label: string; hint: string; danger?: boolean }[] = [
  { op: 'clustering', label: 'Clear Clustering & Exceptions', hint: 'Back to the raw matrix. Keeps parts, routings, volumes and times.' },
  { op: 'volumes', label: 'Clear Volumes & Times', hint: 'Zero every volume, run time and changeover. Keeps the 1s and your cells.' },
  { op: 'matrix', label: 'Clear Entire Matrix', hint: 'Remove every part, machine and decision and start from a blank sheet.', danger: true },
  { op: 'reset', label: 'Reset to Starter Dataset', hint: 'Reload the starter template this project came from.', danger: true },
];

export function applyClear(p: Project, op: ClearOp, starter: (templateId: string) => Project): Project {
  switch (op) {
    case 'clustering':
      return { ...p, clustered: false, cellCount: 'auto', resolutions: [] };
    case 'volumes':
      return { ...p, parts: p.parts.map((x) => ({ ...x, annualVolume: 0, ops: x.ops.map((o) => ({ ...o, runMin: 0, setupMin: 0 })) })) };
    case 'matrix':
      return { ...p, title: 'Untitled cell study', parts: [], machines: [], clustered: false, cellCount: 'auto', resolutions: [] };
    case 'reset':
      return starter(p.templateId);
  }
}
