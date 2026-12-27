import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  useAppStore,
  formatMoney,
  formatDateShort,
  colorAt,
} from '@data/store/useAppStore';
import { PageHead, ChartCard } from '@components/common/CommonUI';
import { BarsChart, PieChart } from '@components/charts/Charts';
import { ROUTES } from '@app/router/routes';
import {
  computeAnnualRecap,
  computeCashflowForecast,
  computeDataHygiene,
  computeSubscriptionAndGamingRoi,
  getActiveRecapInfo,
} from '@utils/executiveInsights';

export function HomeScreen() {
  const navigate = useNavigate();
  const {
    trackerLib,
    gamesLib,
    gamesPurchases,
    billsServices,
    billsLog,
    executiveGoals,
    logPayment,
    currency,
    dateFormat,
    openModal,
    dbConnected,
    isSyncing,
    fetchBillsFromDb,
    fetchTrackerFromDb,
    fetchGamesFromDb,
  } = useAppStore();
  const [rollingSvc, setRollingSvc] = useState<string | null>(null);
  const recapInfo = getActiveRecapInfo();
  const [recapBannerDismissed, setRecapBannerDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(`ledger_recap_banner_dismissed_${recapInfo.recapYear}`) === '1';
    } catch {
      return false;
    }
  });
  const recapStats = useMemo(
    () => computeAnnualRecap(recapInfo.recapYear, trackerLib, billsServices, billsLog, gamesLib, gamesPurchases),
    [recapInfo.recapYear, trackerLib, billsServices, billsLog, gamesLib, gamesPurchases]
  );

  useEffect(() => {
    fetchBillsFromDb();
    fetchTrackerFromDb();
    fetchGamesFromDb();
  }, []);

  // Entertainment Stats
  const watching = trackerLib.filter((e) => e.status === 'Watching');
  const completedTitles = trackerLib.filter((e) => e.status === 'Completed').length;
  const totalTitles = trackerLib.length;
  const watchPct = totalTitles ? Math.round((completedTitles / totalTitles) * 100) : 0;

  // Games Stats
  const ownedGames = gamesLib.filter((g) => g.isOwned);
  const radarGames = gamesLib.filter((g) => g.isRadar);
  const spiderMan = gamesLib.find((g) => g.title.toLowerCase().includes('spider-man'));

  // Bills & Financials
  const activeServices = billsServices.filter((s) => s.status === 'Active');
  const totalSpend2026 =
    billsLog
      .filter((b) => b.date && b.date.startsWith('2026'))
      .reduce((s, b) => s + b.amount, 0) +
    gamesPurchases
      .filter((p) => p.date && p.date.startsWith('2026'))
      .reduce((s, p) => s + p.price, 0);

  const upcomingRenewals = billsServices
    .slice()
    .filter((s) => s.nextRenewal || s.renewalDate)
    .sort((a, b) => {
      const dateA = a.nextRenewal || a.renewalDate;
      const dateB = b.nextRenewal || b.renewalDate;
      return new Date(dateA).getTime() - new Date(dateB).getTime();
    })
    .slice(0, 4);

  // Category Spend Breakdown
  const catSpendMap: Record<string, number> = {};
  billsLog.forEach((b) => {
    const svc = billsServices.find((s) => s.name.toLowerCase() === b.service.toLowerCase());
    const cat = svc?.category || 'Broadband & OTT';
    catSpendMap[cat] = (catSpendMap[cat] || 0) + b.amount;
  });
  if (gamesPurchases.length > 0) {
    const totalGameSpend = gamesPurchases.reduce((s, p) => s + p.price, 0);
    catSpendMap['Gaming'] = (catSpendMap['Gaming'] || 0) + totalGameSpend;
  }

  const categorySlices = Object.entries(catSpendMap).map(([name, val], idx) => ({
    n: name,
    v: val,
    vl: formatMoney(val, currency),
    c: colorAt(idx),
  }));

  // Monthly Outflow Trend (Dynamic across ALL logged months including Dec 2026+)
  const monthMap: Record<string, number> = {};
  billsLog.forEach((b) => {
    if (b.date && /^\d{4}-\d{2}/.test(b.date)) {
      const ym = b.date.slice(0, 7);
      monthMap[ym] = (monthMap[ym] || 0) + b.amount;
    }
  });
  gamesPurchases.forEach((p) => {
    if (p.date && /^\d{4}-\d{2}/.test(p.date)) {
      const ym = p.date.slice(0, 7);
      monthMap[ym] = (monthMap[ym] || 0) + p.price;
    }
  });

  const sortedYms = Object.keys(monthMap).sort();
  const outflowLabels = sortedYms.map((ym) => {
    const [yr, mo] = ym.split('-');
    return new Date(parseInt(yr, 10), parseInt(mo, 10) - 1, 1).toLocaleDateString('en-US', {
      month: 'short',
    });
  });
  const outflowValues = sortedYms.map((ym) => Math.round(monthMap[ym]));

  // Recent timeline events
  const timelineEvents: { date: string; text: string; color: string; badge: string }[] = [];
  trackerLib.forEach((e) => {
    if (e.status === 'Completed' && e.completedDate) {
      timelineEvents.push({
        date: e.completedDate,
        text: `Completed ${e.title}`,
        color: '#4F46E5',
        badge: 'Tracker',
      });
    }
    if (e.addedDate) {
      timelineEvents.push({
        date: e.addedDate,
        text: `Added ${e.title} to Library`,
        color: '#818CF8',
        badge: 'Tracker',
      });
    }
  });
  gamesPurchases.forEach((p) => {
    timelineEvents.push({
      date: p.date,
      text: `Purchased ${p.title} (${formatMoney(p.price, currency)})`,
      color: '#F59E0B',
      badge: 'Games',
    });
  });
  billsLog.forEach((b) => {
    timelineEvents.push({
      date: b.date,
      text: `Paid ${b.service} (${formatMoney(b.amount, currency)})`,
      color: '#10B981',
      badge: 'Bills',
    });
  });

  timelineEvents.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const recentTimeline = timelineEvents.slice(0, 5);

  const cashflow = useMemo(
    () => computeCashflowForecast(billsServices, gamesLib),
    [billsServices, gamesLib]
  );

  const roiTelemetry = useMemo(
    () => computeSubscriptionAndGamingRoi(billsServices, billsLog, trackerLib, gamesLib, gamesPurchases, '2026'),
    [billsServices, billsLog, trackerLib, gamesLib, gamesPurchases]
  );

  const hygiene = useMemo(
    () => computeDataHygiene(trackerLib, billsServices, billsLog, gamesLib),
    [trackerLib, billsServices, billsLog, gamesLib]
  );

  const activeOttCount = activeServices.filter((s) => s.category === 'OTT').length;
  const gamesBought2026 = gamesPurchases.filter((p) => p.date && p.date.startsWith('2026')).length || ownedGames.length;

  const handleQuickPayFromHome = async (svc: (typeof billsServices)[number]) => {
    const now = new Date();
    setRollingSvc(svc.name);
    try {
      await logPayment({
        service: svc.name,
        month: now.toLocaleDateString('en-US', { month: 'long' }),
        amount: svc.cost,
        status: 'Paid',
        date: now.toISOString().slice(0, 10),
        paymentMethod: svc.category === 'OTT' ? 'Auto-debit' : 'UPI',
        cycle: svc.cycle,
        serviceStatus: 'Active',
        remark: 'Quick 1-Click Paid from Home Overview',
      });
      toast.success(`${svc.name} marked Paid (${formatMoney(svc.cost, currency)}) & next renewal rolled!`);
    } finally {
      setRollingSvc(null);
    }
  };

  return (
    <div className="page">
      <PageHead
        title="Command Overview 👋"
        subtitle="Live executive telemetry uniting Entertainment, Subscriptions, and Gaming"
        btnLabel="Quick Add"
        onBtnClick={() => openModal('addTitle')}
      />

      {/* Sync & Health Strip */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          padding: '10px 16px',
          borderRadius: 10,
          marginBottom: 20,
          background: 'var(--card)',
          border: '1px solid var(--border)',
          fontSize: 13,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: '50%',
              backgroundColor: dbConnected ? '#22c55e' : '#eab308',
              boxShadow: dbConnected ? '0 0 8px rgba(34, 197, 94, 0.7)' : '0 0 8px rgba(234, 179, 8, 0.7)',
            }}
          />
          <span style={{ fontWeight: 600 }}>
            {dbConnected
              ? 'PostgreSQL Live Sync Active (pgAdmin 4 · ledger_reel_db)'
              : 'Local Cache Mode'}
          </span>
          <span style={{ color: 'var(--muted)', fontSize: 12 }}>
            · {totalTitles} titles · {ownedGames.length} game owned · {activeServices.length} subscriptions
          </span>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            className="mini-btn"
            onClick={() => {
              fetchBillsFromDb();
              fetchTrackerFromDb();
              fetchGamesFromDb();
            }}
            disabled={isSyncing}
            style={{ padding: '6px 12px', fontSize: 12 }}
          >
            {isSyncing ? 'Syncing...' : '🔄 Refresh All Data'}
          </button>
        </div>
      </div>

      {/* YouTube-Style Year-End Recap Banner Card (Auto-active Dec 31 & Jan 1–31; previewable anytime) */}
      {!recapBannerDismissed && (
        <div
          onClick={() => openModal('annualRecap', { year: recapInfo.recapYear })}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            padding: '14px 18px',
            borderRadius: 14,
            marginBottom: 20,
            background: 'var(--card)',
            border: '1px solid var(--border)',
            boxShadow: '0 4px 16px rgba(79, 70, 229, 0.08)',
            cursor: 'pointer',
            transition: 'transform 0.12s ease',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
            <div
              style={{
                width: 54,
                height: 54,
                borderRadius: 12,
                background: 'linear-gradient(135deg, #4F46E5 0%, #EC4899 55%, #F59E0B 100%)',
                color: '#fff',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 900,
                fontSize: 15,
                lineHeight: 1.05,
                flexShrink: 0,
                boxShadow: '0 4px 12px rgba(236, 72, 153, 0.25)',
              }}
            >
              <span>{recapInfo.recapYear.slice(0, 2)}</span>
              <span>{recapInfo.recapYear.slice(2)}</span>
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 16, fontWeight: 800, color: 'var(--text)' }}>
                  Your {recapInfo.recapYear} Recap is here!
                </span>
                <span className="badge neutral" style={{ fontSize: 10.5 }}>
                  {recapInfo.isRecapSeason
                    ? `Active Dec 31 – Jan 31 (${recapInfo.daysRemainingInWindow}d left)`
                    : 'Auto-launches Dec 31 – Jan 31'}
                </span>
              </div>
              <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 3 }}>
                You watched <strong style={{ color: 'var(--text)' }}>{recapStats.totalWatched} titles</strong>, added{' '}
                <strong style={{ color: 'var(--text)' }}>+{recapStats.libraryEntriesAdded} entries</strong> to library, and paid{' '}
                <strong style={{ color: '#10b981' }}>{formatMoney(recapStats.totalAmountPaid, currency)}</strong> across Bills &amp; Gaming. Click to view your interactive Recap →
              </div>
            </div>
          </div>

          <button
            type="button"
            className="mini-btn"
            style={{ border: 'none', background: 'transparent', fontSize: 16, color: 'var(--muted)', padding: '4px 8px', flexShrink: 0 }}
            onClick={(e) => {
              e.stopPropagation();
              setRecapBannerDismissed(true);
              try {
                localStorage.setItem(`ledger_recap_banner_dismissed_${recapInfo.recapYear}`, '1');
              } catch {
                // ignore
              }
            }}
            title="Dismiss banner"
          >
            ✕
          </button>
        </div>
      )}

      {/* 4 Multi-Tier Executive KPI Cards */}
      <div className="kpi-grid" style={{ marginBottom: 20 }}>
        <div
          className="kpi-card"
          style={{ cursor: 'pointer', position: 'relative' }}
          onClick={() => navigate(ROUTES.trackerLibrary)}
        >
          <div className="kpi-label">Entertainment Catalog</div>
          <div className="kpi-val">{totalTitles}</div>
          <div className="kpi-delta up">
            {completedTitles} completed ({watchPct}%)
          </div>
          <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>
            {watching.length} currently watching
          </div>
        </div>

        <div
          className="kpi-card"
          style={{ cursor: 'pointer', position: 'relative' }}
          onClick={() => navigate(ROUTES.gamesLibrary)}
        >
          <div className="kpi-label">Gaming Portfolio</div>
          <div className="kpi-val" style={{ color: '#F59E0B' }}>
            {ownedGames.length}{' '}
            <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--muted)' }}>owned</span>
          </div>
          <div className="kpi-delta" style={{ color: '#F59E0B' }}>
            {ownedGames.length > 0
              ? ownedGames.slice(0, 2).map((g) => `${g.title} (${g.platform})`).join(', ')
              : 'No owned games'}
          </div>
          <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>
            🎯 {radarGames.length} games on Radar wishlist
          </div>
        </div>

        <div
          className="kpi-card"
          style={{ cursor: 'pointer', position: 'relative' }}
          onClick={() => navigate(ROUTES.billsServices)}
        >
          <div className="kpi-label">Active Subscriptions</div>
          <div className="kpi-val">{activeServices.length}</div>
          <div className="kpi-delta up">100% operational</div>
          <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>
            Broadband, OTT & DTH active
          </div>
        </div>

        <div
          className="kpi-card"
          style={{ cursor: 'pointer', position: 'relative' }}
          onClick={() => navigate(ROUTES.billsLog)}
        >
          <div className="kpi-label">2026 Total Outflow</div>
          <div className="kpi-val" style={{ color: '#10B981' }}>
            {formatMoney(totalSpend2026, currency)}
          </div>
          <div className="kpi-delta" style={{ color: '#10B981' }}>
            Bills &amp; Gaming Combined
          </div>
          <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>
            Synced with Bills Excel records
          </div>
        </div>
      </div>

      {/* CEO SCOREBOARD (OKRs & PERSONAL TARGETS) */}
      <div
        className="chart-card"
        style={{
          marginBottom: 20,
          borderLeft: '4px solid #6366F1',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>
              🏆 CEO Scoreboard · 2026 Personal Targets &amp; Capital Efficiency
            </h3>
            <p className="sub" style={{ margin: '2px 0 0' }}>
              Locked Gaming Capital: <strong>{formatMoney(roiTelemetry.lockedBacklogCapital, currency)}</strong> · OTT Cost/Watch:{' '}
              <strong>{formatMoney(roiTelemetry.ottCostPerCompletedTitle, currency)}</strong> · Upcoming 30d Due:{' '}
              <strong>{formatMoney(cashflow.w30.totalBills, currency)}</strong>
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button
              className="mini-btn"
              style={{
                padding: '4px 10px',
                fontSize: 11.5,
                color: hygiene.scorePct >= 90 ? '#10b981' : '#f59e0b',
              }}
              onClick={() => navigate(ROUTES.settings)}
              title="View Data Hygiene & Integrity Report"
            >
              🩺 Hygiene {hygiene.scorePct}%
            </button>
            <button
              className="mini-btn"
              style={{ padding: '4px 10px', fontSize: 11.5 }}
              onClick={() => navigate(ROUTES.settings)}
            >
              ⚙️ Edit Goals
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
          {[
            {
              label: 'Annual Outflow Ceiling',
              actualText: `${formatMoney(totalSpend2026, currency)} / ${formatMoney(executiveGoals.annualOutflowCap, currency)}`,
              pct: executiveGoals.annualOutflowCap > 0 ? Math.round((totalSpend2026 / executiveGoals.annualOutflowCap) * 100) : 0,
              ok: totalSpend2026 <= executiveGoals.annualOutflowCap,
              hint: totalSpend2026 <= executiveGoals.annualOutflowCap
                ? `${formatMoney(executiveGoals.annualOutflowCap - totalSpend2026, currency)} headroom`
                : 'Over annual target',
            },
            {
              label: 'Max Active OTT Apps',
              actualText: `${activeOttCount} / ${executiveGoals.maxActiveOtt}`,
              pct: Math.round((activeOttCount / Math.max(1, executiveGoals.maxActiveOtt)) * 100),
              ok: activeOttCount <= executiveGoals.maxActiveOtt,
              hint: activeOttCount <= executiveGoals.maxActiveOtt ? 'Subscription count disciplined' : 'Consider pausing 1 OTT',
            },
            {
              label: '2026 Games Bought Cap',
              actualText: `${gamesBought2026} / ${executiveGoals.maxGamesPerYear}`,
              pct: Math.round((gamesBought2026 / Math.max(1, executiveGoals.maxGamesPerYear)) * 100),
              ok: gamesBought2026 <= executiveGoals.maxGamesPerYear,
              hint: `${Math.max(0, executiveGoals.maxGamesPerYear - gamesBought2026)} slots remaining`,
            },
            {
              label: 'Entertainment Clear Rate',
              actualText: `${watchPct}% / ${executiveGoals.targetBacklogClearPct}% target`,
              pct: watchPct,
              ok: watchPct >= executiveGoals.targetBacklogClearPct,
              hint: `${completedTitles} of ${totalTitles} titles completed`,
            },
          ].map((goal) => (
            <div
              key={goal.label}
              style={{
                padding: '10px 12px',
                borderRadius: 8,
                border: '1px solid var(--border)',
                background: 'rgba(255,255,255,0.02)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 700 }}>
                <span>{goal.label}</span>
                <span className="mono" style={{ color: goal.ok ? '#10b981' : '#f59e0b' }}>
                  {goal.actualText}
                </span>
              </div>
              <div style={{ height: 6, borderRadius: 4, background: 'var(--border)', overflow: 'hidden', margin: '6px 0 4px' }}>
                <div
                  style={{
                    width: `${goal.pct > 0 ? Math.max(4, Math.min(100, goal.pct)) : 0}%`,
                    height: '100%',
                    background: goal.ok ? '#10b981' : '#f59e0b',
                  }}
                />
              </div>
              <div style={{ fontSize: 11, color: 'var(--muted)' }}>{goal.hint}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Visual Graphs */}
      <div className="chart-row" style={{ marginBottom: 20 }}>
        <ChartCard
          title="2026 Monthly Outflow Trend"
          sub="Combined expenditure across Subscriptions, Recharges and Games"
        >
          <BarsChart labels={outflowLabels} values={outflowValues} color="#6366F1" />
        </ChartCard>

        <ChartCard
          title="Expenditure Distribution"
          sub="Spending breakdown across entertainment and utility categories"
        >
          <PieChart slices={categorySlices} />
        </ChartCard>
      </div>

      {/* Now Playing & Upcoming Action Hub */}
      <div className="chart-row" style={{ marginBottom: 20 }}>
        {/* Continue Watching / In Progress */}
        <ChartCard
          title="Now Watching / In Progress"
          sub={`${watching.length} titles active in your queue`}
        >
          {watching.length ? (
            watching.map((e) => {
              const pct = e.epT ? Math.round((e.epW / e.epT) * 100) : 0;
              return (
                <div
                  className="wl-row"
                  style={{
                    padding: '10px 0',
                    borderBottom: '1px solid var(--border)',
                    cursor: 'pointer',
                  }}
                  key={e.id}
                  onClick={() => navigate(`/tracker/title/${e.id}`)}
                >
                  <div>
                    <div className="wl-title" style={{ fontWeight: 600 }}>
                      {e.title}
                    </div>
                    <div className="wl-meta">
                      {e.type} · {e.epW}/{e.epT || '–'} episodes ({pct}%)
                    </div>
                  </div>
                  <div className="progress-bar" style={{ width: 100 }}>
                    <div className="fill" style={{ width: `${pct}%`, background: 'var(--accent)' }} />
                  </div>
                </div>
              );
            })
          ) : (
            <div className="empty" style={{ padding: '24px 0' }}>
              No series currently marked as Watching. Add or update one in Tracker!
            </div>
          )}
        </ChartCard>

        {/* Upcoming Renewals + 30/60/90 Cashflow Strip */}
        <ChartCard
          title="Upcoming Renewals & 30/60/90d Cashflow"
          sub={`Next 30d: ${formatMoney(cashflow.w30.totalBills, currency)} (${formatMoney(cashflow.w30.committed, currency)} fixed + ${formatMoney(cashflow.w30.discretionary, currency)} OTT) · 90d: ${formatMoney(cashflow.w90.totalBills, currency)}`}
        >
          {upcomingRenewals.length ? (
            upcomingRenewals.map((s) => {
              const renDate = s.nextRenewal || s.renewalDate;
              return (
                <div
                  key={s.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 0',
                    borderBottom: '1px solid var(--border)',
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{s.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                      {s.category} · {s.cycle}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 700, color: 'var(--accent)' }}>
                        {formatMoney(s.cost, currency)}
                      </div>
                      <div className="mono" style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                        📅 {formatDateShort(renDate, dateFormat)}
                      </div>
                    </div>
                    <button
                      className="mini-btn"
                      style={{
                        padding: '4px 8px',
                        fontSize: 11,
                        fontWeight: 700,
                        color: '#10b981',
                        borderColor: 'rgba(16,185,129,0.35)',
                      }}
                      disabled={rollingSvc === s.name}
                      onClick={() => handleQuickPayFromHome(s)}
                      title="1-Click Mark Paid & Roll Next Renewal"
                    >
                      {rollingSvc === s.name ? '...' : '⚡ Paid'}
                    </button>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="empty">All services up to date.</div>
          )}
        </ChartCard>
      </div>

      {/* Recent System Lifeline */}
      <ChartCard
        title="Recent System Lifeline"
        sub="Latest chronological actions across Tracker, Games, and Bills"
      >
        {recentTimeline.length ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {recentTimeline.map((e, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 12px',
                  borderRadius: 8,
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid var(--border)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: e.color,
                    }}
                  />
                  <span
                    className="badge"
                    style={{
                      fontSize: 10.5,
                      padding: '2px 6px',
                      background: `${e.color}15`,
                      color: e.color,
                      border: `1px solid ${e.color}40`,
                    }}
                  >
                    {e.badge}
                  </span>
                  <span style={{ fontSize: 13, fontWeight: 500 }}>{e.text}</span>
                </div>
                <span className="mono" style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                  {formatDateShort(e.date, dateFormat)}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty">No recent activity recorded.</div>
        )}
      </ChartCard>
    </div>
  );
}
