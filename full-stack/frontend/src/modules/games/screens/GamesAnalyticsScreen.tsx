import React, { useEffect } from 'react';
import { useAppStore } from '@data/store/useAppStore';

export function GamesAnalyticsScreen() {
  const { gamesLib, fetchGamesFromDb } = useAppStore();

  useEffect(() => {
    fetchGamesFromDb();
  }, [fetchGamesFromDb]);

  const owned = gamesLib.filter((g) => g.isOwned !== false && g.status !== 'Radar');
  const playing = owned.filter((g) => g.status === 'Playing');
  const completed = owned.filter((g) => g.status === 'Completed');
  const backlog = owned.filter((g) => g.status === 'Backlog');
  const dropped = owned.filter((g) => g.status === 'Dropped');

  const totalSpend = owned.reduce((s, g) => s + (g.price || 0), 0);
  const totalHours = owned.reduce((s, g) => s + (g.hours || 0), 0);
  const avgCostPerHour = totalHours ? Math.round(totalSpend / totalHours) : 0;

  // Efficiency
  const played = owned.filter((g) => g.hours > 0);
  const sortedByEff = [...played].sort((a, b) => ((a.price || 0) / a.hours) - ((b.price || 0) / b.hours));
  const champion = sortedByEff[0];

  // Hardware distribution
  const platformCounts: Record<string, number> = {};
  owned.forEach((g) => {
    const p = g.platform || 'Other';
    platformCounts[p] = (platformCounts[p] || 0) + 1;
  });
  const platformKeys = Object.keys(platformCounts).sort((a, b) => platformCounts[b] - platformCounts[a]);
  const primaryPlatform = platformKeys[0] || 'PC';
  const primaryPct = owned.length ? Math.round((platformCounts[primaryPlatform] / owned.length) * 100) : 0;
  const completionPct = owned.length ? ((completed.length / owned.length) * 100).toFixed(1) : '0';

  return (
    <div className="page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10 }}>
            📈 Gaming Value &amp; Velocity Analytics
          </h1>
          <p style={{ margin: '4px 0 0', color: 'var(--muted)', fontSize: 13 }}>
            Cost-per-hour efficiency, hardware splits &amp; backlog health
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

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Cost-Per-Hour Average</div>
          <div className="kpi-val mono" style={{ color: 'var(--game-accent, #F59E0B)' }}>
            ₹{avgCostPerHour} / hr
          </div>
          <div className="kpi-sub">Total ₹{totalSpend.toLocaleString('en-IN')} across {totalHours} hrs</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Highest Value Title</div>
          <div className="kpi-val">{champion ? champion.title : '–'}</div>
          <div className="kpi-sub">
            {champion ? `₹${Math.round((champion.price || 0) / champion.hours)} / hr (${champion.hours} hrs on ₹${champion.price})` : '–'}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Primary Hardware</div>
          <div className="kpi-val">{primaryPlatform}</div>
          <div className="kpi-sub">{primaryPct}% of active library</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Completion Velocity</div>
          <div className="kpi-val" style={{ color: 'var(--success, #10B981)' }}>
            {completionPct}%
          </div>
          <div className="kpi-sub">{completed.length} of {owned.length} titles completed</div>
        </div>
      </div>

      <div className="chart-row" style={{ marginTop: 20 }}>
        <div className="chart-card">
          <h3 style={{ margin: '0 0 4px', fontSize: 15, fontWeight: 700 }}>
            Platform Ownership Distribution
          </h3>
          <p className="sub" style={{ margin: '0 0 14px', color: 'var(--muted)', fontSize: 12 }}>
            Hardware representation across owned titles
          </p>
          <div className="bars" style={{ display: 'flex', alignItems: 'flex-end', gap: 14, height: 160, paddingTop: 10 }}>
            {platformKeys.map((p, idx) => {
              const colors = ['#6366F1', '#10B981', '#F59E0B', '#EF4444'];
              const bg = colors[idx % colors.length];
              const count = platformCounts[p];
              return (
                <div key={p} className="bar-col" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                  <span className="bar-val mono" style={{ fontSize: 11, fontWeight: 700 }}>{count}</span>
                  <div
                    className="bar"
                    style={{
                      width: '100%',
                      maxWidth: 42,
                      height: Math.max(20, Math.min(130, count * 30)),
                      background: bg,
                      borderRadius: '4px 4px 0 0',
                    }}
                  />
                  <span className="bar-label" style={{ fontSize: 11, color: 'var(--muted)', textAlign: 'center', whiteSpace: 'nowrap' }}>
                    {p}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="chart-card">
          <h3 style={{ margin: '0 0 4px', fontSize: 15, fontWeight: 700 }}>
            Backlog Status Breakdown
          </h3>
          <p className="sub" style={{ margin: '0 0 14px', color: 'var(--muted)', fontSize: 12 }}>
            Current play status across owned catalog
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: 8, border: '1px solid var(--border)' }}>
              <span>In Active Rotation</span>
              <span className="mono" style={{ color: 'var(--game-accent, #F59E0B)', fontWeight: 700 }}>{playing.length} Games</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: 8, border: '1px solid var(--border)' }}>
              <span>Completed &amp; Finished</span>
              <span className="mono" style={{ color: 'var(--success, #10B981)', fontWeight: 700 }}>{completed.length} Games</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: 8, border: '1px solid var(--border)' }}>
              <span>Unplayed Backlog</span>
              <span className="mono" style={{ color: 'var(--warn, #F59E0B)', fontWeight: 700 }}>{backlog.length} Games</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: 8, border: '1px solid var(--border)' }}>
              <span>Abandoned / Dropped</span>
              <span className="mono" style={{ color: 'var(--danger, #EF4444)', fontWeight: 700 }}>{dropped.length} Game</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
