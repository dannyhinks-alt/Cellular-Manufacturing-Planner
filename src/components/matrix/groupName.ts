import type { Layout, Part } from '../../engine/types';

/** "Cell 2" once clustered; "Bay 2" for today's departments; "Block 2" when the list is just cut into equal parts. */
export function groupName(kind: Layout['kind'], cell: number, parts: readonly Part[]): string {
  if (kind === 'clustered') return `Cell ${cell + 1}`;
  return parts.length && parts.every((p) => p.bay) ? `Bay ${cell + 1}` : `Block ${cell + 1}`;
}
