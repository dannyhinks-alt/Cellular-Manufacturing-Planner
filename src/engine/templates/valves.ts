/**
 * Brownfield — High-Mix Valve & Actuator reorganisation (20 × 10).
 * Three departments today. Clustered on load with the exceptions left open, so
 * the user works the resolver: a monument, cheap duplicates and one redesign.
 */
import type { Project } from '../types';
import { machinesFrom, partsFrom, project } from './kit';

const machines = () =>
  machinesFrom([
    ['CNC', 'CNC Lathe', 2, 150_000, 90, 98, 1],
    ['HMC', 'Horizontal Machining Centre', 2, 420_000, 88, 97, 1],
    ['HON', 'Honing Machine', 1, 95_000, 90, 97, 1],
    ['THR', 'Thread Roller', 1, 48_000, 93, 99, 2],
    ['LAP', 'Lapping Machine', 1, 36_000, 94, 96, 2],
    ['GRD', 'Centreless Grinder', 1, 120_000, 90, 98, 2],
    ['DRL', 'Bench Drill & Tap', 1, 7_000, 95, 99, 3],
    ['PNT', 'Paint & Phosphate Line', 1, 650_000, 90, 95, 3, true],
    ['WLD', 'Orbital Welder', 1, 70_000, 90, 95, 3],
    ['TST', 'Hydro Test Rig', 1, 55_000, 95, 99, 3],
  ]);

const parts = () =>
  partsFrom([
    ['V-01', 'Gate Valve Body DN50', 4200, 78, 60, 'HMC 14/70 > DRL 3/20 > LAP 4/25 > PNT 1.5/30', 1],
    ['A-01', 'Actuator Cylinder 80', 3600, 64, 60, 'HON 6/35 > WLD 5/30 > TST 3/15 > PNT 1.5/30', 1],
    ['S-01', 'Rising Stem 20', 8200, 18, 200, 'CNC 3/35 > THR 0.8/25 > GRD 1.2/30', 1],
    ['V-02', 'Gate Valve Body DN80', 2900, 112, 40, 'HMC 18/75 > DRL 4/20 > LAP 5/25 > PNT 2/30', 1],
    ['S-02', 'Rising Stem 32', 5400, 26, 150, 'CNC 4/40 > THR 1/25 > GRD 1.5/30', 1],
    ['A-02', 'Actuator Cylinder 125', 2100, 96, 35, 'HON 8/40 > WLD 7/30 > TST 4/15 > PNT 2/30', 1],
    ['V-03', 'Globe Valve Body DN25', 5100, 52, 85, 'HMC 9/60 > DRL 2.5/20 > LAP 3/25', 1],
    ['S-03', 'Ball Spindle', 6800, 14, 200, 'CNC 2.5/30 > GRD 1/30', 2],
    ['A-03', 'Pneumatic End Cap', 4800, 21, 120, 'WLD 2/25 > TST 1.5/15 > PNT 0.8/30', 2],
    ['V-04', 'Check Valve Body', 3300, 61, 55, 'HMC 10/60 > DRL 3/20 > LAP 3/25', 2],
    ['S-04', 'Gland Screw', 7600, 6, 400, 'CNC 1/25 > THR 0.5/20', 2],
    ['A-04', 'Manifold Tube', 2700, 33, 90, 'WLD 4/30 > TST 2/15', 2],
    ['V-05', 'Butterfly Disc', 1900, 84, 30, 'HMC 12/65 > DRL 2/20 > PNT 1.5/30', 2],
    ['S-05', 'Packing Nut', 4400, 5, 400, 'CNC 0.9/25 > THR 0.4/20', 2],
    ['A-05', 'Hydraulic Ram 50', 1500, 130, 25, 'HON 10/40 > WLD 8/35 > TST 5/15', 3],
    ['S-06', 'Torque Shaft', 1300, 74, 40, 'CNC 7/45 > DRL 2/15 > GRD 3/35', 3],
    ['V-06', 'Choke Valve Body', 700, 340, 10, 'HMC 32/90 > DRL 6/25 > LAP 9/30', 3],
    ['S-07', 'Actuator Piston Rod', 2200, 48, 70, 'CNC 5/40 > THR 1.2/25 > GRD 2.5/35 > HON 3/30', 3],
    ['A-06', 'Subsea Accumulator', 260, 890, 4, 'HON 26/60 > WLD 34/60 > TST 18/30 > PNT 4/30', 3],
    ['V-07', 'Relief Valve Body', 2400, 69, 45, 'HMC 11/60 > LAP 4/25 > TST 2/15', 3],
  ]);

export const valves = (): Project => project('valves', 'High-Mix Valve & Actuator Reorganisation', parts(), machines());
