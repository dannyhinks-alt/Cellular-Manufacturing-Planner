export interface GuideStep {
  n: number;
  title: string;
  body: string;
  try: string;
  go: 1 | 2 | 3 | 4;
}

export const GUIDE_STEPS: GuideStep[] = [
  { n: 1, title: 'Sort parts by how much they matter (P-Q)', go: 1,
    body: 'A handful of parts usually makes up most of the work. Runners are made almost constantly and may earn their own line. Repeaters come round regularly, and cells suit them best. Strangers turn up now and then and belong in a flexible job shop.',
    try: 'Drag the two cut-off sliders and watch parts change class. Then choose which classes go forward.' },
  { n: 2, title: 'Write down who visits what (the matrix)', go: 2,
    body: 'One row per part, one column per machine, and a 1 wherever the part visits. In list order it looks like noise. That is normal: the families are there, but the rows and columns are in the wrong order.',
    try: 'Open Raw Matrix. Paste your own routings with Import CSV, or switch on Edit 1s and click boxes.' },
  { n: 3, title: 'Shuffle until the cells appear (ROC)', go: 2,
    body: 'Rank Order Clustering sorts the rows, then the columns, again and again until nothing moves. The 1s slide onto the diagonal. Each block is a cell: a family of parts and the machines that make them.',
    try: 'Switch between Raw Matrix and Clustered Cells, then open Before vs. After Delta.' },
  { n: 4, title: 'Deal with the strays (exceptions)', go: 3,
    body: 'A red ! is a part that has to leave its cell for one step. You have three ways out: buy a second machine if it is cheap, share the resource if it cannot be split, or take the step out by outsourcing or redesign.',
    try: 'Load “Precision Shop — practice from raw”, run ROC, and clear all five exceptions yourself.' },
  { n: 5, title: 'Check the cell can keep up (takt and load)', go: 4,
    body: 'Takt is the pace of demand. Load is run time plus changeover as a share of machine time. Plan at or below 85%. If a machine is over, try a shorter changeover (SMED) before you buy another.',
    try: 'Move the SMED slider, then export a cell to .vsm.json and open it in Lean-VSM.' },
];

export const CHOICES: { q: string; a: string; why: string }[] = [
  { q: 'Is it a furnace, paint line or other process that cannot be split?', a: 'Shared Monument', why: 'Leave one between the cells and control its queue.' },
  { q: 'Does the travel saved repay a second machine within about 3 years?', a: 'Duplicate Machine', why: 'Put the extra machine in the cell that has to travel.' },
  { q: 'Neither, and only a few low-volume parts need it?', a: 'Outsource / Redesign', why: 'Buy the step in, or design it out.' },
];
