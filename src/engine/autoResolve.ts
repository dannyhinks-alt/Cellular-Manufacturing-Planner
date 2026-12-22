/** Apply the recommended option to every open exception, re-clustering after each one. */
import type { Project } from './types';
import { analyse } from './analyse';
import { resolveGroup } from './ops';

export function resolveAll(p: Project): Project {
  let next = p;
  // Each decision can redraw the cells, so look again rather than trust the first list.
  for (let i = 0; i < 60; i += 1) {
    const [worst] = analyse(next).exceptions;
    if (!worst) break;
    next = resolveGroup(next, worst, worst.recommended);
  }
  return next;
}
