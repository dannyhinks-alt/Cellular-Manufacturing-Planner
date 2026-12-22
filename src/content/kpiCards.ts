import { CITE } from './citations';
import type { KpiCardData } from './kpiTypes';
import { KPI_CAPACITY } from './kpiCardsCapacity';

const PQ: KpiCardData[] = [
  {
    id: 'pq', group: 'P–Q analysis', title: 'P–Q analysis (Pareto of parts)',
    what: 'Ranks every part by annual volume or revenue and adds them up. A few parts usually carry most of the total; the long tail carries very little.',
    formula: 'Cumulative % = running total of (volume or volume × unit value) ÷ grand total × 100',
    when: 'First, before drawing any matrix. It tells you which parts are worth designing a cell around.',
    traps: 'One year of history can mislead. Check for parts that are ramping up or being retired before you commit floor space.',
    cites: [CITE.burbidge],
  },
  {
    id: 'classes', group: 'P–Q analysis', title: 'Runner, Repeater and Stranger cut-offs',
    what: 'Runners are made nearly all the time and can justify a dedicated line. Repeaters come back regularly and are the best candidates for a cell. Strangers are rare and suit a flexible job shop.',
    formula: 'Runner if the part’s bar starts below the Runner cut-off; Repeater if it starts below the Repeater cut-off; otherwise Stranger',
    when: 'To decide which parts go into the matrix. Start at 50% and 95%, then move the sliders and see which parts change class.',
    traps: 'The cut-offs are a judgement, not a law. A Stranger that shares the exact routing of a cell can still belong in it.',
    cites: [CITE.burbidge],
  },
];

const CLUSTER: KpiCardData[] = [
  {
    id: 'matrix', group: 'Clustering', title: 'Part–machine incidence matrix',
    what: 'One row per part, one column per machine. A 1 means the part visits the machine. It strips routings down to the pattern that matters for grouping.',
    formula: 'a(i, j) = 1 if part i visits machine j, otherwise blank',
    when: 'Whenever you want to see whether natural part families exist in your routings.',
    traps: 'A 1 looks the same for 30 seconds or 30 minutes of work. Always check load in Step 5 before you trust a cell.',
    cites: [CITE.burbidge, CITE.king],
  },
  {
    id: 'roc', group: 'Clustering', title: 'Rank Order Clustering (ROC)',
    what: 'Reads each row as a binary number, sorts the rows, then does the same to the columns, and repeats until nothing moves. The 1s gather along the diagonal and the cells appear.',
    formula: 'Row value = Σ a(i, j) × 2^(n − j); sort descending; repeat for columns until stable',
    when: 'To get a fast, repeatable first grouping from raw routings.',
    traps: 'A single stray 1 on the left can drag a row away from its family. This app corrects for that: after ROC it moves and swaps parts and machines wherever Γ improves, tries a few other starting points, then blanks the exceptions and sorts again, as King proposed.',
    cites: [CITE.king],
  },
  {
    id: 'gamma', group: 'Clustering', title: 'Grouping Efficiency Γ',
    what: 'The headline score for a set of cells. 100% means every part stays inside its cell and uses every machine there.',
    formula: 'Γ = (e − e₀) ÷ (e + eᵥ) × 100, where e = routing steps, e₀ = exceptions, eᵥ = voids',
    when: 'To compare layouts of the same shop, and to choose the number of cells. Auto picks the cell count with the highest Γ.',
    traps: 'In the literature this ratio is called grouping efficacy (Γ); the older “grouping efficiency” (η) is on the next card. Quote which one you used. Shared monuments and outsourced steps are left out of Γ, so a high score with many monuments is not a free win.',
    cites: [CITE.kumar, CITE.chandra],
  },
  {
    id: 'eta', group: 'Clustering', title: 'Grouping efficiency η (original index)',
    what: 'Chandrasekharan and Rajagopalan’s original measure: the average of how full the cells are and how empty the rest of the matrix is.',
    formula: 'η = [½ × ones in cells ÷ cell area + ½ × zeros outside cells ÷ area outside cells] × 100',
    when: 'To compare with published studies that quote η.',
    traps: 'It flatters large, sparse matrices: even a poor grouping rarely scores below 50%. That is why Γ is the headline here.',
    cites: [CITE.chandra, CITE.kumar],
  },
  {
    id: 'voids', group: 'Clustering', title: 'Voids and machine utilisation (MU)',
    what: 'A void is a part that skips a machine in its own cell. MU is the share of cell boxes that hold a 1.',
    formula: 'MU = ones in cells ÷ (parts × machines, summed over cells) × 100',
    when: 'To spot cells that are too big or hold a machine few parts need.',
    traps: 'A void costs no travel, so do not break up a good cell just to remove one. MU is also not machine load: a cell can be 100% full of 1s and nearly idle.',
    cites: [CITE.chandra],
  },
];

const EXCEPTIONS: KpiCardData[] = [
  {
    id: 'exceptions', group: 'Exceptions & travel', title: 'Exceptions (off-diagonal 1s)',
    what: 'A routing step done by a machine in another cell. The batch has to leave, queue, and come back.',
    formula: 'e₀ = number of 1s where part cell ≠ machine cell',
    when: 'After clustering. Aim to leave none undecided, not to pretend they are gone.',
    traps: 'Forcing zero exceptions by merging cells usually just rebuilds the job shop. Watch Γ and voids as well.',
    cites: [CITE.burbidge, CITE.king],
  },
  {
    id: 'travel', group: 'Exceptions & travel', title: 'Inter-Cell Travel Score',
    what: 'How many times a year a batch crosses between cells, or to and from a shared monument.',
    formula: 'Trips per year = Σ (cell changes in the routing × annual volume ÷ batch size); cost = trips × cost per trip',
    when: 'To put a price on an exception and rank which to fix first.',
    traps: 'Halving batch size doubles trips. Fix the layout before you cut batches, or handling will swamp the gain. Cost per trip is your estimate: set it in Shift & cost settings.',
    cites: [CITE.hopp],
  },
  {
    id: 'duplicate', group: 'Exceptions & travel', title: 'Duplicate machine: CapEx and payback',
    what: 'Buying a second machine so a cell can finish its parts without leaving. Best for cheap, simple equipment such as drills and benches.',
    formula: 'Payback (years) = units to buy × CapEx ÷ annual travel cost saved',
    when: 'When payback is within about 3 years and the machine is easy to run and maintain.',
    traps: 'Travel is only part of the benefit: shorter lead time and less WIP are not in this figure. Equally, check that the duplicate will not sit idle.',
    cites: [CITE.burbidge, CITE.hopp],
  },
  {
    id: 'monument', group: 'Exceptions & travel', title: 'Shared monument',
    what: 'A process that is too large, hot, dirty or costly to split, such as a furnace or paint line. It sits between the cells and serves all of them.',
    formula: 'Removed from every cell; its trips are counted as planned monument moves and its load is shown on its own',
    when: 'When several cells need it and a duplicate would never pay back.',
    traps: 'Calling everything a monument hides the problem. Each one brings back a queue, so control it with FIFO lanes and look for a right-sized replacement.',
    cites: [CITE.rother, CITE.hopp],
  },
  {
    id: 'outsource', group: 'Exceptions & travel', title: 'Outsource / redesign the step',
    what: 'Take the step out of the routing: buy the part with it done, combine it with another operation, or change the design.',
    formula: 'Step removed from e, travel and load; supplier cost is not included',
    when: 'For low-volume exceptions that will not repay a machine.',
    traps: 'Outsourcing adds supplier lead time and freight that this app does not price. Try redesign first.',
    cites: [CITE.burbidge],
  },
];

export const KPI_CARDS: KpiCardData[] = [...PQ, ...CLUSTER, ...EXCEPTIONS, ...KPI_CAPACITY];
