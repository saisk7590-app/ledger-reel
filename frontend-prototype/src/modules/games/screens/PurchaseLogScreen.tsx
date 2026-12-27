import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore, formatMoney, formatDateShort } from '@data/store/useAppStore';
import { StatusBadge, EmptyState } from '@components/common/CommonUI';
import { ROUTES } from '@app/router/routes';

export function PurchaseLogScreen() {
  const navigate = useNavigate();
  const { gamesLib, gamesPurchases, currency, dateFormat, openModal, fetchGamesFromDb } = useAppStore();
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchGamesFromDb();
  }, [fetchGamesFromDb]);

  const rows = gamesPurchases.filter((p) => !search || p.title.toLowerCase().includes(search.toLowerCase()));

  const totalOutlay = gamesPurchases.reduce((sum, p) => sum + (Number(p.price) || 0), 0);

  const handleGameClick = (title: string) => {
    const found = gamesLib.find((g) => g.title === title);
    if (found) {
      navigate(ROUTES.gamesDetail.replace(':id', String(found.id)));
    }
  };

  return (
    <div className="page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10 }}>
            🧾 Game Purchase &amp; Spend Log
          </h1>
          <p style={{ margin: '4px 0 0', color: 'var(--muted)', fontSize: 13 }}>
            Direct financial receipt ledger · Storefront invoices &amp; prices paid
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            className="badge success"
            style={{
              fontSize: 13,
              padding: '6px 14px',
              fontWeight: 700,
              background: 'rgba(16, 185, 129, 0.15)',
              color: '#10B981',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              borderRadius: 8,
            }}
          >
            Total Outlay: {formatMoney(totalOutlay, currency)}
          </div>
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
            }}
            onClick={() => openModal('logPurchase')}
          >
            + Log Purchase
          </button>
        </div>
      </div>

      <input
        className="search"
        placeholder="Search purchases by title..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{ marginBottom: 16 }}
      />

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>Game Title</th>
              <th>Platform</th>
              <th>Storefront</th>
              <th>Date of Purchase</th>
              <th>Price Paid</th>
              <th>Remark</th>
            </tr>
          </thead>
          <tbody>
            {rows.length ? (
              rows.map((p, idx) => (
                <tr key={p.id || idx}>
                  <td style={{ fontWeight: 700 }}>
                    <span
                      className="clickable-title"
                      onClick={() => handleGameClick(p.title)}
                      style={{ cursor: 'pointer', color: 'var(--text)' }}
                    >
                      {p.title}
                    </span>
                  </td>
                  <td>
                    <span className="badge neutral">{p.platform}</span>
                  </td>
                  <td style={{ color: 'var(--muted)' }}>{p.store}</td>
                  <td className="mono" style={{ color: 'var(--muted)' }}>
                    {formatDateShort(p.date, dateFormat)}
                  </td>
                  <td className="mono" style={{ fontWeight: 700, color: 'var(--game-accent, #F59E0B)' }}>
                    {formatMoney(p.price, currency)}
                  </td>
                  <td style={{ color: 'var(--muted)', fontSize: 12, maxWidth: 220, overflowWrap: 'anywhere' }}>
                    {p.remark || '–'}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6}>
                  {search ? (
                    <div className="empty">No purchases matching &quot;{search}&quot;.</div>
                  ) : (
                    <EmptyState
                      icon="🧾"
                      heading="No purchases logged yet"
                      sub="Log a purchase or convert an unreleased Radar game to backlog to populate."
                    />
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
