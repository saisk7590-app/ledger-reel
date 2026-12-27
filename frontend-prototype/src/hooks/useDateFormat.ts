import { useSettingsStore } from '@data/store/settingsSlice';
import { formatDate, DateFormatName } from '@utils/formatDate';

export function useDateFormat() {
  const dateFormat = useSettingsStore((s) => s.dateFormat) as DateFormatName;
  return { dateFormat, format: (v: string | null | undefined) => formatDate(v, dateFormat) };
}
