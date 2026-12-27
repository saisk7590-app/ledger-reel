import { formatDate } from '@utils/formatDate';

export function DateCell({ value }: { value: string | null | undefined }) {
  return <span className="font-mono text-xs text-muted">{formatDate(value)}</span>;
}
