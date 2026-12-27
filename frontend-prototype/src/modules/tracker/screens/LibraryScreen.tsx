import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  useAppStore,
  getCatalogForTrackerItem,
  normalizeStatus,
  formatDateShort,
  CatalogType,
  MediaCatalog,
  FranchiseMeta,
  INITIAL_FRANCHISES,
} from '@data/store/useAppStore';
import { PageHead, StatusBadge, EmptyState } from '@components/common/CommonUI';
import { ROUTES } from '@app/router/routes';

export type StatusTabKey = 'all' | 'library' | 'watchlist' | 'watching' | 'paused' | 'watched' | 'dropped';

export function LibraryScreen() {
  const navigate = useNavigate();
  const {
    trackerLib,
    franchisesList,
    franchiseFullNames,
    notesTracker,
    deleteTrackerNote,
    setStatus,
    incrementRewatch,
    markWatched,
    openModal,
    fetchTrackerFromDb,
    dateFormat,
  } = useAppStore();

  useEffect(() => {
    fetchTrackerFromDb();
  }, [fetchTrackerFromDb]);

  const [searchParams, setSearchParams] = useSearchParams();
  const qCat = searchParams.get('catalog') as CatalogType | null;
  const initialCatalog = qCat && ['hollywood', 'indian', 'tv_dramas', 'anime', 'western_anime', 'franchises'].includes(qCat) ? qCat : 'indian';

  const qStatus = searchParams.get('status') as StatusTabKey | null;
  const initialStatus: StatusTabKey = qStatus && ['all', 'library', 'watchlist', 'watching', 'paused', 'watched', 'dropped'].includes(qStatus) ? qStatus : 'all';

  const [activeCatalog, setActiveCatalogState] = useState<CatalogType>(initialCatalog);
  const [activeStatus, setActiveStatusState] = useState<StatusTabKey>(initialStatus);
  const [selectedIndustry, setSelectedIndustry] = useState('ALL');
  const [selectedFormat, setSelectedFormat] = useState<'ALL' | 'Series' | 'Movie'>('ALL');
  const [search, setSearch] = useState('');
  const [selectedFranchiseId, setSelectedFranchiseId] = useState<string | null>(null);

  // Sorting state (Default: Added On Newest First)
  const [sortBy, setSortBy] = useState<
    'addedDate-desc' | 'addedDate-asc' | 'title-asc' | 'title-desc' | 'year-desc' | 'rating-desc'
  >('addedDate-desc');

  // Pagination state
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    const c = searchParams.get('catalog') as CatalogType | null;
    if (c && ['hollywood', 'indian', 'tv_dramas', 'anime', 'western_anime', 'franchises'].includes(c)) {
      setActiveCatalogState(c);
      setSelectedFranchiseId(null);
    }
    const s = searchParams.get('status') as StatusTabKey | null;
    if (s && ['all', 'library', 'watchlist', 'watching', 'paused', 'watched', 'dropped'].includes(s)) {
      setActiveStatusState(s);
    }
  }, [searchParams]);

  // Reset pagination on filter change
  useEffect(() => {
    setPage(1);
  }, [activeCatalog, activeStatus, selectedIndustry, selectedFormat, search, sortBy]);

  const setActiveCatalog = (cat: CatalogType) => {
    setActiveCatalogState(cat);
    setSearchParams({ catalog: cat, status: activeStatus });
  };

  const setActiveStatus = (st: StatusTabKey) => {
    setActiveStatusState(st);
    setSearchParams({ catalog: activeCatalog, status: st });
  };

  const catalogMeta: Record<MediaCatalog, { title: string; icon: string; desc: string }> = {
    hollywood: { title: 'Hollywood Movies & Series', icon: '🎬', desc: 'English & Western mainstream films and television' },
    indian: { title: 'Indian Cinema & Shows', icon: '🇮🇳', desc: 'Tollywood, Bollywood, Kollywood, Mollywood & Regional Indian cinema' },
    tv_dramas: { title: 'TV Shows & Dramas', icon: '📺', desc: 'Global television, K-Dramas, C-Dramas, and streaming releases' },
    anime: { title: 'Anime Movies & Series', icon: '⛩️', desc: 'Japanese animation, TV series, OVAs, and theatrical features' },
    western_anime: { title: 'Western Anime & Animation', icon: '🤠', desc: 'Western animated series, comics adaptations, and cartoon action' },
  };

  const allFranchises: FranchiseMeta[] = franchisesList && franchisesList.length ? franchisesList : INITIAL_FRANCHISES;

  // Items for active catalog
  const catItems = trackerLib.filter((item) => {
    const c = getCatalogForTrackerItem(item);
    return c === activeCatalog;
  });

  // Dynamic Notion status tab counts (including ALL)
  const statusCounts = {
    all: catItems.length,
    library: catItems.filter((i) => normalizeStatus(i.status) === 'library').length,
    watchlist: catItems.filter((i) => normalizeStatus(i.status) === 'watchlist').length,
    watching: catItems.filter((i) => normalizeStatus(i.status) === 'watching').length,
    paused: catItems.filter((i) => normalizeStatus(i.status) === 'paused').length,
    watched: catItems.filter((i) => normalizeStatus(i.status) === 'watched').length,
    dropped: catItems.filter((i) => normalizeStatus(i.status) === 'dropped').length,
  };

  // Filtered rows for active tab
  const rows = catItems.filter((item) => {
    const norm = normalizeStatus(item.status);
    if (activeStatus !== 'all' && norm !== activeStatus) return false;
    if (activeCatalog === 'indian' && selectedIndustry !== 'ALL' && item.industry !== selectedIndustry) {
      return false;
    }
    if (selectedFormat === 'Series') {
      const isSeries = item.format === 'Series' || String(item.type).toLowerCase().includes('series');
      if (!isSeries) return false;
    } else if (selectedFormat === 'Movie') {
      const isMovie = item.format === 'Movie' || String(item.type).toLowerCase().includes('movie');
      if (!isMovie) return false;
    }
    if (search && !item.title.toLowerCase().includes(search.toLowerCase())) {
      return false;
    }
    return true;
  });

  // Sort rows: Newest added first by default, with custom user toggles
  const sortedRows = [...rows].sort((a, b) => {
    if (sortBy === 'addedDate-desc' || sortBy === 'addedDate-asc') {
      const dateA = a.addedDate || (a as any).createdAt || (a as any).added_date || '';
      const dateB = b.addedDate || (b as any).createdAt || (b as any).added_date || '';
      if (dateA !== dateB) {
        return sortBy === 'addedDate-desc' ? dateB.localeCompare(dateA) : dateA.localeCompare(dateB);
      }
      return String(b.id).localeCompare(String(a.id), undefined, { numeric: true });
    }
    if (sortBy === 'title-asc') {
      return a.title.localeCompare(b.title);
    }
    if (sortBy === 'title-desc') {
      return b.title.localeCompare(a.title);
    }
    if (sortBy === 'year-desc') {
      return (b.releaseYear || 0) - (a.releaseYear || 0);
    }
    if (sortBy === 'rating-desc') {
      return (b.rating || 0) - (a.rating || 0);
    }
    return 0;
  });

  // Pagination calculation
  const totalItems = sortedRows.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedRows = sortedRows.slice(startIndex, startIndex + pageSize);

  const handleStatusChange = (id: number | string, newStatus: string) => {
    setStatus(id as any, newStatus);
  };

  const handleAddRewatch = (id: number | string) => {
    incrementRewatch(id as any);
  };

  return (
    <div className="page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700 }}>Media Tracker</h1>
          <p style={{ margin: '4px 0 0', color: 'var(--muted)', fontSize: 13 }}>
            PostgreSQL Connected · {catItems.length} titles in {activeCatalog === 'franchises' ? 'Franchises' : (catalogMeta[activeCatalog]?.title || activeCatalog)} ({trackerLib.length} total)
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            className="mini-btn"
            style={{ padding: '6px 12px', fontSize: 13 }}
            onClick={() => fetchTrackerFromDb()}
            title="Reload from PostgreSQL"
          >
            ↻ Sync DB
          </button>
          <button
            className="btn-primary"
            style={{ padding: '6px 14px', fontSize: 13 }}
            onClick={() =>
              openModal('addTitle', {
                catalog: activeCatalog !== 'franchises' ? activeCatalog : 'indian',
                industry: selectedIndustry !== 'ALL' ? selectedIndustry : undefined,
                onSuccess: (added: { catalog: MediaCatalog; status: string }) => {
                  if (added.catalog && added.catalog !== activeCatalog) {
                    setActiveCatalog(added.catalog);
                  }
                  setPage(1);
                },
              })
            }
          >
            + Add Title
          </button>
        </div>
      </div>

      {/* TOP CATALOG SELECTOR BAR */}
      <div className="catalog-tabs">
        <button
          className={`catalog-tab-btn ${activeCatalog === 'hollywood' ? 'active' : ''}`}
          onClick={() => {
            setActiveCatalog('hollywood');
            setSelectedFranchiseId(null);
          }}
        >
          <span>🎬</span> Hollywood
        </button>
        <button
          className={`catalog-tab-btn ${activeCatalog === 'indian' ? 'active' : ''}`}
          onClick={() => {
            setActiveCatalog('indian');
            setSelectedFranchiseId(null);
          }}
        >
          <span>🇮🇳</span> Indian Cinema
        </button>
        <button
          className={`catalog-tab-btn ${activeCatalog === 'tv_dramas' ? 'active' : ''}`}
          onClick={() => {
            setActiveCatalog('tv_dramas');
            setSelectedFranchiseId(null);
          }}
        >
          <span>📺</span> TV Dramas &amp; Shows
        </button>
        <button
          className={`catalog-tab-btn ${activeCatalog === 'anime' ? 'active' : ''}`}
          onClick={() => {
            setActiveCatalog('anime');
            setSelectedFranchiseId(null);
          }}
        >
          <span>⛩️</span> Anime
        </button>
        <button
          className={`catalog-tab-btn ${activeCatalog === 'western_anime' ? 'active' : ''}`}
          onClick={() => {
            setActiveCatalog('western_anime');
            setSelectedFranchiseId(null);
          }}
        >
          <span>🤠</span> Western Anime
        </button>
        <button
          className={`catalog-tab-btn ${activeCatalog === 'franchises' ? 'active' : ''}`}
          onClick={() => {
            setActiveCatalog('franchises');
            setSelectedFranchiseId(null);
          }}
        >
          <span>📂</span> Franchises &amp; Universes
        </button>
      </div>

      {/* FRANCHISES HUB VIEW */}
      {activeCatalog === 'franchises' ? (
        selectedFranchiseId ? (
          /* SINGLE FRANCHISE TIMELINE VIEW */
          (() => {
            const f = allFranchises.find((x) => x.id === selectedFranchiseId) || {
              id: selectedFranchiseId,
              name: franchiseFullNames[selectedFranchiseId] || selectedFranchiseId,
              catalog: 'indian' as MediaCatalog,
              desc: 'Chronological timeline and storyline continuity',
            };
            const titles = trackerLib
              .filter((i) => i.franchise === selectedFranchiseId)
              .sort((a, b) => (a.order || 0) - (b.order || 0) || (a.releaseYear || 0) - (b.releaseYear || 0));

            return (
              <div>
                <button
                  className="back-link"
                  onClick={() => setSelectedFranchiseId(null)}
                >
                  ← Back to Franchises
                </button>
                <div className="catalog-header">
                  <h1 className="catalog-title">{f.name}</h1>
                  <p className="catalog-desc">{f.desc} · Chronological / Story Order</p>
                </div>

                <div className="table-card">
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
                      {titles.length ? (
                        titles.map((t, idx) => {
                          const norm = normalizeStatus(t.status);
                          return (
                            <tr key={t.id}>
                              <td className="mono" style={{ fontWeight: 700 }}>
                                #{t.order || idx + 1}
                              </td>
                              <td>
                                <span
                                  className="clickable-title"
                                  onClick={() => navigate(ROUTES.trackerTitleDetail.replace(':id', String(t.id)))}
                                >
                                  {t.title}
                                </span>
                              </td>
                              <td>
                                <span className="badge neutral">
                                  {t.format || (t.type.includes('Series') ? 'Series' : 'Movie')}
                                </span>
                              </td>
                              <td className="mono">{t.releaseYear || '–'}</td>
                              <td>
                                <StatusBadge status={t.status} />
                              </td>
                              <td>
                                {t.rewatchCount && t.rewatchCount > 0 ? (
                                  <span className="rewatch-pill">Seen {t.rewatchCount}x</span>
                                ) : (
                                  <span style={{ color: 'var(--muted)', fontSize: 12 }}>First Run</span>
                                )}
                              </td>
                              <td>
                                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                                  {norm !== 'watched' ? (
                                    <button
                                      className="mini-btn primary"
                                      onClick={() => markWatched(t.id)}
                                    >
                                      ✓ Mark Watched
                                    </button>
                                  ) : (
                                    <button
                                      className="mini-btn"
                                      onClick={() => handleAddRewatch(t.id)}
                                      title="Add +1 Rewatch"
                                    >
                                      +1 Rewatch
                                    </button>
                                  )}
                                  <button
                                    className="mini-btn"
                                    onClick={() => openModal('editTracker', { id: t.id })}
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
                            No titles linked to {f.name} yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })()
        ) : (
          /* FRANCHISES CARDS GRID */
          <div>
            <div className="catalog-header">
              <h1 className="catalog-title">📂 Franchises &amp; Cinematic Universes</h1>
              <p className="catalog-desc">
                Multi-movie sagas, chronological story timelines &amp; rewatch orders
              </p>
            </div>

            <div className="franchise-grid">
              {allFranchises.map((f) => {
                const titles = trackerLib.filter((i) => i.franchise === f.id);
                const watchedCount = titles.filter((i) => normalizeStatus(i.status) === 'watched').length;
                const pct = titles.length ? Math.round((watchedCount / titles.length) * 100) : 0;
                return (
                  <div
                    key={f.id}
                    className="franchise-card"
                    onClick={() => setSelectedFranchiseId(f.id)}
                  >
                    <div className="fc-title">
                      <span>{f.name}</span>
                      <span className="badge neutral">{f.catalog.toUpperCase()}</span>
                    </div>
                    <div className="fc-sub">{f.desc}</div>
                    <div className="fc-progress">
                      <div className="fc-bar" style={{ width: `${pct}%` }} />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--muted)' }}>
                      <span>
                        {watchedCount} of {titles.length} Completed
                      </span>
                      <span style={{ fontWeight: 600 }}>{pct}% Done</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )
      ) : (
        /* MEDIA CATALOG WORKSPACE */
        <div>
          <div className="catalog-header">
            <h1 className="catalog-title">
              <span>{catalogMeta[activeCatalog].icon}</span> {catalogMeta[activeCatalog].title}
            </h1>
            <p className="catalog-desc">{catalogMeta[activeCatalog].desc}</p>
          </div>

          {/* NOTION 5-STATUS + ALL SUB TABS */}
          <div className="status-tabs">
            <button
              className={`status-tab ${activeStatus === 'all' ? 'active' : ''}`}
              onClick={() => setActiveStatus('all')}
            >
              🌐 All Titles <span className="tab-badge">{statusCounts.all}</span>
            </button>
            <button
              className={`status-tab ${activeStatus === 'library' ? 'active' : ''}`}
              onClick={() => setActiveStatus('library')}
            >
              📑 Library <span className="tab-badge">{statusCounts.library}</span>
            </button>
            <button
              className={`status-tab ${activeStatus === 'watchlist' ? 'active' : ''}`}
              onClick={() => setActiveStatus('watchlist')}
            >
              ⏳ Watchlist <span className="tab-badge">{statusCounts.watchlist}</span>
            </button>
            <button
              className={`status-tab ${activeStatus === 'watching' ? 'active' : ''}`}
              onClick={() => setActiveStatus('watching')}
            >
              ▶️ Watching <span className="tab-badge">{statusCounts.watching}</span>
            </button>
            <button
              className={`status-tab ${activeStatus === 'paused' ? 'active' : ''}`}
              onClick={() => setActiveStatus('paused')}
            >
              ⏸️ Paused <span className="tab-badge">{statusCounts.paused}</span>
            </button>
            <button
              className={`status-tab ${activeStatus === 'watched' ? 'active' : ''}`}
              onClick={() => setActiveStatus('watched')}
            >
              ✅ Watched <span className="tab-badge">{statusCounts.watched}</span>
            </button>
            <button
              className={`status-tab ${activeStatus === 'dropped' ? 'active' : ''}`}
              onClick={() => setActiveStatus('dropped')}
            >
              ❌ Dropped <span className="tab-badge">{statusCounts.dropped}</span>
            </button>
          </div>

          {/* FILTER STRIP */}
          <div className="filter-strip">
            {/* Format Filter (Movies vs Web Series) */}
            <select
              className="f-select"
              value={selectedFormat}
              onChange={(e) => setSelectedFormat(e.target.value as any)}
              style={{ padding: '6px 10px', fontSize: 12.5 }}
              title="Filter by Format"
            >
              <option value="ALL">All Formats (Movies &amp; Series)</option>
              <option value="Series">📺 Web Series</option>
              <option value="Movie">🎬 Movies</option>
            </select>

            {activeCatalog === 'indian' && (
              <select
                className="f-select"
                value={selectedIndustry}
                onChange={(e) => setSelectedIndustry(e.target.value)}
              >
                <option value="ALL">All Indian Industries</option>
                <option value="Tollywood">Tollywood (Telugu)</option>
                <option value="Bollywood">Bollywood (Hindi)</option>
                <option value="Kollywood">Kollywood (Tamil)</option>
                <option value="Mollywood">Mollywood (Malayalam)</option>
                <option value="Sandalwood">Sandalwood (Kannada)</option>
              </select>
            )}

            <div style={{ flex: 1, minWidth: 200, maxWidth: 360 }}>
              <input
                className="search"
                style={{ marginBottom: 0 }}
                placeholder={`Search ${catalogMeta[activeCatalog].title}...`}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted)', whiteSpace: 'nowrap' }}>
                Order:
              </span>
              <select
                className="f-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                style={{ padding: '6px 10px', fontSize: 12.5 }}
                title="Sort titles"
              >
                <option value="addedDate-desc">✨ Added Date (Newest First)</option>
                <option value="addedDate-asc">📅 Added Date (Oldest First)</option>
                <option value="title-asc">🔤 Title (A → Z)</option>
                <option value="title-desc">🔤 Title (Z → A)</option>
                <option value="year-desc">🎬 Release Year (Newest)</option>
                <option value="rating-desc">⭐ Rating (Highest)</option>
              </select>
            </div>

            <span style={{ fontSize: 12, color: 'var(--muted)', marginLeft: 'auto' }}>
              Showing {totalItems} titles in {activeStatus === 'all' ? 'ALL STATUSES' : activeStatus.toUpperCase()}
            </span>
          </div>

          {/* DATA TABLE */}
          <div className="table-card">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  {activeCatalog === 'indian' && <th>Industry</th>}
                  <th>Language</th>
                  <th>Format</th>
                  <th>Added On</th>
                  <th>Current Status</th>
                  <th>Rewatch Log</th>
                  <th>Status Pipeline</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedRows.length ? (
                  paginatedRows.map((r) => {
                    const norm = normalizeStatus(r.status);
                    return (
                      <tr key={r.id}>
                        <td style={{ fontWeight: 600 }}>
                          <span
                            className="clickable-title"
                            onClick={() => navigate(ROUTES.trackerTitleDetail.replace(':id', String(r.id)))}
                          >
                            {r.title}
                          </span>
                          {r.franchise && (
                            <span
                              className="badge neutral"
                              style={{ marginLeft: 6, cursor: 'pointer' }}
                              onClick={() => {
                                setActiveCatalog('franchises');
                                setSelectedFranchiseId(r.franchise || null);
                              }}
                              title={`View ${franchiseFullNames[r.franchise] || r.franchise} timeline`}
                            >
                              {r.franchise}
                            </span>
                          )}
                        </td>
                        {activeCatalog === 'indian' && (
                          <td style={{ color: 'var(--muted)' }}>{r.industry}</td>
                        )}
                        <td style={{ color: 'var(--muted)' }}>{r.language}</td>
                        <td>
                          <span className="badge neutral">
                            {r.format || (r.type.includes('Series') ? 'Series' : 'Movie')}
                          </span>
                        </td>
                        <td className="mono" style={{ fontSize: 12, color: 'var(--muted)', whiteSpace: 'nowrap' }}>
                          {formatDateShort(r.addedDate || (r as any).createdAt, dateFormat)}
                        </td>
                        <td>
                          <StatusBadge status={r.status} />
                        </td>
                        <td>
                          {r.rewatchCount && r.rewatchCount > 0 ? (
                            <span className="rewatch-pill">Seen {r.rewatchCount}x</span>
                          ) : (
                            <span style={{ color: 'var(--muted)', fontSize: 12 }}>First Run</span>
                          )}
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <select
                              className="f-select"
                              style={{ padding: '4px 8px', fontSize: 12 }}
                              value={norm}
                              onChange={(e) => {
                                const targetVal = e.target.value;
                                  const mapped =
                                    targetVal === 'watched'
                                      ? 'Completed'
                                      : targetVal === 'watching'
                                      ? 'Watching'
                                      : targetVal === 'paused'
                                      ? 'Paused'
                                      : targetVal === 'watchlist'
                                      ? 'Watchlist'
                                      : targetVal === 'dropped'
                                      ? 'Dropped'
                                      : 'Want to Watch';
                                  handleStatusChange(r.id, mapped);
                                }}
                              >
                                <option value="library">📑 Library</option>
                                <option value="watchlist">⏳ Watchlist</option>
                                <option value="watching">▶️ Watching</option>
                                <option value="paused">⏸️ Paused</option>
                                <option value="watched">✅ Watched</option>
                                <option value="dropped">❌ Dropped</option>
                            </select>
                            {norm === 'watched' && (
                              <button
                                className="mini-btn"
                                onClick={() => handleAddRewatch(r.id)}
                                title="Add +1 Rewatch"
                              >
                                +1 Rewatch
                              </button>
                            )}
                          </div>
                        </td>
                        <td>
                          <button
                            className="mini-btn"
                            onClick={() => openModal('editTracker', { id: r.id })}
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={activeCatalog === 'indian' ? 9 : 8} style={{ textAlign: 'center', padding: 40, color: 'var(--muted)' }}>
                      No titles logged under this filter yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

            {/* PAGINATION BAR */}
            {totalItems > 0 && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 18px',
                  borderTop: '1px solid var(--border)',
                  background: 'var(--card)',
                  fontSize: 12.5,
                  color: 'var(--muted)',
                  flexWrap: 'wrap',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span>Show</span>
                  <select
                    className="f-select"
                    style={{ padding: '4px 8px', fontSize: 12 }}
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setPage(1);
                    }}
                  >
                    <option value={5}>5 per page</option>
                    <option value={10}>10 per page</option>
                    <option value={25}>25 per page</option>
                    <option value={50}>50 per page</option>
                  </select>
                  <span>
                    Showing {startIndex + 1}–{Math.min(startIndex + pageSize, totalItems)} of {totalItems} titles
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <button
                    className="mini-btn"
                    disabled={currentPage <= 1}
                    onClick={() => setPage(1)}
                    title="First page"
                  >
                    « First
                  </button>
                  <button
                    className="mini-btn"
                    disabled={currentPage <= 1}
                    onClick={() => setPage(currentPage - 1)}
                    title="Previous page"
                  >
                    ‹ Prev
                  </button>
                  <span style={{ padding: '0 8px', fontWeight: 600, color: 'var(--text)' }}>
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    className="mini-btn"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage(currentPage + 1)}
                    title="Next page"
                  >
                    Next ›
                  </button>
                  <button
                    className="mini-btn"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage(totalPages)}
                    title="Last page"
                  >
                    Last »
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* NOTES PLANNING SECTION */}
      <div className="section-label" style={{ marginTop: 32 }}>
        <span>Tracker Notes &amp; Thoughts</span>
        <button
          className="btn-ghost"
          style={{ padding: '6px 12px', fontSize: 12 }}
          onClick={() => openModal('addNote', { kind: 'tracker' })}
        >
          + Add note
        </button>
      </div>
      <p className="sub" style={{ color: 'var(--muted)', fontSize: 12.5, margin: '-4px 0 12px' }}>
        A separate rough-planning list — reactions, recommendations, things to check out before adding them properly.
      </p>

      <div className="table-card">
        {notesTracker.length ? (
          notesTracker.map((n, idx) => {
            const t = trackerLib.find((x) => x.id === n.titleId);
            return (
              <div className="wl-row" key={idx}>
                <div>
                  <div className="wl-title">
                    {t ? t.title : '(deleted title)'}
                    {n.mood && (
                      <span className="badge neutral" style={{ marginLeft: 6 }}>
                        {n.mood}
                      </span>
                    )}
                  </div>
                  <div className="wl-meta">
                    {n.note}
                    {n.source && ` — via ${n.source}`}
                  </div>
                </div>
                <div className="wl-actions">
                  <span className="mono" style={{ color: 'var(--muted)', fontSize: 12 }}>
                    {n.date}
                  </span>
                  <button className="mini-btn" onClick={() => deleteTrackerNote(idx)}>
                    Delete
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <EmptyState
            icon="📝"
            heading="No notes yet"
            sub="Add a note to keep track of thoughts, reactions, or reminders."
          />
        )}
      </div>
    </div>
  );
}
