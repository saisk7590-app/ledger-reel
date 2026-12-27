import { Button } from '@components/ui';

interface DeleteDialogProps {
  open: boolean;
  itemLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function DeleteDialog({ open, itemLabel, onConfirm, onCancel }: DeleteDialogProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="w-80 rounded-card border border-border bg-surface p-5">
        <p className="text-sm font-semibold text-text">Delete {itemLabel}?</p>
        <p className="mt-1 text-xs text-muted">This can't be undone.</p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="ghost" onClick={onCancel}>Cancel</Button>
          <Button variant="danger" onClick={onConfirm}>Delete</Button>
        </div>
      </div>
    </div>
  );
}
