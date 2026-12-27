import { Pencil, Trash2 } from 'lucide-react';

interface ActionsCellProps {
  onEdit?: () => void;
  onDelete?: () => void;
}

// Shared row-actions renderer — DataTable adds this as its last column
// whenever a screen passes onEdit/onDelete, so no module reimplements
// its own edit/delete icon pair.
export function ActionsCell({ onEdit, onDelete }: ActionsCellProps) {
  return (
    <div className="flex items-center justify-end gap-1">
      {onEdit && (
        <button
          onClick={(e) => { e.stopPropagation(); onEdit(); }}
          className="rounded-card p-1.5 text-muted hover:bg-accent-soft hover:text-accent"
          aria-label="Edit"
        >
          <Pencil size={14} />
        </button>
      )}
      {onDelete && (
        <button
          onClick={(e) => { e.stopPropagation(); onDelete(); }}
          className="rounded-card p-1.5 text-muted hover:bg-danger-soft hover:text-danger"
          aria-label="Delete"
        >
          <Trash2 size={14} />
        </button>
      )}
    </div>
  );
}
