import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  useAppStore,
  formatDateShort,
  getCatalogForTrackerItem,
  normalizeStatus,
  MediaCatalog,
} from '@data/store/useAppStore';
import { PageHead, EmptyState } from '@components/common/CommonUI';
import { ROUTES } from '@app/router/routes';

export function WatchLogScreen() {
  const navigate = useNavigate();
  const { trackerLib, dateFormat, incrementRewatch, openModal } = useAppStore();
  const [search, setSearch] = useState('');
  const [catalogFilter, setCatalogFilter] = useState<'ALL' | MediaCatalog>('ALL');

  const completedItems = trackerLib.filter((e) => normalizeStatus(e.status) === 'watched');

  const rows = completedItems
    .filter((e) => {
      if (catalogFilter !== 'ALL' && getCatalogForTrackerItem(e) !== catalogFilter) return false;
      if (search && !e.title.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    })
    .sort((a, b) => new Date(b.completedDate || 0).getTime() - new Date(a.completedDate || 0).getTime());

  const totalRewatches = completedItems.reduce((acc, curr) => acc + (curr.rewatchCount || 1), 0);

  return (
    <div className="page">
      <PageHead
        title="Watch Log"
        subtitle={`Completed viewing history · ${completedItems.length} titles (${totalRewatches} total watches & rewatches)`}
      />

      {/* CATALOG FILTER BUTTONS */}
      <div className="catalog-tabs" style={{ marginBottom: 14 }}>
        <button
          className={`catalog-tab-btn ${catalogFilter === 'ALL' ? 'active' : ''}`}
          onClick={() => setCatalogFilter('ALL')}
        >
          <span>🌐</span> All Catalogs
        </button>
        <button
          className={`catalog-tab-btn ${catalogFilter === 'hollywood' ? 'active' : ''}`}
          onClick={() => setCatalogFilter('hollywood')}
        >
          <span>🎬</span> Hollywood
        </button>
        <button
          className={`catalog-tab-btn ${catalogFilter === 'indian' ? 'active' : ''}`}
          onClick={() => setCatalogFilter('indian')}
        >
          <span>🇮🇳</span> Indian Cinema
        </button>
        <button
          className={`catalog-tab-btn ${catalogFilter === 'tv_dramas' ? 'active' : ''}`}
          onClick={() => setCatalogFilter('tv_dramas')}
        >
          <span>📺</span> TV Dramas &amp; Shows
        </button>
        <button
          className={`catalog-tab-btn ${catalogFilter === 'anime' ? 'active' : ''}`}
          onClick={() => setCatalogFilter('anime')}
        >
          <span>⛩️</span> Anime
        </button>
        <button
          className={`catalog-tab-btn ${catalogFilter === 'western_anime' ? 'active' : ''}`}
          onClick={() => setCatalogFilter('western_anime')}
        >
          <span>🤠</span> Western Anime
        </button>
      </div>

      <input
        className="search"
        placeholder="Search completed titles or check rewatches..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>Catalog</th>
              <th>Format</th>
              <th>Watched on</th>
              <th>Rewatch Log</th>
              <th>Rating</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.length ? (
              rows.map((e) => {
                const cat = getCatalogForTrackerItem(e);
                return (
                  <tr key={e.id}>
                    <td>
                      <span
                        className="clickable-title"
                        onClick={() => navigate(ROUTES.trackerTitleDetail.replace(':id', String(e.id)))}
                      >
                        {e.title}
                      </span>
                      {e.franchise && (
                        <span className="badge neutral" style={{ marginLeft: 6 }}>
                          {e.franchise}
                        </span>
                      )}
                    </td>
                    <td>
                      <span className="badge neutral">
                        {cat === 'hollywood'
                          ? '🎬 Hollywood'
                          : cat === 'indian'
                          ? '🇮🇳 Indian'
                          : cat === 'anime'
                          ? '⛩️ Anime'
                          : cat === 'western_anime'
                          ? '🤠 Western Anime'
                          : '📺 TV Drama'}
                      </span>
                    </td>
                    <td>
                      <span className="badge neutral">
                        {e.format || (e.type.includes('Series') ? 'Series' : 'Movie')}
                      </span>
                    </td>
                    <td className="mono">{formatDateShort(e.completedDate, dateFormat)}</td>
                    <td>
                      {e.rewatchCount && e.rewatchCount > 0 ? (
                        <span className="rewatch-pill">Seen {e.rewatchCount}x</span>
                      ) : (
                        <span style={{ color: 'var(--muted)', fontSize: 12 }}>First Run</span>
                      )}
                    </td>
                    <td>{e.rating ? `${e.rating}/10` : '–'}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          className="mini-btn"
                          onClick={() => incrementRewatch(e.id)}
                          title="Log another rewatch"
                        >
                          +1 Rewatch
                        </button>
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
                <td colSpan={7}>
                  {search ? (
                    <div className="empty">No matches found.</div>
                  ) : (
                    <EmptyState
                      icon="✅"
                      heading="No completed titles in this view yet"
                      sub="Finish something in your Watchlist or Library and it’ll show up here."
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
