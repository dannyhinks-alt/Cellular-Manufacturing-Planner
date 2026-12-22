import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

interface Props {
  fileName: string | null;
  onOverwrite: () => void;
  onSaveCopy: () => void;
  onCancel: () => void;
}

/** Shared-folder protection: the file changed on disk since we opened or last saved it. */
export function SaveConflictDialog({ fileName, onOverwrite, onSaveCopy, onCancel }: Props) {
  return (
    <Modal title="Overwrite or Save Copy As?" subtitle={fileName ?? undefined} onClose={onCancel} testId="save-conflict">
      <p className="text-[13px] leading-relaxed text-slate-700">
        <b>{fileName ?? 'This file'}</b> has changed since you opened it, probably because a colleague saved it. Overwriting replaces their changes with yours.
      </p>
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <Button onClick={onCancel}>Cancel</Button>
        <Button kind="danger" onClick={onOverwrite}>Overwrite</Button>
        <Button kind="primary" onClick={onSaveCopy}>Save Copy As…</Button>
      </div>
    </Modal>
  );
}
