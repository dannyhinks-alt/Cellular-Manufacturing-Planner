import { applyClear, CLEAR_OPS } from '../../engine/clearOps';
import { starterFor, TEMPLATES } from '../../engine/templates';
import { exportMatrixCsv, openProject, saveProject, saveProjectAs } from '../../state/fileActions';
import { forgetLinkedFile } from '../../state/fileIO';
import { usePlanner } from '../../state/PlannerContext';
import { Dropdown, MenuItem, MenuSep } from '../ui/Dropdown';

export function FileMenu({ onConflict, onImport }: { onConflict: () => void; onImport: () => void }) {
  const store = usePlanner();
  const save = async () => {
    if ((await saveProject(store)) === 'conflict') onConflict();
  };
  return (
    <Dropdown label="File: Open / Save" tip="Open or save a .pfa-cells.json study. Safe in shared folders." testId="menu-file" width={300}>
      {(close) => (
        <>
          <MenuItem label="Open .pfa-cells.json…" kbd="Ctrl+O" hint="Load a saved cell study." onClick={() => (close(), openProject(store))} />
          <MenuItem label="Save" kbd="Ctrl+S" hint={store.fileName ? `Save to ${store.fileName}. Checks for colleagues’ edits first.` : 'Choose where to save the first time.'} onClick={() => (close(), save())} />
          <MenuItem label="Save As…" hint="Save to a new file, or download it where the browser cannot write files." onClick={() => (close(), saveProjectAs(store))} />
          <MenuSep />
          <MenuItem label="Import CSV / table…" hint="Paste from Excel, or load a .csv or .json file." onClick={() => (close(), onImport())} />
          <MenuItem label="Export matrix as CSV" hint="Volumes, routing order and times. Can be imported again." onClick={() => (close(), exportMatrixCsv(store))} />
        </>
      )}
    </Dropdown>
  );
}

export function TemplatesMenu() {
  const { replaceProject, notify } = usePlanner();
  return (
    <Dropdown label="Templates" tip="Load a realistic starter dataset. Undo brings your own work back." testId="menu-templates" width={320}>
      {(close) =>
        TEMPLATES.map((t) => (
          <MenuItem key={t.id} label={t.label} hint={t.hint} onClick={() => (close(), replaceProject(t.build()), notify(`${t.label} loaded. Undo to go back.`, 'good'))} />
        ))
      }
    </Dropdown>
  );
}

export function ClearMenu() {
  const { commit, project, replaceProject, select, setView, setFileName, notify } = usePlanner();
  return (
    <Dropdown label="Clear / Reset" tip="Four ways to clear or reset. Every one can be undone." testId="menu-clear" width={310}>
      {(close) =>
        CLEAR_OPS.map((c) => (
          <MenuItem
            key={c.op}
            label={c.label}
            hint={c.hint}
            danger={c.danger}
            onClick={() => {
              close();
              if (c.op === 'reset') replaceProject(starterFor(project.templateId));
              else commit((p) => applyClear(p, c.op, starterFor));
              if (c.op === 'matrix') {
                forgetLinkedFile();
                setFileName(null);
              }
              if (c.op === 'clustering' || c.op === 'matrix') setView('raw');
              select(null);
              notify(`${c.label}: done. Undo to reverse it.`);
            }}
          />
        ))
      }
    </Dropdown>
  );
}
