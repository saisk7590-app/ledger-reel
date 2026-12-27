import React, { useState } from 'react';
import { useAppStore, isMovieType } from '@data/store/useAppStore';
import { PageHead, StatusBadge, EmptyState } from '@components/common/CommonUI';

export function WatchlistScreen() {
  const { trackerLib, setStatus, markWatched } = useAppStore();
  const [search, setSearch] = useState('');

  const rows = trackerLib.filter(
    (e) => e.status !== 'Completed' && (!search || e.title.toLowerCase().includes(search.toLowerCase())),
  );

  return (
    <div className="page">
      <PageHead title="Watchlist" subtitle="Things you've saved because you want to watch them" />

      <input
        className="search"
        placeholder="Search watchlist..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <div className="table-card">
        {rows.length ? (
          rows.map((e) => (
            <div className="wl-row" key={e.id}>
              <div>
                <div className="wl-title">{e.title}</div>
                <div className="wl-meta">
                  {e.type} · {e.region} {!isMovieType(e.type) ? `· ${e.epW}/${e.epT} eps` : ''} ·{' '}
                  <StatusBadge status={e.status} />
                </div>
              </div>
              <div className="wl-actions">
                {e.status !== 'Watching' && (
                  <button className="mini-btn" onClick={() => setStatus(e.id, 'Watching')}>
                    Start watching
                  </button>
                )}
                <button className="mini-btn primary" onClick={() => markWatched(e.id)}>
                  ✓ Watched
                </button>
                <button className="mini-btn" onClick={() => setStatus(e.id, 'Dropped')}>
                  Drop
                </button>
              </div>
            </div>
          ))
        ) : search ? (
          <div className="empty">No matches.</div>
        ) : (
          <EmptyState
            icon="🔖"
            heading="Nothing on your watchlist"
            sub="Save a title from Library to see it here."
          />
        )}
      </div>
    </div>
  );
}
