import { useSettingsStore } from '@data/store/settingsSlice';
import { formatCurrency } from '@utils/formatCurrency';

export function useCurrency() {
  const currency = useSettingsStore((s) => s.currency);
  return { currency, format: (v: number) => formatCurrency(v, currency) };
}
