import { Badge } from '@components/ui';

const STATUS_TONE: Record<string, 'success' | 'accent' | 'warn' | 'danger' | 'neutral'> = {
  Completed: 'success',
  Watching: 'accent',
  'Want to Watch': 'neutral',
  Dropped: 'danger',
  Playing: 'accent',
  Active: 'success',
  Paused: 'warn',
};

export function StatusBadgeCell({ value }: { value: string }) {
  return <Badge label={value} tone={STATUS_TONE[value] ?? 'neutral'} />;
}
