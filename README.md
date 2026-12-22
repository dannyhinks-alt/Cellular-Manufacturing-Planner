# Cellular-Manufacturing-Planner

Turn a process-focused job shop into product-family cells, using Production Flow Analysis (PFA). It is a single HTML file with no server, install or network access.

**To use it:** download [`dist-offline/index.html`](dist-offline/index.html) and open it in Chrome, Edge, Safari or a mobile browser. Your work stays on your device.

## The five steps

| Screen | What you do |
|---|---|
| **1. P-Q Pareto** | Sort parts into Runners, Repeaters and Strangers with two cut-off sliders. Choose which ones go into the matrix. |
| **2. Matrix & ROC Clustering** | Enter, paste or import the Part × Machine matrix. Rank Order Clustering forms the part families and machine cells. |
| **3. Exception Resolver** | Settle each part that leaves its cell: Duplicate Machine, Shared Monument, or Outsource / Redesign. Everything recalculates at once. |
| **4. Cell Takt & Capacity** | Check takt time, run + changeover load, machines needed and the effect of SMED. Export any cell as `.vsm.json`. |

New to PFA? Press **? How It Works** in the app. **KPI & Algorithm Guide** gives the formula, the traps and the source for every number.

## How the main numbers are worked out

- **Grouping Efficiency Γ** = (e − e₀) ÷ (e + e_v) × 100, where e = 1s in the matrix, e₀ = exceptions (1s outside a cell) and e_v = voids (empty boxes inside a cell). Papers often call this form *grouping efficacy* (Kumar & Chandrasekharan, 1990). The original Chandrasekharan & Rajagopalan efficiency, η, is in the **Before vs. After** drawer and the KPI guide.
- Steps at a **shared monument** and steps you have **outsourced or redesigned** are planned to be outside the cells, so Γ leaves them out. Moves to monuments are counted separately.
- **Raw Matrix** scores today's layout from each part's and machine's current bay. Without bays it splits the list into equal groups.
- **Load %** = (run time + changeover time) ÷ available time. SMED reduces only the changeover part.
- **Travel saved** = hand-overs avoided × batches per year × cost per trip. The default cost per trip is a placeholder: set your own under **Shift & cost settings**.

## Import and files

- **Import CSV** takes a paste from Excel or a `.csv`, `.tsv`, `.txt` or `.json` file. Use one row per part with a column per machine (`1`, or `run/changeover` minutes such as `4.5/30`), or one row per routing step.
- **`.pfa-cells.json`** is the project file. In Chrome and Edge it saves straight back to a shared folder and warns you if someone else changed the file since you opened it. Other browsers download a copy.
- **`.vsm.json`** exports one cell for Lean-VSM and Enterprise-VSM-Control. Stock between steps is estimated as one average batch per queue, so replace it with a shop-floor count.

## Development

```bash
npm install
npm run dev
npm run verify   # all four gates: typecheck, tests, structure check, offline build + smoke test
```

The smoke test needs Playwright with Chromium. `src/engine/` is pure TypeScript with no UI imports, and every source file is 250 lines or fewer. See [`CLAUDE.md`](CLAUDE.md) for the full rules.
