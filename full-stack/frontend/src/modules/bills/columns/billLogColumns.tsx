import type { ColumnDef } from '@components/table';
import { CurrencyCell, DateCell } from '@components/table';
import type { BillService } from '@data/models';

export const billLogColumns: ColumnDef<BillService, any>[] = [
  { header: 'Service', accessorKey: 'name' },
  { header: 'Amount', accessorKey: 'cost', cell: (c) => <CurrencyCell value={c.getValue()} /> },
  { header: 'Renewal', accessorKey: 'nextRenewal', cell: (c) => <DateCell value={c.getValue()} /> },
];
