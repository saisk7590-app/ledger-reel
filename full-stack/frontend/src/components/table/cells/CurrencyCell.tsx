import { formatCurrency } from '@utils/formatCurrency';

export function CurrencyCell({ value }: { value: number }) {
  return <span className="font-mono text-sm">{formatCurrency(value)}</span>;
}
