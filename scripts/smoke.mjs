#!/usr/bin/env node
/**
 * Gate 4: headless smoke test of the zero-server build (dist-offline/index.html
 * over file://) at mobile 390×844 and desktop 1440×900. Fails on any console
 * error, clipped menu, header overflow, lost modal exit or broken workflow step.
 */
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { check, failures, fakeSharedFolder, id, inViewport, loadChromium, menu, step, tap, text, view, viewportName } from './smoke-lib.mjs';

const chromium = loadChromium();
const FILE = resolve('dist-offline/index.html');
if (!existsSync(FILE)) {
  console.error('✖ dist-offline/index.html missing. Run npm run build:offline first.');
  process.exit(1);
}
const OUT = process.env.SMOKE_OUT || join(tmpdir(), 'cmp-smoke');
mkdirSync(OUT, { recursive: true });

async function layout(page, vp) {
  const d = await page.evaluate(() => {
    const box = (t) => document.querySelector(`[data-testid="${t}"]`);
    return { page: document.documentElement.scrollWidth - innerWidth, head: box('topbar').getBoundingClientRect(), over: box('topbar-row').scrollWidth - box('topbar-row').clientWidth, work: box('workspace').getBoundingClientRect().width };
  });
  check(d.page <= 0, 'no horizontal page overflow');
  check(d.head.width <= vp.width && d.head.height <= 100, `header stays within the screen on two rows (${Math.round(d.head.height)}px)`);
  if (vp.width >= 1440) check(d.over <= 0, 'desktop header fits without scrolling');
  check(Math.abs(d.work - vp.width) <= 1, 'workspace uses 100% width with the inspector closed');
  check((await page.locator('[data-testid^="drawer-"]').count()) === 0, 'summary drawers collapsed by default');
}

async function menus(page, vp) {
  for (const m of ['menu-file', 'menu-templates', 'menu-clear']) {
    await tap(page, id(m));
    check(await inViewport(page, id(`${m}-panel`)), `${m} is not clipped`);
    check((await page.locator(id(`${m}-panel`)).evaluate((e) => getComputedStyle(e).position)) === 'fixed', `${m} is viewport-fixed`);
    await page.keyboard.press('Escape');
    check((await page.locator(id(`${m}-panel`)).count()) === 0, `${m} closes on Escape`);
    await tap(page, id(m));
    await page.mouse.click(vp.width - 6, vp.height / 2);
    check((await page.locator(id(`${m}-panel`)).count()) === 0, `${m} closes on outside tap`);
  }
  await tap(page, id('menu-clear'));
  check((await page.locator(`${id('menu-clear-panel')} [role="menuitem"]`).count()) === 4, 'Clear / Reset has four options');
  await page.keyboard.press('Escape');
}

async function modals(page, mobile) {
  for (const [btn, name] of [['btn-guide', 'Methodology guide'], ['btn-kpi', 'KPI guide'], ['btn-import', 'CSV import']]) {
    for (const exit of ['button', 'escape']) {
      await tap(page, id(btn));
      await page.locator('[role="dialog"]').waitFor();
      await page.waitForTimeout(260);
      const s = await page.locator('[role="dialog"]').evaluate((d) => ((d.scrollTop = d.scrollHeight), { moved: d.scrollTop, top: d.getBoundingClientRect().top, z: getComputedStyle(d.querySelector('header')).zIndex }));
      if (exit === 'escape') {
        await page.keyboard.press('Escape');
        check((await page.locator('[role="dialog"]').count()) === 0, `${name}: Escape closes it`);
        continue;
      }
      const head = await page.locator(id('modal-header')).boundingBox();
      const x = await page.locator(id('modal-close')).boundingBox();
      if (btn !== 'btn-import') check(s.moved > 100, `${name}: scrolls inside the modal (${Math.round(s.moved)}px)`);
      check(Math.abs(head.y - s.top) <= 1 && s.z === '20' && (await inViewport(page, id('modal-close'))), `${name}: header and close button stay on screen at the bottom`);
      check(x.width >= 40 && x.height >= 40, `${name}: close button is at least 40px`);
      const foot = page.locator(id('modal-back-footer'));
      check((await foot.isVisible()) === mobile, `${name}: “← Back to Workspace” footer ${mobile ? 'shown on mobile' : 'hidden on desktop'}`);
      if (mobile) {
        check((await inViewport(page, id('modal-back-footer'))) && (await foot.textContent()).includes('← Back to Workspace'), `${name}: footer button is reachable`);
        await foot.click();
      } else await page.click(id('modal-close'));
      check((await page.locator('[role="dialog"]').count()) === 0, `${name}: button returns to the workspace`);
    }
  }
}

/** Every template on every step: no overflow, no NaN, a tooltip on every control, 36px touch targets. */
async function sweep(page, touch) {
  const bad = [];
  for (let t = 0; t < 4; t += 1) {
    await tap(page, id('menu-templates'));
    await page.locator(`${id('menu-templates-panel')} [role="menuitem"]`).nth(t).click();
    for (let n = 1; n <= 4; n += 1) {
      await step(page, n);
      const issues = await page.evaluate((isTouch) => {
        const label = (e) => (e.textContent || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 40);
        const out = [];
        if (document.documentElement.scrollWidth > innerWidth) out.push('page overflow');
        if (/NaN|Infinity|undefined/.test(document.body.innerText)) out.push('NaN on screen');
        for (const e of document.querySelectorAll('button, input, select, summary')) {
          if (!e.getClientRects().length) continue;
          if (!e.closest('[data-tip]')) out.push(`no tooltip: ${label(e)}`);
          if (isTouch && e.getBoundingClientRect().height < 35.5) out.push(`small target: ${label(e)}`);
        }
        return out;
      }, touch);
      bad.push(...issues.map((i) => `template ${t + 1} step ${n}: ${i}`));
    }
  }
  check(bad.length === 0, `4 templates × 4 steps: no overflow, no NaN, a tooltip on every control${touch ? ', 36px touch targets' : ''}${bad.length ? ` — ${bad.slice(0, 5).join('; ')}` : ''}`);
  await menu(page, 'menu-templates', 'Precision Rotational');
  await step(page, 2);
}

async function workflow(page, vp) {
  // Flagship: solved on load, raw one tap away.
  check((await text(page, 'kpi-gamma-value')) === '89%' && (await text(page, 'kpi-exceptions-value')) === '0', 'flagship clustered: Γ 89%, 0 unresolved exceptions');
  await view(page, 1);
  check((await text(page, 'kpi-gamma-value')) === '42%' && (await text(page, 'kpi-exceptions-value')) === '11', 'flagship raw: Γ 42%, 11 exceptions');
  check((await page.locator(`${id('matrix')} [data-mark="exception"]`).count()) === 11, 'raw matrix marks all 11');
  await view(page, 3);
  check((await page.locator(id('matrix-before')).isVisible()) && (await page.locator(id('matrix-after')).count()) === 1, 'Before vs. After shows both matrices');

  // Practice from raw: ROC, then one of each resolution.
  await menu(page, 'menu-templates', 'practice from raw');
  await tap(page, id('run-roc'));
  check((await text(page, 'kpi-exceptions-value')) === '5', 'Run ROC forms cells with 5 exceptions left');
  await step(page, 3);
  const card = (n) => page.locator(id('exception-card'), { hasText: n });
  await card('Heat Treat Furnace').locator(id('resolve-monument')).click();
  check((await text(page, 'open-count')).startsWith('3 '), 'Shared Monument clears the furnace exceptions');
  await card('Drill & Tap Centre').locator(id('resolve-outsource')).click();
  check((await text(page, 'open-count')).includes('No unresolved'), 'Outsource / Redesign clears the drill exceptions');
  await tap(page, 'button[aria-label="Undo"]');
  await card('Drill & Tap Centre').locator(id('resolve-duplicate')).click();
  check((await text(page, 'kpi-gamma-value')) === '89%' && (await text(page, 'total-capex')) === '£18,000', 'Undo, then Duplicate Machine: Γ 89% for £18,000');
  await tap(page, `${id('decision-list')} ${id('reopen')}`);
  check((await text(page, 'open-count')).startsWith('2 '), 'Reopen brings the exceptions back');
  await tap(page, id('resolve-all'));
  check((await text(page, 'kpi-exceptions-value')) === '0', 'Apply all recommended clears the rest');

  // Capacity, SMED, export.
  await step(page, 4);
  check((await page.locator('[data-testid^="cap-cell-"]').count()) === 3 && (await page.locator(id('cap-shared')).count()) === 1, 'capacity shows 3 cells and the shared monument');
  check(/^[\d.]+ (s|min|h)$/.test(await text(page, 'takt')), `takt time shown (${await text(page, 'takt')})`);
  await page.locator(id('smed')).fill('50');
  check((await text(page, 'smed-impact')).startsWith('Frees'), 'SMED slider reports hours freed');
  const [dl] = await Promise.all([page.waitForEvent('download'), tap(page, id('export-vsm-1'))]);
  const vsm = JSON.parse(readFileSync(await dl.path(), 'utf8'));
  check(dl.suggestedFilename().endsWith('-cell-1.vsm.json') && vsm.version === 1 && vsm.current.steps.length >= 3 && !!vsm.future, `1-click export: ${dl.suggestedFilename()}`);

  // P–Q filter feeds the matrix.
  await step(page, 1);
  await tap(page, `${id('filter-slicer')} button:nth-child(2)`);
  check((await text(page, 'included-count')).startsWith('7 of 14'), 'Repeaters Only sends 7 of 14 parts');
  await page.locator(id('cut-runner')).fill('70');
  check((await page.locator(id('class-runner')).textContent()).includes('Runners: 7'), 'cut-off slider reclassifies parts (P-203 starts at 69.0%, so 7 Runners at 70%)');
  await tap(page, `${id('filter-slicer')} button:nth-child(1)`);

  // Inspector and editing.
  await step(page, 2);
  await view(page, 2);
  await tap(page, `${id('matrix')} [data-mark="one"]`);
  const box = await page.locator(id('inspector')).boundingBox();
  if (vp.width < 768) check(box.width >= vp.width - 1 && box.height <= vp.height * 0.75 + 1 && box.y + box.height >= vp.height - 1, 'inspector is a bottom sheet of at most 75vh');
  else check(Math.round(box.width) === 340, 'inspector is a side panel');
  await page.click(id('inspector-close'));
  await tap(page, `${id('mode-slicer')} button:nth-child(2)`);
  const ones = () => page.locator(`${id('matrix')} [data-mark="one"]`).count();
  const n = await ones();
  await tap(page, `${id('matrix')} [data-mark="void"]`);
  check((await ones()) === n + 1, 'Edit 1s turns a void into a 1');

  // Import.
  await tap(page, id('btn-import'));
  await page.fill(id('import-text'), 'nonsense');
  check(await page.locator(id('import-error')).isVisible(), 'import explains a bad paste');
  await page.click(id('import-example'));
  await page.click(id('import-apply'));
  check((await page.locator(`${id('matrix')} tbody tr`).count()) === 4 && (await page.locator(id('run-roc')).isVisible()), 'pasted table becomes a raw matrix, ready for ROC');
  await menu(page, 'menu-clear', 'Clear Entire Matrix');
  check(await page.locator(id('empty-matrix')).isVisible(), 'Clear Entire Matrix shows a helpful empty state');
  await tap(page, 'button[aria-label="Undo"]');
  check((await page.locator(`${id('matrix')} tbody tr`).count()) === 4, 'Undo restores it');
  await menu(page, 'menu-templates', 'Precision Rotational');

  for (const d of ['delta', 'roster', 'decisions', 'outside']) {
    await tap(page, id(`toggle-${d}`));
    check(await page.locator(id(`drawer-${d}`)).isVisible(), `drawer “${d}” opens`);
  }
  await tap(page, id('toggle-outside'));
}

async function sharedFolder(page) {
  await menu(page, 'menu-file', 'Save As');
  await page.waitForFunction(() => window.__disk.writes === 1);
  await page.evaluate(() => (window.__disk.modified = 5000)); // a colleague saves the same file
  await menu(page, 'menu-file', /^Save(?! As)/);
  await page.locator(id('save-conflict')).waitFor();
  check((await page.evaluate(() => window.__disk.writes)) === 1, 'changed file is not overwritten silently: “Overwrite or Save Copy As?”');
  await page.locator(`${id('save-conflict')} button`, { hasText: /^Overwrite$/ }).click();
  await page.waitForFunction(() => window.__disk.writes === 2);
  await menu(page, 'menu-file', 'Open .pfa-cells.json');
  await page.waitForTimeout(150);
  check((await text(page, 'kpi-gamma-value')) === '89%', 'saved .pfa-cells.json reopens with the same result');
}

async function run(name, opts) {
  const vp = opts.viewport;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...opts, acceptDownloads: true });
  await ctx.addInitScript(fakeSharedFolder);
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('request', (r) => /^https?:/.test(r.url()) && errors.push(`network request: ${r.url()}`));
  try {
    await page.goto(`file://${FILE}`);
    await page.waitForSelector(id('matrix'));
    await layout(page, vp);
    await page.screenshot({ path: join(OUT, `${name}.png`) });
    await menus(page, vp);
    await modals(page, vp.width < 640);
    await sweep(page, !!opts.hasTouch);
    await workflow(page, vp);
    await sharedFolder(page);
  } catch (e) {
    check(false, `${name}: stopped early — ${String(e).split('\n')[0]}`);
    await page.screenshot({ path: join(OUT, `${name}-failed.png`) });
  }
  check(errors.length === 0, `zero console errors and zero network requests${errors.length ? `: ${errors.join(' | ')}` : ''}`);
  await browser.close();
}

// Separate browsers, so the two screen sizes can run side by side.
await Promise.all([
  viewportName.run('mobile', () => run('mobile', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })),
  viewportName.run('desktop', () => run('desktop', { viewport: { width: 1440, height: 900 } })),
]);
console.log(`\nScreenshots: ${OUT}`);
if (failures.length) {
  console.error(`\n✖ Smoke test failed (${failures.length}):\n  ${failures.join('\n  ')}`);
  process.exit(1);
}
console.log('\n✔ Smoke test passed on mobile 390×844 and desktop 1440×900 (file://).');
