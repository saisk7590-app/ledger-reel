import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  useAppStore,
  isMovieType,
  formatDateShort,
  STATUS_OPTIONS,
  INDUSTRY_OPTIONS,
  LANGUAGE_OPTIONS,
  TrackerItem,
} from '@data/store/useAppStore';
import { PageHead, StatusBadge, ProgressCell, StarRating } from '@components/common/CommonUI';
import { ROUTES } from '@app/router/routes';

export function TitleDetailScreen() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    trackerLib,
    notesTracker,
    deleteSeason,
    franchiseFullNames,
    dateFormat,
    openModal,
    editTitle,
    incrementRewatch,
    markWatched,
  } = useAppStore();

  const titleId = parseInt(id || '0');
  const e = trackerLib.find((x) => String(x.id) === String(id) || x.id === titleId);

  // Per-card inline edit states
  const [editingCard, setEditingCard] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<any>('');
  const [saveToast, setSaveToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setSaveToast(msg);
    setTimeout(() => setSaveToast(null), 3000);
  };

  const startEdit = (cardName: string, initialVal: any) => {
    setEditingCard(cardName);
    setEditValue(initialVal != null ? initialVal : '');
  };

  const cancelEdit = () => {
    setEditingCard(null);
    setEditValue('');
  };

  const saveCardEdit = (fieldName: keyof TrackerItem, value: any) => {
    if (!e) return;
    if (fieldName === 'title') {
      const clean = String(value || '').trim();
      if (!clean) {
        toast.error('Title name cannot be empty.');
        return;
      }
      value = clean;
    }

    if (fieldName === 'addedDate' && value && e.completedDate && value > e.completedDate) {
      toast.error(`Added On (${value}) must be on or before Completed On (${e.completedDate}).`);
      return;
    }
    if (fieldName === 'completedDate' && value && e.addedDate && value < e.addedDate) {
      toast.error(`Completed On (${value}) cannot be earlier than Added On (${e.addedDate}).`);
      return;
    }

    const updates: Partial<TrackerItem> = { [fieldName]: value };

    // Smart status and date linking
    if (fieldName === 'status') {
      if (value === 'Completed' && !e.completedDate) {
        const today = new Date().toISOString().slice(0, 10);
        if (e.addedDate && today < e.addedDate) {
          updates.completedDate = e.addedDate;
        } else {
          updates.completedDate = today;
        }
      } else if (value !== 'Completed' && e.status === 'Completed') {
        updates.completedDate = null;
      }
      if (value === 'Watching' && !e.startedDate) {
        updates.startedDate = new Date().toISOString().slice(0, 10);
      }
    }

    if (fieldName === 'completedDate' && value) {
      updates.status = 'Completed';
    }

    if (fieldName === 'startedDate' && value && e.status === 'Want to Watch') {
      updates.status = 'Watching';
    }

    editTitle(e.id, updates);
    setEditingCard(null);
    showToast(`✓ Updated ${String(fieldName)}`);
  };

  const handleBack = () => {
    if (window.history.state && window.history.state.idx > 0) {
      navigate(-1);
    } else {
      navigate(ROUTES.trackerLibrary);
    }
  };

  if (!e) {
    return (
      <div className="page">
        <button className="back-link" onClick={handleBack}>
          ← Back
        </button>
        <div className="empty">Title not found.</div>
      </div>
    );
  }

  const isMovie = isMovieType(e.type);
  const seasons = e.seasons || [];
  const notes = notesTracker.filter((n) => n.titleId === e.id || String(n.titleId) === String(e.id));

  // Activity events
  const activity: { date: string; text: string }[] = [];
  if (e.addedDate) activity.push({ date: e.addedDate, text: 'Added to library' });
  if (e.startedDate) activity.push({ date: e.startedDate, text: 'Started watching' });
  if (!isMovie && e.seasons) {
    e.seasons.forEach((s) => {
      if (s.from) activity.push({ date: s.from, text: `Started ${s.season}` });
      if (s.to) activity.push({ date: s.to, text: `Completed ${s.season}` });
    });
  }
  if (e.status === 'Completed' && e.completedDate) activity.push({ date: e.completedDate, text: 'Completed' });
  if (e.rating > 0 && e.completedDate) activity.push({ date: e.completedDate, text: 'Rating added' });
  activity.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const completedCount = seasons.filter((s) => s.to).length;
  const ongoingCount = seasons.filter((s) => !s.to).length;

  return (
    <div className="page">
      <button className="back-link" onClick={handleBack}>
        ← Back
      </button>

      {editingCard === 'title' ? (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            marginBottom: 18,
            flexWrap: 'wrap',
          }}
        >
          <input
            type="text"
            value={editValue}
            onChange={(ev) => setEditValue(ev.target.value)}
            style={{
              fontSize: 22,
              fontWeight: 700,
              padding: '6px 12px',
              borderRadius: 8,
              border: '1px solid var(--accent)',
              background: 'var(--card)',
              color: 'var(--text)',
              minWidth: 280,
              flex: 1,
              maxWidth: 520,
            }}
            autoFocus
          />
          <button
            className="btn-primary"
            style={{ padding: '7px 14px', fontSize: 13 }}
            onClick={() => saveCardEdit('title', editValue)}
          >
            ✓ Save Name
          </button>
          <button className="mini-btn" style={{ padding: '7px 12px', fontSize: 13 }} onClick={cancelEdit}>
            ✕ Cancel
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <PageHead
            title={e.title}
            subtitle={`${e.type} · ${e.industry || 'Tollywood'} (${e.language || 'Telugu'}) · ${e.status}`}
          />
          <button
            className="mini-btn"
            style={{ marginTop: 4, padding: '6px 11px', fontSize: 12 }}
            onClick={() => startEdit('title', e.title)}
            title="Fix misspelled title name"
          >
            ✎ Rename Title
          </button>
        </div>
      )}

      {saveToast && (
        <div
          style={{
            background: 'var(--accent-soft)',
            border: '1px solid var(--accent)',
            color: 'var(--accent)',
            padding: '8px 14px',
            borderRadius: 8,
            marginBottom: 14,
            fontSize: 13,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          {saveToast}
        </div>
      )}

      {/* Top Action Bar */}
      <div style={{ marginBottom: 18, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <button className="mini-btn primary" onClick={() => openModal('editTracker', { id: e.id })}>
          ✎ Edit all details
        </button>
        {!isMovie && e.status !== 'Completed' && (
          e.status === 'Paused' ? (
            <button
              className="mini-btn"
              style={{ color: '#10b981', borderColor: 'rgba(16, 185, 129, 0.35)' }}
              onClick={() => {
                saveCardEdit('status', 'Watching');
                showToast('▶️ Resumed watching series');
              }}
            >
              ▶️ Resume watching
            </button>
          ) : (
            <button
              className="mini-btn"
              style={{ color: '#f59e0b', borderColor: 'rgba(245, 158, 11, 0.35)' }}
              onClick={() => {
                saveCardEdit('status', 'Paused');
                showToast('⏸️ Series marked as Paused');
              }}
            >
              ⏸️ Pause series
            </button>
          )
        )}
        {e.status !== 'Completed' && (
          <button
            className="mini-btn"
            onClick={() => {
              markWatched(e.id);
              showToast('✓ Marked title as completed');
            }}
          >
            ✓ Mark completed
          </button>
        )}
        {isMovie && (
          <button
            className="mini-btn"
            onClick={() => {
              incrementRewatch(e.id);
              showToast('✓ Added +1 rewatch');
            }}
          >
            +1 Rewatch ({e.rewatchCount || 0}×)
          </button>
        )}
        {!isMovie && (
          <button className="mini-btn" onClick={() => openModal('addSeason', { titleId: e.id })}>
            + Add season
          </button>
        )}
        <button className="mini-btn" onClick={() => openModal('addNote', { kind: 'tracker', titleId: e.id })}>
          + Add note
        </button>
      </div>

      {/* 8 Enhanced Interactive Detail Cards */}
      <div className="detail-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
        {/* Card 1: Added On */}
        <div className="detail-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <div className="l">Added On</div>
            {editingCard !== 'addedDate' ? (
              <button
                className="mini-btn"
                style={{ fontSize: 11, padding: '2px 7px', height: 'auto' }}
                onClick={() => startEdit('addedDate', e.addedDate || '')}
              >
                {e.addedDate ? '✎ Edit' : '+ Add'}
              </button>
            ) : (
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  className="mini-btn primary"
                  style={{ fontSize: 10, padding: '2px 6px', height: 'auto' }}
                  onClick={() => saveCardEdit('addedDate', editValue)}
                >
                  ✓
                </button>
                <button
                  className="mini-btn"
                  style={{ fontSize: 10, padding: '2px 6px', height: 'auto' }}
                  onClick={cancelEdit}
                >
                  ✕
                </button>
              </div>
            )}
          </div>
          {editingCard === 'addedDate' ? (
            <input
              type="date"
              max={e.completedDate || undefined}
              className="mono"
              style={{ width: '100%', padding: '4px 6px', fontSize: 13, borderRadius: 6, border: '1px solid var(--border)' }}
              value={editValue}
              onChange={(ev) => setEditValue(ev.target.value)}
              autoFocus
            />
          ) : (
            <div className="v" style={{ fontSize: 15 }}>
              {e.addedDate ? formatDateShort(e.addedDate, dateFormat) : '–'}
            </div>
          )}
        </div>

        {/* Card 2: Started On */}
        <div className="detail-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <div className="l">Started On</div>
            {editingCard !== 'startedDate' ? (
              <button
                className="mini-btn"
                style={{ fontSize: 11, padding: '2px 7px', height: 'auto' }}
                onClick={() => startEdit('startedDate', e.startedDate || '')}
              >
                {e.startedDate ? '✎ Edit' : '+ Add'}
              </button>
            ) : (
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  className="mini-btn primary"
                  style={{ fontSize: 10, padding: '2px 6px', height: 'auto' }}
                  onClick={() => saveCardEdit('startedDate', editValue || null)}
                >
                  ✓
                </button>
                <button
                  className="mini-btn"
                  style={{ fontSize: 10, padding: '2px 6px', height: 'auto' }}
                  onClick={cancelEdit}
                >
                  ✕
                </button>
              </div>
            )}
          </div>
          {editingCard === 'startedDate' ? (
            <input
              type="date"
              className="mono"
              style={{ width: '100%', padding: '4px 6px', fontSize: 13, borderRadius: 6, border: '1px solid var(--border)' }}
              value={editValue}
              onChange={(ev) => setEditValue(ev.target.value)}
              autoFocus
            />
          ) : (
            <div className="v" style={{ fontSize: 15 }}>
              {e.startedDate ? formatDateShort(e.startedDate, dateFormat) : '–'}
            </div>
          )}
        </div>

        {/* Card 3: Completed On */}
        <div className="detail-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <div className="l">Completed On</div>
            {editingCard !== 'completedDate' ? (
              <button
                className="mini-btn"
                style={{ fontSize: 11, padding: '2px 7px', height: 'auto' }}
                onClick={() => startEdit('completedDate', e.completedDate || '')}
              >
                {e.completedDate ? '✎ Edit' : '+ Add'}
              </button>
            ) : (
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  className="mini-btn primary"
                  style={{ fontSize: 10, padding: '2px 6px', height: 'auto' }}
                  onClick={() => saveCardEdit('completedDate', editValue || null)}
                >
                  ✓
                </button>
                <button
                  className="mini-btn"
                  style={{ fontSize: 10, padding: '2px 6px', height: 'auto' }}
                  onClick={cancelEdit}
                >
                  ✕
                </button>
              </div>
            )}
          </div>
          {editingCard === 'completedDate' ? (
            <input
              type="date"
              min={e.addedDate || undefined}
              className="mono"
              style={{ width: '100%', padding: '4px 6px', fontSize: 13, borderRadius: 6, border: '1px solid var(--border)' }}
              value={editValue}
              onChange={(ev) => setEditValue(ev.target.value)}
              autoFocus
            />
          ) : (
            <div className="v" style={{ fontSize: 15 }}>
              {e.completedDate ? formatDateShort(e.completedDate, dateFormat) : '–'}
            </div>
          )}
        </div>

        {/* Card 4: Status */}
        <div className="detail-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <div className="l">Status</div>
            {editingCard !== 'status' ? (
              <button
                className="mini-btn"
                style={{ fontSize: 11, padding: '2px 7px', height: 'auto' }}
                onClick={() => startEdit('status', e.status)}
              >
                ✎ Edit
              </button>
            ) : (
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  className="mini-btn primary"
                  style={{ fontSize: 10, padding: '2px 6px', height: 'auto' }}
                  onClick={() => saveCardEdit('status', editValue)}
                >
                  ✓
                </button>
                <button
                  className="mini-btn"
                  style={{ fontSize: 10, padding: '2px 6px', height: 'auto' }}
                  onClick={cancelEdit}
                >
                  ✕
                </button>
              </div>
            )}
          </div>
          {editingCard === 'status' ? (
            <select
              style={{ width: '100%', padding: '4px 6px', fontSize: 13, borderRadius: 6, border: '1px solid var(--border)' }}
              value={editValue}
              onChange={(ev) => setEditValue(ev.target.value)}
              autoFocus
            >
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          ) : (
            <div className="v">
              <StatusBadge status={e.status} />
            </div>
          )}
        </div>

        {/* Card 5: Language */}
        <div className="detail-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <div className="l">Language</div>
            {editingCard !== 'language' ? (
              <button
                className="mini-btn"
                style={{ fontSize: 11, padding: '2px 7px', height: 'auto' }}
                onClick={() => startEdit('language', e.language || 'Telugu')}
              >
                ✎ Edit
              </button>
            ) : (
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  className="mini-btn primary"
                  style={{ fontSize: 10, padding: '2px 6px', height: 'auto' }}
                  onClick={() => saveCardEdit('language', editValue)}
                >
                  ✓
                </button>
                <button
                  className="mini-btn"
                  style={{ fontSize: 10, padding: '2px 6px', height: 'auto' }}
                  onClick={cancelEdit}
                >
                  ✕
                </button>
              </div>
            )}
          </div>
          {editingCard === 'language' ? (
            <select
              style={{ width: '100%', padding: '4px 6px', fontSize: 13, borderRadius: 6, border: '1px solid var(--border)' }}
              value={editValue}
              onChange={(ev) => setEditValue(ev.target.value)}
              autoFocus
            >
              {LANGUAGE_OPTIONS.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          ) : (
            <div className="v" style={{ fontSize: 15, fontWeight: 600 }}>
              <span className="badge neutral" style={{ fontSize: 13, padding: '3px 8px' }}>
                {e.language || 'Telugu'}
              </span>
            </div>
          )}
        </div>

        {/* Card 6: Industry / Cinema */}
        <div className="detail-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <div className="l">Industry / Cinema</div>
            {editingCard !== 'industry' ? (
              <button
                className="mini-btn"
                style={{ fontSize: 11, padding: '2px 7px', height: 'auto' }}
                onClick={() => startEdit('industry', e.industry || 'Tollywood')}
              >
                ✎ Edit
              </button>
            ) : (
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  className="mini-btn primary"
                  style={{ fontSize: 10, padding: '2px 6px', height: 'auto' }}
                  onClick={() => saveCardEdit('industry', editValue)}
                >
                  ✓
                </button>
                <button
                  className="mini-btn"
                  style={{ fontSize: 10, padding: '2px 6px', height: 'auto' }}
                  onClick={cancelEdit}
                >
                  ✕
                </button>
              </div>
            )}
          </div>
          {editingCard === 'industry' ? (
            <select
              style={{ width: '100%', padding: '4px 6px', fontSize: 13, borderRadius: 6, border: '1px solid var(--border)' }}
              value={editValue}
              onChange={(ev) => setEditValue(ev.target.value)}
              autoFocus
            >
              {INDUSTRY_OPTIONS.map((ind) => (
                <option key={ind} value={ind}>
                  {ind}
                </option>
              ))}
            </select>
          ) : (
            <div className="v" style={{ fontSize: 15, fontWeight: 700, color: 'var(--accent)' }}>
              <span
                className="badge primary"
                style={{ fontSize: 13, padding: '3px 8px', background: 'var(--accent-soft)', color: 'var(--accent)' }}
              >
                {e.industry || 'Tollywood'}
              </span>
            </div>
          )}
        </div>

        {/* Card 7: Rating */}
        <div className="detail-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <div className="l">Rating</div>
            {editingCard !== 'rating' ? (
              <button
                className="mini-btn"
                style={{ fontSize: 11, padding: '2px 7px', height: 'auto' }}
                onClick={() => startEdit('rating', e.rating || 0)}
              >
                ✎ Edit
              </button>
            ) : (
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  className="mini-btn primary"
                  style={{ fontSize: 10, padding: '2px 6px', height: 'auto' }}
                  onClick={() => saveCardEdit('rating', parseInt(editValue, 10) || 0)}
                >
                  ✓
                </button>
                <button
                  className="mini-btn"
                  style={{ fontSize: 10, padding: '2px 6px', height: 'auto' }}
                  onClick={cancelEdit}
                >
                  ✕
                </button>
              </div>
            )}
          </div>
          {editingCard === 'rating' ? (
            <select
              style={{ width: '100%', padding: '4px 6px', fontSize: 13, borderRadius: 6, border: '1px solid var(--border)' }}
              value={editValue}
              onChange={(ev) => setEditValue(ev.target.value)}
              autoFocus
            >
              <option value="0">Unrated (0)</option>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                <option key={num} value={num}>
                  {num} / 10 ★
                </option>
              ))}
            </select>
          ) : (
            <div className="v" style={{ fontSize: 15, fontWeight: 700 }}>
              {e.rating > 0 ? `${e.rating} / 10 ★` : 'Not Rated'}
            </div>
          )}
        </div>

        {/* Card 8: Format & Rewatch / Seasons */}
        <div className="detail-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <div className="l">{isMovie ? 'Rewatch Count' : 'Total Seasons'}</div>
            {isMovie && editingCard !== 'rewatchCount' ? (
              <button
                className="mini-btn"
                style={{ fontSize: 11, padding: '2px 7px', height: 'auto' }}
                onClick={() => startEdit('rewatchCount', e.rewatchCount || 0)}
              >
                ✎ Edit
              </button>
            ) : isMovie && editingCard === 'rewatchCount' ? (
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  className="mini-btn primary"
                  style={{ fontSize: 10, padding: '2px 6px', height: 'auto' }}
                  onClick={() => saveCardEdit('rewatchCount', parseInt(editValue, 10) || 0)}
                >
                  ✓
                </button>
                <button
                  className="mini-btn"
                  style={{ fontSize: 10, padding: '2px 6px', height: 'auto' }}
                  onClick={cancelEdit}
                >
                  ✕
                </button>
              </div>
            ) : null}
          </div>
          {isMovie && editingCard === 'rewatchCount' ? (
            <input
              type="number"
              min="0"
              style={{ width: '100%', padding: '4px 6px', fontSize: 13, borderRadius: 6, border: '1px solid var(--border)' }}
              value={editValue}
              onChange={(ev) => setEditValue(ev.target.value)}
              autoFocus
            />
          ) : isMovie ? (
            <div className="v" style={{ fontSize: 15, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>{e.rewatchCount || 0}×</span>
              <button
                className="mini-btn"
                style={{ fontSize: 11, padding: '1px 6px', height: 'auto' }}
                onClick={() => incrementRewatch(e.id)}
              >
                +1
              </button>
            </div>
          ) : (
            <div className="v" style={{ fontSize: 15 }}>
              {seasons.length} {seasons.length === 1 ? 'season' : 'seasons'}
            </div>
          )}
        </div>
      </div>

      {/* Star Rating Visualization */}
      {e.rating > 0 && (
        <div className="chart-card" style={{ marginBottom: 16 }}>
          <div className="l" style={{ fontSize: 11, color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 4 }}>
            Audience Rating Score
          </div>
          <div style={{ fontSize: 20 }}>
            <StarRating rating={e.rating} />
          </div>
        </div>
      )}

      {/* Franchise details */}
      {e.franchise && (
        <div className="chart-card" style={{ marginBottom: 16 }}>
          <div className="l" style={{ fontSize: 11, color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 4 }}>
            Franchise Universe
          </div>
          <div style={{ fontSize: 14, fontWeight: 600 }}>{franchiseFullNames[e.franchise] || e.franchise}</div>
        </div>
      )}

      {e.availability && e.availability !== 'Available' && (
        <div className="chart-card" style={{ marginBottom: 16 }}>
          <div className="l" style={{ fontSize: 11, color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 4 }}>
            Availability
          </div>
          <div style={{ fontSize: 14, fontWeight: 600 }}>{e.availability}</div>
        </div>
      )}

      {/* Series Season Progress & Log */}
      {!isMovie && (
        <>
          <div className="chart-card" style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <h3 style={{ margin: 0 }}>Episode Progress</h3>
              {editingCard !== 'epW' ? (
                <button
                  className="mini-btn"
                  style={{ fontSize: 11, padding: '3px 8px', height: 'auto' }}
                  onClick={() => startEdit('epW', String(e.epW || 0))}
                >
                  ✎ Update Episode ({e.epW || 0}/{e.epT || 0})
                </button>
              ) : (
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <input
                    type="number"
                    min="0"
                    className="mono"
                    style={{ width: 90, padding: '3px 6px', fontSize: 13, borderRadius: 6, border: '1px solid var(--border)' }}
                    value={editValue}
                    onChange={(ev) => setEditValue(ev.target.value)}
                    autoFocus
                  />
                  <button
                    className="mini-btn primary"
                    style={{ fontSize: 11, padding: '3px 8px', height: 'auto' }}
                    onClick={() => saveCardEdit('epW', Math.max(0, parseInt(editValue, 10) || 0))}
                  >
                    ✓ Save
                  </button>
                  <button
                    className="mini-btn"
                    style={{ fontSize: 11, padding: '3px 8px', height: 'auto' }}
                    onClick={cancelEdit}
                  >
                    ✕
                  </button>
                </div>
              )}
            </div>
            <ProgressCell item={e} />
          </div>

          <div className="chart-card" style={{ marginBottom: 16 }}>
            <div className="l" style={{ fontSize: 11, color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 4 }}>
              Logged Seasons / Watch Breaks
            </div>
            <div style={{ fontSize: 14, fontWeight: 600 }}>
              {seasons.length
                ? `${seasons.length} entr${seasons.length !== 1 ? 'ies' : 'y'} · ${completedCount} completed${
                    ongoingCount ? ` · ${ongoingCount} ongoing / paused` : ''
                  }`
                : 'No seasons or break entries logged yet'}
            </div>
          </div>

          <div className="chart-card" style={{ marginBottom: 16 }}>
            <h3>Season &amp; Watch Break Log</h3>
            <p className="sub">Tracks watch dates, paused breaks, stopped episodes, and duration for each season or arc</p>
            <div className="table-card">
              <table>
                <thead>
                  <tr>
                    <th>Season / Arc</th>
                    <th>Status</th>
                    <th>Episodes</th>
                    <th>From</th>
                    <th>To</th>
                    <th>Days</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {seasons.length ? (
                    seasons.map((s, idx) => {
                      const fromDate = s.from ? new Date(s.from) : null;
                      const toDate = s.to ? new Date(s.to) : new Date();
                      const days = fromDate ? Math.max(1, Math.round((toDate.getTime() - fromDate.getTime()) / 86400000)) : null;
                      const entryStatus = s.status || (s.to ? 'Completed' : 'Ongoing');

                      return (
                        <tr key={idx}>
                          <td>
                            <div style={{ fontWeight: 600 }}>{s.season}</div>
                            {s.note && (
                              <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 2 }}>{s.note}</div>
                            )}
                          </td>
                          <td>
                            <StatusBadge status={entryStatus} />
                          </td>
                          <td className="mono">{s.episodes || '–'}</td>
                          <td className="mono">{s.from ? formatDateShort(s.from, dateFormat) : '–'}</td>
                          <td className="mono">{s.to ? formatDateShort(s.to, dateFormat) : entryStatus === 'Paused' ? 'paused' : 'ongoing'}</td>
                          <td>{days != null ? `${days} days` : '–'}</td>
                          <td className="season-actions">
                            <button
                              className="mini-btn"
                              onClick={() => openModal('editSeason', { titleId: e.id, index: idx })}
                            >
                              Edit
                            </button>
                            <button className="mini-btn" onClick={() => deleteSeason(e.id, idx)}>
                              Delete
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={7} className="empty">
                        No seasons or break entries logged yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div style={{ marginTop: 12 }}>
              <button className="btn-ghost" onClick={() => openModal('addSeason', { titleId: e.id })}>
                + Add season / break entry
              </button>
            </div>
          </div>
        </>
      )}

      {/* Notes Section */}
      <div className="chart-card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0 }}>Notes</h3>
          <span
            className="back-link"
            style={{ margin: 0 }}
            onClick={() => openModal('titleNotes', { titleId: e.id })}
          >
            {notes.length} note{notes.length !== 1 ? 's' : ''} →
          </span>
        </div>
        {notes.length ? (
          notes.slice(0, 2).map((n, i) => (
            <div className="wl-row" style={{ padding: '8px 0' }} key={i}>
              <div>
                <div className="wl-title">
                  {n.mood && (
                    <span className="badge neutral" style={{ marginRight: 6 }}>
                      {n.mood}
                    </span>
                  )}
                  <span className="mono" style={{ color: 'var(--muted)', fontSize: 12 }}>
                    {n.date}
                  </span>
                </div>
                <div className="wl-meta">{n.note}</div>
              </div>
            </div>
          ))
        ) : (
          <div className="empty" style={{ padding: '14px 0' }}>
            No notes yet.
          </div>
        )}
      </div>

      {/* Activity Timeline */}
      <div className="chart-card">
        <h3>Activity</h3>
        {activity.length ? (
          activity.map((a, i) => (
            <div className="timeline-item" key={i}>
              <div className="timeline-dot" style={{ background: '#4F46E5' }}></div>
              <div className="t-text">{a.text}</div>
              <div className="t-date">{formatDateShort(a.date, dateFormat)}</div>
            </div>
          ))
        ) : (
          <div className="empty">No activity logged yet.</div>
        )}
      </div>
    </div>
  );
}
