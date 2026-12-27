import { ReactNode } from 'react';
import { SearchBar } from './SearchBar';

interface TableToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  filters?: ReactNode;
  action?: ReactNode;
}

export function TableToolbar({
  search,
  onSearchChange,
  searchPlaceholder,
  filters,
  action,
}: TableToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
      <div className="flex flex-wrap items-center gap-3">
        <SearchBar value={search} onChange={onSearchChange} placeholder={searchPlaceholder} />
        {filters}
      </div>
      {action}
    </div>
  );
}
