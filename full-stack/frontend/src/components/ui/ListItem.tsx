import { ReactNode } from 'react';

interface ListItemProps {
  title: string;
  subtitle?: string;
  trailing?: ReactNode;
  onClick?: () => void;
}

export function ListItem({ title, subtitle, trailing, onClick }: ListItemProps) {
  return (
    <div
      onClick={onClick}
      className="flex items-center justify-between border-b border-border py-3 last:border-0 hover:bg-accent-soft/40 cursor-pointer px-2 -mx-2 rounded-card"
    >
      <div>
        <p className="text-sm font-medium text-text">{title}</p>
        {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
      </div>
      {trailing}
    </div>
  );
}
