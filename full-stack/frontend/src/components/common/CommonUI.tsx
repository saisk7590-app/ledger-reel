import React, { ReactNode } from 'react';
import { isMovieType, formatMoney, useAppStore } from '@data/store/useAppStore';

export function PageHead({
  title,
  subtitle,
  btnLabel,
  onBtnClick,
}: {
  title: string;
  subtitle?: string;
  btnLabel?: string;
  onBtnClick?: () => void;
}) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {btnLabel && onBtnClick && (
        <button className="btn-add" onClick={onBtnClick}>
          + {btnLabel}
        </button>
      )}
    </div>
  );
}

export function ChartCard({
  title,
  sub,
  children,
  headerAction,
  style,
}: {
  title: string;
  sub?: string;
  children: ReactNode;
  headerAction?: ReactNode;
  style?: React.CSSProperties;
}) {
  return (
    <div className="chart-card" style={style}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: sub ? 4 : 8 }}>
        <h3 style={{ margin: 0 }}>{title}</h3>
        {headerAction}
      </div>
      {sub && <p className="sub">{sub}</p>}
      {children}
    </div>
  );
}

export function StatList({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <div className="stat-list">
      {rows.map(([label, val], idx) => (
        <div className="stat-row" key={idx}>
          <span>{label}</span>
          <span className="v">{val}</span>
        </div>
      ))}
    </div>
  );
}

export function InsightCard({ text }: { text: string }) {
  return (
    <div className="insight-card">
      <span className="insight-dot">💡</span>
      <span>{text}</span>
    </div>
  );
}

export function InsightsList({ items }: { items: string[] }) {
  return (
    <div className="insight-card multi">
      <div style={{ fontWeight: 700, marginBottom: 8 }}>Insights</div>
      {items.map((item, idx) => (
        <div className="insight-row" key={idx}>
          • {item}
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ icon, heading, sub }: { icon: string; heading: string; sub: string }) {
  return (
    <div className="empty-rich">
      <div className="e-icon">{icon}</div>
      <div className="e-head">{heading}</div>
      <div className="e-sub">{sub}</div>
    </div>
  );
}

export function YearTable({
  title,
  rows,
  years,
  isCount = false,
}: {
  title: string;
  rows: { name: string; data: Record<string, number | null | undefined> }[];
  years: string[];
  isCount?: boolean;
}) {
  const currency = useAppStore((s) => s.currency);

  return (
    <div className="chart-card">
      <h3>{title}</h3>
      <div className="table-card" style={{ marginTop: 10, overflowX: 'auto' }}>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              {years.map((y) => (
                <th key={y}>{y}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td>{r.name}</td>
                {years.map((y) => {
                  const val = r.data[y];
                  return (
                    <td key={y} className="mono">
                      {val != null ? (isCount ? val : formatMoney(val, currency)) : '–'}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const kindMap: Record<string, string> = {
    Completed: 'success',
    Watching: 'neutral',
    Paused: 'warn',
    Playing: 'neutral',
    'Want to Watch': 'warn',
    Backlog: 'warn',
    Dropped: 'danger',
    Wishlist: 'neutral',
    Paid: 'success',
    Pending: 'warn',
    Overdue: 'danger',
  };
  const iconMap: Record<string, string> = {
    'Want to Watch': '🔖',
    Watching: '▶️',
    Paused: '⏸️',
    Completed: '✅',
    Dropped: '✖️',
  };
  const kind = kindMap[status] || 'neutral';
  const icon = iconMap[status] ? `${iconMap[status]} ` : '';

  return <span className={`badge ${kind}`}>{icon}{status}</span>;
}

export function ProgressCell({ item }: { item: { type: string; status: string; epW: number; epT: number } }) {
  if (isMovieType(item.type)) {
    return <span>{item.status === 'Completed' ? 'Completed' : '–'}</span>;
  }
  const pct = item.epT ? Math.round((item.epW / item.epT) * 100) : 0;
  return (
    <div>
      <div>{item.epW}/{item.epT}</div>
      <div className="progress-bar">
        <div className="fill" style={{ width: `${pct}%` }}></div>
      </div>
    </div>
  );
}

export function StarRating({ rating }: { rating: number }) {
  if (!rating) return <span>–</span>;
  const stars = Math.round(rating / 2);
  return <span style={{ color: '#D98C1D' }}>{'★'.repeat(stars)}{'☆'.repeat(5 - stars)}</span>;
}
