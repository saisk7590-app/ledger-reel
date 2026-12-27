import React, { useEffect } from 'react';
import { useAppStore } from '@data/store/useAppStore';

export function GamesStatsScreen() {
  const { gamesLib, gamesPurchases, fetchGamesFromDb } = useAppStore();

  useEffect(() => {
    fetchGamesFromDb();
  }, [fetchGamesFromDb]);

  const owned = gamesLib.filter((g) => g.isOwned !== false && g.status !== 'Radar');
  const completed = owned.filter((g) => g.status === 'Completed');
  const totalHours = owned.reduce((s, g) => s + (g.hours || 0), 0);
  const totalSpend = owned.reduce((s, g) => s + (g.price || 0), 0);

  // Group purchases by tier for 2026
  const aaaCount = owned.filter((g) => (g.price || 0) >= 3000).length;
  const midCount = owned.filter((g) => (g.price || 0) >= 1000 && (g.price || 0) < 3000).length;
  const indieCount = owned.filter((g) => (g.price || 0) < 1000).length;

  // Group spend by storefront for 2026
  const steamSpend = owned.filter((g) => (g.store || '').toLowerCase().includes('steam')).reduce((s, g) => s + (g.price || 0), 0);
  const psSpend = owned.filter((g) => (g.store || '').toLowerCase().includes('playstation')).reduce((s, g) => s + (g.price || 0), 0);
  const msSpend = owned.filter((g) => (g.store || '').toLowerCase().includes('microsoft') || (g.platform || '').toLowerCase().includes('xbox')).reduce((s, g) => s + (g.price || 0), 0);

  const avgCostPerGame = owned.length ? Math.round(totalSpend / owned.length) : 0;
  const trueCostPerHour = totalHours ? Math.round(totalSpend / totalHours) : 0;

  return (
    <div className="page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10 }}>
            🔢 Gaming Stats Matrix
          </h1>
          <p style={{ margin: '4px 0 0', color: 'var(--muted)', fontSize: 13 }}>
            Deliberate acquisition pacing (2026 – 2030) · Storefront expenses &amp; Cost-per-Hour ROI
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

      {/* BOX 1: ANNUAL ACQUISITIONS & BUDGET PACING */}
      <div className="table-card" style={{ marginBottom: 22 }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.02)' }}>
          <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
            🕹️ Box 1: Annual Acquisitions &amp; Budget Pacing (Cap: 5 Games/Yr)
          </h3>
          <span className="badge neutral">2026 – 2030 Accounting</span>
        </div>
        <table>
          <thead>
            <tr>
              <th>Purchase Tier</th>
              <th className="mono" style={{ textAlign: 'right' }}>2026</th>
              <th className="mono" style={{ textAlign: 'right' }}>2027</th>
              <th className="mono" style={{ textAlign: 'right' }}>2028</th>
              <th className="mono" style={{ textAlign: 'right' }}>2029</th>
              <th className="mono" style={{ textAlign: 'right' }}>2030</th>
              <th className="mono" style={{ textAlign: 'right' }}>Total</th>
            </tr>
          </thead>
          <tbody>
            <tr style={{ fontWeight: 700, background: 'rgba(255,255,255,0.03)' }}>
              <td>TOTAL GAMES BOUGHT</td>
              <td className="mono" style={{ textAlign: 'right' }}>{owned.length}</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--game-accent, #F59E0B)', fontWeight: 800 }}>{owned.length}</td>
            </tr>
            <tr style={{ background: 'rgba(245,158,11,0.12)', color: '#FBBF24', fontWeight: 600 }}>
              <td>↳ Yearly Cap Allowance</td>
              <td className="mono" style={{ textAlign: 'right' }}>(Max 5)</td>
              <td className="mono" style={{ textAlign: 'right' }}>(Max 5)</td>
              <td className="mono" style={{ textAlign: 'right' }}>(Max 5)</td>
              <td className="mono" style={{ textAlign: 'right' }}>(Max 5)</td>
              <td className="mono" style={{ textAlign: 'right' }}>(Max 5)</td>
              <td className="mono" style={{ textAlign: 'right' }}>(Max 25)</td>
            </tr>
            <tr>
              <td>Full AAA (₹3,000+)</td>
              <td className="mono" style={{ textAlign: 'right' }}>{aaaCount}</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right' }}>{aaaCount}</td>
            </tr>
            <tr>
              <td>Mid-Tier / Sale (₹1,000 - ₹3,000)</td>
              <td className="mono" style={{ textAlign: 'right' }}>{midCount}</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right' }}>{midCount}</td>
            </tr>
            <tr>
              <td>Indie / Deep Discount (&lt; ₹1,000)</td>
              <td className="mono" style={{ textAlign: 'right' }}>{indieCount}</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right' }}>{indieCount}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* BOX 2: STOREFRONT EXPENDITURE MATRIX */}
      <div className="table-card" style={{ marginBottom: 22 }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.02)' }}>
          <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
            🧾 Box 2: Storefront Expenditure Matrix (₹)
          </h3>
          <span className="badge neutral">Digital Storefronts</span>
        </div>
        <table>
          <thead>
            <tr>
              <th>Storefront</th>
              <th className="mono" style={{ textAlign: 'right' }}>2026</th>
              <th className="mono" style={{ textAlign: 'right' }}>2027</th>
              <th className="mono" style={{ textAlign: 'right' }}>2028</th>
              <th className="mono" style={{ textAlign: 'right' }}>2029</th>
              <th className="mono" style={{ textAlign: 'right' }}>2030</th>
              <th className="mono" style={{ textAlign: 'right' }}>Total</th>
            </tr>
          </thead>
          <tbody>
            <tr style={{ fontWeight: 700, background: 'rgba(255,255,255,0.03)' }}>
              <td>ANNUAL SPEND (₹)</td>
              <td className="mono" style={{ textAlign: 'right' }}>₹{totalSpend.toLocaleString('en-IN')}</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--game-accent, #F59E0B)', fontWeight: 800 }}>₹{totalSpend.toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td>Steam (PC)</td>
              <td className="mono" style={{ textAlign: 'right' }}>₹{steamSpend.toLocaleString('en-IN')}</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right' }}>₹{steamSpend.toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td>PlayStation Store (PS5)</td>
              <td className="mono" style={{ textAlign: 'right' }}>₹{psSpend.toLocaleString('en-IN')}</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right' }}>₹{psSpend.toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td>Microsoft Store (Xbox)</td>
              <td className="mono" style={{ textAlign: 'right' }}>₹{msSpend.toLocaleString('en-IN')}</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right' }}>₹{msSpend.toLocaleString('en-IN')}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* BOX 3: TIME PLAYED VS MONEY INVESTED */}
      <div className="table-card">
        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.02)' }}>
          <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
            ⏱️ Box 3: Playtime &amp; Value Extraction Matrix
          </h3>
          <span className="badge success">ROI Tracking</span>
        </div>
        <table>
          <thead>
            <tr>
              <th>Metric</th>
              <th className="mono" style={{ textAlign: 'right' }}>2026</th>
              <th className="mono" style={{ textAlign: 'right' }}>2027</th>
              <th className="mono" style={{ textAlign: 'right' }}>2028</th>
              <th className="mono" style={{ textAlign: 'right' }}>2029</th>
              <th className="mono" style={{ textAlign: 'right' }}>2030</th>
              <th className="mono" style={{ textAlign: 'right' }}>Average</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Hours Played</td>
              <td className="mono" style={{ textAlign: 'right' }}>{totalHours} hrs</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right' }}>{totalHours} hrs</td>
            </tr>
            <tr>
              <td>Completed Titles</td>
              <td className="mono" style={{ textAlign: 'right' }}>{completed.length}</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right' }}>{completed.length}</td>
            </tr>
            <tr>
              <td>Average Cost / Game</td>
              <td className="mono" style={{ textAlign: 'right' }}>₹{avgCostPerGame.toLocaleString('en-IN')}</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right' }}>₹{avgCostPerGame.toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td>True Cost per Hour</td>
              <td className="mono" style={{ textAlign: 'right', fontWeight: 700, color: 'var(--success)' }}>
                ₹{trueCostPerHour} / hr
              </td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', color: 'var(--muted)' }}>-</td>
              <td className="mono" style={{ textAlign: 'right', fontWeight: 700, color: 'var(--success)' }}>
                ₹{trueCostPerHour} / hr
              </td>
            </tr>
          </tbody>
        </table>
        <div style={{ padding: '12px 18px', background: 'rgba(255,255,255,0.01)', borderTop: '1px solid var(--border)', fontSize: 12.5, color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <span>💡</span>
          <span>
            <strong>Efficiency Rule of Thumb:</strong> Target &lt; ₹100/hr for full-price AAA titles.{' '}
            {(() => {
              const playedOwned = owned
                .filter((g) => (g.hours || 0) > 0)
                .sort((a, b) => (a.price || 0) / a.hours - (b.price || 0) / b.hours);
              if (playedOwned.length > 0) {
                return playedOwned
                  .slice(0, 2)
                  .map((g) => `${g.title} (₹${Math.round((g.price || 0) / g.hours)}/hr)`)
                  .join(' & ') + ' lead your library in value!';
              }
              return owned.length > 0
                ? `Log gameplay hours on ${owned.map((g) => g.title).slice(0, 2).join(', ')} to track live ₹/hr ROI!`
                : 'Add your first owned game to start tracking ROI.';
            })()}
          </span>
        </div>
      </div>
    </div>
  );
}
