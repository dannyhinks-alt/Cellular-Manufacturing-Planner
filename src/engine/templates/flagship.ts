/**
 * Flagship training dataset — Precision Rotational & Prismatic Shop (14 × 8).
 *
 * Today: two functional bays. Bay 1 turns, grinds and hobs; Bay 2 mills,
 * drills and heat-treats. Every number the app shows for it (Γ 42% → 89%,
 * 11 → 0 exceptions) is calculated from the routings below, not stored.
 */
import type { Project, Resolution } from '../types';
import { machinesFrom, partsFrom, project } from './kit';

const machines = () =>
  machinesFrom([
    ['GRD', 'Cylindrical Grinder', 1, 145_000, 90, 98, 1],
    ['MTC', 'Mill-Turn Centre', 1, 240_000, 88, 98, 1],
    ['CNC', 'CNC Turning Centre', 1, 165_000, 90, 99, 1],
    ['HOB', 'Gear Hobber', 1, 210_000, 88, 97, 1],
    ['DRL', 'Drill & Tap Centre', 1, 18_000, 95, 99, 2],
    ['HTF', 'Heat Treat Furnace', 1, 380_000, 92, 98, 2, true],
    ['VMC', '3-Axis VMC', 1, 130_000, 90, 98, 2],
    ['SGR', 'Surface Grinder', 1, 60_000, 92, 98, 2],
  ]);

const parts = () =>
  partsFrom([
    ['P-303', 'Planet Pinion', 5600, 41, 140, 'MTC 5/50 > HOB 6/60 > HTF 0.9/20', 1],
    ['P-101', 'Drive Shaft', 9000, 42, 180, 'CNC 4/45 > DRL 1.5/15 > HTF 0.8/20 > GRD 3.2/40', 1],
    ['P-304', 'Timing Pulley', 1200, 19, 60, 'MTC 4/45', 1],
    ['P-103', 'Pump Shaft', 6500, 38, 130, 'CNC 3.5/40 > GRD 2.8/35', 1],
    ['P-301', 'Spur Gear', 7400, 36, 150, 'MTC 4.5/50 > HOB 5/60 > HTF 0.8/20', 1],
    ['P-104', 'Guide Pin', 3000, 9, 200, 'CNC 1.2/30 > GRD 1/30', 1],
    ['P-302', 'Helical Gear', 3400, 58, 85, 'MTC 5.5/50 > HOB 7/70 > HTF 1/20', 1],
    ['P-202', 'Valve Block', 5200, 88, 80, 'VMC 11/55 > DRL 4/20 > SGR 3/25', 2],
    ['P-102', 'Motor Spindle', 4200, 95, 70, 'CNC 6/50 > DRL 2/15 > HTF 1/20 > GRD 5/45', 2],
    ['P-204', 'Sensor Manifold', 900, 140, 30, 'VMC 14/60 > DRL 6/25 > SGR 4/25', 2],
    ['P-305', 'Bespoke Ring Gear', 350, 310, 10, 'MTC 18/75 > HOB 24/90 > HTF 3/25', 2],
    ['P-201', 'Gearbox Housing', 2600, 165, 40, 'VMC 16/70 > DRL 5/25 > SGR 4/30', 2],
    ['P-105', 'Splined Output Shaft', 1800, 110, 45, 'CNC 7/55 > DRL 2/15 > GRD 6/45', 2],
    ['P-203', 'Mounting Bracket', 3800, 24, 100, 'VMC 5/40 > DRL 2/15', 2],
  ]);

/** The worked answer: share the furnace, give the shaft cell its own low-cost drill. */
const answer: Resolution[] = [
  { kind: 'monument', machineId: 'HTF' },
  { kind: 'duplicate', machineId: 'DRL', partId: 'P-101' },
  { kind: 'duplicate', machineId: 'DRL', partId: 'P-102' },
  { kind: 'duplicate', machineId: 'DRL', partId: 'P-105' },
];

export const flagship = (): Project => project('flagship', 'Precision Rotational & Prismatic Shop', parts(), machines(), { resolutions: answer });

/** The same shop with nothing decided, for practice. */
export const flagshipPractice = (): Project => project('flagship-practice', 'Precision Shop — practice from raw', parts(), machines(), { clustered: false });
