import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore, formatDateShort } from '@data/store/useAppStore';
import { StatusBadge, EmptyState } from '@components/common/CommonUI';
import { ROUTES } from '@app/router/routes';

export function PlayLogScreen() {
  const navigate = useNavigate();
  const { gamesLib, gamesPlayLog, dateFormat, openModal, fetchGamesFromDb } = useAppStore();
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchGamesFromDb();
  }, [fetchGamesFromDb]);

  const rows = gamesPlayLog
    .filter((p) => !search || p.gameTitle.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => new Date(b.started || b.date || 0).getTime() - new Date(a.started || a.date || 0).getTime());

  const handleGameClick = (title: string) => {
    const found = gamesLib.find((g) => g.title === title);
    if (found) {
      navigate(ROUTES.gamesDetail.replace(':id', String(found.id)));
    }
  };

  return (
    <div className="page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10 }}>
            ⏱️ Play Session Log
          </h1>
          <p style={{ margin: '4px 0 0', color: 'var(--muted)', fontSize: 13 }}>
            Chronological history of active gameplay hours and completed titles
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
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
            onClick={() => openModal('addPlayEntry')}
          >
            + Add Play Entry
          </button>
        </div>
      </div>

      <input
        className="search"
        placeholder="Search play log..."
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
              <th>Play Time (Hrs)</th>
              <th>Date Logged</th>
              <th>Achieved Status</th>
              <th>Remark</th>
            </tr>
          </thead>
          <tbody>
            {rows.length ? (
              rows.map((p, idx) => {
                const found = gamesLib.find((g) => g.title === p.gameTitle);
                const platform = found ? found.platform : 'PC';
                return (
                  <tr key={idx}>
                    <td style={{ fontWeight: 700 }}>
                      <span className="clickable-title" onClick={() => handleGameClick(p.gameTitle)}>
                        {p.gameTitle}
                      </span>
                    </td>
                    <td>
                      <span className="badge neutral">{platform}</span>
                    </td>
                    <td className="mono" style={{ fontWeight: 700, color: 'var(--game-accent, #F59E0B)' }}>
                      {p.hours} hrs
                    </td>
                    <td className="mono" style={{ color: 'var(--muted)' }}>
                      {formatDateShort(p.date || p.started, dateFormat)}
                    </td>
                    <td>
                      <StatusBadge status={p.status} />
                    </td>
                    <td style={{ color: 'var(--muted)', fontSize: 12, maxWidth: 220, overflowWrap: 'anywhere' }}>
                      {p.remark || '–'}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={6}>
                  {search ? (
                    <div className="empty" style={{ padding: 20, textAlign: 'center', color: 'var(--muted)' }}>No matches.</div>
                  ) : (
                    <EmptyState
                      icon="🎮"
                      heading="Nothing started yet"
                      sub="Change a game’s status to Playing in Library, or log playtime using the +2h quick stepper."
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
