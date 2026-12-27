import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  useAppStore,
  formatMoney,
  formatDateShort,
} from '@data/store/useAppStore';
import { PageHead } from '@components/common/CommonUI';

function monthYear(iso: string) {
  try {
    const d = new Date(iso + (String(iso).length <= 10 && !String(iso).includes('T') ? 'T00:00:00' : ''));
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  } catch {
    return iso;
  }
}

interface TimelineEvent {
  id: string;
  date: string;
  title: string;
  subtitle: string;
  module: 'Tracker' | 'Games' | 'Bills';
  type: 'watch' | 'library' | 'purchase' | 'bill' | 'play';
  amount?: number;
  color: string;
  icon: string;
  linkPath?: string;
}

export function TimelineScreen() {
  const navigate = useNavigate();
  const {
    trackerLib,
    gamesLib,
    gamesPurchases,
    gamesPlayLog,
    billsLog,
    currency,
    dateFormat,
    fetchBillsFromDb,
    fetchTrackerFromDb,
    fetchGamesFromDb,
  } = useAppStore();

  const [moduleFilter, setModuleFilter] = useState<'All' | 'Tracker' | 'Games' | 'Bills'>('All');
  const [selectedYear, setSelectedYear] = useState<string>('All');
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchBillsFromDb();
    fetchTrackerFromDb();
    fetchGamesFromDb();
  }, []);

  // Assemble events across all modules
  const allEvents = useMemo(() => {
    const list: TimelineEvent[] = [];

    // 1. Tracker Events
    trackerLib.forEach((t) => {
      if (t.status === 'Completed' && t.completedDate) {
        list.push({
          id: `t_comp_${t.id}`,
          date: t.completedDate,
          title: `Completed ${t.title}`,
          subtitle: `${t.type} · ${t.rating ? `★ ${t.rating}/10` : 'Finished'}`,
          module: 'Tracker',
          type: 'watch',
          color: '#4F46E5',
          icon: '🎬',
          linkPath: `/tracker/title/${t.id}`,
        });
      }
      if (t.addedDate) {
        list.push({
          id: `t_add_${t.id}`,
          date: t.addedDate,
          title: `Added ${t.title} to Library`,
          subtitle: `${t.type} · ${t.industry || t.region || 'Entertainment'}`,
          module: 'Tracker',
          type: 'library',
          color: '#818CF8',
          icon: '📥',
          linkPath: `/tracker/title/${t.id}`,
        });
      }
    });

    // 2. Game Purchases & Play logs
    gamesPurchases.forEach((p) => {
      list.push({
        id: `g_purch_${p.id}`,
        date: p.date,
        title: `Purchased ${p.title}`,
        subtitle: `${p.platform} · ${p.store}`,
        module: 'Games',
        type: 'purchase',
        amount: p.price,
        color: '#F59E0B',
        icon: '🎮',
        linkPath: `/games/library`,
      });
    });

    gamesPlayLog.forEach((pl) => {
      if (pl.started) {
        list.push({
          id: `g_play_${pl.id || pl.started}`,
          date: pl.started,
          title: `Played ${pl.gameTitle}`,
          subtitle: `${pl.hours} hrs logged · Status: ${pl.status}`,
          module: 'Games',
          type: 'play',
          color: '#D97706',
          icon: '🕹️',
          linkPath: `/games/play-log`,
        });
      }
    });

    // 3. Bills & Recharge Logs
    billsLog.forEach((b) => {
      list.push({
        id: `b_log_${b.id}`,
        date: b.date,
        title: `Paid ${b.service}`,
        subtitle: `${b.month} billing · Method: ${b.paymentMethod || 'UPI'}${b.nextRenewal ? ` · Next: ${formatDateShort(b.nextRenewal, dateFormat)}` : ''}`,
        module: 'Bills',
        type: 'bill',
        amount: b.amount,
        color: '#10B981',
        icon: '💳',
        linkPath: `/bills/log`,
      });
    });

    return list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [trackerLib, gamesPurchases, gamesPlayLog, billsLog, dateFormat]);

  // Extract unique years
  const availableYears = useMemo(() => {
    const setY = new Set<string>();
    setY.add('2026');
    allEvents.forEach((e) => {
      if (e.date && e.date.length >= 4) {
        const y = e.date.slice(0, 4);
        if (/^\d{4}$/.test(y)) setY.add(y);
      }
    });
    return Array.from(setY).sort((a, b) => b.localeCompare(a));
  }, [allEvents]);

  // Filtered Events
  const filteredEvents = useMemo(() => {
    return allEvents.filter((e) => {
      const matchMod = moduleFilter === 'All' || e.module === moduleFilter;
      const matchYear = selectedYear === 'All' || (e.date && e.date.startsWith(selectedYear));
      const matchSearch =
        !search ||
        e.title.toLowerCase().includes(search.toLowerCase()) ||
        e.subtitle.toLowerCase().includes(search.toLowerCase());
      return matchMod && matchYear && matchSearch;
    });
  }, [allEvents, moduleFilter, selectedYear, search]);

  // Calculate totals
  const totalSpendInView = filteredEvents.reduce((s, e) => s + (e.amount || 0), 0);
  const trackerCount = filteredEvents.filter((e) => e.module === 'Tracker').length;
  const billsCount = filteredEvents.filter((e) => e.module === 'Bills').length;
  const gamesCount = filteredEvents.filter((e) => e.module === 'Games').length;

  let currentMonthHeader: string | null = null;

  return (
    <div className="page">
      <PageHead
        title="Interactive Timeline"
        subtitle="Chronological system lifeline tracking every title watched, game acquired, and bill settled"
      />

      {/* KPI Summary Banner */}
      <div className="kpi-grid" style={{ marginBottom: 20 }}>
        <div className="kpi-card">
          <div className="kpi-label">Total Events in View</div>
          <div className="kpi-val">{filteredEvents.length}</div>
          <div className="kpi-delta">Lifeline entries</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Entertainment Events</div>
          <div className="kpi-val" style={{ color: '#6366F1' }}>
            {trackerCount}
          </div>
          <div className="kpi-delta">Watches &amp; additions</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Bills Settled</div>
          <div className="kpi-val" style={{ color: '#10B981' }}>
            {billsCount}
          </div>
          <div className="kpi-delta">Invoices logged</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Spend in Period</div>
          <div className="kpi-val" style={{ color: '#F59E0B' }}>
            {formatMoney(totalSpendInView, currency)}
          </div>
          <div className="kpi-delta">Combined outflow</div>
        </div>
      </div>

      {/* Interactive Controls & Filters */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 12,
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 16,
          background: 'var(--card)',
          padding: '12px 16px',
          borderRadius: 10,
          border: '1px solid var(--border)',
        }}
      >
        {/* Module Chips */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {(['All', 'Tracker', 'Bills', 'Games'] as const).map((m) => (
            <button
              key={m}
              className={`chip ${moduleFilter === m ? 'active' : ''}`}
              onClick={() => setModuleFilter(m)}
              style={{ fontSize: 13, padding: '5px 12px' }}
            >
              {m === 'All'
                ? `All (${allEvents.length})`
                : m === 'Tracker'
                ? `🎬 Tracker (${allEvents.filter((e) => e.module === 'Tracker').length})`
                : m === 'Bills'
                ? `💳 Bills (${allEvents.filter((e) => e.module === 'Bills').length})`
                : `🎮 Games (${allEvents.filter((e) => e.module === 'Games').length})`}
            </button>
          ))}
        </div>

        {/* Year & Search Bar */}
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            style={{
              padding: '7px 12px',
              borderRadius: 8,
              border: '1px solid var(--border)',
              background: 'var(--bg)',
              color: 'var(--fg)',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <option value="All">All Years</option>
            {availableYears.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>

          <input
            className="search"
            placeholder="Search timeline..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ marginBottom: 0, width: 200, padding: '7px 12px', fontSize: 13 }}
          />

          {(moduleFilter !== 'All' || selectedYear !== 'All' || search) && (
            <button
              className="mini-btn"
              onClick={() => {
                setModuleFilter('All');
                setSelectedYear('All');
                setSearch('');
              }}
              style={{ padding: '6px 10px', fontSize: 12 }}
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Chronological Lifeline List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {filteredEvents.length ? (
          filteredEvents.map((e, idx) => {
            const my = monthYear(e.date);
            const showMonth = my !== currentMonthHeader;
            if (showMonth) currentMonthHeader = my;

            return (
              <React.Fragment key={e.id || idx}>
                {showMonth && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      marginTop: 16,
                      marginBottom: 4,
                    }}
                  >
                    <div
                      style={{
                        fontSize: 14,
                        fontWeight: 700,
                        letterSpacing: '0.04em',
                        color: 'var(--accent)',
                        textTransform: 'uppercase',
                      }}
                    >
                      📅 {my}
                    </div>
                    <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
                  </div>
                )}

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 18px',
                    borderRadius: 10,
                    background: 'var(--card)',
                    border: '1px solid var(--border)',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                    transition: 'border-color 0.15s ease',
                    cursor: e.linkPath ? 'pointer' : 'default',
                  }}
                  onClick={() => e.linkPath && navigate(e.linkPath)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: 10,
                        backgroundColor: `${e.color}15`,
                        color: e.color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 18,
                        border: `1px solid ${e.color}35`,
                        flexShrink: 0,
                      }}
                    >
                      {e.icon}
                    </div>

                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontWeight: 600, fontSize: 14 }}>{e.title}</span>
                        <span
                          className="badge"
                          style={{
                            fontSize: 10.5,
                            padding: '1px 6px',
                            background: `${e.color}15`,
                            color: e.color,
                            border: `1px solid ${e.color}40`,
                          }}
                        >
                          {e.module}
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
                        {e.subtitle}
                      </div>
                    </div>
                  </div>

                  <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                    {e.amount !== undefined && (
                      <span style={{ fontWeight: 700, fontSize: 14, color: '#10B981' }}>
                        {formatMoney(e.amount, currency)}
                      </span>
                    )}
                    <span className="mono" style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                      {formatDateShort(e.date, dateFormat)}
                    </span>
                  </div>
                </div>
              </React.Fragment>
            );
          })
        ) : (
          <div className="table-card" style={{ padding: 40, textAlign: 'center', color: 'var(--muted)' }}>
            No timeline events match the selected criteria.
          </div>
        )}
      </div>
    </div>
  );
}
