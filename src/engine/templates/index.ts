/** Starter dataset registry. */
import type { Project } from '../types';
import { flagship, flagshipPractice } from './flagship';
import { valves } from './valves';
import { electronics } from './electronics';

export interface TemplateInfo {
  id: string;
  label: string;
  hint: string;
  build: () => Project;
}

export const TEMPLATES: TemplateInfo[] = [
  { id: 'flagship', label: 'Precision Rotational & Prismatic Shop', hint: 'Flagship training set · 14 SKUs × 8 machines · solved, so you can compare before and after.', build: flagship },
  { id: 'flagship-practice', label: 'Precision Shop — practice from raw', hint: 'The same 14 × 8 shop with nothing decided. Run ROC and resolve it yourself.', build: flagshipPractice },
  { id: 'valves', label: 'High-Mix Valve & Actuator (brownfield)', hint: '20 SKUs × 10 machines in three departments · exceptions left open for you to resolve.', build: valves },
  { id: 'electronics', label: 'Electronics & Enclosure (greenfield)', hint: '12 SKUs × 7 processes · a new site, so no existing bays to undo.', build: electronics },
];

export const starterFor = (id: string): Project => (TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0]).build();
export { flagship, flagshipPractice, valves, electronics };
