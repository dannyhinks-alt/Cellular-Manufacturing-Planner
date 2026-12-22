import { useEffect, useState } from 'react';
import { PlannerProvider, usePlanner } from './state/PlannerContext';
import { openProject, saveProject, saveProjectAs } from './state/fileActions';
import { TopBar } from './components/chrome/TopBar';
import { ImportModal } from './components/chrome/ImportModal';
import { SaveConflictDialog } from './components/chrome/SaveConflictDialog';
import { Toasts } from './components/chrome/Toasts';
import { PqStep } from './components/pq/PqStep';
import { MatrixStep } from './components/matrix/MatrixStep';
import { ExceptionStep } from './components/exceptions/ExceptionStep';
import { CapacityStep } from './components/capacity/CapacityStep';
import { Inspector } from './components/inspector/Inspector';
import { BottomBar } from './components/drawers/BottomBar';
import { MethodGuide } from './components/guide/MethodGuide';
import { KpiGuide } from './components/guide/KpiGuide';
import { TooltipLayer } from './components/ui/TooltipLayer';

type ModalId = 'guide' | 'kpi' | 'import' | 'conflict';

function Shell() {
  const store = usePlanner();
  const [modal, setModal] = useState<ModalId | null>(null);
  const close = () => setModal(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement | null)?.closest('input:not([type=range]):not([type=checkbox]), textarea, select');
      const key = e.key.toLowerCase();
      if (e.ctrlKey || e.metaKey) {
        if (key === 's') {
          e.preventDefault();
          saveProject(store).then((r) => r === 'conflict' && setModal('conflict'));
        } else if (key === 'o') {
          e.preventDefault();
          openProject(store);
        } else if (!typing && (key === 'z' || key === 'y')) {
          e.preventDefault();
          if (key === 'y' || e.shiftKey) store.redo();
          else store.undo();
        }
      } else if (e.key === 'Escape' && !modal && !document.querySelector('[role="menu"]')) store.select(null);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [store, modal]);

  return (
    <div className="flex h-full flex-col overflow-hidden bg-white" data-testid="app">
      <TopBar onGuide={() => setModal('guide')} onKpi={() => setModal('kpi')} onImport={() => setModal('import')} onConflict={() => setModal('conflict')} />
      <div className="flex min-h-0 flex-1">
        <main className="flex min-w-0 flex-1 flex-col" data-testid="workspace">
          {store.step === 1 && <PqStep />}
          {store.step === 2 && <MatrixStep onImport={() => setModal('import')} />}
          {store.step === 3 && <ExceptionStep />}
          {store.step === 4 && <CapacityStep />}
        </main>
        <Inspector />
      </div>
      <BottomBar />
      {modal === 'guide' && <MethodGuide onClose={close} />}
      {modal === 'kpi' && <KpiGuide onClose={close} />}
      {modal === 'import' && <ImportModal onClose={close} />}
      {modal === 'conflict' && (
        <SaveConflictDialog
          fileName={store.fileName}
          onCancel={close}
          onOverwrite={() => (close(), saveProject(store, true))}
          onSaveCopy={() => (close(), saveProjectAs(store, true))}
        />
      )}
      <Toasts />
      <TooltipLayer />
    </div>
  );
}

export default function App() {
  return (
    <PlannerProvider>
      <Shell />
    </PlannerProvider>
  );
}
