import React, { useState } from 'react';
import { useAppStore, formatDateShort } from '@data/store/useAppStore';

export interface ChartTooltipState {
  title: string;
  value: string | number;
  sub?: string;
  x: number;
  y: number;
}

export function ChartFloatingTooltip({ tip }: { tip: ChartTooltipState | null }) {
  if (!tip) return null;
  return (
    <div
      style={{
        position: 'fixed',
        left: tip.x,
        top: tip.y,
        transform: 'translate(-50%, -120%)',
        backgroundColor: 'rgba(23, 25, 35, 0.95)',
        backdropFilter: 'blur(8px)',
        color: '#fff',
        padding: '7px 12px',
        borderRadius: 8,
        fontSize: 12,
        fontWeight: 500,
        boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
        border: '1px solid rgba(255,255,255,0.15)',
        pointerEvents: 'none',
        zIndex: 9999,
        whiteSpace: 'nowrap',
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        lineHeight: 1.3,
      }}
    >
      <div style={{ fontWeight: 700, fontSize: 12.5, color: '#F3F4F6' }}>{tip.title}</div>
      <div style={{ color: '#A5B4FC', fontWeight: 600 }}>{tip.value}</div>
      {tip.sub && <div style={{ fontSize: 11, color: '#9CA3AF' }}>{tip.sub}</div>}
    </div>
  );
}

export function BarsChart({
  labels,
  values,
  color = 'var(--accent)',
}: {
  labels: string[];
  values: number[];
  color?: string;
}) {
  const [tooltip, setTooltip] = useState<ChartTooltipState | null>(null);
  const max = Math.max(...values, 1);
  const sum = values.reduce((a, b) => a + (typeof b === 'number' ? b : 0), 0) || 1;

  return (
    <div className="bars" style={{ position: 'relative' }}>
      {labels.map((l, i) => {
        const val = values[i] ?? 0;
        const h = Math.max(6, Math.round((val / max) * 130));
        const pct = Math.round((val / sum) * 100);
        const formattedVal = val >= 100 ? `₹${val.toLocaleString()}` : String(val);

        return (
          <div
            className="bar-col"
            key={i}
            style={{ cursor: 'pointer', transition: 'transform 0.15s ease' }}
            onMouseEnter={(e) => {
              setTooltip({
                title: l,
                value: formattedVal,
                sub: `${pct}% of total`,
                x: e.clientX,
                y: e.clientY,
              });
            }}
            onMouseMove={(e) => {
              setTooltip((prev) => (prev ? { ...prev, x: e.clientX, y: e.clientY } : null));
            }}
            onMouseLeave={() => setTooltip(null)}
          >
            <div className="bar-val">{val}</div>
            <div
              className="bar"
              style={{
                height: `${h}px`,
                background: color,
                borderRadius: '4px 4px 0 0',
                transition: 'opacity 0.15s ease',
              }}
            ></div>
            <div className="bar-label">{l}</div>
          </div>
        );
      })}
      <ChartFloatingTooltip tip={tooltip} />
    </div>
  );
}

export function PieChart({
  slices,
}: {
  slices: { n: string; v: number; vl: string; c: string }[];
}) {
  const [tooltip, setTooltip] = useState<ChartTooltipState | null>(null);
  const total = slices.reduce((s, x) => s + x.v, 0) || 1;
  let acc = 0;
  const stops = slices
    .map((s) => {
      const start = (acc / total) * 360;
      acc += s.v;
      const end = (acc / total) * 360;
      return `${s.c} ${start}deg ${end}deg`;
    })
    .join(', ');

  return (
    <div className="pie-flex" style={{ position: 'relative' }}>
      <div
        className="pie"
        style={{ background: `conic-gradient(${stops})`, cursor: 'pointer', transition: 'transform 0.2s ease' }}
        onMouseMove={(e) => {
          // Find approximate slice from angle
          const rect = e.currentTarget.getBoundingClientRect();
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          const dx = e.clientX - cx;
          const dy = e.clientY - cy;
          let angle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
          if (angle < 0) angle += 360;

          let running = 0;
          let matched = slices[0];
          for (const s of slices) {
            const span = (s.v / total) * 360;
            if (angle >= running && angle <= running + span) {
              matched = s;
              break;
            }
            running += span;
          }

          if (matched) {
            const pct = Math.round((matched.v / total) * 100);
            setTooltip({
              title: matched.n,
              value: matched.vl || String(matched.v),
              sub: `${pct}% share of total`,
              x: e.clientX,
              y: e.clientY,
            });
          }
        }}
        onMouseLeave={() => setTooltip(null)}
      ></div>

      <div className="legend">
        {slices.map((s, i) => {
          const pct = Math.round((s.v / total) * 100);
          return (
            <div
              className="legend-row"
              key={i}
              style={{ cursor: 'pointer', padding: '2px 4px', borderRadius: 4, transition: 'background 0.15s ease' }}
              onMouseEnter={(e) => {
                setTooltip({
                  title: s.n,
                  value: s.vl || String(s.v),
                  sub: `${pct}% share of total`,
                  x: e.clientX,
                  y: e.clientY,
                });
              }}
              onMouseMove={(e) => {
                setTooltip((prev) => (prev ? { ...prev, x: e.clientX, y: e.clientY } : null));
              }}
              onMouseLeave={() => setTooltip(null)}
            >
              <div className="legend-dot" style={{ background: s.c }}></div>
              <div className="legend-name">{s.n}</div>
              <div className="legend-val">{s.vl}</div>
            </div>
          );
        })}
      </div>
      <ChartFloatingTooltip tip={tooltip} />
    </div>
  );
}

export function LineChart({
  labels,
  values,
  color = 'var(--accent)',
}: {
  labels: string[];
  values: number[];
  color?: string;
}) {
  const [tooltip, setTooltip] = useState<ChartTooltipState | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const w = 600;
  const h = 140;
  const pad = 10;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = max - min || 1;
  const step = (w - pad * 2) / Math.max(values.length - 1, 1);

  const pts = values.map((v, i) => {
    const x = pad + i * step;
    const y = h - pad - ((v - min) / range) * (h - pad * 2);
    return [x, y];
  });

  const path = pts.map((p, i) => (i === 0 ? 'M' : 'L') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
  const areaPath =
    pts.length > 0
      ? path + ` L${pts[pts.length - 1][0].toFixed(1)},${h - pad} L${pts[0][0].toFixed(1)},${h - pad} Z`
      : '';

  return (
    <div className="linechart-wrap" style={{ position: 'relative' }}>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" style={{ overflow: 'visible' }}>
        <path d={areaPath} fill={color} opacity="0.08" stroke="none" />
        <path d={path} fill="none" stroke={color} strokeWidth="2.5" vectorEffect="non-scaling-stroke" />

        {/* Interactive Point Targets with Tooltip */}
        {pts.map((p, i) => {
          const val = values[i];
          const label = labels[i] || '';
          const formatted = typeof val === 'number' && val >= 100 ? `₹${val.toLocaleString()}` : String(val);
          const isHovered = hoverIndex === i;

          return (
            <g key={i}>
              {/* Visible circle */}
              <circle
                cx={p[0].toFixed(1)}
                cy={p[1].toFixed(1)}
                r={isHovered ? '6' : '3.8'}
                fill={isHovered ? '#fff' : color}
                stroke={color}
                strokeWidth={isHovered ? '3' : '1.5'}
                style={{ transition: 'all 0.15s ease' }}
              />
              {/* Invisible large hit target for easy mouse hover */}
              <circle
                cx={p[0].toFixed(1)}
                cy={p[1].toFixed(1)}
                r="16"
                fill="transparent"
                style={{ cursor: 'pointer' }}
                onMouseEnter={(e) => {
                  setHoverIndex(i);
                  setTooltip({
                    title: label,
                    value: formatted,
                    x: e.clientX,
                    y: e.clientY,
                  });
                }}
                onMouseMove={(e) => {
                  setTooltip((prev) => (prev ? { ...prev, x: e.clientX, y: e.clientY } : null));
                }}
                onMouseLeave={() => {
                  setHoverIndex(null);
                  setTooltip(null);
                }}
              />
            </g>
          );
        })}
      </svg>
      <div className="linechart-labels">
        {labels.map((l, i) => (
          <span
            key={i}
            style={{
              fontWeight: hoverIndex === i ? 700 : 400,
              color: hoverIndex === i ? color : 'var(--muted)',
              transition: 'color 0.15s ease',
            }}
          >
            {l}
          </span>
        ))}
      </div>
      <ChartFloatingTooltip tip={tooltip} />
    </div>
  );
}

export function GroupedBarsChart({
  labels,
  series,
}: {
  labels: string[];
  series: { name: string; color: string; values: number[] }[];
}) {
  const [tooltip, setTooltip] = useState<ChartTooltipState | null>(null);
  const max = Math.max(...series.flatMap((s) => s.values), 1);

  return (
    <div style={{ position: 'relative' }}>
      <div className="bars">
        {labels.map((l, i) => (
          <div className="bar-col" key={i}>
            <div style={{ display: 'flex', gap: 3, alignItems: 'flex-end', height: 130 }}>
              {series.map((s, idx) => {
                const val = s.values[i] ?? 0;
                const h = Math.max(6, Math.round((val / max) * 130));
                const formatted = val >= 100 ? `₹${val.toLocaleString()}` : String(val);

                return (
                  <div
                    key={idx}
                    className="bar"
                    style={{
                      height: `${h}px`,
                      width: 14,
                      background: s.color,
                      flex: 'none',
                      borderRadius: '3px 3px 0 0',
                      cursor: 'pointer',
                      transition: 'transform 0.15s ease',
                    }}
                    onMouseEnter={(e) => {
                      setTooltip({
                        title: `${s.name} · ${l}`,
                        value: formatted,
                        x: e.clientX,
                        y: e.clientY,
                      });
                    }}
                    onMouseMove={(e) => {
                      setTooltip((prev) => (prev ? { ...prev, x: e.clientX, y: e.clientY } : null));
                    }}
                    onMouseLeave={() => setTooltip(null)}
                  ></div>
                );
              })}
            </div>
            <div className="bar-label">{l}</div>
          </div>
        ))}
      </div>
      <div className="legend" style={{ flexDirection: 'row', gap: 16, marginTop: 10, justifyContent: 'center' }}>
        {series.map((s, idx) => (
          <div className="legend-row" style={{ flex: 'none' }} key={idx}>
            <div className="legend-dot" style={{ background: s.color }}></div>
            <div className="legend-name">{s.name}</div>
          </div>
        ))}
      </div>
      <ChartFloatingTooltip tip={tooltip} />
    </div>
  );
}

export function StreakHeatmap() {
  const trackerLib = useAppStore((s) => s.trackerLib);
  const dateFormat = useAppStore((s) => s.dateFormat);
  const [heatmapYear, setHeatmapYear] = useState(2026);
  const [tooltip, setTooltip] = useState<{ text: string; x: number; y: number } | null>(null);

  // Compute day activity
  const ranges: { from: Date; to: Date; title: string; part: string }[] = [];
  trackerLib
    .filter((e) => e.seasons && e.seasons.length)
    .forEach((e) => {
      e.seasons!.forEach((s) => {
        if (!s.from) return;
        const from = new Date(s.from + 'T00:00:00');
        const to = s.to ? new Date(s.to + 'T00:00:00') : new Date();
        ranges.push({ from, to, title: e.title, part: s.season });
      });
    });

  const start = new Date(heatmapYear, 0, 1);
  const end = new Date(heatmapYear, 11, 31);
  const days: { date: Date; count: number; shows: string[] }[] = [];
  const d = new Date(start);
  while (d <= end) {
    const dayDate = new Date(d);
    const active = ranges.filter((r) => dayDate >= r.from && dayDate <= r.to);
    days.push({ date: new Date(dayDate), count: active.length, shows: active.map((r) => r.title + ' ' + r.part) });
    d.setDate(d.getDate() + 1);
  }

  // Streaks
  let longest = 0;
  let current = 0;
  let run = 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  days.forEach((day) => {
    if (day.count > 0) {
      run++;
      if (run > longest) longest = run;
    } else {
      run = 0;
    }
  });

  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].date > today) continue;
    if (days[i].count > 0) current++;
    else break;
  }

  // Grid layout
  const firstDow = days[0].date.getDay();
  const cells: (typeof days[0] | null)[] = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  days.forEach((day) => cells.push(day));
  while (cells.length % 7 !== 0) cells.push(null);

  // Sessions for activity feed
  const sessions: { date: string; label: string }[] = [];
  trackerLib
    .filter((e) => e.seasons && e.seasons.length)
    .forEach((e) => {
      e.seasons!.forEach((s) => {
        if (s.from && new Date(s.from).getFullYear() === heatmapYear) {
          sessions.push({ date: s.from, label: `Started ${e.title} — ${s.season}` });
        }
        if (s.to && new Date(s.to).getFullYear() === heatmapYear) {
          sessions.push({ date: s.to, label: `Completed ${e.title} — ${s.season}` });
        }
      });
    });
  sessions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div className="chart-card" style={{ marginTop: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h3>🔥 Watching streak</h3>
          <p className="sub" id="heatmapSub">
            Longest streak: {longest} day{longest !== 1 ? 's' : ''} · Current streak: {current} day{current !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="year-toggle">
          {[2022, 2023, 2024, 2025, 2026].map((y) => (
            <button
              key={y}
              className={heatmapYear === y ? 'active' : ''}
              onClick={() => setHeatmapYear(y)}
            >
              {y}
            </button>
          ))}
        </div>
      </div>

      <div className="heat-wrap">
        <div className="heatgrid">
          {cells.map((cell, idx) => {
            if (!cell) return <div key={idx} className="heat-cell"></div>;
            const level = cell.count === 0 ? '' : cell.count === 1 ? 'i1' : cell.count === 2 ? 'i2' : 'i3';
            const dateStr = cell.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            const tip =
              cell.count === 0
                ? `No activity · ${dateStr}`
                : `${cell.count} show${cell.count > 1 ? 's' : ''} active · ${dateStr} · ${cell.shows.join(', ')}`;
            return (
              <div
                key={idx}
                className={`heat-cell ${level}`}
                onMouseEnter={(ev) => setTooltip({ text: tip, x: ev.clientX + 14, y: ev.clientY + 14 })}
                onMouseMove={(ev) => setTooltip((t) => (t ? { ...t, x: ev.clientX + 14, y: ev.clientY + 14 } : null))}
                onMouseLeave={() => setTooltip(null)}
              ></div>
            );
          })}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 10, fontSize: 11.5, color: 'var(--muted)' }}>
          <span>Less</span>
          <div style={{ width: 11, height: 11, borderRadius: 3, background: '#EDEDF4' }}></div>
          <div style={{ width: 11, height: 11, borderRadius: 3, background: '#C9C3F5' }}></div>
          <div style={{ width: 11, height: 11, borderRadius: 3, background: '#8B7EE8' }}></div>
          <div style={{ width: 11, height: 11, borderRadius: 3, background: 'var(--accent)' }}></div>
          <span>More</span>
        </div>
      </div>

      {tooltip && (
        <div id="tooltipBox" style={{ display: 'block', left: tooltip.x, top: tooltip.y }}>
          {tooltip.text}
        </div>
      )}

      <div className="section-label" style={{ marginBottom: 8 }}>
        Activity — <span>{heatmapYear}</span>
      </div>
      <div>
        {sessions.length ? (
          sessions.map((s, i) => (
            <div className="timeline-item" key={i}>
              <div className="timeline-dot" style={{ background: '#4F46E5' }}></div>
              <div className="t-text">{s.label}</div>
              <div className="t-date">{formatDateShort(s.date, dateFormat)}</div>
            </div>
          ))
        ) : (
          <div className="empty">No season activity logged for {heatmapYear}.</div>
        )}
      </div>
    </div>
  );
}
