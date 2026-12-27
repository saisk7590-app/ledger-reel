import React, { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore, formatMoney } from '@data/store/useAppStore';
import { PageHead, ChartCard } from '@components/common/CommonUI';
import { ROUTES } from '@app/router/routes';
import { computeSubscriptionAndGamingRoi, computeWipAndIntakeOutput } from '@utils/executiveInsights';

export function GamesDashboardScreen() {
  const navigate = useNavigate();
  const {
    gamesLib,
    gamesPurchases,
    billsServices,
    billsLog,
    trackerLib,
    executiveGoals,
    currency,
    fetchGamesFromDb,
    addGamePlayHours,
  } = useAppStore();

  useEffect(() => {
    fetchGamesFromDb();
  }, [fetchGamesFromDb]);

  const roiStats = useMemo(
    () => computeSubscriptionAndGamingRoi(billsServices, billsLog, trackerLib, gamesLib, gamesPurchases),
    [billsServices, billsLog, trackerLib, gamesLib, gamesPurchases]
  );

  const opsStats = useMemo(
    () => computeWipAndIntakeOutput(trackerLib, gamesLib, gamesPurchases),
    [trackerLib, gamesLib, gamesPurchases]
  );

  const maxGamesCap = executiveGoals.maxGamesPerYear || 5;

  const owned = gamesLib.filter((g) => g.isOwned !== false && g.status !== 'Radar');
  const radar = gamesLib.filter((g) => g.isOwned === false || g.status === 'Radar');
  const playing = owned.filter((g) => g.status === 'Playing');
  const completed = owned.filter((g) => g.status === 'Completed');
  const backlog = owned.filter((g) => g.status === 'Backlog');

  const totalSpend = owned.reduce((s, g) => s + (g.price || 0), 0);
  const totalHours = owned.reduce((s, g) => s + (g.hours || 0), 0);
  const backlogSpend = backlog.reduce((s, g) => s + (g.price || 0), 0);

  // Highest priced / value game in library
  const highestOwnedGame = owned.slice().sort((a, b) => (b.price || 0) - (a.price || 0))[0];
  const highestRadarGame = radar.slice().sort((a, b) => (b.radar?.targetPrice || b.price || 0) - (a.radar?.targetPrice || a.price || 0))[0];
  const highestGame = highestOwnedGame || highestRadarGame;

  // Value champion (lowest cost per hour among games with >= 10 hours)
  const playedGames = owned.filter((g) => g.hours > 0);
  const sortedByEfficiency = [...playedGames].sort((a, b) => ((a.price || 0) / a.hours) - ((b.price || 0) / b.hours));
  const valueChampion = sortedByEfficiency[0];

  return (
    <div className="page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10 }}>
            🎮 Gaming Cockpit Dashboard
          </h1>
          <p style={{ margin: '4px 0 0', color: 'var(--muted)', fontSize: 13 }}>
            Deliberate acquisition (2–5 games/year) · Budget cap, active playthroughs &amp; teaser radar
          </p>
        </div>
        <button
          className="mini-btn"
          style={{ padding: '6px 12px', fontSize: 13 }}
          onClick={() => fetchGamesFromDb()}
          title="Reload from PostgreSQL"
        >
          ↻ Sync DB
        </button>
      </div>

      {/* ROW 1: 5 KPI CARDS */}
      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
        <div className="kpi-card">
          <div className="kpi-label">2026 Buying Quota</div>
          <div className="kpi-val" style={{ color: 'var(--game-accent, #F59E0B)' }}>
            {gamesPurchases.length} of {maxGamesCap}
          </div>
          <div className="kpi-sub">{Math.max(0, maxGamesCap - gamesPurchases.length)} purchase headroom left</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Highest Game Purchase</div>
          <div className="kpi-val mono" style={{ color: 'var(--game-accent, #F59E0B)', fontSize: 20 }}>
            {highestOwnedGame
              ? formatMoney(highestOwnedGame.price || 0, currency)
              : highestRadarGame
              ? formatMoney(highestRadarGame.radar?.targetPrice || highestRadarGame.price || 0, currency)
              : '₹0'}
          </div>
          <div className="kpi-sub" style={{ fontWeight: 600 }}>
            {highestGame?.title || 'None'}
          </div>
          <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>
            {highestGame?.platform} · {highestGame?.store || 'Epic Games'}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">In Active Rotation</div>
          <div className="kpi-val">{playing.length}</div>
          <div className="kpi-sub">{playing.map((p) => p.title).join(', ') || 'No active titles'}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Unplayed Backlog</div>
          <div className="kpi-val" style={{ color: 'var(--warn, #F59E0B)' }}>
            {backlog.length}
          </div>
          <div className="kpi-sub">₹{backlogSpend.toLocaleString('en-IN')} tied up in unplayed games</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Total Outlay</div>
          <div className="kpi-val mono">₹{totalSpend.toLocaleString('en-IN')}</div>
          <div className="kpi-sub">{totalHours} total hours logged</div>
        </div>
      </div>

      {/* ROW 2: ACTIONABLE INSIGHTS BANNER */}
      <div
        className="insights-banner"
        style={{
          background: 'var(--card)',
          border: '1px solid var(--border)',
          borderLeft: '4px solid var(--game-accent, #F59E0B)',
          borderRadius: 12,
          padding: '16px 20px',
          marginBottom: 20,
        }}
      >
        <div
          style={{
            fontSize: 13.5,
            fontWeight: 700,
            color: 'var(--game-accent, #F59E0B)',
            marginBottom: 10,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <span>🛑</span> Backlog Lock &amp; Value Guidance
        </div>
        {backlog.length > 0 && (
          <div style={{ fontSize: 13, lineHeight: 1.6, color: 'var(--muted)', marginBottom: 6, display: 'flex', alignItems: 'flex-start', gap: 8 }}>
            <span style={{ color: 'var(--game-accent, #F59E0B)' }}>⚠️</span>
            <span>
              <strong>Purchase Gate Warning:</strong> You have <strong>{backlog.length} unplayed titles</strong> (
              <em>{backlog.map((b) => b.title).slice(0, 2).join(', ')}</em>). Finish at least one before buying another!
            </span>
          </div>
        )}
        {valueChampion && (
          <div style={{ fontSize: 13, lineHeight: 1.6, color: 'var(--muted)', marginBottom: 6, display: 'flex', alignItems: 'flex-start', gap: 8 }}>
            <span style={{ color: 'var(--game-accent, #F59E0B)' }}>💎</span>
            <span>
              <strong>Value Champion:</strong> <strong>{valueChampion.title}</strong> delivered the best return at{' '}
              <strong>₹{Math.round((valueChampion.price || 0) / valueChampion.hours)} / hr</strong> (₹{valueChampion.price} for {valueChampion.hours} hours).
            </span>
          </div>
        )}
        {radar.length > 0 && (
          <div style={{ fontSize: 13, lineHeight: 1.6, color: 'var(--muted)', display: 'flex', alignItems: 'flex-start', gap: 8 }}>
            <span style={{ color: 'var(--game-accent, #F59E0B)' }}>🎯</span>
            <span>
              <strong>Radar Notice:</strong>{' '}
              <strong>{radar.map((r) => r.title).slice(0, 2).join(' and ')}</strong> are saved on your Radar with new gameplay showcases.
            </span>
          </div>
        )}
      </div>

      {/* ROI & INTAKE VS OUTPUT PANEL */}
      <div
        className="chart-card"
        style={{
          marginBottom: 20,
          borderLeft: '4px solid #10b981',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>
              💎 Gaming Portfolio ROI, Locked Capital &amp; Backlog Debt
            </h3>
            <p className="sub" style={{ margin: '2px 0 0' }}>
              Connects purchase outlay directly against hours logged &amp; completion throughput
            </p>
          </div>
          <span
            className={`badge ${opsStats.gamesDebtRatio <= 1 ? 'success' : 'warn'}`}
            style={{ fontSize: 11.5 }}
          >
            Intake vs Output: {opsStats.gamesIntakeCount} bought / {opsStats.gamesCompletedCount} completed ({opsStats.gamesDebtRatio}x)
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
          <div style={{ padding: 12, borderRadius: 10, border: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)' }}>
            <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 700 }}>PORTFOLIO COST / HOUR</div>
            <div className="mono" style={{ fontSize: 20, fontWeight: 800, color: '#10b981', marginTop: 4 }}>
              {formatMoney(roiStats.overallCostPerHour, currency)}/hr
            </div>
            <div style={{ fontSize: 11, color: 'var(--muted)' }}>
              {formatMoney(roiStats.totalGamingCapital, currency)} ÷ {roiStats.totalGamingHours}h
            </div>
          </div>

          <div style={{ padding: 12, borderRadius: 10, border: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)' }}>
            <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 700 }}>LOCKED BACKLOG CAPITAL</div>
            <div className="mono" style={{ fontSize: 20, fontWeight: 800, color: roiStats.lockedBacklogCapital > 0 ? '#f59e0b' : '#10b981', marginTop: 4 }}>
              {formatMoney(roiStats.lockedBacklogCapital, currency)}
            </div>
            <div style={{ fontSize: 11, color: 'var(--muted)' }}>
              {roiStats.unplayedPaidGames.length} unplayed / backlog paid games
            </div>
          </div>

          <div style={{ padding: 12, borderRadius: 10, border: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)' }}>
            <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 700 }}>BEST VALUE / HOUR</div>
            <div style={{ fontSize: 15, fontWeight: 800, color: '#6366f1', marginTop: 6 }}>
              {roiStats.bestValueGame ? `${roiStats.bestValueGame.title}` : 'Log hours first'}
            </div>
            <div style={{ fontSize: 11, color: 'var(--muted)' }}>
              {roiStats.bestValueGame
                ? `${formatMoney(roiStats.bestValueGame.costPerHour || 0, currency)}/hr (${roiStats.bestValueGame.hours}h)`
                : 'No hours logged'}
            </div>
          </div>
        </div>
      </div>

      {/* ROW 3: SPLIT ACTIVE FEEDS */}
      <div className="chart-row">
        <div className="chart-card">
          <h3 style={{ margin: '0 0 4px', fontSize: 15, fontWeight: 700 }}>
            ▶️ Currently Playing (Quick Hour Stepper)
          </h3>
          <p className="sub" style={{ margin: '0 0 14px', color: 'var(--muted)', fontSize: 12 }}>
            Log weekend hours without opening settings
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {playing.length ? (
              playing.map((g) => {
                const costPerHour = g.hours > 0 ? Math.round((g.price || 0) / g.hours) : (g.price || 0);
                return (
                  <div
                    key={g.id}
                    style={{
                      background: 'rgba(255,255,255,0.02)',
                      padding: '12px 14px',
                      borderRadius: 10,
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <span style={{ fontWeight: 700, fontSize: 13.5 }}>
                        {g.title} <span style={{ color: 'var(--muted)', fontWeight: 500, fontSize: 12 }}>({g.platform})</span>
                      </span>
                      <span className="mono" style={{ color: 'var(--game-accent, #F59E0B)', fontWeight: 700, fontSize: 13 }}>
                        {g.hours} hrs logged
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
                      <span className="badge neutral">₹{costPerHour}/hr</span>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          className="mini-btn"
                          style={{ padding: '4px 10px', fontSize: 11.5 }}
                          onClick={() => addGamePlayHours(g.id, 2)}
                        >
                          +2 Hours
                        </button>
                        <button
                          className="mini-btn"
                          style={{ padding: '4px 10px', fontSize: 11.5 }}
                          onClick={() => addGamePlayHours(g.id, 5)}
                        >
                          +5 Hours
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div style={{ padding: 20, textAlign: 'center', color: 'var(--muted)' }}>
                No active games currently in rotation.
              </div>
            )}
          </div>
        </div>

        <div className="chart-card">
          <h3 style={{ margin: '0 0 4px', fontSize: 15, fontWeight: 700 }}>
            ⏱️ Playtime Titans
          </h3>
          <p className="sub" style={{ margin: '0 0 14px', color: 'var(--muted)', fontSize: 12 }}>
            Hours extracted per game
          </p>
          <div className="bars" style={{ display: 'flex', alignItems: 'flex-end', gap: 14, height: 160, paddingTop: 10 }}>
            {owned
              .filter((g) => g.hours > 0)
              .sort((a, b) => b.hours - a.hours)
              .slice(0, 5)
              .map((g) => (
                <div key={g.id} className="bar-col" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                  <span className="bar-val mono" style={{ fontSize: 11, fontWeight: 700 }}>{g.hours}h</span>
                  <div
                    className="bar"
                    style={{
                      width: '100%',
                      maxWidth: 38,
                      height: Math.max(16, Math.min(130, Math.round(g.hours * 1.8))),
                      background: 'var(--game-accent, #F59E0B)',
                      borderRadius: '4px 4px 0 0',
                    }}
                  />
                  <span className="bar-label" style={{ fontSize: 10.5, color: 'var(--muted)', textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 64 }}>
                    {g.title}
                  </span>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}
