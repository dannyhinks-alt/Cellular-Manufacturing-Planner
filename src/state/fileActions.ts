/** Open / Save / export orchestration, including the shared-folder conflict prompt. */
import type { PlannerStore } from './usePlannerStore';
import { download, openProjectFile, saveAs, saveInPlace } from './fileIO';
import { exportCellVsm, cellLabel, vsmFileName } from '../engine/vsmExport';
import { exportCsv } from '../engine/csv';
import { slug } from '../engine/persistence';

export async function openProject(store: PlannerStore): Promise<void> {
  const r = await openProjectFile();
  if (r === null) return;
  if (r === 'invalid') return store.notify('That file is not a .pfa-cells.json project. For a spreadsheet, use Import CSV in Step 2.', 'bad');
  store.replaceProject(r.project, r.fileName);
  store.notify(`Opened ${r.fileName}`, 'good');
}

/** Save in place; returns 'conflict' so the UI can ask "Overwrite or Save Copy As?". */
export async function saveProject(store: PlannerStore, force = false): Promise<'conflict' | 'done'> {
  const r = await saveInPlace(store.project, force);
  if (r === 'conflict') return 'conflict';
  if (r === 'saved') store.notify(`Saved ${store.fileName ?? 'project'}`, 'good');
  if (r === 'failed') store.notify('The linked file could not be written. Choose where to save instead.', 'bad');
  if (r === 'no-handle' || r === 'failed') await saveProjectAs(store);
  return 'done';
}

export async function saveProjectAs(store: PlannerStore, copy = false): Promise<void> {
  const suggested = copy && store.fileName ? store.fileName.replace(/(\.pfa-cells)?\.json$/i, ' (copy).pfa-cells.json') : undefined;
  const { result, fileName } = await saveAs(store.project, suggested);
  if (result === 'cancelled') return;
  store.setFileName(fileName ?? null);
  store.notify(result === 'saved' ? `Saved ${fileName}` : `Downloaded ${fileName}`, 'good');
}

export function exportCell(store: PlannerStore, cell: number): void {
  const vsm = exportCellVsm(store.project, store.analysis, cell);
  if (!vsm) return store.notify('That cell has no parts to export.', 'bad');
  const name = vsmFileName(store.project, cell);
  download(JSON.stringify(vsm, null, 2), name);
  store.notify(`${cellLabel(cell)} exported as ${name}`, 'good');
}

export function exportMatrixCsv(store: PlannerStore): void {
  const name = `${slug(store.project.title, 'cell-study')}-matrix.csv`;
  download(exportCsv(store.project), name, 'text/csv');
  store.notify(`Exported ${name}`, 'good');
}
