import React from 'react';
import { useAppStore, formatMoney } from '@data/store/useAppStore';
import { PageHead, ChartCard, StatList } from '@components/common/CommonUI';

export function GamesWorkspaceScreen() {
  const { gamesLib, gamesPurchases, gamesPlayLog, currency } = useAppStore();

  const ownedGames = gamesLib.filter((g) => g.isOwned);
  const radarGames = gamesLib.filter((g) => g.isRadar);
  const totalSpend = gamesPurchases.reduce((s, p) => s + p.price, 0);
  const totalHours = gamesPlayLog.reduce((s, p) => s + p.hours, 0);
  const costPerHour = totalHours > 0 ? Math.round(totalSpend / totalHours) : 0;

  return (
    <div className="page">
      <PageHead
        title="Gaming Portfolio Workspace"
        subtitle="Unified side-by-side hub correlating your game library acquisitions with actual playtime and hype wishlist"
      />

      {/* Explanatory Info Card */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '12px 16px',
          borderRadius: 10,
          background: 'rgba(245, 158, 11, 0.08)',
          border: '1px solid rgba(245, 158, 11, 0.25)',
          fontSize: 13,
          marginBottom: 20,
        }}
      >
        <span style={{ fontSize: 20 }}>🎮</span>
        <div style={{ flex: 1 }}>
          <strong>What is the Games Workspace?</strong>
          <div style={{ color: 'var(--muted)', marginTop: 2 }}>
            This workspace pairs your owned game collection and Hype Radar wishlist with your real purchase expenditures to track your cost-per-hour and gaming budget efficiency.
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid" style={{ marginBottom: 20 }}>
        <div className="kpi-card">
          <div className="kpi-label">Owned Collection</div>
          <div className="kpi-val" style={{ color: '#F59E0B' }}>{ownedGames.length}</div>
          <div className="kpi-delta">
            {ownedGames.length > 0 ? ownedGames.map((g) => g.title).slice(0, 2).join(', ') : 'No owned titles'}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Radar Wishlist Queue</div>
          <div className="kpi-val" style={{ color: '#6366F1' }}>{radarGames.length}</div>
          <div className="kpi-delta">Upcoming &amp; backlog games</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Total Capital Invested</div>
          <div className="kpi-val" style={{ color: '#10B981' }}>{formatMoney(totalSpend, currency)}</div>
          <div className="kpi-delta">
            {Array.from(new Set(gamesPurchases.map((p) => p.store).filter(Boolean))).join(', ') || 'Storefronts'}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Effective Cost / Play Hour</div>
          <div className="kpi-val">
            {costPerHour > 0 ? formatMoney(costPerHour, currency) : 'Backlog'}
          </div>
          <div className="kpi-delta">{totalHours} hrs logged</div>
        </div>
      </div>

      <div className="chart-row">
        <ChartCard title="Owned Library &amp; Purchases" sub="Acquired titles from PostgreSQL database">
          <StatList
            rows={ownedGames.map((g) => [
              g.title,
              `${g.platform} · ${formatMoney(g.price || 0, currency)} (${g.status})`,
            ])}
          />
        </ChartCard>

        <ChartCard title="Radar Wishlist Flagships" sub="High-priority targets awaiting release/discount">
          <StatList
            rows={radarGames.slice(0, 6).map((r) => [
              r.title,
              `${r.platform} · Target ${formatMoney(r.radar?.targetPrice || 2999, currency)} (${r.radar?.window || 'TBA'})`,
            ])}
          />
        </ChartCard>
      </div>
    </div>
  );
}
