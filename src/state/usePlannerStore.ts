/**
 * The single app store: an undoable Project plus step / view / selection state.
 * Every edit goes through `commit`, so `analyse` re-runs the whole 5-step
 * pipeline on each change.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Project } from '../engine/types';
import { analyse } from '../engine/analyse';
import { initHistory, pushHistory, redo as redoH, undo as undoH, type History } from '../engine/history';
import { parseProjectText, serialiseProject } from '../engine/persistence';
import { flagship } from '../engine/templates';
import { forgetLinkedFile } from './fileIO';

const KEY = 'cellular-manufacturing-planner:project:v1';
const COALESCE_MS = 900;

export type Step = 1 | 2 | 3 | 4;
export type ViewMode = 'raw' | 'clustered' | 'delta';
export type Selection = { kind: 'part'; id: string } | { kind: 'machine'; id: string } | { kind: 'op'; partId: string; machineId: string } | { kind: 'settings' };

export interface Toast {
  id: number;
  text: string;
  tone: 'info' | 'good' | 'bad';
}

function loadLocal(): Project | null {
  try {
    const t = localStorage.getItem(KEY);
    return t ? parseProjectText(t) : null;
  } catch {
    return null;
  }
}

/** Drop a selection whose part or machine no longer exists (after undo, delete, import). */
function liveSelection(s: Selection | null, p: Project): Selection | null {
  if (!s || s.kind === 'settings') return s;
  const part = (id: string) => p.parts.some((x) => x.id === id);
  const machine = (id: string) => p.machines.some((x) => x.id === id);
  if (s.kind === 'part') return part(s.id) ? s : null;
  if (s.kind === 'machine') return machine(s.id) ? s : null;
  return part(s.partId) && machine(s.machineId) ? s : null;
}

export function usePlannerStoreImpl() {
  const [hist, setHist] = useState<History<Project>>(() => initHistory(loadLocal() ?? flagship()));
  const [step, setStepRaw] = useState<Step>(2);
  const [view, setView] = useState<ViewMode>('clustered');
  const [selected, setSelection] = useState<Selection | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const last = useRef<{ tag: string; at: number } | null>(null);
  const project = hist.present;
  const analysis = useMemo(() => analyse(project), [project]);
  const selection = useMemo(() => liveSelection(selected, project), [selected, project]);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, serialiseProject(project));
    } catch {
      /* storage disabled — keep working in memory */
    }
  }, [project]);

  /** Apply a project transform. Edits sharing a `tag` within 0.9 s coalesce into ONE undo step. */
  const commit = useCallback((fn: (p: Project) => Project, tag?: string) => {
    const now = Date.now();
    const coalesce = !!tag && last.current?.tag === tag && now - last.current.at < COALESCE_MS;
    last.current = tag ? { tag, at: now } : null;
    setHist((h) => {
      const next = fn(h.present);
      if (next === h.present) return h;
      return coalesce ? { ...h, present: next } : pushHistory(h, next);
    });
  }, []);

  const notify = useCallback((text: string, tone: Toast['tone'] = 'info') => {
    const id = Date.now() + Math.random();
    setToasts([{ id, text, tone }]); // latest only, so messages never pile up over the work
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2800);
  }, []);

  /** Swap in a whole project. Without a file name the old file link is dropped. */
  const replaceProject = useCallback((p: Project, name: string | null = null) => {
    last.current = null;
    if (name === null) forgetLinkedFile();
    setHist((h) => pushHistory(h, p));
    setSelection(null);
    setFileName(name);
    setView(p.clustered ? 'clustered' : 'raw');
  }, []);

  const setStep = useCallback((s: Step) => {
    setStepRaw(s);
    setSelection(null);
  }, []);
  const undo = useCallback(() => {
    last.current = null;
    setHist(undoH);
  }, []);
  const redo = useCallback(() => {
    last.current = null;
    setHist(redoH);
  }, []);

  return {
    project, analysis, step, setStep, view, setView, selection, select: setSelection, fileName, setFileName,
    commit, replaceProject, undo, redo, canUndo: hist.past.length > 0, canRedo: hist.future.length > 0, toasts, notify,
  };
}

export type PlannerStore = ReturnType<typeof usePlannerStoreImpl>;
