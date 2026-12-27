import type { ColumnDef } from '@components/table';
import { DateCell } from '@components/table';
import type { GameItem } from '@data/models';

export const playLogColumns: ColumnDef<GameItem, any>[] = [
  { header: 'Title', accessorKey: 'title' },
  { header: 'Started', accessorKey: 'startedDate', cell: (c) => <DateCell value={c.getValue()} /> },
  { header: 'Completed', accessorKey: 'completedDate', cell: (c) => <DateCell value={c.getValue()} /> },
  { header: 'Hours', accessorKey: 'hoursPlayed' },
];
