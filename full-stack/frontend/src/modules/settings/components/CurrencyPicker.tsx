import { useSettingsStore } from '@data/store/settingsSlice';
import { CURRENCY_OPTIONS } from '@data/constants';

export function CurrencyPicker() {
  const currency = useSettingsStore((s) => s.currency);
  const setCurrency = useSettingsStore((s) => s.setCurrency);

  return (
    <select
      value={currency}
      onChange={(e) => setCurrency(e.target.value)}
      className="rounded-card border border-border bg-surface px-3 py-1.5 text-sm text-text"
    >
      {CURRENCY_OPTIONS.map((c) => (
        <option key={c.code} value={c.code}>
          {c.code} ({c.symbol})
        </option>
      ))}
    </select>
  );
}
