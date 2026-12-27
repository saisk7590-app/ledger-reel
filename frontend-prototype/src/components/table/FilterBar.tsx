import { ReactNode } from 'react';

// Slot for module-supplied filter chips/selects — DataTable stays
// agnostic to what a module wants to filter by.
interface FilterBarProps {
  children: ReactNode;
}

export function FilterBar({ children }: FilterBarProps) {
  return <div className="flex flex-wrap items-center gap-2">{children}</div>;
}
