import type { ColumnDef } from '@components/table';
import type { TrackerItem } from '@data/models';

export const watchlistColumns: ColumnDef<TrackerItem, any>[] = [
  { header: 'Title', accessorKey: 'title' },
  { header: 'Type', accessorKey: 'type' },
  { header: 'Region', accessorKey: 'region' },
  { header: 'Industry', accessorKey: 'industry' },
  { header: 'Year', accessorKey: 'releaseYear' },
];
