import React from 'react';
import { useAppStore, isMovieType, formatMoney } from '@data/store/useAppStore';
import { PageHead, ChartCard, StatList } from '@components/common/CommonUI';

export function MoviesWorkspaceScreen() {
  const { trackerLib, billsServices, billsLog, currency } = useAppStore();

  const movieTitles = trackerLib.filter((e) => isMovieType(e.type));
  const completedMovies = movieTitles.filter((e) => e.status === 'Completed');
  const ottServices = billsServices.filter((s) => s.category === 'OTT' || s.category === 'Broadband & OTT');
  const ottSpend2026 = billsLog
    .filter((b) => b.date && b.date.startsWith('2026') && (b.service.toLowerCase().includes('netflix') || b.service.toLowerCase().includes('airtel') || b.service.toLowerCase().includes('tata')))
    .reduce((s, b) => s + b.amount, 0);

  const costPerMovieWatched = completedMovies.length > 0 ? Math.round(ottSpend2026 / completedMovies.length) : 0;

  return (
    <div className="page">
      <PageHead
        title="Movies &amp; Streaming Workspace"
        subtitle="Unified side-by-side hub correlating your entertainment consumption with your OTT subscription outflow"
      />

      {/* Explanatory Info Card */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '12px 16px',
          borderRadius: 10,
          background: 'rgba(99, 102, 241, 0.08)',
          border: '1px solid rgba(99, 102, 241, 0.25)',
          fontSize: 13,
          marginBottom: 20,
        }}
      >
        <span style={{ fontSize: 20 }}>💡</span>
        <div style={{ flex: 1 }}>
          <strong>What is the Movies Workspace?</strong>
          <div style={{ color: 'var(--muted)', marginTop: 2 }}>
            This workspace pairs your movie watch list with your streaming subscription charges so you can evaluate your return-on-investment (ROI) and cost-per-watch.
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid" style={{ marginBottom: 20 }}>
        <div className="kpi-card">
          <div className="kpi-label">Movies in Catalog</div>
          <div className="kpi-val">{movieTitles.length}</div>
          <div className="kpi-delta up">{completedMovies.length} watched</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Active OTT Subscriptions</div>
          <div className="kpi-val" style={{ color: '#6366F1' }}>{ottServices.length}</div>
          <div className="kpi-delta">Streaming providers</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">2026 Streaming Outflow</div>
          <div className="kpi-val" style={{ color: '#10B981' }}>{formatMoney(ottSpend2026, currency)}</div>
          <div className="kpi-delta">Subscription charges</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Effective Cost Per Film</div>
          <div className="kpi-val" style={{ color: '#F59E0B' }}>
            {costPerMovieWatched > 0 ? formatMoney(costPerMovieWatched, currency) : 'N/A'}
          </div>
          <div className="kpi-delta">Outflow / Watched</div>
        </div>
      </div>

      <div className="chart-row">
        <ChartCard title="Movies Catalog" sub="Titles tracked in Library">
          <StatList
            rows={movieTitles.slice(0, 8).map((e) => [
              e.title,
              `${e.status}${e.rating ? ` · ★ ${e.rating}/10` : ''}`,
            ])}
          />
        </ChartCard>

        <ChartCard title="Streaming Subscriptions" sub="Active OTT providers">
          <StatList
            rows={ottServices.map((s) => [
              s.name,
              `${formatMoney(s.cost, currency)} / ${s.cycle}`,
            ])}
          />
        </ChartCard>
      </div>
    </div>
  );
}
