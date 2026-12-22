/** Shared helpers for the offline smoke test. */
import { AsyncLocalStorage } from 'node:async_hooks';
import { createRequire } from 'node:module';

export function loadChromium() {
  try {
    return createRequire(import.meta.url)('playwright').chromium;
  } catch {
    console.error('✖ Playwright not found. Install it with: npm i -D playwright && npx playwright install chromium');
    process.exit(1);
  }
}

/** Which screen size the running check belongs to, so parallel output stays readable. */
export const viewportName = new AsyncLocalStorage();
export const failures = [];
export function check(ok, msg) {
  const line = `[${viewportName.getStore() ?? 'smoke'}] ${msg}`;
  if (!ok) failures.push(line);
  console.log(`  ${ok ? '✔' : '✖'} ${line}`);
}

export const id = (x) => `[data-testid="${x}"]`;
export const text = async (page, x) => (await page.locator(id(x)).first().textContent()).trim();

export async function inViewport(page, sel) {
  const b = await page.locator(sel).first().boundingBox();
  const v = page.viewportSize();
  return !!b && b.x >= -0.5 && b.y >= -0.5 && b.x + b.width <= v.width + 0.5 && b.y + b.height <= v.height + 0.5;
}

/** Tap something that may be scrolled out of a one-line toolbar. */
export async function tap(page, sel) {
  await page.locator(sel).first().scrollIntoViewIfNeeded();
  await page.locator(sel).first().click();
}

export const step = (page, n) => tap(page, `${id('step-slicer')} button:nth-child(${n})`);
export const view = (page, n) => tap(page, `${id('view-slicer')} button:nth-child(${n})`);

export async function menu(page, name, item) {
  await tap(page, id(name));
  await page.locator(`${id(`${name}-panel`)} [role="menuitem"]`, { hasText: item }).first().click();
}

/** A fake shared folder, so in-place save and conflict detection run through the real UI. */
export function fakeSharedFolder() {
  const disk = { text: '', modified: 1000, name: 'shared.pfa-cells.json', writes: 0 };
  window.__disk = disk;
  const handle = {
    get name() { return disk.name; },
    getFile: async () => ({ text: async () => disk.text, lastModified: disk.modified, name: disk.name }),
    createWritable: async () => ({ write: async (t) => { disk.text = t; }, close: async () => { disk.modified += 1; disk.writes += 1; } }),
  };
  window.showSaveFilePicker = async (o) => { disk.name = o.suggestedName; return handle; };
  window.showOpenFilePicker = async () => [handle];
}
