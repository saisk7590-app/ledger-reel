import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '@data/store/useAppStore';
import { PageHead, StatusBadge } from '@components/common/CommonUI';
import { ROUTES } from '@app/router/routes';

export function GamesLibraryScreen() {
  const navigate = useNavigate();
  const {
    gamesLib,
    notesGames,
    deleteGameNote,
    openModal,
    fetchGamesFromDb,
    convertRadarToOwned,
    addGamePlayHours,
    changeGameStatus,
  } = useAppStore();

  const [activeTab, setActiveTab] = useState<'Radar' | 'Backlog' | 'Playing' | 'Completed' | 'Dropped'>('Radar');
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchGamesFromDb();
  }, [fetchGamesFromDb]);

  const owned = gamesLib.filter((g) => g.isOwned !== false && g.status !== 'Radar');
  const radar = gamesLib.filter((g) => g.isOwned === false || g.status === 'Radar');

  const filteredRadar = radar.filter(
    (r) => !search || r.title.toLowerCase().includes(search.toLowerCase())
  );

  const filteredOwned = owned.filter(
    (g) =>
      g.status === activeTab &&
      (!search || g.title.toLowerCase().includes(search.toLowerCase()))
  );

  const handleConvert = (r: typeof radar[0]) => {
    openModal('convertRadar', { id: r.id });
  };

  return (
    <div className="page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10 }}>
            🎮 Games Collection &amp; Hype Radar
          </h1>
          <p style={{ margin: '4px 0 0', color: 'var(--muted)', fontSize: 13 }}>
            One unified form: unreleased teaser reveals, purchased backlog &amp; active playthroughs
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
            onClick={() => openModal('addGame', { defaultType: activeTab === 'Radar' ? 'Radar' : 'Owned' })}
          >
            + Add Game / Radar
          </button>
        </div>
      </div>

      {/* STATUS TABS */}
      <div className="status-tabs" style={{ display: 'flex', gap: 6, borderBottom: '1px solid var(--border)', paddingBottom: 12, marginBottom: 18, overflowX: 'auto' }}>
        <button
          className={`status-tab ${activeTab === 'Radar' ? 'active' : ''}`}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 7,
            padding: '8px 14px',
            borderRadius: 8,
            border: activeTab === 'Radar' ? '1px solid var(--game-accent, #F59E0B)' : '1px solid transparent',
            background: activeTab === 'Radar' ? 'rgba(245,158,11,0.15)' : 'transparent',
            color: activeTab === 'Radar' ? 'var(--game-accent, #F59E0B)' : 'var(--muted)',
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
          }}
          onClick={() => setActiveTab('Radar')}
        >
          🎯 Radar (Unreleased Teasers) <span className="tab-badge" style={{ fontSize: 11, padding: '2px 7px', borderRadius: 999, background: activeTab === 'Radar' ? 'var(--game-accent, #F59E0B)' : 'rgba(255,255,255,0.08)', color: activeTab === 'Radar' ? '#000' : 'var(--muted)', fontWeight: 700 }}>{radar.length}</span>
        </button>

        <button
          className={`status-tab ${activeTab === 'Backlog' ? 'active' : ''}`}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 7,
            padding: '8px 14px',
            borderRadius: 8,
            border: activeTab === 'Backlog' ? '1px solid var(--game-accent, #F59E0B)' : '1px solid transparent',
            background: activeTab === 'Backlog' ? 'rgba(245,158,11,0.15)' : 'transparent',
            color: activeTab === 'Backlog' ? 'var(--game-accent, #F59E0B)' : 'var(--muted)',
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
          }}
          onClick={() => setActiveTab('Backlog')}
        >
          📦 Owned Backlog <span className="tab-badge" style={{ fontSize: 11, padding: '2px 7px', borderRadius: 999, background: activeTab === 'Backlog' ? 'var(--game-accent, #F59E0B)' : 'rgba(255,255,255,0.08)', color: activeTab === 'Backlog' ? '#000' : 'var(--muted)', fontWeight: 700 }}>{owned.filter((g) => g.status === 'Backlog').length}</span>
        </button>

        <button
          className={`status-tab ${activeTab === 'Playing' ? 'active' : ''}`}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 7,
            padding: '8px 14px',
            borderRadius: 8,
            border: activeTab === 'Playing' ? '1px solid var(--game-accent, #F59E0B)' : '1px solid transparent',
            background: activeTab === 'Playing' ? 'rgba(245,158,11,0.15)' : 'transparent',
            color: activeTab === 'Playing' ? 'var(--game-accent, #F59E0B)' : 'var(--muted)',
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
          }}
          onClick={() => setActiveTab('Playing')}
        >
          ▶️ Playing <span className="tab-badge" style={{ fontSize: 11, padding: '2px 7px', borderRadius: 999, background: activeTab === 'Playing' ? 'var(--game-accent, #F59E0B)' : 'rgba(255,255,255,0.08)', color: activeTab === 'Playing' ? '#000' : 'var(--muted)', fontWeight: 700 }}>{owned.filter((g) => g.status === 'Playing').length}</span>
        </button>

        <button
          className={`status-tab ${activeTab === 'Completed' ? 'active' : ''}`}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 7,
            padding: '8px 14px',
            borderRadius: 8,
            border: activeTab === 'Completed' ? '1px solid var(--game-accent, #F59E0B)' : '1px solid transparent',
            background: activeTab === 'Completed' ? 'rgba(245,158,11,0.15)' : 'transparent',
            color: activeTab === 'Completed' ? 'var(--game-accent, #F59E0B)' : 'var(--muted)',
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
          }}
          onClick={() => setActiveTab('Completed')}
        >
          ✅ Completed <span className="tab-badge" style={{ fontSize: 11, padding: '2px 7px', borderRadius: 999, background: activeTab === 'Completed' ? 'var(--game-accent, #F59E0B)' : 'rgba(255,255,255,0.08)', color: activeTab === 'Completed' ? '#000' : 'var(--muted)', fontWeight: 700 }}>{owned.filter((g) => g.status === 'Completed').length}</span>
        </button>

        <button
          className={`status-tab ${activeTab === 'Dropped' ? 'active' : ''}`}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 7,
            padding: '8px 14px',
            borderRadius: 8,
            border: activeTab === 'Dropped' ? '1px solid var(--game-accent, #F59E0B)' : '1px solid transparent',
            background: activeTab === 'Dropped' ? 'rgba(245,158,11,0.15)' : 'transparent',
            color: activeTab === 'Dropped' ? 'var(--game-accent, #F59E0B)' : 'var(--muted)',
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
          }}
          onClick={() => setActiveTab('Dropped')}
        >
          ❌ Dropped <span className="tab-badge" style={{ fontSize: 11, padding: '2px 7px', borderRadius: 999, background: activeTab === 'Dropped' ? 'var(--game-accent, #F59E0B)' : 'rgba(255,255,255,0.08)', color: activeTab === 'Dropped' ? '#000' : 'var(--muted)', fontWeight: 700 }}>{owned.filter((g) => g.status === 'Dropped').length}</span>
        </button>
      </div>

      <input
        className="search"
        placeholder={`Search ${activeTab === 'Radar' ? 'unreleased radar' : activeTab} games...`}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{ marginBottom: 16 }}
      />

      {/* TABLE */}
      {activeTab === 'Radar' ? (
        <div className="table-card">
          <table>
            <thead>
              <tr>
                <th>Game Title</th>
                <th>Discovered</th>
                <th>Platform</th>
                <th>Latest Drop / Reveal</th>
                <th>Window</th>
                <th>Notes &amp; Video Impressions</th>
                <th>Target Budget</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredRadar.length ? (
                filteredRadar.map((r) => {
                  const rMeta = r.radar || {
                    discoveredYear: 2026,
                    latestReveal: 'Gameplay Showcase',
                    window: 'TBA',
                    notes: r.notes || '',
                    targetPrice: r.targetPrice || 4999,
                    videoUrl: '',
                  };
                  return (
                    <tr key={r.id}>
                      <td style={{ fontWeight: 700 }}>
                        <span
                          className="clickable-title"
                          onClick={() => navigate(ROUTES.gamesDetail.replace(':id', String(r.id)))}
                        >
                          {r.title}
                        </span>
                      </td>
                      <td className="mono" style={{ color: 'var(--muted)' }}>
                        {rMeta.discoveredYear}
                      </td>
                      <td>
                        <span className="badge neutral">{r.platform}</span>
                      </td>
                      <td>
                        <span className="badge warn">{rMeta.latestReveal}</span>
                      </td>
                      <td className="mono" style={{ fontWeight: 600 }}>{rMeta.window}</td>
                      <td style={{ color: 'var(--muted)', fontSize: 12.5, maxWidth: 280 }}>
                        <div>{rMeta.notes || r.notes || '–'}</div>
                        {rMeta.videoUrl && (
                          <a
                            href={rMeta.videoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: 'var(--accent)', fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 3 }}
                          >
                            🔗 Watch Video Reveal
                          </a>
                        )}
                      </td>
                      <td className="mono" style={{ fontWeight: 700, color: 'var(--game-accent, #F59E0B)' }}>
                        ₹{Number(rMeta.targetPrice || 4999).toLocaleString('en-IN')}
                      </td>
                      <td>
                        <button
                          className="btn-primary"
                          style={{
                            padding: '4px 10px',
                            fontSize: 11.5,
                            background: 'var(--game-accent, #F59E0B)',
                            color: '#121316',
                            fontWeight: 700,
                            borderRadius: 6,
                          }}
                          onClick={() => handleConvert(r)}
                        >
                          🛒 Convert to Purchased
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="empty" style={{ textAlign: 'center', padding: 30, color: 'var(--muted)' }}>
                    No unreleased teaser radar titles match this query.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="table-card">
          <table>
            <thead>
              <tr>
                <th>Game Title</th>
                <th>Platform</th>
                <th>Genre</th>
                <th>Hours Logged</th>
                <th>Value Extraction</th>
                <th>Status</th>
                <th>Quick Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredOwned.length ? (
                filteredOwned.map((g) => {
                  const costPerHour = g.hours > 0 ? Math.round((g.price || 0) / g.hours) : (g.price || 0);
                  const valueBadge =
                    g.hours === 0 ? (
                      <span className="badge danger">⚠️ Unplayed</span>
                    ) : costPerHour <= 100 ? (
                      <span className="badge success">★ High Value (₹{costPerHour}/h)</span>
                    ) : (
                      <span className="badge warn">₹{costPerHour}/h</span>
                    );

                  return (
                    <tr key={g.id}>
                      <td style={{ fontWeight: 700 }}>
                        <span
                          className="clickable-title"
                          onClick={() => navigate(ROUTES.gamesDetail.replace(':id', String(g.id)))}
                        >
                          {g.title}
                        </span>
                      </td>
                      <td>
                        <span className="badge neutral">{g.platform}</span>
                      </td>
                      <td style={{ color: 'var(--muted)' }}>{g.genre || '–'}</td>
                      <td className="mono" style={{ fontWeight: 700 }}>
                        {g.hours} hrs
                      </td>
                      <td>{valueBadge}</td>
                      <td>
                        <StatusBadge status={g.status} />
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <button
                            className="mini-btn"
                            style={{ padding: '3px 8px', fontSize: 11 }}
                            onClick={() => addGamePlayHours(g.id, 2)}
                            title="Add 2 hours of playtime"
                          >
                            +2h
                          </button>
                          <select
                            className="f-select"
                            style={{ padding: '3px 6px', fontSize: 11.5, background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text)' }}
                            value={g.status}
                            onChange={(e) => changeGameStatus(g.id, e.target.value)}
                          >
                            <option value="Backlog">Backlog</option>
                            <option value="Playing">Playing</option>
                            <option value="Completed">Completed</option>
                            <option value="Dropped">Dropped</option>
                          </select>
                          <button
                            className="mini-btn"
                            style={{ padding: '3px 8px', fontSize: 11 }}
                            onClick={() => openModal('editGame', { id: g.id })}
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
                  <td colSpan={7} className="empty" style={{ textAlign: 'center', padding: 30, color: 'var(--muted)' }}>
                    No games in this section.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* NOTES SECTION */}
      <div className="section-label" style={{ marginTop: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontWeight: 700, fontSize: 14 }}>Game Notes &amp; Tips</span>
        <button
          className="btn-ghost"
          style={{ padding: '6px 12px', fontSize: 12 }}
          onClick={() => openModal('addNote', { kind: 'games' })}
        >
          + Add note
        </button>
      </div>

      <div className="table-card" style={{ marginTop: 10 }}>
        {notesGames.length ? (
          notesGames.map((n, idx) => (
            <div className="wl-row" key={idx} style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
              <div>
                <div className="wl-title" style={{ fontWeight: 700 }}>{n.game}</div>
                <div className="wl-meta" style={{ color: 'var(--muted)', fontSize: 12.5, marginTop: 2 }}>{n.note}</div>
              </div>
              <button className="btn-ghost" style={{ fontSize: 12 }} onClick={() => deleteGameNote(idx)}>
                Delete
              </button>
            </div>
          ))
        ) : (
          <div style={{ padding: 18, color: 'var(--muted)', fontSize: 13, textAlign: 'center' }}>
            No game notes saved yet.
          </div>
        )}
      </div>
    </div>
  );
}
