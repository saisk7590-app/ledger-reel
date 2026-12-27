import type { ColumnDef } from '@components/table';
import { StatusBadgeCell } from '@components/table';
import type { GameItem } from '@data/models';

export const gamesLibraryColumns: ColumnDef<GameItem, any>[] = [
  { header: 'Title', accessorKey: 'title' },
  { header: 'Genre', accessorKey: 'genre' },
  { header: 'Platform', accessorKey: 'platform' },
  { header: 'Status', accessorKey: 'status', cell: (c) => <StatusBadgeCell value={c.getValue()} /> },
  { header: 'Hours', accessorKey: 'hoursPlayed' },
];
