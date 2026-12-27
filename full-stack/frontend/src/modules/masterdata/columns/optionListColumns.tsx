import type { ColumnDef } from '@components/table';

interface OptionRow { id: string; label: string; category: string }

export const optionListColumns: ColumnDef<OptionRow, any>[] = [
  { header: 'Value', accessorKey: 'label' },
  { header: 'Category', accessorKey: 'category' },
];
