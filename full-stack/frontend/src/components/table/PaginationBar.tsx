import { ItemsPerPageDropdown } from './ItemsPerPageDropdown';
import { PaginationInfo } from './PaginationInfo';
import { PaginationControls } from './PaginationControls';

// Composition only — PaginationBar owns no display logic itself.
// It just arranges the three single-purpose pieces below it.
interface PaginationBarProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

export function PaginationBar({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
}: PaginationBarProps) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="flex items-center justify-between border-t border-border px-4 py-3">
      <ItemsPerPageDropdown value={pageSize} onChange={onPageSizeChange} />
      <div className="flex items-center gap-4">
        <PaginationInfo page={page} pageSize={pageSize} total={total} />
        <PaginationControls page={page} pageCount={pageCount} onChange={onPageChange} />
      </div>
    </div>
  );
}
