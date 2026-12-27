import type { ColumnDef } from '@tanstack/react-table';

// Re-exported so module column files (e.g. modules/tracker/columns/*)
// only ever import from @components/table, never reach into TanStack directly.
export type { ColumnDef };

export interface DataTableProps<T> {
  data: T[];
  columns: ColumnDef<T, any>[];
  isLoading?: boolean;
  searchPlaceholder?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  toolbarAction?: React.ReactNode;
  onRowClick?: (row: T) => void;
}
