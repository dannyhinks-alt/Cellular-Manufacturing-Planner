# CLAUDE.md — Cellular-Manufacturing-Planner Architectural & UX Constitution

## 1. Mission & Lean Ecosystem Integration
- **Purpose:** Standalone single-file HTML engineering & Lean layout tool that automates the complete 5-step **Cellular Manufacturing & Production Flow Analysis (PFA)** workflow:
  1. **P–Q (Product–Quantity) Pareto Analysis:** Classifies parts into **Runners** (dedicated flow lines), **Repeaters** (prime cellular manufacturing candidates), and **Strangers** (job-shop / outlier pool) with adjustable volume cutoff sliders.
  2. **Part-Machine Incidence Matrix (`Part ID × Machine`):** Interactive grid + CSV/tabular paste & `.csv`/`.json` import.
  3. **Automated Clustering Engine (Rank Order Clustering / ROC):** Rearranges rows and columns into diagonal **Part-Family Machine Cells** (`Cell 1`, `Cell 2`, ...) and computes **Grouping Efficiency (`Γ %`)**, **Machine Utilisation**, and **Inter-Cell Moves**.
  4. **Interactive Exception Resolver:** Highlights off-diagonal exceptions and lets users resolve them via **Duplicate Machine** (tracking CapEx vs. travel saved), **Designate Shared Monument** (e.g., Heat Treat / Paint Booth), or **Outsource / Redesign Step**.
  5. **Cell Takt Time, Capacity & SMED Verification:** Calculates per-cell `Takt Time`, `Run + Changeover (C/O) Load %`, required machine count, and SMED savings—plus **1-Click Export Cell to `.vsm.json`** compatible with both `Lean-VSM` and `Enterprise-VSM-Control`.
- **Zero-Server Single-File Delivery:** Must compile cleanly to a standalone, zero-dependency `dist-offline/index.html` (`vite-plugin-singlefile`) that runs directly via `file://` in Chrome, Edge, Safari, and mobile browsers. Always rebuild `dist-offline/index.html` and force-add it (`git add -f dist-offline/index.html`) before committing.

## 2. Hard Architectural & Code Quality Rules
- **Strict File Size Limit:** Every file in `src/` MUST be `<= 250 lines`. Run `npm run check:structure` before every commit.
- **Pure Engine Isolation:** Everything in `src/engine/` MUST be 100% pure TypeScript with **zero** React, DOM, or UI imports, and **zero** imports reaching outside `src/engine/`. Guard all math against `NaN`, empty matrices, and zero-demand edge cases.
- **Shared Formatters:** Never duplicate percentage (`Γ %`, `Load %`) or time unit formatting across components—use a single shared formatter (`src/utils/formatters.ts`) where values in `0–100` points format once as `95%` (never `9,500%`).

## 3. Beginner-Friendly Guidance, KPI Reference & Hover Coaching
- **Interactive `Methodology & Schematic Guide` Modal (`? How It Works`):** Written so someone new to Production Flow Analysis (PFA) and Rank Order Clustering understands the entire 5-step journey visually: P–Q filtering → Incidence Matrix → Diagonal Clustering → Exception Resolution → Takt & Cell Sizing.
- **World-Class `KPI & Algorithm Guide` Modal + Universal Hover Tooltips:** Every metric (`Grouping Efficiency Γ`, `P–Q Runner/Repeater/Stranger Cutoffs`, `Takt Time`, `SMED Setup Ratio`, `Inter-Cell Travel Score`), slicer, and exception button has a plain-English hover tooltip, and **`KPI & Algorithm Guide`** opens structured cards with **What it is**, **Formula**, **When to use**, **When NOT to use (common traps)**, and authoritative citations (*Burbidge — Production Flow Analysis*, *King — Rank Order Clustering*, *Chandrasekharan & Rajagopalan — Grouping Efficiency*, *Hopp & Spearman — Factory Physics*, *Shingo — SMED*, *Rother & Shook*).

## 4. Non-Negotiable UI, Layout & Slicer Rules (Zero Regression)
- **Sticky Modal Headers & Mobile "← Back to Map / Matrix" Footers:** Every modal (`Methodology & Guide`, `KPI & Algorithm Guide`, `CSV Import`) MUST have a `sticky top-0 z-20` header with a `>= 40px` close button AND a `sticky bottom-0 z-20 sm:hidden` mobile footer with a prominent **`← Back to Workspace`** button so users can never get stuck scrolled inside a long guide.
- **Full `100%` Width Workspace:** Never reserve empty screen width for a closed Inspector panel (`selectedItem === null`). On mobile/narrow viewports (`< 768px`), render the Inspector as a bottom sheet (`fixed inset-x-0 bottom-0 z-40 max-h-[75vh]`).
- **Unclipped Viewport Dropdowns:** All dropdown menus (`File: Open / Save ▾`, `Clear / Reset ▾`, `Templates ▾`) MUST use fixed viewport positioning so scrollable headers never clip them, and close cleanly on outside tap or `Escape`.
- **Slicers & Mobile Touch Targets:** Every slicer pill (`1. P-Q Analysis | 2. Matrix & Clustering | 3. Exceptions & Layout | 4. Cell Takt & Capacity`, `Unclustered Raw | Clustered Cells | Before vs. After Delta`, `All Parts | Repeaters Only`), filter button, and drawer toggle MUST have `>= 36px` touch height on coarse pointers, visible keyboard focus rings, `aria-pressed` states, and plain-English hover tooltips.
- **Direct Shared-Folder Save & Granular Clear:** Direct `.pfa-cells.json` save/open (File System Access API overwrite + `lastModified` conflict check + fallback download) and 4-option `Clear / Reset ▾` menu (`Clear Clustering & Exceptions`, `Clear Volumes & Times`, `Clear Entire Matrix`, `Reset to Starter Dataset`) with `Undo / Redo`.

## 5. Mandatory Verification Gate Before Every Push
Before committing and pushing any branch, you MUST run and pass all 4 gates:
1. `tsc --noEmit`
2. `npm test` (including Rank Order Clustering diagonal convergence, Grouping Efficiency `Γ`, exception resolution ripple math, `.vsm.json` cell export, `.pfa-cells.json` round-trip persistence, and edge-case `NaN` sweeps)
3. `npm run check:structure` (`<= 250 lines` + pure `src/engine/`)
4. `npm run build:offline` + headless Playwright smoke test on `dist-offline/index.html` (`file://`) at both `390×844` (mobile) and `1440×900` (desktop) confirming zero console errors, zero clipped menus, sticky modal exit buttons, and zero header overflow.
