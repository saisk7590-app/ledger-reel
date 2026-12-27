import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  useAppStore,
  formatMoney,
} from '@data/store/useAppStore';
import { PageHead } from '@components/common/CommonUI';
import { ROUTES } from '@app/router/routes';

export function DashboardScreen() {
  const navigate = useNavigate();
  const {
    trackerLib,
    gamesLib,
    gamesPurchases,
    gamesPlayLog,
    billsServices,
    billsLog,
    billsCustomReminders,
    gamesCustomReminders,
    currency,
    dbConnected,
    fetchBillsFromDb,
    fetchTrackerFromDb,
    fetchGamesFromDb,
  } = useAppStore();

  useEffect(() => {
    fetchBillsFromDb();
    fetchTrackerFromDb();
    fetchGamesFromDb();
  }, []);

  // 1. Entertainment Metrics
  const totalTitles = trackerLib.length;
  const completedTitles = trackerLib.filter((e) => e.status === 'Completed').length;
  const watchingTitles = trackerLib.filter((e) => e.status === 'Watching').length;
  const backlogTitles = trackerLib.filter((e) => e.status === 'Want to Watch' || e.status === 'Plan to Watch').length;
  const totalEpisodesWatched = trackerLib.reduce((s, e) => s + (e.epW || 0), 0);
  const completionRate = totalTitles ? Math.round((completedTitles / totalTitles) * 100) : 0;

  // 2. Gaming Metrics
  const ownedGames = gamesLib.filter((g) => g.isOwned);
  const radarGames = gamesLib.filter((g) => g.isRadar);
  const spiderMan = gamesLib.find((g) => g.title.toLowerCase().includes('spider-man'));
  const totalGamingSpend = gamesPurchases.reduce((s, p) => s + p.price, 0);
  const radarTargetWishlistCapital = radarGames.reduce(
    (s, g) => s + (g.radar?.targetPrice || g.price || 2999),
    0,
  );
  const totalGameHours = gamesPlayLog.reduce((s, p) => s + p.hours, 0);

  // 3. Financial & Subscriptions Metrics
  const activeServices = billsServices.filter((s) => s.status === 'Active');
  const totalBillsSpendAllTime = billsLog.reduce((s, b) => s + b.amount, 0);
  const totalSpendAllTime = totalBillsSpendAllTime + totalGamingSpend;

  const spend2026Bills = billsLog
    .filter((b) => b.date && b.date.startsWith('2026'))
    .reduce((s, b) => s + b.amount, 0);
  const spend2026Games = gamesPurchases
    .filter((p) => p.date && p.date.startsWith('2026'))
    .reduce((s, p) => s + p.price, 0);
  const totalSpend2026 = spend2026Bills + spend2026Games;

  // Next 30-day projected commitments
  const next30DaysSpend = activeServices.reduce((sum, s) => {
    if (s.cycle === 'Monthly') return sum + s.cost;
    if (s.cycle === 'Quarterly') return sum + s.cost / 3;
    if (s.cycle === '180 Days' || s.cycle === 'Half-Yearly') return sum + s.cost / 6;
    if (s.cycle === 'Yearly') return sum + s.cost / 12;
    return sum + s.cost;
  }, 0);

  const highestService = activeServices.slice().sort((a, b) => b.cost - a.cost)[0];

  const totalReminders = billsCustomReminders.length + gamesCustomReminders.length;

  return (
    <div className="page">
      <PageHead
        title="Executive KPI Command Deck"
        subtitle="High-density performance telemetry across Entertainment, Gaming, Subscriptions, and Outflows"
      />

      {/* SECTION 1: MASTER PORTFOLIO OVERVIEW */}
      <div className="section-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>🌐 Global Portfolio Metrics</span>
        <span style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 400 }}>
          {dbConnected ? '🟢 Live PostgreSQL Connected' : '🟡 Cached'}
        </span>
      </div>
      <div className="kpi-grid" style={{ marginBottom: 24 }}>
        <div
          className="kpi-card"
          style={{ cursor: 'pointer', borderLeft: '4px solid #6366F1' }}
          onClick={() => navigate(ROUTES.trackerLibrary)}
        >
          <div className="kpi-label">Catalog Holdings</div>
          <div className="kpi-val" style={{ color: '#6366F1' }}>{totalTitles}</div>
          <div className="kpi-delta up">↑ {completedTitles} completed ({completionRate}%)</div>
          <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 4 }}>
            Movies, Web Series &amp; Anime
          </div>
        </div>

        <div
          className="kpi-card"
          style={{ cursor: 'pointer', borderLeft: '4px solid #F59E0B' }}
          onClick={() => navigate(ROUTES.gamesLibrary)}
        >
          <div className="kpi-label">Gaming Holdings</div>
          <div className="kpi-val" style={{ color: '#F59E0B' }}>
            {ownedGames.length}{' '}
            <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--muted)' }}>owned</span>
          </div>
          <div className="kpi-delta" style={{ color: '#F59E0B' }}>
            {ownedGames.length > 0
              ? ownedGames.slice(0, 2).map((g) => `${g.title} (${formatMoney(g.price || 0, currency)})`).join(', ')
              : 'No owned games yet'}
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 4 }}>
            🎯 {radarGames.length} hype titles on Radar
          </div>
        </div>

        <div
          className="kpi-card"
          style={{ cursor: 'pointer', borderLeft: '4px solid #10B981' }}
          onClick={() => navigate(ROUTES.billsServices)}
        >
          <div className="kpi-label">Active Subscriptions</div>
          <div className="kpi-val" style={{ color: '#10B981' }}>{activeServices.length}</div>
          <div className="kpi-delta up">100% services active</div>
          <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 4 }}>
            Broadband, OTT &amp; DTH
          </div>
        </div>

        <div
          className="kpi-card"
          style={{ cursor: 'pointer', borderLeft: '4px solid #EC4899' }}
          onClick={() => navigate(ROUTES.billsLog)}
        >
          <div className="kpi-label">Total Outflow (All Time)</div>
          <div className="kpi-val" style={{ color: '#EC4899' }}>
            {formatMoney(totalSpendAllTime, currency)}
          </div>
          <div className="kpi-delta">
            Bills: {formatMoney(totalBillsSpendAllTime, currency)} · Games: {formatMoney(totalGamingSpend, currency)}
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 4 }}>
            Complete historical payments
          </div>
        </div>
      </div>

      {/* SECTION 2: 2026 FINANCIAL TELEMETRY */}
      <div className="section-label">💳 2026 Financial &amp; Burn-Rate KPIs</div>
      <div className="kpi-grid" style={{ marginBottom: 24 }}>
        <div className="kpi-card">
          <div className="kpi-label">2026 Total Spent</div>
          <div className="kpi-val">{formatMoney(totalSpend2026, currency)}</div>
          <div className="kpi-delta up">
            {(() => {
              const activeMonths2026 = Math.max(
                1,
                new Set([
                  ...billsLog.filter((b) => b.date?.startsWith('2026')).map((b) => b.date.slice(0, 7)),
                  ...gamesPurchases.filter((p) => p.date?.startsWith('2026')).map((p) => p.date.slice(0, 7)),
                ]).size
              );
              return `₹${Math.round(totalSpend2026 / activeMonths2026).toLocaleString()}/mo active run-rate`;
            })()}
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 4 }}>
            Bills: {formatMoney(spend2026Bills, currency)} | Gaming: {formatMoney(spend2026Games, currency)}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Est. Monthly Subscription Burn</div>
          <div className="kpi-val" style={{ color: '#6366F1' }}>
            {formatMoney(next30DaysSpend, currency)}
          </div>
          <div className="kpi-delta">Per calendar month</div>
          <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 4 }}>
            Normalized across all cycles
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Highest Recurring Service</div>
          <div className="kpi-val" style={{ color: '#F59E0B', fontSize: 20, whiteSpace: 'nowrap' }}>
            {highestService ? `${highestService.name} (${formatMoney(highestService.cost, currency)})` : 'None'}
          </div>
          <div className="kpi-delta">
            Cycle: {highestService?.cycle || 'N/A'}
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 4 }}>
            Next: {highestService?.nextRenewal || 'Scheduled'}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Active Reminders / Alarms</div>
          <div className="kpi-val" style={{ color: totalReminders > 0 ? '#10B981' : 'var(--muted)' }}>
            {totalReminders}
          </div>
          <div className="kpi-delta">
            Bills: {billsCustomReminders.length} · Games: {gamesCustomReminders.length}
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 4 }}>
            Custom renewal &amp; sale alerts
          </div>
        </div>
      </div>

      {/* SECTION 3: ENTERTAINMENT VELOCITY */}
      <div className="section-label">🎬 Entertainment Velocity KPIs</div>
      <div className="kpi-grid" style={{ marginBottom: 24 }}>
        <div className="kpi-card">
          <div className="kpi-label">Titles Watched &amp; Finished</div>
          <div className="kpi-val" style={{ color: '#10B981' }}>{completedTitles}</div>
          <div className="kpi-delta up">{completionRate}% of catalog</div>
          <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 4 }}>
            Logged in watch history
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Currently In Progress</div>
          <div className="kpi-val" style={{ color: '#6366F1' }}>{watchingTitles}</div>
          <div className="kpi-delta">Active watch sessions</div>
          <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 4 }}>
            Episodic queue tracking
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Total Episodes Logged</div>
          <div className="kpi-val">{totalEpisodesWatched}</div>
          <div className="kpi-delta up">~{Math.round(totalEpisodesWatched * 45 / 60)} viewing hours</div>
          <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 4 }}>
            Estimated at 45m/episode
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Backlog / Watchlist Queue</div>
          <div className="kpi-val" style={{ color: '#F59E0B' }}>{backlogTitles}</div>
          <div className="kpi-delta">Pending discovery</div>
          <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 4 }}>
            Ready for next watch
          </div>
        </div>
      </div>

      {/* SECTION 4: GAMING PORTFOLIO & RADAR */}
      <div className="section-label">🎮 Gaming Portfolio &amp; Hype Radar KPIs</div>
      <div className="kpi-grid" style={{ marginBottom: 24 }}>
        <div className="kpi-card">
          <div className="kpi-label">Owned Collection Capital</div>
          <div className="kpi-val" style={{ color: '#F59E0B' }}>
            {formatMoney(totalGamingSpend, currency)}
          </div>
          <div className="kpi-delta">
            {ownedGames.length} {ownedGames.length === 1 ? 'Title' : 'Titles'}: {ownedGames.map((g) => g.title).slice(0, 2).join(', ') || 'None'}
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 4 }}>
            {Array.from(new Set(ownedGames.map((g) => `${g.store || 'Store'} · ${g.platform}`))).slice(0, 2).join(', ') || 'Library'}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Radar Wishlist Queue</div>
          <div className="kpi-val" style={{ color: '#6366F1' }}>{radarGames.length}</div>
          <div className="kpi-delta">Unreleased &amp; Wishlisted</div>
          <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 4 }}>
            {radarGames.length > 0 ? `Includes ${radarGames.slice(0, 3).map((r) => r.title).join(', ')}` : 'No titles on Radar'}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Projected Radar Acquisition Capital</div>
          <div className="kpi-val" style={{ color: '#10B981' }}>
            {formatMoney(radarTargetWishlistCapital, currency)}
          </div>
          <div className="kpi-delta">Target purchase budget</div>
          <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 4 }}>
            Cumulative target prices
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Logged Playtime</div>
          <div className="kpi-val">{totalGameHours} hrs</div>
          <div className="kpi-delta">
            Cost/hour: {totalGameHours > 0 ? formatMoney(totalGamingSpend / totalGameHours, currency) : 'N/A'}
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 4 }}>
            Active gameplay hours
          </div>
        </div>
      </div>
    </div>
  );
}
