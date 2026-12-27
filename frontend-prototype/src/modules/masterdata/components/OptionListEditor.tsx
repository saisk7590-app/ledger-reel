import { DataTable } from '@components/table';
import { optionListColumns } from '../columns/optionListColumns';

interface OptionListEditorProps {
  category: string;
  values: string[];
}

export function OptionListEditor({ category, values }: OptionListEditorProps) {
  const rows = values.map((v) => ({ id: `${category}-${v}`, label: v, category }));
  return <DataTable data={rows} columns={optionListColumns} searchPlaceholder={`Search ${category}...`} />;
}
