import { useState, useMemo, ReactNode } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  flexRender,
  SortingState,
  ColumnDef,
} from '@tanstack/react-table';
import { TableToolbar } from './TableToolbar';
import { TableHeader } from './TableHeader';
import { PaginationBar } from './PaginationBar';
import { TableEmptyState } from './EmptyState';
import { LoadingState } from './LoadingState';
import { ActionsCell } from './cells/ActionsCell';

// The one generic table every CRUD screen in the app uses.
// Modules supply `columns` (see modules/<name>/columns/*.tsx) and `data`
// (see data/queries/*.ts) — this component never changes to accommodate
// a specific module. Passing onEdit/onDelete adds a trailing actions
// column automatically; a screen with neither gets no actions column.
interface DataTableProps<T> {
  data: T[];
  columns: ColumnDef<T, any>[];
  isLoading?: boolean;
  searchPlaceholder?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  filters?: ReactNode;
  toolbarAction?: ReactNode;
  onRowClick?: (row: T) => void;
  onEdit?: (row: T) => void;
  onDelete?: (row: T) => void;
}

export function DataTable<T>({
  data,
  columns,
  isLoading,
  searchPlaceholder,
  emptyTitle,
  emptyDescription,
  filters,
  toolbarAction,
  onRowClick,
  onEdit,
  onDelete,
}: DataTableProps<T>) {
  const [search, setSearch] = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [pageSize, setPageSize] = useState(10);

  const tableColumns = useMemo<ColumnDef<T, any>[]>(() => {
    if (!onEdit && !onDelete) return columns;
    return [
      ...columns,
      {
        id: '__actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => (
          <ActionsCell
            onEdit={onEdit ? () => onEdit(row.original) : undefined}
            onDelete={onDelete ? () => onDelete(row.original) : undefined}
          />
        ),
      },
    ];
  }, [columns, onEdit, onDelete]);

  const table = useReactTable({
    data,
    columns: tableColumns,
    state: { sorting, globalFilter: search },
    onSortingChange: setSorting,
    onGlobalFilterChange: setSearch,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize } },
  });

  const filteredCount = table.getFilteredRowModel().rows.length;
  const page = table.getState().pagination.pageIndex + 1;

  useMemo(() => {
    table.setPageSize(pageSize);
  }, [pageSize]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="overflow-hidden rounded-card border border-border bg-surface">
      <TableToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder={searchPlaceholder}
        filters={filters}
        action={toolbarAction}
      />

      {isLoading ? (
        <LoadingState />
      ) : filteredCount === 0 ? (
        <TableEmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-bg/50">
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id}>
                  {hg.headers.map((header) => (
                    <TableHeader key={header.id} header={header} />
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => onRowClick?.(row.original)}
                  className={`border-t border-border text-sm ${onRowClick ? 'cursor-pointer hover:bg-accent-soft/30' : ''}`}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-2.5">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <PaginationBar
        page={page}
        pageSize={pageSize}
        total={filteredCount}
        onPageChange={(p) => table.setPageIndex(p - 1)}
        onPageSizeChange={setPageSize}
      />
    </div>
  );
}
