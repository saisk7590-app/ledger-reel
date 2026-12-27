import type { ColumnDef } from '@components/table';
import type { GameItem } from '@data/models';

// Purchase Log reuses the GameItem shape for the prototype;
// a dedicated GamePurchase model can replace this once the backend lands.
export const purchaseLogColumns: ColumnDef<GameItem, any>[] = [
  { header: 'Title', accessorKey: 'title' },
  { header: 'Platform', accessorKey: 'platform' },
];
