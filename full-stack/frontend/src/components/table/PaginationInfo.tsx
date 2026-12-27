// Single responsibility: "1–10 / 250". Nothing else.
interface PaginationInfoProps {
  page: number;
  pageSize: number;
  total: number;
}

export function PaginationInfo({ page, pageSize, total }: PaginationInfoProps) {
  if (total === 0) return <span className="text-xs text-muted">0 / 0</span>;
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  return (
    <span className="font-mono text-xs text-muted">
      {start}–{end} / {total}
    </span>
  );
}
