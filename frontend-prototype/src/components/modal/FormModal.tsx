import { ReactNode } from 'react';
import { X } from 'lucide-react';
import { Button } from '@components/ui';

// Generic "Add / Edit" shell used by every module's create/edit form —
// replaces the ~8 near-identical modal forms in the original prototype.
// Modules pass their own field layout as `children`.
interface FormModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  /** Id of the <form> rendered inside `children` — the Save button submits
   *  it via `form={formId}` so the module's own form owns validation/submit,
   *  and FormModal never needs to know about a module's fields. */
  formId: string;
  submitLabel?: string;
  isSubmitting?: boolean;
  children: ReactNode;
}

export function FormModal({
  open, title, onClose, formId, submitLabel = 'Save', isSubmitting, children,
}: FormModalProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-card border border-border bg-surface">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="text-sm font-semibold text-text">{title}</h2>
          <button onClick={onClose} className="text-muted hover:text-text">
            <X size={16} />
          </button>
        </div>
        <div className="max-h-[60vh] space-y-3 overflow-y-auto px-5 py-4">{children}</div>
        <div className="flex justify-end gap-2 border-t border-border px-5 py-3">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" form={formId} disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : submitLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
