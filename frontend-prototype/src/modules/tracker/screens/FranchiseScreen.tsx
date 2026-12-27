import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppStore, normalizeStatus } from '@data/store/useAppStore';
import { PageHead, StatusBadge } from '@components/common/CommonUI';
import { ROUTES } from '@app/router/routes';

export function FranchiseScreen() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { trackerLib, franchiseFullNames, franchisesList, markWatched, incrementRewatch, openModal } = useAppStore();

  const franchiseName = decodeURIComponent(id || '');
  const [statusFilter, setStatusFilter] = useState('All');

  const meta = (franchisesList || []).find((f) => f.id === franchiseName);
  const fullName = franchiseFullNames[franchiseName] || meta?.name || franchiseName;
  const desc = meta?.desc || 'Chronological story timeline & cinematic order';

  let allEntries = trackerLib.filter((e) => e.franchise === franchiseName);
  const total = allEntries.length;
  const completed = allEntries.filter((e) => normalizeStatus(e.status) === 'watched').length;
  const pct = total ? Math.round((completed / total) * 100) : 0;

  let entries = allEntries;
  if (statusFilter !== 'All') {
    entries = entries.filter((e) => {
      if (statusFilter === 'Completed') return normalizeStatus(e.status) === 'watched';
      if (statusFilter === 'Watching') return normalizeStatus(e.status) === 'watching';
      if (statusFilter === 'Paused') return normalizeStatus(e.status) === 'paused';
      if (statusFilter === 'Want to Watch') return normalizeStatus(e.status) === 'library' || normalizeStatus(e.status) === 'watchlist';
      if (statusFilter === 'Dropped') return normalizeStatus(e.status) === 'dropped';
      return true;
    });
  }

  // Sort by chronological story order first, then release year
  entries = entries.slice().sort((a, b) => {
    const ordA = a.order ?? 999;
    const ordB = b.order ?? 999;
    if (ordA !== ordB) return ordA - ordB;
    return (a.releaseYear || 0) - (b.releaseYear || 0);
  });

  return (
    <div className="page">
      <button className="back-link" onClick={() => navigate(ROUTES.trackerLibrary)}>
        ← Back to Library
      </button>

      <PageHead
        title={fullName}
        subtitle={`${completed} of ${total} Completed (${pct}%) · ${desc}`}
      />

      <div style={{ maxWidth: 300, marginBottom: 16 }}>
        <div className="fc-progress">
          <div className="fc-bar" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="filter-row">
        <span className="filter-row-label">Status</span>
        {['All', 'Want to Watch', 'Watching', 'Paused', 'Completed', 'Dropped'].map((s) => (
          <button
            key={s}
            className={`chip ${statusFilter === s ? 'active' : ''}`}
            onClick={() => setStatusFilter(s)}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="table-card" style={{ marginTop: 14 }}>
        <table>
          <thead>
            <tr>
              <th>Chronological #</th>
              <th>Title</th>
              <th>Format</th>
              <th>Year</th>
              <th>Status</th>
              <th>Rewatches</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {entries.length ? (
              entries.map((e, idx) => {
                const norm = normalizeStatus(e.status);
                return (
                  <tr key={e.id}>
                    <td className="mono" style={{ fontWeight: 700 }}>
                      #{e.order || idx + 1}
                    </td>
                    <td>
                      <span
                        className="clickable-title"
                        onClick={() => navigate(ROUTES.trackerTitleDetail.replace(':id', String(e.id)))}
                      >
                        {e.title}
                      </span>
                    </td>
                    <td>
                      <span className="badge neutral">
                        {e.format || (e.type.includes('Series') ? 'Series' : 'Movie')}
                      </span>
                    </td>
                    <td className="mono">{e.releaseYear || '–'}</td>
                    <td>
                      <StatusBadge status={e.status} />
                    </td>
                    <td>
                      {e.rewatchCount && e.rewatchCount > 0 ? (
                        <span className="rewatch-pill">Seen {e.rewatchCount}x</span>
                      ) : (
                        <span style={{ color: 'var(--muted)', fontSize: 12 }}>First Run</span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        {norm !== 'watched' ? (
                          <button
                            className="mini-btn primary"
                            onClick={() => markWatched(e.id)}
                          >
                            ✓ Mark Watched
                          </button>
                        ) : (
                          <button
                            className="mini-btn"
                            onClick={() => incrementRewatch(e.id)}
                            title="Add +1 Rewatch"
                          >
                            +1 Rewatch
                          </button>
                        )}
                        <button
                          className="mini-btn"
                          onClick={() => openModal('editTracker', { id: e.id })}
                        >
                          Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={7} className="empty">
                  No titles match this filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
