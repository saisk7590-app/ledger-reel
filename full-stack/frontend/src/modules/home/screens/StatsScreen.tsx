import React, { useEffect } from 'react';
import {
  useAppStore,
  formatMoney,
  isMovieType,
} from '@data/store/useAppStore';
import { PageHead, StatList } from '@components/common/CommonUI';

export function StatsScreen() {
  const {
    trackerLib,
    gamesLib,
    billsServices,
    billsLog,
    gamesPurchases,
    gamesPlayLog,
    billsCustomReminders,
    gamesCustomReminders,
    currency,
    dbConnected,
    dbStats,
    fetchBillsFromDb,
    fetchTrackerFromDb,
    fetchGamesFromDb,
  } = useAppStore();

  useEffect(() => {
    fetchBillsFromDb();
    fetchTrackerFromDb();
    fetchGamesFromDb();
  }, []);

  // 1. Entertainment Stats
  const totalTitles = trackerLib.length;
  const completedTitles = trackerLib.filter((e) => e.status === 'Completed').length;
  const moviesWatched = trackerLib.filter((e) => e.status === 'Completed' && isMovieType(e.type)).length;
  const seriesCompleted = trackerLib.filter((e) => e.status === 'Completed' && !isMovieType(e.type)).length;
  const currentlyWatching = trackerLib.filter((e) => e.status === 'Watching').length;
  const backlogTitles = trackerLib.filter((e) => e.status === 'Want to Watch' || e.status === 'Plan to Watch').length;
  const totalEpisodes = trackerLib.reduce((s, e) => s + (e.epW || 0), 0);
  const ratedTitles = trackerLib.filter((e) => e.rating && e.rating > 0);
  const avgRating = ratedTitles.length
    ? (ratedTitles.reduce((s, e) => s + (e.rating || 0), 0) / ratedTitles.length).toFixed(1)
    : 'N/A';
  const watchPct = totalTitles ? Math.round((completedTitles / totalTitles) * 100) : 0;

  // 2. Gaming Stats
  const ownedGames = gamesLib.filter((g) => g.isOwned);
  const radarGames = gamesLib.filter((g) => g.isRadar);
  const spiderMan = gamesLib.find((g) => g.title.toLowerCase().includes('spider-man'));
  const totalGamingSpend = gamesPurchases.reduce((s, p) => s + p.price, 0);
  const totalGameHours = gamesPlayLog.reduce((s, p) => s + p.hours, 0);
  const radarWishlistBudget = radarGames.reduce((s, g) => s + (g.radar?.targetPrice || g.price || 2999), 0);

  // 3. Financial Stats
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

  const avgBillPayment = billsLog.length ? Math.round(totalBillsSpendAllTime / billsLog.length) : 0;
  const highestBillLog = billsLog.reduce((best, b) => (!best || b.amount > best.amount ? b : best), null as typeof billsLog[0] | null);
  const highestPayment = highestBillLog ? highestBillLog.amount : 0;
  const nonZeroLogs = billsLog.filter((b) => b.amount > 0);
  const lowestBillLog = nonZeroLogs.reduce((best, b) => (!best || b.amount < best.amount ? b : best), null as typeof billsLog[0] | null);
  const lowestPayment = lowestBillLog ? lowestBillLog.amount : 0;

  // Annual projected liability
  const annualRecurringLiability = activeServices.reduce((sum, s) => {
    if (s.cycle === 'Monthly') return sum + s.cost * 12;
    if (s.cycle === 'Quarterly') return sum + s.cost * 4;
    if (s.cycle === '180 Days' || s.cycle === 'Half-Yearly') return sum + s.cost * 2;
    if (s.cycle === 'Yearly') return sum + s.cost;
    return sum + s.cost;
  }, 0);

  return (
    <div className="page">
      <PageHead
        title="Comprehensive Statistics"
        subtitle="Exacting numerical telemetry across Catalog, Financial Outflows, Gaming Portfolio, and System Health"
      />

      {/* Progress & Completion Meter Strip */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: 16,
          marginBottom: 24,
        }}
      >
        <div className="chart-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 13, fontWeight: 600 }}>
            <span>Catalog Completion Progress</span>
            <span style={{ color: 'var(--accent)' }}>{watchPct}%</span>
          </div>
          <div className="progress-bar" style={{ height: 10 }}>
            <div className="fill" style={{ width: `${watchPct}%`, background: 'var(--accent)' }} />
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 8 }}>
            {completedTitles} completed out of {totalTitles} total tracked items
          </div>
        </div>

        <div className="chart-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 13, fontWeight: 600 }}>
            <span>Subscription Health Ratio</span>
            <span style={{ color: '#10B981' }}>
              {activeServices.length}/{billsServices.length} Active
            </span>
          </div>
          <div className="progress-bar" style={{ height: 10 }}>
            <div
              className="fill"
              style={{
                width: `${billsServices.length ? Math.round((activeServices.length / billsServices.length) * 100) : 0}%`,
                background: '#10B981',
              }}
            />
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 8 }}>
            All active recurring services are validated and synchronized
          </div>
        </div>
      </div>

      {/* SECTION 1: ENTERTAINMENT & CATALOG */}
      <div className="section-label">🎬 Entertainment &amp; Catalog Deep Stats</div>
      <div className="chart-row" style={{ marginBottom: 24 }}>
        <div className="chart-card">
          <h3>Catalog Breakdown</h3>
          <StatList
            rows={[
              ['Total titles in Library', totalTitles],
              ['Movies watched & finished', moviesWatched],
              ['Web series completed', seriesCompleted],
              ['Currently in watch progress', currentlyWatching],
              ['Watchlist / backlog queue', backlogTitles],
            ]}
          />
        </div>

        <div className="chart-card">
          <h3>Consumption &amp; Ratings</h3>
          <StatList
            rows={[
              ['Total episodes logged', totalEpisodes],
              ['Estimated watch hours', `~${Math.round((totalEpisodes * 45) / 60)} hrs`],
              ['Titles rated by you', ratedTitles.length],
              ['Average rating score', `${avgRating} / 10`],
              ['Completion rate', `${watchPct}%`],
            ]}
          />
        </div>
      </div>

      {/* SECTION 2: FINANCIAL & OUTFLOWS */}
      <div className="section-label">💳 Financial &amp; Subscriptions Outflow Stats</div>
      <div className="chart-row" style={{ marginBottom: 24 }}>
        <div className="chart-card">
          <h3>Spending Breakdown</h3>
          <StatList
            rows={[
              ['Total spent all-time (Combined)', formatMoney(totalSpendAllTime, currency)],
              ['Total spent in 2026 (Year-to-Date)', formatMoney(totalSpend2026, currency)],
              ['Bills & Subscriptions spent (2026)', formatMoney(spend2026Bills, currency)],
              ['Gaming acquisitions spent (2026)', formatMoney(spend2026Games, currency)],
              ['Projected annual recurring liability', formatMoney(annualRecurringLiability, currency)],
            ]}
          />
        </div>

        <div className="chart-card">
          <h3>Transaction Analytics</h3>
          <StatList
            rows={[
              ['Total payments logged in database', billsLog.length],
              ['Average payment per invoice', formatMoney(avgBillPayment, currency)],
              ['Highest single payment' + (highestBillLog ? ` (${highestBillLog.service})` : ''), formatMoney(highestPayment, currency)],
              ['Lowest single paid invoice' + (lowestBillLog ? ` (${lowestBillLog.service})` : ''), formatMoney(lowestPayment, currency)],
              ['Active recurring service count', activeServices.length],
            ]}
          />
        </div>
      </div>

      {/* SECTION 3: GAMING PORTFOLIO */}
      <div className="section-label">🎮 Gaming Portfolio &amp; Hype Radar Stats</div>
      <div className="chart-row" style={{ marginBottom: 24 }}>
        <div className="chart-card">
          <h3>Collection Holdings</h3>
          <StatList
            rows={[
              ['Owned collection titles', `${ownedGames.length} ${ownedGames.length === 1 ? 'title' : 'titles'} in DB`],
              ['Owned game titles', ownedGames.map((g) => g.title).join(', ') || 'None'],
              ['Total game purchase spend', formatMoney(totalGamingSpend, currency)],
              ['Storefronts & platforms', Array.from(new Set(ownedGames.map((g) => `${g.store || 'Store'} · ${g.platform}`))).join(', ') || '–'],
              ['Play statuses', ownedGames.map((g) => `${g.title}: ${g.status}`).slice(0, 2).join(', ') || '–'],
            ]}
          />
        </div>

        <div className="chart-card">
          <h3>Radar Wishlist &amp; Future Projections</h3>
          <StatList
            rows={[
              ['Radar wishlist queue', `${radarGames.length} games`],
              ['Projected radar capital budget', formatMoney(radarWishlistBudget, currency)],
              ['Top priority radar target', radarGames[0] ? `${radarGames[0].title} (${radarGames[0].platform} · ${radarGames[0].radar?.window || 'TBA'})` : 'None'],
              ['Logged gameplay hours', `${totalGameHours} hrs`],
              ['Active game reminders', gamesCustomReminders.length],
            ]}
          />
        </div>
      </div>

      {/* SECTION 4: SYSTEM TELEMETRY */}
      <div className="section-label">🐘 System &amp; PostgreSQL Database Telemetry</div>
      <StatList
        rows={[
          ['Database engine', 'PostgreSQL 17 on localhost:5432 (pgAdmin 4)'],
          ['Database name', 'ledger_reel_db'],
          ['Live sync connection', dbConnected ? '🟢 Connected (Real-Time)' : '🟡 Cached Mode'],
          ['Database records synced', `${dbStats.servicesCount || billsServices.length} services · ${dbStats.logsCount || billsLog.length} logs · ${totalTitles} titles`],
          ['Custom alarms / reminders', `${billsCustomReminders.length + gamesCustomReminders.length} total active`],
          ['Last synchronized timestamp', dbStats.lastSynced || 'Active'],
        ]}
      />
    </div>
  );
}
