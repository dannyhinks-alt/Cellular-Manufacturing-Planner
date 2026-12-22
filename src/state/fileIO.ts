/**
 * Browser file I/O. `.pfa-cells.json` projects use the File System Access API
 * where available: the handle is retained so Save overwrites in place, and
 * `file.lastModified` is checked first so a colleague's edit in a shared folder
 * is never silently clobbered ('conflict' → Overwrite or Save Copy As?).
 * Elsewhere it falls back to a classic <input type=file> + download.
 */
import type { Project } from '../engine/types';
import { parseProjectText, projectFileName, serialiseProject } from '../engine/persistence';

interface FsWritable {
  write(d: string): Promise<void>;
  close(): Promise<void>;
}
interface FsHandle {
  name: string;
  getFile(): Promise<File>;
  createWritable(): Promise<FsWritable>;
}
type Picker<T> = (opts: unknown) => Promise<T>;
type Win = { showOpenFilePicker?: Picker<FsHandle[]>; showSaveFilePicker?: Picker<FsHandle> };
const w = (): Win => window as unknown as Win;

const TYPES = [{ description: 'Cell study (.pfa-cells.json)', accept: { 'application/json': ['.json'] } }];

let active: FsHandle | null = null;
let activeModified: number | null = null;

const aborted = (e: unknown) => e instanceof DOMException && e.name === 'AbortError';

/** Classic hidden <input type=file> picker (works on file:// and mobile). */
export function pickFile(accept: string): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.addEventListener('cancel', () => resolve(null));
    input.click();
  });
}

export type OpenResult = { project: Project; fileName: string } | 'invalid' | null;

export async function openProjectFile(): Promise<OpenResult> {
  const open = w().showOpenFilePicker;
  if (open) {
    try {
      const [h] = await open({ types: TYPES, multiple: false });
      if (!h) return null;
      const file = await h.getFile();
      const project = parseProjectText(await file.text());
      if (!project) return 'invalid';
      active = h;
      activeModified = file.lastModified;
      return { project, fileName: h.name };
    } catch (e) {
      if (aborted(e)) return null;
    }
  }
  const file = await pickFile('.json,application/json');
  if (!file) return null;
  const project = parseProjectText(await file.text());
  if (!project) return 'invalid';
  forgetLinkedFile();
  return { project, fileName: file.name };
}

export type SaveResult = 'saved' | 'downloaded' | 'conflict' | 'cancelled' | 'no-handle' | 'failed';

async function writeTo(h: FsHandle, p: Project): Promise<void> {
  const out = await h.createWritable();
  await out.write(serialiseProject(p));
  await out.close();
  active = h;
  activeModified = (await h.getFile()).lastModified;
}

/** Save in place to the linked file; 'conflict' if it changed on disk since we last read or wrote it. */
export async function saveInPlace(p: Project, force = false): Promise<SaveResult> {
  if (!active) return 'no-handle';
  try {
    const file = await active.getFile();
    if (!force && activeModified !== null && file.lastModified !== activeModified) return 'conflict';
    await writeTo(active, p);
    return 'saved';
  } catch (e) {
    return aborted(e) ? 'cancelled' : 'failed';
  }
}

export function download(text: string, name: string, type = 'application/json'): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/** Save As — picker where supported (and links the new file), else a download. */
export async function saveAs(p: Project, suggested?: string): Promise<{ result: SaveResult; fileName?: string }> {
  const name = suggested ?? projectFileName(p);
  const save = w().showSaveFilePicker;
  if (save) {
    try {
      const h = await save({ suggestedName: name, types: TYPES });
      await writeTo(h, p);
      return { result: 'saved', fileName: h.name };
    } catch (e) {
      if (aborted(e)) return { result: 'cancelled' };
    }
  }
  download(serialiseProject(p), name);
  return { result: 'downloaded', fileName: name };
}

/** Unlink, so a freshly loaded template can never overwrite the previous file. */
export function forgetLinkedFile(): void {
  active = null;
  activeModified = null;
}
