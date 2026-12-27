import { useSettingsStore } from '@data/store/settingsSlice';

const FORMATS = ['DD Mon', 'DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'];

export function DateFormatPicker() {
  const dateFormat = useSettingsStore((s) => s.dateFormat);
  const setDateFormat = useSettingsStore((s) => s.setDateFormat);

  return (
    <select
      value={dateFormat}
      onChange={(e) => setDateFormat(e.target.value)}
      className="rounded-card border border-border bg-surface px-3 py-1.5 text-sm text-text"
    >
      {FORMATS.map((f) => (
        <option key={f}>{f}</option>
      ))}
    </select>
  );
}
