import type { ColumnDef } from '@components/table';
import { DateCell } from '@components/table';
import type { TrackerItem } from '@data/models';

export const watchLogColumns: ColumnDef<TrackerItem, any>[] = [
  { header: 'Title', accessorKey: 'title' },
  { header: 'Started', accessorKey: 'startedDate', cell: (c) => <DateCell value={c.getValue()} /> },
  { header: 'Completed', accessorKey: 'completedDate', cell: (c) => <DateCell value={c.getValue()} /> },
  { header: 'Rating', accessorKey: 'rating', cell: (c) => c.getValue() ?? '—' },
];
