import type { ColumnDef } from '@components/table';
import { StatusBadgeCell } from '@components/table';
import type { TrackerItem } from '@data/models';

// Headings/column config live HERE — next to the screen that uses them —
// never in data/. DataTable itself never imports this file.
export const libraryColumns: ColumnDef<TrackerItem, any>[] = [
  { header: 'Title', accessorKey: 'title' },
  { header: 'Type', accessorKey: 'type' },
  { header: 'Status', accessorKey: 'status', cell: (c) => <StatusBadgeCell value={c.getValue()} /> },
  { header: 'Language', accessorKey: 'language' },
  { header: 'Year', accessorKey: 'releaseYear' },
  { header: 'Rating', accessorKey: 'rating', cell: (c) => c.getValue() ?? '—' },
];
