import { flexRender, Header } from '@tanstack/react-table';
import { ArrowUp, ArrowDown, ChevronsUpDown } from 'lucide-react';

export function TableHeader<T>({ header }: { header: Header<T, unknown> }) {
  const sorted = header.column.getIsSorted();
  return (
    <th
      className="cursor-pointer select-none whitespace-nowrap px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-muted"
      onClick={header.column.getToggleSortingHandler()}
    >
      <span className="inline-flex items-center gap-1">
        {flexRender(header.column.columnDef.header, header.getContext())}
        {header.column.getCanSort() &&
          (sorted === 'asc' ? (
            <ArrowUp size={12} />
          ) : sorted === 'desc' ? (
            <ArrowDown size={12} />
          ) : (
            <ChevronsUpDown size={12} className="opacity-40" />
          ))}
      </span>
    </th>
  );
}
