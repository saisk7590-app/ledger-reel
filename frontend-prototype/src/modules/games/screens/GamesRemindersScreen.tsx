import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore, formatMoney, formatDateShort } from '@data/store/useAppStore';
import { StatusBadge, EmptyState } from '@components/common/CommonUI';
import { ROUTES } from '@app/router/routes';

function daysLeftLabel(dateStr: string) {
  if (!dateStr) return '';
  const target = new Date(dateStr + 'T00:00:00').getTime();
  const today = new Date(new Date().toDateString()).getTime();
  const days = Math.round((target - today) / 86400000);
  if (days < 0) return `${Math.abs(days)}d overdue`;
  if (days === 0) return 'Today';
  return `${days}d left`;
}

export function GamesRemindersScreen() {
  const navigate = useNavigate();
  const {
    gamesLib,
    gamesCustomReminders,
    deleteGameReminder,
    currency,
    dateFormat,
    openModal,
    fetchGamesFromDb,
    addGamePlayHours,
    changeGameStatus,
  } = useAppStore();

  const [filterTab, setFilterTab] = useState<'All' | 'Radar' | 'Backlog' | 'Custom'>('All');
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchGamesFromDb();
  }, [fetchGamesFromDb]);

  // 1. Radar Prospects (Hype unreleased launch windows)
  const radarGames = gamesLib.filter((g) => g.isRadar || g.status === 'Radar');

  // 2. Backlog Stalled Check-ins (Owned titles paid for but sitting at 0 hrs)
  const backlogCheckins = gamesLib.filter(
    (g) => !g.isRadar && g.status === 'Backlog' && (g.hours || g.hoursPlayed || 0) === 0
  );

  // 3. Custom Reminders & Store Sale Monitors
  const customReminders = [...gamesCustomReminders].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  const totalAlerts = radarGames.length + backlogCheckins.length + customReminders.length;

  return (
    <div className="page">
      {/* HEADER */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10 }}>
            🔔 Game Reminders &amp; Release Radar
          </h1>
          <p style={{ margin: '4px 0 0', color: 'var(--muted)', fontSize: 13 }}>
            Upcoming launch windows, pre-orders, backlog check-ins &amp; storefront sale alarms
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            className="mini-btn"
            style={{ padding: '6px 12px', fontSize: 13 }}
            onClick={() => fetchGamesFromDb()}
            title="Reload from PostgreSQL"
          >
            ↻ Sync DB
          </button>
          <button
            className="btn-primary"
            style={{
              padding: '6px 16px',
              fontSize: 13,
              fontWeight: 700,
              background: 'var(--game-accent, #F59E0B)',
              color: '#121316',
              border: 'none',
            }}
            onClick={() => openModal('addReminder', { kind: 'games' })}
          >
            + Set Reminder
          </button>
        </div>
      </div>

      {/* KPI METRIC CARDS */}
      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', marginBottom: 20 }}>
        <div className="kpi-card">
          <div className="kpi-label">Total Active Alerts</div>
          <div className="kpi-val mono" style={{ color: 'var(--game-accent, #F59E0B)' }}>
            {totalAlerts}
          </div>
          <div className="kpi-sub">Radar, Backlog &amp; Sales</div>
        </div>

        <div className="kpi-card" style={{ cursor: 'pointer' }} onClick={() => setFilterTab('Radar')}>
          <div className="kpi-label">🎯 Radar Launch Alerts</div>
          <div className="kpi-val mono">{radarGames.length}</div>
          <div className="kpi-sub">Unreleased prospects</div>
        </div>

        <div className="kpi-card" style={{ cursor: 'pointer' }} onClick={() => setFilterTab('Backlog')}>
          <div className="kpi-label">📦 Stalled Backlog Checks</div>
          <div className="kpi-val mono" style={{ color: backlogCheckins.length > 0 ? '#f97316' : 'var(--text)' }}>
            {backlogCheckins.length}
          </div>
          <div className="kpi-sub">Unplayed owned titles</div>
        </div>

        <div className="kpi-card" style={{ cursor: 'pointer' }} onClick={() => setFilterTab('Custom')}>
          <div className="kpi-label">🏷️ Sales &amp; Custom Alarms</div>
          <div className="kpi-val mono">{customReminders.length}</div>
          <div className="kpi-sub">Personal notifications</div>
        </div>
      </div>

      {/* FILTER TABS & SEARCH */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <div className="tabs" style={{ margin: 0 }}>
          <button
            className={`tab ${filterTab === 'All' ? 'active' : ''}`}
            onClick={() => setFilterTab('All')}
          >
            All Alerts ({totalAlerts})
          </button>
          <button
            className={`tab ${filterTab === 'Radar' ? 'active' : ''}`}
            onClick={() => setFilterTab('Radar')}
          >
            🎯 Radar Launches ({radarGames.length})
          </button>
          <button
            className={`tab ${filterTab === 'Backlog' ? 'active' : ''}`}
            onClick={() => setFilterTab('Backlog')}
          >
            📦 Backlog Check-ins ({backlogCheckins.length})
          </button>
          <button
            className={`tab ${filterTab === 'Custom' ? 'active' : ''}`}
            onClick={() => setFilterTab('Custom')}
          >
            🏷️ Sales &amp; Custom ({customReminders.length})
          </button>
        </div>

        <div style={{ minWidth: 220 }}>
          <input
            className="search"
            style={{ marginBottom: 0 }}
            placeholder="Search reminders..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* SECTION 1: RADAR RELEASES & HYPE LAUNCHES */}
      {(filterTab === 'All' || filterTab === 'Radar') && (
        <div style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <span style={{ fontSize: 16 }}>🎯</span>
            <span style={{ fontSize: 13, fontWeight: 700, textTransform: 'uppercase', color: 'var(--muted)', letterSpacing: 0.5 }}>
              Unreleased Radar Launch Windows
            </span>
            <span className="badge neutral" style={{ fontSize: 11 }}>{radarGames.length} Tracks</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {radarGames.length > 0 ? (
              radarGames
                .filter((r) => !search || r.title.toLowerCase().includes(search.toLowerCase()))
                .map((r) => {
                  const targetBudget = r.radar?.targetPrice || r.targetPrice || 3999;
                  const windowStr = r.radar?.window || 'TBA';
                  const revealStage = r.radar?.latestReveal || 'Announcement';

                  return (
                    <div
                      key={r.id}
                      style={{
                        background: 'var(--card)',
                        border: '1px solid var(--border)',
                        borderLeft: '4px solid var(--game-accent, #F59E0B)',
                        borderRadius: 12,
                        padding: '14px 18px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 12,
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span style={{ fontWeight: 800, fontSize: 15, color: 'var(--text)' }}>
                            {r.title}
                          </span>
                          <span className="badge neutral" style={{ fontSize: 11 }}>{r.platform}</span>
                          <span
                            className="badge warn"
                            style={{
                              fontSize: 11,
                              background: 'rgba(245, 158, 11, 0.12)',
                              color: 'var(--game-accent, #F59E0B)',
                            }}
                          >
                            Window: {windowStr}
                          </span>
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4, display: 'flex', alignItems: 'center', gap: 12 }}>
                          <span>Drop: <strong>{revealStage}</strong></span>
                          <span>·</span>
                          <span>Target Budget: <strong style={{ color: 'var(--text)' }}>{formatMoney(targetBudget, currency)}</strong></span>
                          {r.notes && (
                            <>
                              <span>·</span>
                              <span style={{ fontStyle: 'italic', maxWidth: 400, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                &ldquo;{r.notes}&rdquo;
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {r.radar?.videoUrl && (
                          <a
                            href={r.radar.videoUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="mini-btn"
                            style={{
                              textDecoration: 'none',
                              color: 'var(--accent)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                            }}
                          >
                            ▶ Watch Reveal
                          </a>
                        )}
                        <button
                          className="mini-btn"
                          style={{
                            background: 'rgba(245, 158, 11, 0.15)',
                            borderColor: 'var(--game-accent, #F59E0B)',
                            color: 'var(--game-accent, #F59E0B)',
                            fontWeight: 700,
                          }}
                          onClick={() => openModal('convertRadar', { id: r.id })}
                        >
                          🛒 Convert to Backlog
                        </button>
                      </div>
                    </div>
                  );
                })
            ) : (
              <div className="empty">No unreleased radar titles logged.</div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 2: BACKLOG STALLED CHECK-INS */}
      {(filterTab === 'All' || filterTab === 'Backlog') && (
        <div style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <span style={{ fontSize: 16 }}>📦</span>
            <span style={{ fontSize: 13, fontWeight: 700, textTransform: 'uppercase', color: 'var(--muted)', letterSpacing: 0.5 }}>
              Backlog Stalled Check-ins (Paid &amp; Unstarted)
            </span>
            <span className="badge neutral" style={{ fontSize: 11 }}>{backlogCheckins.length} Games</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {backlogCheckins.length > 0 ? (
              backlogCheckins
                .filter((g) => !search || g.title.toLowerCase().includes(search.toLowerCase()))
                .map((g) => (
                  <div
                    key={g.id}
                    style={{
                      background: 'var(--card)',
                      border: '1px solid var(--border)',
                      borderLeft: '4px solid #ef4444',
                      borderRadius: 12,
                      padding: '14px 18px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 12,
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{ fontWeight: 800, fontSize: 15, color: 'var(--text)' }}>
                          {g.title}
                        </span>
                        <span className="badge neutral" style={{ fontSize: 11 }}>{g.platform}</span>
                        <span className="badge neutral" style={{ fontSize: 11 }}>{g.store || 'Steam'}</span>
                        <span className="badge danger" style={{ fontSize: 11 }}>
                          ⚠️ 0 Hours Logged
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
                        Paid <strong>{formatMoney(g.price || 0, currency)}</strong> · Sitting idle in your backlog. Start playing to extract value!
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <button
                        className="mini-btn primary"
                        style={{ padding: '5px 12px', fontSize: 12, fontWeight: 700 }}
                        onClick={() => {
                          addGamePlayHours(g.id, 2);
                          changeGameStatus(g.id, 'Playing');
                        }}
                      >
                        +2h Jump In &amp; Play
                      </button>
                      <button
                        className="mini-btn"
                        style={{ padding: '5px 10px', fontSize: 12 }}
                        onClick={() => changeGameStatus(g.id, 'Playing')}
                      >
                        Mark &ldquo;Playing&rdquo;
                      </button>
                      <button
                        className="mini-btn"
                        style={{ padding: '5px 10px', fontSize: 12, color: 'var(--danger)' }}
                        onClick={() => changeGameStatus(g.id, 'Dropped')}
                      >
                        Drop
                      </button>
                    </div>
                  </div>
                ))
            ) : (
              <div
                style={{
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  padding: 18,
                  fontSize: 13,
                  color: 'var(--muted)',
                  textAlign: 'center',
                }}
              >
                🎉 No stalled games! All owned titles have active play logs.
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 3: CUSTOM & STOREFRONT SALES REMINDERS */}
      {(filterTab === 'All' || filterTab === 'Custom') && (
        <div style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <span style={{ fontSize: 16 }}>🏷️</span>
            <span style={{ fontSize: 13, fontWeight: 700, textTransform: 'uppercase', color: 'var(--muted)', letterSpacing: 0.5 }}>
              Sales, Pre-Orders &amp; Personal Alarms
            </span>
            <span className="badge neutral" style={{ fontSize: 11 }}>{customReminders.length} Reminders</span>
          </div>

          <div className="table-card">
            {customReminders.length > 0 ? (
              customReminders
                .filter((r) => !search || r.title.toLowerCase().includes(search.toLowerCase()))
                .map((r, idx) => {
                  const daysStr = daysLeftLabel(r.date);
                  const isOverdue = daysStr.includes('overdue');
                  const isToday = daysStr === 'Today';

                  return (
                    <div className="wl-row" key={idx} style={{ padding: '14px 18px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <span style={{ fontSize: 20 }}>
                          {r.category === 'Sale' ? '🏷️' : r.category === 'Launch' ? '🚀' : r.category === 'DLC' ? '🏆' : '🔔'}
                        </span>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ fontWeight: 700, fontSize: 14 }}>{r.title}</span>
                            {r.priority && (
                              <span
                                className={`badge ${
                                  r.priority === 'Urgent' ? 'danger' : r.priority === 'High' ? 'warn' : 'neutral'
                                }`}
                                style={{ fontSize: 10.5 }}
                              >
                                {r.priority}
                              </span>
                            )}
                          </div>
                          {r.note && <div className="wl-meta" style={{ marginTop: 2 }}>{r.note}</div>}
                        </div>
                      </div>

                      <div className="wl-actions" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <span
                          className="mono"
                          style={{
                            fontWeight: 700,
                            fontSize: 12.5,
                            color: isOverdue ? 'var(--danger)' : isToday ? 'var(--game-accent, #F59E0B)' : 'var(--muted)',
                          }}
                        >
                          {formatDateShort(r.date, dateFormat)} · {daysStr}
                        </span>
                        <button
                          className="mini-btn"
                          style={{ color: 'var(--danger)', borderColor: 'rgba(239, 68, 68, 0.3)' }}
                          onClick={() => deleteGameReminder(idx)}
                          title="Delete reminder"
                        >
                          ✕ Delete
                        </button>
                      </div>
                    </div>
                  );
                })
            ) : (
              <EmptyState
                icon="🔔"
                heading="No custom gaming reminders"
                sub="Click '+ Set Reminder' to add sale alerts, launch countdowns, or pre-orders."
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
