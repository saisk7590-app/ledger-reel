import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  useAppStore,
  TrackerItem,
  MediaCatalog,
  isMovieType,
  colorAt,
  TYPE_OPTIONS,
} from '@data/store/useAppStore';
import { PageHead, ChartCard } from '@components/common/CommonUI';
import { PieChart } from '@components/charts/Charts';
import { ROUTES } from '@app/router/routes';
import { computeWipAndIntakeOutput } from '@utils/executiveInsights';

interface InsightItem {
  icon: string;
  label: string;
  text: string;
  color?: string;
}

export function DashboardInsights({ insights }: { insights: InsightItem[] }) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
        gap: '12px',
        marginBottom: '20px',
      }}
    >
      {insights.map((item, idx) => (
        <div
          key={idx}
          style={{
            background: 'var(--card)',
            border: '1px solid var(--border)',
            borderLeft: `4px solid ${item.color || 'var(--accent)'}`,
            borderRadius: '10px',
            padding: '12px 14px',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '10px',
          }}
        >
          <span style={{ fontSize: '18px', lineHeight: 1 }}>{item.icon}</span>
          <div>
            <div
              style={{
                fontSize: '11px',
                textTransform: 'uppercase',
                color: 'var(--muted)',
                fontWeight: 700,
                letterSpacing: '0.04em',
              }}
            >
              {item.label}
            </div>
            <div style={{ fontSize: '12.5px', color: 'var(--text)', marginTop: '2px', lineHeight: 1.4 }}>
              {item.text}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function TrackerDashboardScreen() {
  const navigate = useNavigate();
  const {
    trackerLib,
    gamesLib,
    gamesPurchases,
    fetchTrackerFromDb,
    incrementEpisode,
    incrementRewatch,
    markWatched,
    addTitle,
    openModal,
    dbConnected,
  } = useAppStore();

  const opsReport = useMemo(
    () => computeWipAndIntakeOutput(trackerLib, gamesLib, gamesPurchases, 30),
    [trackerLib, gamesLib, gamesPurchases]
  );

  useEffect(() => {
    fetchTrackerFromDb();
  }, [fetchTrackerFromDb]);

  // ROW 1: 4 Core Operational Metric Cards
  const totalLibrary = trackerLib.length;
  const activeBacklog = useMemo(() => {
    return trackerLib.filter((t) => {
      const s = (t.status || '').toLowerCase().trim();
      return s === 'want to watch' || s === 'watchlist' || s === 'plan to watch';
    }).length;
  }, [trackerLib]);

  const inProgress = useMemo(() => {
    return trackerLib.filter((t) => (t.status || '').toLowerCase().trim() === 'watching').length;
  }, [trackerLib]);

  const completedCount = useMemo(() => {
    return trackerLib.filter((t) => {
      const s = (t.status || '').toLowerCase().trim();
      return s === 'completed' || s === 'watched';
    }).length;
  }, [trackerLib]);

  const rewatchesCount = useMemo(() => {
    return trackerLib.reduce((acc, t) => {
      const r = Number(t.rewatchCount) || 0;
      return acc + (r > 1 ? r - 1 : 0);
    }, 0);
  }, [trackerLib]);

  // ROW 2: Dynamic Actionable Insights (100% live from PostgreSQL trackerLib)
  const insights = useMemo<InsightItem[]>(() => {
    // 1. Live Completion Momentum & Active Days
    const todayMs = new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00').getTime();
    const recentCompleted = trackerLib
      .filter((t) => {
        const s = (t.status || '').toLowerCase().trim();
        return (s === 'completed' || s === 'watched') && t.completedDate && t.completedDate.length >= 10;
      })
      .sort((a, b) => (b.completedDate || '').localeCompare(a.completedDate || ''));

    const last30Completed = recentCompleted.filter((t) => {
      const ms = new Date((t.completedDate || '').slice(0, 10) + 'T00:00:00').getTime();
      return !isNaN(ms) && todayMs - ms <= 30 * 86400000;
    });

    const latestComp = recentCompleted[0];
    const activeSeriesList = trackerLib.filter((t) => (t.status || '').toLowerCase().trim() === 'watching');
    const primaryActive = activeSeriesList[0];
    const streakMsg = latestComp
      ? `${last30Completed.length} completed in the last 30 days (Latest: ${latestComp.title} on ${latestComp.completedDate}).`
      : primaryActive
      ? `Active watch: ${primaryActive.title}. Complete a title to start tracking momentum!`
      : `Log your first completion to start tracking watch velocity!`;

    // 2. Backlog Velocity Check
    const activeMonths = new Set(
      recentCompleted.map((t) => (t.completedDate || '').slice(0, 7)).filter(Boolean)
    ).size || 1;
    const avgCompletionsPerMonth = Math.max(1, Math.round(completedCount / Math.max(activeMonths, 1)));
    const estMonths = Math.max(1, Math.round(activeBacklog / avgCompletionsPerMonth));
    const backlogMsg = `${activeBacklog} titles queued (~${estMonths} mo at ${avgCompletionsPerMonth}/mo pace · ${completedCount} total completed).`;

    // 3. Rewatch Habit
    const rewatchTitles = trackerLib.filter((t) => (t.rewatchCount || 0) > 1);
    const rewatchPct = completedCount > 0 ? ((rewatchTitles.length / completedCount) * 100).toFixed(1) : '0';
    const topRewatched = [...trackerLib].sort((a, b) => (b.rewatchCount || 0) - (a.rewatchCount || 0))[0];
    const leaderStr =
      topRewatched && (topRewatched.rewatchCount || 0) > 1
        ? `${topRewatched.title} · ${topRewatched.rewatchCount}x`
        : topRewatched
        ? `${topRewatched.title} · 1x`
        : 'None';
    const rewatchMsg = `${rewatchPct}% of completions are rewatches (Leader: ${leaderStr}).`;

    // 4. Idle Reminder
    const idleShow =
      activeSeriesList.find((t) => (t.epW || 0) === 0) ||
      activeSeriesList.find((t) => t.epT && t.epW / t.epT < 0.25) ||
      activeSeriesList[0];

    let idleMsg = 'All active series are progressing on schedule!';
    if (idleShow) {
      idleMsg = `${idleShow.title} has been in progress at ${idleShow.epW || 0}/${idleShow.epT || 1} episodes. Time to resume!`;
    } else {
      const firstBacklog = trackerLib.find((t) => (t.status || '').toLowerCase().includes('want'));
      if (firstBacklog) {
        idleMsg = `${firstBacklog.title} is waiting at the front of your backlog queue.`;
      }
    }

    return [
      {
        icon: '🔥',
        label: 'Streak Active',
        text: streakMsg,
        color: '#f97316',
      },
      {
        icon: '⚠️',
        label: 'Backlog Queue',
        text: backlogMsg,
        color: '#f59e0b',
      },
      {
        icon: '🔄',
        label: 'Rewatch Habit',
        text: rewatchMsg,
        color: '#3b82f6',
      },
      {
        icon: '⏳',
        label: 'Idle Reminder',
        text: idleMsg,
        color: '#a855f7',
      },
    ];
  }, [trackerLib, completedCount, activeBacklog]);

  // ROW 3: Split Action Feed
  // Continue Watching
  const continueWatchingList = useMemo(() => {
    const watching = trackerLib.filter((t) => (t.status || '').toLowerCase().trim() === 'watching');
    if (watching.length >= 3) return watching.slice(0, 4);
    // If fewer than 3, add series in progress with epW > 0 or upcoming
    const withProgress = trackerLib.filter(
      (t) => !watching.includes(t) && !isMovieType(t.type) && (t.epW || 0) > 0 && t.status !== 'Completed'
    );
    return [...watching, ...withProgress].slice(0, 4);
  }, [trackerLib]);

  // Rewatch Leaderboard
  const rewatchLeaderboard = useMemo(() => {
    return [...trackerLib]
      .filter((t) => (t.rewatchCount || 0) >= 1 || (t.status || '').toLowerCase() === 'completed')
      .sort((a, b) => {
        const diffRewatch = (b.rewatchCount || 0) - (a.rewatchCount || 0);
        if (diffRewatch !== 0) return diffRewatch;
        return (b.rating || 0) - (a.rating || 0);
      })
      .slice(0, 4);
  }, [trackerLib]);

  // ROW 4: Catalog Density & Health
  const catalogStats = useMemo(() => {
    const indianCount = trackerLib.filter((t) => {
      const reg = (t.region || '').toLowerCase();
      const cat = (t.catalog || '').toLowerCase();
      const ind = (t.industry || '').toLowerCase();
      return (
        reg === 'indian' ||
        cat === 'indian' ||
        cat === 'indian_cinema' ||
        ['tollywood', 'bollywood', 'kollywood', 'mollywood', 'sandalwood'].includes(ind)
      );
    }).length;

    const animeCount = trackerLib.filter((t) => {
      const cat = (t.catalog || '').toLowerCase();
      const ind = (t.industry || '').toLowerCase();
      const typ = (t.type || '').toLowerCase();
      return cat === 'anime' || cat === 'western_anime' || ind === 'anime' || ind === 'western animation' || typ.includes('anime') || typ === 'western animation';
    }).length;

    const tvDramasCount = trackerLib.filter((t) => {
      const cat = (t.catalog || '').toLowerCase();
      const ind = (t.industry || '').toLowerCase();
      const fmt = (t.format || '').toLowerCase();
      return (fmt === 'series' && cat === 'hollywood' && ind !== 'hollywood') || cat === 'tv_drama';
    }).length;

    const hollywoodCount = Math.max(0, totalLibrary - (indianCount + animeCount + tvDramasCount));

    const total = totalLibrary || 1;
    return [
      {
        name: 'Indian Cinema',
        icon: '🇮🇳',
        count: indianCount,
        pct: Math.round((indianCount / total) * 100),
        color: '#f97316',
      },
      {
        name: 'Hollywood',
        icon: '🎬',
        count: hollywoodCount,
        pct: Math.round((hollywoodCount / total) * 100),
        color: '#3b82f6',
      },
      {
        name: 'Anime',
        icon: '⛩️',
        count: animeCount,
        pct: Math.round((animeCount / total) * 100),
        color: '#ec4899',
      },
      {
        name: 'TV Dramas',
        icon: '📺',
        count: tvDramasCount,
        pct: Math.round((tvDramasCount / total) * 100),
        color: '#8b5cf6',
      },
    ];
  }, [trackerLib, totalLibrary]);

  // ROW 4: Smart Quick Add & Verify State
  const [quickTitle, setQuickTitle] = useState('');
  const [quickCatalog, setQuickCatalog] = useState<MediaCatalog>('indian');
  const [quickFormat, setQuickFormat] = useState<'Movie' | 'Series'>('Movie');
  const [quickFeedback, setQuickFeedback] = useState<string | null>(null);

  const matchedExisting = useMemo(() => {
    const q = quickTitle.trim().toLowerCase();
    if (q.length < 2) return null;
    return trackerLib.find((t) => t.title.toLowerCase().trim() === q);
  }, [quickTitle, trackerLib]);

  const handleQuickAdd = async (status: 'Want to Watch' | 'Watching' = 'Want to Watch') => {
    if (!quickTitle.trim()) return;
    await addTitle({
      title: quickTitle.trim(),
      catalog: quickCatalog,
      format: quickFormat,
      type: quickFormat === 'Movie' ? 'Movie' : 'Web Series',
      status,
      region: quickCatalog === 'indian' ? 'Indian' : 'Non-Indian',
      industry:
        quickCatalog === 'indian'
          ? 'Tollywood'
          : quickCatalog === 'hollywood'
          ? 'Hollywood'
          : quickCatalog === 'anime'
          ? 'Anime'
          : 'Other',
      language: quickCatalog === 'indian' ? 'Telugu' : quickCatalog === 'anime' ? 'Japanese' : 'English',
      releaseStatus: 'Released',
      epW: status === 'Watching' ? 1 : 0,
      epT: quickFormat === 'Movie' ? 1 : 10,
      rating: 0,
      rewatchCount: 0,
      addedDate: new Date().toISOString().slice(0, 10),
      startedDate: status === 'Watching' ? new Date().toISOString().slice(0, 10) : null,
    });
    setQuickFeedback(`Added "${quickTitle.trim()}" to ${status === 'Watching' ? 'Continue Watching' : 'Backlog'}!`);
    setQuickTitle('');
    setTimeout(() => setQuickFeedback(null), 3500);
  };

  const handleQuickRewatch = (item: TrackerItem) => {
    incrementRewatch(item.id);
    setQuickFeedback(`Logged rewatch (+1) for "${item.title}"! Watched ${(item.rewatchCount || 1) + 1} times now.`);
    setQuickTitle('');
    setTimeout(() => setQuickFeedback(null), 3500);
  };

  return (
    <div className="page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <PageHead
          title="Tracker Cockpit"
          subtitle="Real-time watching status, actionable habits, and library balance"
        />
        <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
          <button
            className="btn primary"
            style={{ padding: '7px 14px', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}
            onClick={() => openModal('addTitle')}
          >
            + Add title
          </button>
          <button
            className="mini-btn"
            style={{ padding: '7px 14px', fontSize: 13 }}
            onClick={() => navigate(ROUTES.trackerLibrary)}
          >
            View library →
          </button>
        </div>
      </div>

      {/* ROW 1: 4 CORE OPERATIONAL METRIC CARDS */}
      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', marginBottom: 20 }}>
        <div className="kpi-card" style={{ cursor: 'pointer' }} onClick={() => navigate(ROUTES.trackerLibrary)}>
          <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span>📑</span> Master Library
          </div>
          <div className="kpi-val" style={{ color: 'var(--text)' }}>{totalLibrary}</div>
          <div className="kpi-delta">All Tracked</div>
        </div>

        <div className="kpi-card" style={{ cursor: 'pointer' }} onClick={() => navigate(ROUTES.trackerWatchlist)}>
          <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span>⏳</span> Active Backlog
          </div>
          <div className="kpi-val" style={{ color: '#f59e0b' }}>{activeBacklog}</div>
          <div className="kpi-delta">Ready to start</div>
        </div>

        <div className="kpi-card" style={{ cursor: 'pointer' }} onClick={() => navigate(ROUTES.trackerWatchlist)}>
          <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span>▶️</span> In Progress
          </div>
          <div className="kpi-val" style={{ color: '#4f46e5' }}>{inProgress}</div>
          <div className="kpi-delta">Episodes pending</div>
        </div>

        <div className="kpi-card" style={{ cursor: 'pointer' }} onClick={() => navigate(ROUTES.trackerLibrary)}>
          <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span>✅</span> Completed &amp; Rew
          </div>
          <div className="kpi-val" style={{ color: '#22c55e', fontSize: '23px' }}>
            {completedCount} <span style={{ fontSize: '15px', color: 'var(--muted)', fontWeight: 600 }}>({rewatchesCount} Rew)</span>
          </div>
          <div className="kpi-delta">Verified history</div>
        </div>
      </div>

      {/* ROW 2: DYNAMIC ACTIONABLE INSIGHTS BANNER */}
      <DashboardInsights insights={insights} />

      {/* ROW 3: SPLIT ACTION FEED */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
          gap: 16,
          marginBottom: 20,
        }}
      >
        {/* CONTINUE WATCHING */}
        <div className="chart-card" style={{ margin: 0, padding: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 15, display: 'flex', alignItems: 'center', gap: 6 }}>
                <span>▶️</span> Continue Watching
              </h3>
              <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>Active Series &amp; pending runs</div>
            </div>
            {continueWatchingList.length > 0 && (
              <span
                style={{ fontSize: 11, background: 'rgba(79, 70, 229, 0.12)', color: 'var(--accent)', padding: '2px 8px', borderRadius: 6, fontWeight: 700 }}
              >
                {continueWatchingList.length} Active
              </span>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {continueWatchingList.length > 0 ? (
              continueWatchingList.map((item) => {
                const totalEp = item.epT || 1;
                const watchedEp = item.epW || 0;
                const pct = Math.min(100, Math.max(0, Math.round((watchedEp / totalEp) * 100)));

                return (
                  <div
                    key={item.id}
                    style={{
                      background: 'var(--bg)',
                      border: '1px solid var(--border)',
                      borderRadius: 10,
                      padding: '12px 14px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 8 }}>
                      <div>
                        <div
                          style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--text)', cursor: 'pointer' }}
                          onClick={() => navigate(`/tracker/title/${encodeURIComponent(String(item.id))}`)}
                        >
                          {item.title}
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 2 }}>
                          {item.industry || item.region || 'Entertainment'} · {item.format || (isMovieType(item.type) ? 'Movie' : 'Series')}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <button
                          className="mini-btn primary"
                          style={{ padding: '3px 9px', fontSize: 11.5 }}
                          title="Log 1 watched episode"
                          onClick={() => incrementEpisode(item.id)}
                        >
                          +1 Ep
                        </button>
                        <button
                          className="mini-btn"
                          style={{ padding: '3px 8px', fontSize: 11, color: '#22c55e', borderColor: 'rgba(34, 197, 94, 0.3)' }}
                          title="Mark complete"
                          onClick={() => markWatched(item.id)}
                        >
                          ✓
                        </button>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--muted)', marginBottom: 4, fontFamily: 'monospace' }}>
                        <span>Progress</span>
                        <span>{watchedEp} / {totalEp} ep ({pct}%)</span>
                      </div>
                      <div style={{ height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
                        <div
                          style={{
                            height: '100%',
                            width: `${pct}%`,
                            background: 'linear-gradient(90deg, var(--accent) 0%, #818cf8 100%)',
                            borderRadius: 3,
                            transition: 'width 0.3s ease',
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="empty" style={{ padding: '24px 0' }}>
                No active series currently in progress. Start one from your backlog!
              </div>
            )}
          </div>
        </div>

        {/* REWATCH LEADERBOARD */}
        <div className="chart-card" style={{ margin: 0, padding: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 15, display: 'flex', alignItems: 'center', gap: 6 }}>
                <span>🔄</span> Rewatch Leaderboard
              </h3>
              <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>High-rotation personal favorites</div>
            </div>
            <span
              style={{ fontSize: 11, background: 'rgba(34, 197, 94, 0.12)', color: '#15803d', padding: '2px 8px', borderRadius: 6, fontWeight: 700 }}
            >
              Top Favorites
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {rewatchLeaderboard.length > 0 ? (
              rewatchLeaderboard.map((item) => (
                <div
                  key={item.id}
                  style={{
                    background: 'var(--bg)',
                    border: '1px solid var(--border)',
                    borderRadius: 10,
                    padding: '12px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <div>
                    <div
                      style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--text)', cursor: 'pointer' }}
                      onClick={() => navigate(`/tracker/title/${encodeURIComponent(String(item.id))}`)}
                    >
                      {item.title}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 2 }}>
                      {item.industry || 'Cinema'} · {item.language || 'Original'}
                      {item.rating ? ` · ★ ${item.rating}/10` : ''}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--accent)', fontWeight: 600, marginTop: 3 }}>
                      ↳ Watched {item.rewatchCount || 1} time{(item.rewatchCount || 1) > 1 ? 's' : ''}
                    </div>
                  </div>

                  <button
                    className="mini-btn"
                    style={{
                      padding: '5px 11px',
                      fontSize: 12,
                      fontWeight: 700,
                      color: 'var(--accent)',
                      borderColor: 'rgba(79, 70, 229, 0.35)',
                      background: 'rgba(79, 70, 229, 0.06)',
                      whiteSpace: 'nowrap',
                    }}
                    title="Log another full viewing"
                    onClick={() => incrementRewatch(item.id)}
                  >
                    Rewatch +1
                  </button>
                </div>
              ))
            ) : (
              <div className="empty" style={{ padding: '24px 0' }}>
                Complete titles and click "Rewatch +1" to build your favorites leaderboard!
              </div>
            )}
          </div>
        </div>
      </div>

      {/* OPERATIONS GOVERNANCE: STALE WIP TRIAGE & INTAKE VS OUTPUT RATIO */}
      <div
        className="chart-card"
        style={{
          marginBottom: 20,
          borderLeft: '4px solid #a855f7',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>
              🧹 Stale WIP Triage &amp; Intake vs. Output Ratio (Last 90 Days)
            </h3>
            <p className="sub" style={{ margin: '2px 0 0' }}>
              Added {opsReport.trackerAddedLast90} vs. Completed {opsReport.trackerCompletedLast90} ·{' '}
              {opsReport.staleWatching.length} Watching WIP need attention · {opsReport.staleBacklogQueue.length} queued 180d+
            </p>
          </div>
          <span
            className={`badge ${opsReport.trackerDebtRatio90 <= 1 ? 'success' : 'warn'}`}
            style={{ fontSize: 11.5, fontWeight: 700 }}
          >
            {opsReport.trackerDebtRatio90 <= 1
              ? `✅ Shrinking (${opsReport.trackerDebtRatio90}x)`
              : `⚠️ Pile Growing (${opsReport.trackerDebtRatio90}x intake/output)`}
          </span>
        </div>

        {opsReport.staleWatching.length > 0 || opsReport.staleBacklogQueue.length > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 10 }}>
            {opsReport.staleWatching.slice(0, 4).map(({ item, ageDays }) => (
              <div
                key={`wip-${item.id}`}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  padding: '9px 12px',
                  borderRadius: 8,
                  border: '1px solid var(--border)',
                  background: 'rgba(255,255,255,0.02)',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{ fontWeight: 700, fontSize: 13, cursor: 'pointer', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                    onClick={() => navigate(`/tracker/title/${encodeURIComponent(String(item.id))}`)}
                  >
                    {item.title}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                    Watching · {ageDays}d active ({item.epW || 0}/{item.epT || 1} ep)
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                  <button
                    className="mini-btn"
                    style={{ padding: '4px 8px', fontSize: 11, color: '#22c55e' }}
                    onClick={() => markWatched(item.id)}
                    title="Mark Completed"
                  >
                    ✓ Done
                  </button>
                  <button
                    className="mini-btn"
                    style={{ padding: '4px 8px', fontSize: 11 }}
                    onClick={() => navigate(`/tracker/title/${encodeURIComponent(String(item.id))}`)}
                  >
                    Triage
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ fontSize: 13, color: '#10b981', fontWeight: 600 }}>
            ✅ Clean queue — no stale active Watching items over 30 days!
          </div>
        )}
      </div>

      {/* ROW 4: CATALOG HEALTH & INTELLIGENT QUICK ADD */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
          gap: 16,
          marginBottom: 20,
        }}
      >
        {/* CATALOG DENSITY & HEALTH */}
        <div className="chart-card" style={{ margin: 0, padding: 18 }}>
          <div style={{ marginBottom: 14 }}>
            <h3 style={{ margin: 0, fontSize: 15, display: 'flex', alignItems: 'center', gap: 6 }}>
              <span>📁</span> Catalog Density &amp; Health
            </h3>
            <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>Distribution across library pillars</div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {catalogStats.map((cat) => (
              <div key={cat.name}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5, marginBottom: 5 }}>
                  <span style={{ fontWeight: 600, color: 'var(--text)' }}>
                    {cat.icon} {cat.name}
                  </span>
                  <span style={{ fontFamily: 'monospace', color: 'var(--muted)', fontSize: 12 }}>
                    {cat.count} titles <span style={{ fontWeight: 700, color: 'var(--text)' }}>· {cat.pct}%</span>
                  </span>
                </div>
                <div style={{ height: 8, background: 'var(--border)', borderRadius: 4, overflow: 'hidden' }}>
                  <div
                    style={{
                      height: '100%',
                      width: `${cat.pct}%`,
                      background: cat.color,
                      borderRadius: 4,
                      transition: 'width 0.4s ease',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* SMART QUICK ADD & VERIFY */}
        <div className="chart-card" style={{ margin: 0, padding: 18 }}>
          <div style={{ marginBottom: 12 }}>
            <h3 style={{ margin: 0, fontSize: 15, display: 'flex', alignItems: 'center', gap: 6 }}>
              <span>⚡</span> Smart Quick Add &amp; Verify
            </h3>
            <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
              Intelligent duplicate scanner &amp; instant intake
            </div>
          </div>

          {quickFeedback && (
            <div
              style={{
                background: 'rgba(34, 197, 94, 0.1)',
                border: '1px solid rgba(34, 197, 94, 0.3)',
                color: '#15803d',
                padding: '8px 12px',
                borderRadius: 8,
                fontSize: 12.5,
                fontWeight: 600,
                marginBottom: 10,
              }}
            >
              {quickFeedback}
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <input
              className="search"
              placeholder="Enter Movie or Series Name..."
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              style={{ margin: 0 }}
            />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <select
                className="f-select"
                style={{ padding: '6px 10px', fontSize: 12.5 }}
                value={quickCatalog}
                onChange={(e) => setQuickCatalog(e.target.value as MediaCatalog)}
              >
                <option value="indian">🇮🇳 Indian Cinema</option>
                <option value="hollywood">🎬 Hollywood</option>
                <option value="anime">⛩️ Anime</option>
                <option value="western_anime">🎨 Western Anime</option>
                <option value="tv_dramas">📺 TV Dramas</option>
              </select>

              <select
                className="f-select"
                style={{ padding: '6px 10px', fontSize: 12.5 }}
                value={quickFormat}
                onChange={(e) => setQuickFormat(e.target.value as 'Movie' | 'Series')}
              >
                <option value="Movie">Movie (1 ep)</option>
                <option value="Series">Series (Multi-ep)</option>
              </select>
            </div>

            {/* REAL-TIME SCANNER BANNER */}
            {matchedExisting ? (
              <div
                style={{
                  background: 'rgba(234, 179, 8, 0.1)',
                  border: '1px solid rgba(234, 179, 8, 0.35)',
                  borderRadius: 8,
                  padding: '10px 12px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  marginTop: 4,
                }}
              >
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#b45309' }}>
                    ⚠️ Existing Title Detected
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text)', marginTop: 2 }}>
                    "{matchedExisting.title}" is already in your library ({matchedExisting.status}, watched{' '}
                    {matchedExisting.rewatchCount || 1}x).
                  </div>
                </div>
                <button
                  className="mini-btn primary"
                  style={{ padding: '5px 10px', whiteSpace: 'nowrap', fontSize: 11.5 }}
                  onClick={() => handleQuickRewatch(matchedExisting)}
                >
                  Log as Rewatch (+1)
                </button>
              </div>
            ) : quickTitle.trim().length >= 2 ? (
              <div
                style={{
                  background: 'rgba(34, 197, 94, 0.08)',
                  border: '1px solid rgba(34, 197, 94, 0.25)',
                  borderRadius: 8,
                  padding: '8px 12px',
                  fontSize: 12,
                  color: '#15803d',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  marginTop: 4,
                }}
              >
                <span>✅</span> New title ready to add to your {quickCatalog} {quickFormat.toLowerCase()} catalog.
              </div>
            ) : null}

            <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
              <button
                className="btn primary"
                style={{ flex: 1, padding: '7px 12px', fontSize: 12.5 }}
                disabled={!quickTitle.trim() || Boolean(matchedExisting)}
                onClick={() => handleQuickAdd('Want to Watch')}
              >
                + Add to Watchlist
              </button>
              <button
                className="mini-btn"
                style={{ padding: '7px 12px', fontSize: 12.5 }}
                disabled={!quickTitle.trim() || Boolean(matchedExisting)}
                onClick={() => handleQuickAdd('Watching')}
              >
                Start Watching ▶️
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ROW 5: TYPE DISTRIBUTION BREAKDOWN */}
      <div style={{ marginTop: 10 }}>
        <ChartCard title="Library breakdown by type" sub="Visual breakdown of catalog types">
          <PieChart
            slices={Array.from(new Set([...TYPE_OPTIONS, ...trackerLib.map((e) => e.type).filter(Boolean)]))
              .map((t, i) => {
                const count = trackerLib.filter((e) => e.type === t).length;
                return {
                  n: t,
                  v: count,
                  vl: String(count),
                  c: colorAt(i),
                };
              })
              .filter((s) => s.v > 0)}
          />
        </ChartCard>
      </div>
    </div>
  );
}
