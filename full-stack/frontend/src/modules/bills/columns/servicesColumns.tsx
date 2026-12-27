import type { ColumnDef } from '@components/table';
import { StatusBadgeCell, CurrencyCell, DateCell } from '@components/table';
import type { BillService } from '@data/models';

export const servicesColumns: ColumnDef<BillService, any>[] = [
  { header: 'Service', accessorKey: 'name' },
  { header: 'Category', accessorKey: 'category' },
  { header: 'Cost', accessorKey: 'cost', cell: (c) => <CurrencyCell value={c.getValue()} /> },
  { header: 'Cycle', accessorKey: 'cycle' },
  { header: 'Status', accessorKey: 'status', cell: (c) => <StatusBadgeCell value={c.getValue()} /> },
  { header: 'Next Renewal', accessorKey: 'nextRenewal', cell: (c) => <DateCell value={c.getValue()} /> },
];
