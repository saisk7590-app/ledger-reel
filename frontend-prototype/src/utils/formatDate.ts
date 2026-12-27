import { format, parseISO } from 'date-fns';

export type DateFormatName = 'DD Mon' | 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';

const FORMAT_MAP: Record<DateFormatName, string> = {
  'DD Mon': 'dd MMM',
  'DD/MM/YYYY': 'dd/MM/yyyy',
  'MM/DD/YYYY': 'MM/dd/yyyy',
  'YYYY-MM-DD': 'yyyy-MM-dd',
};

export function formatDate(value: string | null | undefined, pattern: DateFormatName = 'DD Mon'): string {
  if (!value) return '—';
  try {
    return format(parseISO(value), FORMAT_MAP[pattern]);
  } catch {
    return value;
  }
}
