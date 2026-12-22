/**
 * Domain model for the 5-step Production Flow Analysis workflow.
 * Pure TypeScript — no React, no DOM. Percentages are ALWAYS 0–100 points.
 */

/** One routing operation. The order of `Part.ops` IS the routing sequence. */
export interface Op {
  machineId: string;
  /** Run time per unit, minutes. */
  runMin: number;
  /** Changeover per batch, minutes. */
  setupMin: number;
}

export interface Part {
  id: string;
  name: string;
  /** Units per year. */
  annualVolume: number;
  /** Revenue per unit, in the project currency. */
  unitValue: number;
  batchSize: number;
  ops: Op[];
  /** Today's bay / department number (1-based). Blank for greenfield designs. */
  bay?: number;
}

export interface Machine {
  id: string;
  name: string;
  /** Installed units. */
  qty: number;
  /** Cost of one more unit, in the project currency. */
  capex: number;
  uptimePct: number;
  /** Right-first-time %, exported to `.vsm.json` as %C&A. */
  rftPct: number;
  /** Process that physically cannot be split across cells (furnace, paint line, …). */
  monumentCandidate: boolean;
  bay?: number;
}

export interface Settings {
  currency: string;
  daysPerYear: number;
  shifts: number;
  hoursPerShift: number;
  breakMinutes: number;
  /** Planning ceiling for machine load, 0–100 points. */
  targetLoadPct: number;
  /** SMED what-if: % cut in every changeover, 0–100 points. */
  smedPct: number;
  /** Average distance of one inter-cell trip, metres. */
  tripMetres: number;
  /** Fully loaded cost of moving one batch between cells once. */
  costPerTrip: number;
}

export type PqMetric = 'volume' | 'revenue';
export type PqClass = 'runner' | 'repeater' | 'stranger';
export type PqFilter = 'all' | 'repeaters' | 'runners-repeaters';

export interface PqConfig {
  metric: PqMetric;
  /** Cumulative % at which Runners stop. */
  runnerCut: number;
  /** Cumulative % at which Repeaters stop; the tail is Strangers. */
  repeaterCut: number;
  filter: PqFilter;
}

export type CellCount = 'auto' | number;

/** A decision that removes an off-diagonal exception. */
export type Resolution =
  | { kind: 'duplicate'; machineId: string; partId: string }
  | { kind: 'outsource'; machineId: string; partId: string }
  | { kind: 'monument'; machineId: string };
export type ResolutionKind = Resolution['kind'];

export interface Project {
  kind: 'pfa-cells';
  version: 1;
  title: string;
  templateId: string;
  parts: Part[];
  machines: Machine[];
  settings: Settings;
  pq: PqConfig;
  /** False until Rank Order Clustering has been run (or after it is cleared). */
  clustered: boolean;
  cellCount: CellCount;
  resolutions: Resolution[];
}

/** Cell index used for a shared monument column. */
export const MONUMENT = -1;

export interface Column {
  key: string;
  machineId: string;
  /** 0-based cell index, or MONUMENT. */
  cell: number;
  duplicate: boolean;
}

export interface PartRow {
  partId: string;
  cell: number;
}

/** An ordered, partitioned matrix — either today's raw list or the clustered cells. */
export interface Layout {
  kind: 'raw' | 'clustered';
  cells: number;
  rows: PartRow[];
  columns: Column[];
  resolutions: Resolution[];
}

/** Where one routing operation is performed under a layout. */
export type OpPlace =
  | { at: 'cell'; cell: number; columnKey: string }
  | { at: 'monument'; columnKey: string }
  | { at: 'outsourced' };

export type CellMark = 'one' | 'exception' | 'void' | 'monument' | 'outsourced' | 'moved' | 'empty';
