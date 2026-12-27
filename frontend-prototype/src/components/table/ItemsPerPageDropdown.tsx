// Single responsibility: "Items  10 ▼". Nothing else.
// Change the options list here and every table in the app updates.
interface ItemsPerPageDropdownProps {
  value: number;
  onChange: (value: number) => void;
  options?: number[];
}

export function ItemsPerPageDropdown({
  value,
  onChange,
  options = [10, 25, 50, 100],
}: ItemsPerPageDropdownProps) {
  return (
    <label className="flex items-center gap-2 text-xs text-muted">
      Items
      <select
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="rounded-card border border-border bg-surface px-2 py-1 text-xs text-text"
      >
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    </label>
  );
}
