// Table-scoped empty state (kept separate from components/ui/EmptyState
// so table-specific copy/spacing can diverge without touching the generic one).
interface TableEmptyStateProps {
  title?: string;
  description?: string;
}

export function TableEmptyState({
  title = 'No results',
  description = 'Try adjusting your search or filters.',
}: TableEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-14 text-center">
      <p className="text-sm font-medium text-text">{title}</p>
      <p className="mt-1 text-xs text-muted">{description}</p>
    </div>
  );
}
