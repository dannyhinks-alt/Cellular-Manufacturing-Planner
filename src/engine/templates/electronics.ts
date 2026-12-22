/**
 * Greenfield — Electronics & Enclosure Assembly (12 × 7). Nothing is built yet,
 * so there are no bays: the raw view simply cuts the product list as it arrived.
 */
import type { Project } from '../types';
import { machinesFrom, partsFrom, project } from './kit';

const machines = () =>
  machinesFrom([
    ['LAS', 'Laser / Punch Cell', 1, 310_000, 90, 98],
    ['SMT', 'SMT Placement Line', 1, 480_000, 88, 97],
    ['ASM', 'Box-Build Bench', 3, 12_000, 98, 98],
    ['PWD', 'Powder Coat Booth', 1, 220_000, 92, 96, undefined, true],
    ['SOL', 'Selective Solder', 1, 85_000, 92, 97],
    ['BRK', 'Press Brake', 1, 90_000, 92, 98],
    ['TST', 'Functional Test Station', 2, 14_000, 96, 99],
  ]);

const parts = () =>
  partsFrom([
    ['E-01', 'Wall Enclosure IP65', 5200, 74, 80, 'LAS 3.5/20 > BRK 4/25 > PWD 2/35'],
    ['C-01', 'Motor Control PCB', 14000, 46, 250, 'SMT 1.6/45 > SOL 1.5/20 > TST 1/10'],
    ['B-01', 'Drive Unit Box-Build', 3800, 520, 20, 'ASM 28/10 > TST 6/10'],
    ['C-02', 'Sensor Interface PCB', 11000, 22, 250, 'SMT 1.1/45 > SOL 1/20'],
    ['E-02', 'Rack Chassis 3U', 3100, 92, 50, 'LAS 4/20 > BRK 5/25 > PWD 2.5/35'],
    ['B-02', 'HMI Panel Box-Build', 2600, 640, 15, 'ASM 34/10 > TST 8/10'],
    ['C-03', 'Power Supply PCB', 8200, 38, 200, 'SMT 1.8/45 > SOL 2/20 > TST 1.2/10'],
    ['E-03', 'DIN Rail Bracket', 9000, 6, 500, 'LAS 0.6/15 > BRK 0.8/20'],
    ['B-03', 'Telemetry Gateway', 1700, 410, 10, 'SOL 2/20 > ASM 22/10 > TST 7/10'],
    ['C-04', 'Gateway Radio PCB', 1900, 88, 60, 'SMT 2.4/45 > SOL 1.5/20 > TST 1.5/10'],
    ['E-04', 'Kiosk Housing', 420, 260, 10, 'LAS 11/30 > BRK 14/35 > PWD 6/35 > ASM 9/10'],
    ['B-04', 'Custom Test Rack', 160, 2900, 2, 'ASM 95/15 > TST 40/20'],
  ]);

export const electronics = (): Project => project('electronics', 'Electronics & Enclosure Greenfield', parts(), machines());
