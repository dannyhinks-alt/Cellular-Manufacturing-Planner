/**
 * The Lean-VSM `.vsm.json` file contract (Project v1). Lean-VSM opens these
 * files directly; Enterprise-VSM-Control rolls each one up into a macro box.
 * Fields are required here because this app WRITES the format.
 */
export interface VsmDuration {
  value: number;
  unit: 'sec' | 'min' | 'hr' | 'days';
}
export interface VsmBuffer {
  kind: 'push' | 'supermarket' | 'pacemaker' | 'fifo' | 'flow';
  wip: number;
  maxCap: number;
  label: string;
  signalSource: 'erp' | 'pull' | 'triage' | 'push';
}
export interface VsmStep {
  id: string;
  name: string;
  owner: string;
  kind: 'office' | 'shopfloor';
  vaTime: VsmDuration;
  nvaTime: VsmDuration;
  ftes: number;
  pctCA: number;
  changeover: VsmDuration;
  uptime: number;
  batchSize: number;
  cadence: VsmDuration;
  system: string;
  variants: number;
  notes: string;
  inbound: VsmBuffer;
}
export interface VsmMap {
  title: string;
  mode: 'transactional' | 'manufacturing' | 'hybrid';
  customer: { name: string; dailyDemand: number; shifts: number; hoursPerShift: number; breakMinutes: number; notes: string };
  supplier: { name: string; notes: string };
  control: { name: string; system: string };
  steps: VsmStep[];
  finishedGoods: VsmBuffer;
  infoFlows: { id: string; targetId: string; kind: 'manual' | 'electronic'; label: string; fromControl: boolean }[];
  reworkLoops: never[];
  supplierShipment: { label: string; icon: 'truck' | 'api' };
  customerShipment: { label: string; icon: 'truck' | 'api' };
  kaizens: { id: string; targetId: string; title: string; description: string }[];
}
export interface VsmProject {
  version: 1;
  current: VsmMap;
  future: VsmMap | null;
  baselineLocked: boolean;
}
