import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppStore, formatMoney, formatDateShort } from '@data/store/useAppStore';
import { PageHead, StatusBadge, ChartCard } from '@components/common/CommonUI';
import { ROUTES } from '@app/router/routes';

export function GameDetailScreen() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { gamesLib, gamesPurchases, gamesPlayLog, notesGames, currency, dateFormat, openModal } = useAppStore();

  const gameId = parseInt(id || '0');
  const g = gamesLib.find((x) => x.id === gameId);

  if (!g) {
    return (
      <div className="page">
        <button className="back-link" onClick={() => navigate(ROUTES.gamesLibrary)}>
          ← Back
        </button>
        <div className="empty">Game not found.</div>
      </div>
    );
  }

  const purchases = gamesPurchases
    .filter((p) => p.title === g.title)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const playHistory = gamesPlayLog
    .filter((p) => p.gameTitle === g.title)
    .sort((a, b) => new Date(b.started).getTime() - new Date(a.started).getTime());
  const notes = notesGames.filter((n) => n.game === g.title);

  return (
    <div className="page">
      <button className="back-link" onClick={() => navigate(ROUTES.gamesLibrary)}>
        ← Back
      </button>

      <PageHead title={g.title} subtitle={`${g.platform} · ${g.status}`} />

      <div style={{ marginBottom: 16 }}>
        <button className="mini-btn" onClick={() => openModal('editGame', { id: g.id })}>
          Edit game
        </button>
      </div>

      <div className="detail-grid">
        <div className="detail-card">
          <div className="l">Status</div>
          <div className="v">
            <StatusBadge status={g.status} />
          </div>
        </div>
        <div className="detail-card">
          <div className="l">Hours played</div>
          <div className="v">{g.hours} hrs</div>
        </div>
        <div className="detail-card">
          <div className="l">Genre</div>
          <div className="v" style={{ fontSize: 15 }}>
            {g.genre || '–'}
          </div>
        </div>
        <div className="detail-card">
          <div className="l">Release status</div>
          <div className="v" style={{ fontSize: 15 }}>
            {g.releaseStatus || 'Released'}
          </div>
        </div>
      </div>

      <ChartCard title="Purchase history" sub="" style={{ marginBottom: 16 }}>
        {purchases.length ? (
          purchases.map((p, idx) => (
            <div className="stat-row" key={idx}>
              <span>
                {p.store} · {formatDateShort(p.date, dateFormat)}
              </span>
              <span className="v">{formatMoney(p.price, currency)}</span>
            </div>
          ))
        ) : (
          <div className="empty">No purchase logged for this game yet.</div>
        )}
      </ChartCard>

      <ChartCard title="Play history" sub="" style={{ marginBottom: 16 }}>
        {playHistory.length ? (
          playHistory.map((p, idx) => (
            <div className="timeline-item" key={idx}>
              <div className="timeline-dot" style={{ background: '#4F46E5' }}></div>
              <div className="t-text">
                {p.status}
                {p.completed ? ` — ${p.hours} hrs` : ''}
              </div>
              <div className="t-date">
                {formatDateShort(p.started, dateFormat)}
                {p.completed ? ` → ${formatDateShort(p.completed, dateFormat)}` : ''}
              </div>
            </div>
          ))
        ) : (
          <div className="empty">Nothing started yet.</div>
        )}
      </ChartCard>

      <ChartCard title="Notes" sub="">
        {notes.length ? (
          notes.map((n, idx) => (
            <div className="wl-row" style={{ padding: '8px 0' }} key={idx}>
              <div>
                <div className="wl-meta">{n.note}</div>
              </div>
              <span className="mono" style={{ color: 'var(--muted)', fontSize: 12 }}>
                {n.date}
              </span>
            </div>
          ))
        ) : (
          <div className="empty">No notes for this game yet.</div>
        )}
      </ChartCard>
    </div>
  );
}
