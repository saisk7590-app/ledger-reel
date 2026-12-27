import { ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight } from 'lucide-react';

// Single responsibility: ⏮ ◀ ▶ ⏭. Nothing else.
interface PaginationControlsProps {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
}

export function PaginationControls({ page, pageCount, onChange }: PaginationControlsProps) {
  const btn = 'rounded-card border border-border p-1.5 text-muted hover:bg-accent-soft disabled:opacity-40 disabled:hover:bg-transparent';
  return (
    <div className="flex items-center gap-1">
      <button className={btn} disabled={page <= 1} onClick={() => onChange(1)} aria-label="First page">
        <ChevronsLeft size={15} />
      </button>
      <button className={btn} disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page">
        <ChevronLeft size={15} />
      </button>
      <button className={btn} disabled={page >= pageCount} onClick={() => onChange(page + 1)} aria-label="Next page">
        <ChevronRight size={15} />
      </button>
      <button className={btn} disabled={page >= pageCount} onClick={() => onChange(pageCount)} aria-label="Last page">
        <ChevronsRight size={15} />
      </button>
    </div>
  );
}
