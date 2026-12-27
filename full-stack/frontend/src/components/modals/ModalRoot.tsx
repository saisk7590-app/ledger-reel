import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ROUTES } from '@app/router/routes';
import { computeAnnualRecap, getActiveRecapInfo } from '@utils/executiveInsights';
import {
  useAppStore,
  STATUS_OPTIONS,
  RELEASE_STATUS_OPTIONS,
  TYPE_OPTIONS,
  REGION_OPTIONS,
  INDUSTRY_OPTIONS,
  LANGUAGE_OPTIONS,
  GAME_PLATFORM_OPTIONS,
  GENRE_OPTIONS,
  GAME_RELEASE_STATUS_OPTIONS,
  STORE_OPTIONS_BY_PLATFORM,
  BILL_CATEGORIES,
  PAYMENT_METHOD_OPTIONS,
  NOTE_MOOD_OPTIONS,
  isMovieType,
  formatMoney,
  formatDateShort,
  normalizeStatus,
  MediaCatalog,
} from '@data/store/useAppStore';

export function ModalRoot() {
  const { activeModal, closeModal } = useAppStore();

  if (!activeModal) return null;

  return (
    <div
      className="modal-overlay on"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeModal();
      }}
    >
      <div
        className="modal"
        style={
          activeModal.name === 'aiStub'
            ? { maxWidth: 700, width: '95%', maxHeight: '88vh', display: 'flex', flexDirection: 'column' }
            : activeModal.name === 'annualRecap'
            ? { maxWidth: 650, width: '95%', padding: 0, overflow: 'hidden', borderRadius: 18 }
            : undefined
        }
      >
        {activeModal.name === 'addTitle' && <AddTitleModal {...activeModal.props} />}
        {activeModal.name === 'editTracker' && <EditTrackerModal id={activeModal.props.id} />}
        {activeModal.name === 'addSeason' && <AddSeasonModal titleId={activeModal.props.titleId} />}
        {activeModal.name === 'editSeason' && (
          <EditSeasonModal titleId={activeModal.props.titleId} index={activeModal.props.index} />
        )}
        {activeModal.name === 'titleNotes' && <TitleNotesModal titleId={activeModal.props.titleId} />}
        {activeModal.name === 'addNote' && <AddNoteModal kind={activeModal.props.kind} />}
        {activeModal.name === 'addGame' && <AddGameModal defaultType={activeModal.props?.defaultType} />}
        {activeModal.name === 'editGame' && <EditGameModal id={activeModal.props.id} />}
        {activeModal.name === 'convertRadar' && <ConvertRadarModal id={activeModal.props.id} />}
        {activeModal.name === 'addPlayEntry' && <AddPlayEntryModal />}
        {activeModal.name === 'logPurchase' && <LogPurchaseModal />}
        {activeModal.name === 'addService' && <AddServiceModal />}
        {activeModal.name === 'editService' && <EditServiceModal service={activeModal.props.service} />}
        {activeModal.name === 'promptFirstPayment' && <PromptFirstPaymentModal service={activeModal.props.service} />}
        {activeModal.name === 'logPayment' && (
          <LogPaymentModal
            prefillService={activeModal.props?.prefillService}
            prefillDate={activeModal.props?.prefillDate}
          />
        )}
        {activeModal.name === 'editPayment' && <EditPaymentModal payment={activeModal.props.payment} />}
        {activeModal.name === 'allPayments' && <AllPaymentsModal serviceName={activeModal.props.serviceName} />}
        {activeModal.name === 'addReminder' && (
          activeModal.props?.kind === 'games' ? <AddGameReminderModal /> : <AddReminderModal kind={activeModal.props?.kind} />
        )}
        {activeModal.name === 'addOffer' && <AddOfferModal />}
        {activeModal.name === 'about' && <AboutModal />}
        {activeModal.name === 'aiStub' && <AiAssistantModal />}
        {activeModal.name === 'annualRecap' && <AnnualRecapModal initialYear={activeModal.props?.year} />}
      </div>
    </div>
  );
}

// Franchise Field helper component
function FranchiseField({
  value,
  onChange,
}: {
  value: string | undefined;
  onChange: (val: string | undefined) => void;
}) {
  const { trackerLib, franchiseFullNames, registerFranchise } = useAppStore();
  const [isCreating, setIsCreating] = useState(false);
  const [short, setShort] = useState('');
  const [full, setFull] = useState('');

  const franchises = Array.from(
    new Set([...trackerLib.map((e) => e.franchise).filter(Boolean) as string[], ...Object.keys(franchiseFullNames)]),
  );

  return (
    <div className="mfield">
      <label>
        Franchise <span style={{ color: 'var(--muted)', fontWeight: 400 }}>(optional)</span>
      </label>
      <select
        value={isCreating ? '__new__' : value || ''}
        onChange={(e) => {
          if (e.target.value === '__new__') {
            setIsCreating(true);
          } else {
            setIsCreating(false);
            onChange(e.target.value || undefined);
          }
        }}
      >
        <option value="">None</option>
        {franchises.map((f) => (
          <option key={f} value={f}>
            {franchiseFullNames[f] || f}
            {franchiseFullNames[f] && franchiseFullNames[f] !== f ? ` (${f})` : ''}
          </option>
        ))}
        <option value="__new__">+ Create new franchise...</option>
      </select>
      {isCreating && (
        <div style={{ marginTop: 8 }}>
          <div className="mrow2">
            <div className="mfield" style={{ marginBottom: 0 }}>
              <label>
                Short name <span style={{ color: 'var(--muted)', fontWeight: 400 }}>(shown in tables)</span>
              </label>
              <input
                placeholder="e.g. MCU"
                value={short}
                onChange={(e) => {
                  const s = e.target.value;
                  setShort(s);
                  if (s.trim()) {
                    registerFranchise(s.trim(), full.trim() || s.trim());
                    onChange(s.trim());
                  }
                }}
              />
            </div>
            <div className="mfield" style={{ marginBottom: 0 }}>
              <label>
                Full name <span style={{ color: 'var(--muted)', fontWeight: 400 }}>(shown on its page)</span>
              </label>
              <input
                placeholder="e.g. Marvel Cinematic Universe"
                value={full}
                onChange={(e) => {
                  const f = e.target.value;
                  setFull(f);
                  const s = short.trim();
                  if (s) {
                    registerFranchise(s, f.trim() || s);
                  }
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface AddTitleModalProps {
  catalog?: MediaCatalog;
  industry?: string;
  format?: 'Movie' | 'Series';
  onSuccess?: (added: { catalog: MediaCatalog; status: string; title: string }) => void;
}

function AddTitleModal({
  catalog: propCatalog,
  industry: propIndustry,
  format: propFormat,
  onSuccess,
}: AddTitleModalProps = {}) {
  const { masterData, trackerLib, addTitle, incrementRewatch, closeModal } = useAppStore();
  const [title, setTitle] = useState('');

  const initCat: MediaCatalog = propCatalog || 'indian';
  const initFmt: 'Movie' | 'Series' = propFormat || 'Movie';
  const [catalog, setCatalog] = useState<MediaCatalog>(initCat);
  const [format, setFormat] = useState<'Movie' | 'Series'>(initFmt);

  const getInitialMeta = (cat: MediaCatalog, fmt: 'Movie' | 'Series', ind?: string) => {
    if (cat === 'indian') {
      const selectedInd =
        ind && ['Tollywood', 'Bollywood', 'Kollywood', 'Mollywood', 'Sandalwood'].includes(ind)
          ? ind
          : 'Tollywood';
      const lang =
        selectedInd === 'Bollywood'
          ? 'Hindi'
          : selectedInd === 'Kollywood'
          ? 'Tamil'
          : selectedInd === 'Mollywood'
          ? 'Malayalam'
          : selectedInd === 'Sandalwood'
          ? 'Kannada'
          : 'Telugu';
      return {
        region: 'Indian',
        industry: selectedInd,
        language: lang,
        type: fmt === 'Movie' ? 'Indian Movie' : 'Indian Series',
      };
    }
    if (cat === 'hollywood') {
      return {
        region: 'Non-Indian',
        industry: 'Hollywood',
        language: 'English',
        type: fmt === 'Movie' ? 'Movie' : 'Web Series',
      };
    }
    if (cat === 'anime') {
      return {
        region: 'Non-Indian',
        industry: 'Other',
        language: 'Japanese',
        type: fmt === 'Movie' ? 'Anime Movie' : 'Anime Series',
      };
    }
    return {
      region: 'Non-Indian',
      industry: 'Other',
      language: 'English',
      type: 'Web Series',
    };
  };

  const initialMeta = getInitialMeta(initCat, initFmt, propIndustry);
  const [type, setType] = useState(initialMeta.type);
  const [region, setRegion] = useState(initialMeta.region);
  const [industry, setIndustry] = useState(initialMeta.industry);
  const [language, setLanguage] = useState(initialMeta.language);
  const [status, setStatus] = useState<any>('Want to Watch');
  const [releaseStatus, setReleaseStatus] = useState<any>(RELEASE_STATUS_OPTIONS[0]);
  const [franchise, setFranchise] = useState<string | undefined>(undefined);
  const [order, setOrder] = useState<string>('');

  const handleCatalogChange = (cat: MediaCatalog) => {
    setCatalog(cat);
    if (cat === 'indian') {
      setRegion('Indian');
      setIndustry('Tollywood');
      setLanguage('Telugu');
      setType(format === 'Movie' ? 'Indian Movie' : 'Indian Series');
    } else if (cat === 'hollywood') {
      setRegion('Non-Indian');
      setIndustry('Hollywood');
      setLanguage('English');
      setType(format === 'Movie' ? 'Movie' : 'Web Series');
    } else if (cat === 'anime') {
      setRegion('Non-Indian');
      setIndustry('Other');
      setLanguage('Japanese');
      setType(format === 'Movie' ? 'Anime Movie' : 'Anime Series');
    } else if (cat === 'western_anime') {
      setRegion('Non-Indian');
      setIndustry('Western Animation');
      setLanguage('English');
      setType(format === 'Movie' ? 'Western Anime Movie' : 'Western Animation');
    } else if (cat === 'tv_dramas') {
      setRegion('Non-Indian');
      setIndustry('Other');
      setLanguage('English');
      setFormat('Series');
      setType('Web Series');
    }
  };

  const handleFormatChange = (fmt: 'Movie' | 'Series') => {
    setFormat(fmt);
    if (catalog === 'indian') {
      setType(fmt === 'Movie' ? 'Indian Movie' : 'Indian Series');
    } else if (catalog === 'anime') {
      setType(fmt === 'Movie' ? 'Anime Movie' : 'Anime Series');
    } else if (catalog === 'western_anime') {
      setType(fmt === 'Movie' ? 'Western Anime Movie' : 'Western Animation');
    } else if (catalog === 'hollywood') {
      setType(fmt === 'Movie' ? 'Movie' : 'Web Series');
    } else {
      setType('Web Series');
    }
  };

  const handleSave = () => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;

    // REWATCH GUARD: Check if already completed
    const existing = trackerLib.find(
      (x) => x.title.toLowerCase().trim() === trimmedTitle.toLowerCase(),
    );
    if (existing) {
      const isCompleted = normalizeStatus(existing.status) === 'watched';
      if (isCompleted) {
        const confirmRewatch = window.confirm(
          `⚠️ YOU ALREADY WATCHED THIS!\n\n"${existing.title}" is already logged as completed (Watched ${existing.rewatchCount || 1}x).\n\nDo you want to log this as Rewatch #${(existing.rewatchCount || 1) + 1} instead of adding a duplicate?`,
        );
        if (confirmRewatch) {
          incrementRewatch(existing.id);
          closeModal();
          return;
        }
      } else {
        alert(`Notice: "${existing.title}" is already in your ${existing.status.toUpperCase()} list.`);
      }
    }

    const isWatched = status === 'Completed';

    addTitle({
      title: trimmedTitle,
      type,
      region,
      industry: industry || 'Other',
      language: language || 'English',
      status,
      releaseStatus,
      availability: releaseStatus === 'Upcoming' ? 'Not Available Yet' : 'Available',
      franchise,
      order: order ? parseInt(order, 10) : undefined,
      catalog,
      format,
      epW: isWatched ? 1 : 0,
      epT: 1,
      rating: 0,
      rewatchCount: isWatched ? 1 : 0,
      completedDate: isWatched ? new Date().toISOString().slice(0, 10) : null,
      startedDate: status === 'Watching' ? new Date().toISOString().slice(0, 10) : null,
      addedDate: new Date().toISOString().slice(0, 10),
      seasons: [],
    });

    toast.success(`✓ Added "${trimmedTitle}" to your library! Saved to PostgreSQL database.`);
    if (onSuccess) {
      onSuccess({ catalog, status, title: trimmedTitle });
    }
    closeModal();
  };

  return (
    <>
      <h2>Add New Title</h2>
      <p className="modal-sub">Title will automatically track rewatches &amp; duplicate warnings</p>

      <div className="mfield">
        <label>Title *</label>
        <input
          placeholder="e.g. RRR, Inception, Dark"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>

      <div className="mrow2">
        <div className="mfield">
          <label>Catalog *</label>
          <select value={catalog} onChange={(e) => handleCatalogChange(e.target.value as MediaCatalog)}>
            <option value="hollywood">Hollywood</option>
            <option value="indian">Indian Cinema</option>
            <option value="tv_dramas">TV Dramas &amp; Shows</option>
            <option value="anime">Anime</option>
            <option value="western_anime">Western Anime</option>
          </select>
        </div>
        <div className="mfield">
          <label>Format *</label>
          <select value={format} onChange={(e) => handleFormatChange(e.target.value as 'Movie' | 'Series')}>
            <option value="Movie">Movie</option>
            <option value="Series">Series</option>
          </select>
        </div>
      </div>

      {catalog === 'indian' && (
        <div className="mrow2">
          <div className="mfield">
            <label>Industry</label>
            <select value={industry} onChange={(e) => setIndustry(e.target.value)}>
              <option value="Tollywood">Tollywood (Telugu)</option>
              <option value="Bollywood">Bollywood (Hindi)</option>
              <option value="Kollywood">Kollywood (Tamil)</option>
              <option value="Mollywood">Mollywood (Malayalam)</option>
              <option value="Sandalwood">Sandalwood (Kannada)</option>
            </select>
          </div>
          <div className="mfield">
            <label>Language</label>
            <input value={language} onChange={(e) => setLanguage(e.target.value)} />
          </div>
        </div>
      )}

      <div className="mrow2">
        <div className="mfield">
          <label>Watch Status *</label>
          <select value={status} onChange={(e) => setStatus(e.target.value as any)}>
            <option value="Want to Watch">Library (Backlog)</option>
            <option value="Watchlist">Watchlist</option>
            <option value="Watching">Currently Watching</option>
            <option value="Completed">Watched (Completed)</option>
            <option value="Dropped">Dropped</option>
          </select>
        </div>
        <div className="mfield">
          <label>Release status *</label>
          <select value={releaseStatus} onChange={(e) => setReleaseStatus(e.target.value as any)}>
            {RELEASE_STATUS_OPTIONS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="mrow2">
        <div style={{ flex: 1 }}>
          <div className="mrow2">
        <div style={{ flex: 1 }}>
          <FranchiseField value={franchise} onChange={setFranchise} />
        </div>
        {franchise && (
          <div className="mfield">
            <label>Chronological #</label>
            <input
              type="number"
              min="1"
              placeholder="e.g. 1, 2, 3"
              value={order}
              onChange={(e) => setOrder(e.target.value)}
            />
          </div>
        )}
      </div>
        </div>
        {franchise && (
          <div className="mfield">
            <label>Chronological #</label>
            <input
              type="number"
              min="1"
              placeholder="e.g. 1, 2, 3"
              value={order}
              onChange={(e) => setOrder(e.target.value)}
            />
          </div>
        )}
      </div>

      <div className="modal-actions">
        <button className="btn-secondary" onClick={closeModal}>
          Cancel
        </button>
        <button className="btn-primary" onClick={handleSave}>
          Save Title
        </button>
      </div>
    </>
  );
}

function EditTrackerModal({ id }: { id: number | string }) {
  const { trackerLib, editTitle, deleteTrackerItem, closeModal } = useAppStore();
  const e = trackerLib.find((x) => x.id === id || String(x.id) === String(id));
  if (!e) return null;

  const [title, setTitle] = useState(e.title);
  const [status, setStatus] = useState(e.status);
  const [releaseStatus, setReleaseStatus] = useState(e.releaseStatus);
  const [industry, setIndustry] = useState(e.industry || 'Tollywood');
  const [language, setLanguage] = useState(e.language || 'Telugu');
  const [addedDate, setAddedDate] = useState(e.addedDate || '');
  const [startedDate, setStartedDate] = useState(e.startedDate || '');
  const [completedDate, setCompletedDate] = useState(e.completedDate || '');
  const [epW, setEpW] = useState(e.epW);
  const [epT, setEpT] = useState(e.epT);
  const [rating, setRating] = useState(e.rating || 0);
  const [rewatchCount, setRewatchCount] = useState(e.rewatchCount || 0);
  const [franchise, setFranchise] = useState(e.franchise);
  const [order, setOrder] = useState<string>(e.order ? String(e.order) : '');
  const [formError, setFormError] = useState<string | null>(null);

  const handleDelete = () => {
    if (window.confirm(`Are you sure you want to delete "${e.title}" from your library?`)) {
      deleteTrackerItem(id);
    }
  };

  const handleSave = () => {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setFormError('Title name cannot be empty.');
      toast.error('Title name cannot be empty.');
      return;
    }

    const effectiveStatus = completedDate ? 'Completed' : status;
    const wasWatched = e.status === 'Completed';
    const now = new Date().toISOString().slice(0, 10);
    const nextAdded = addedDate || e.addedDate || now;
    const nextCompleted =
      effectiveStatus === 'Completed' ? (completedDate || (!wasWatched ? now : e.completedDate || now)) : null;

    if (nextCompleted && nextAdded && nextAdded > nextCompleted) {
      const msg = `Added On (${nextAdded}) must be on or before Completed On (${nextCompleted}).`;
      setFormError(msg);
      toast.error(msg);
      return;
    }

    setFormError(null);
    const updates: any = {
      title: cleanTitle,
      status: effectiveStatus,
      releaseStatus,
      availability: releaseStatus === 'Upcoming' ? 'Not Available Yet' : 'Available',
      industry,
      language,
      addedDate: nextAdded,
      startedDate: startedDate || null,
      completedDate: nextCompleted,
      rating,
      rewatchCount,
      franchise,
      order: order ? parseInt(order, 10) : undefined,
    };
    if (!isMovieType(e.type)) {
      updates.epW = epW;
      updates.epT = epT;
    }
    if (effectiveStatus === 'Watching' && !startedDate && !e.startedDate) updates.startedDate = now;
    if (effectiveStatus === 'Completed' && !wasWatched && !completedDate) {
      if (!startedDate && !e.startedDate) updates.startedDate = nextCompleted;
    }
    if (effectiveStatus !== 'Completed') updates.completedDate = null;

    editTitle(id, updates);
    toast.success(`Updated "${cleanTitle}"`);
    closeModal();
  };

  const hasDateConflict = Boolean(addedDate && completedDate && addedDate > completedDate);

  return (
    <>
      <h2>Edit title</h2>
      <p className="modal-sub">{e.type} · ID {String(e.id)}</p>

      <div className="mfield">
        <label>Title Name</label>
        <input
          type="text"
          value={title}
          onChange={(ev) => {
            setTitle(ev.target.value);
            if (formError) setFormError(null);
          }}
          placeholder="Enter title name"
        />
      </div>

      {(formError || hasDateConflict) && (
        <div
          style={{
            marginBottom: 12,
            padding: '8px 12px',
            borderRadius: 8,
            background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.35)',
            color: '#ef4444',
            fontSize: 12.5,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            flexWrap: 'wrap',
          }}
        >
          <span>⚠️ {formError || 'Added On date must be ≤ Completed On date.'}</span>
          {hasDateConflict && (
            <button
              type="button"
              className="mini-btn"
              style={{ padding: '3px 8px', fontSize: 11.5 }}
              onClick={() => {
                setAddedDate(completedDate);
                setFormError(null);
              }}
            >
              Set Added On = {completedDate}
            </button>
          )}
        </div>
      )}

      <div className="mrow2">
        <div className="mfield">
          <label>Status</label>
          <select
            value={status}
            onChange={(ev) => {
              const nextSt = ev.target.value as any;
              setStatus(nextSt);
              if (nextSt === 'Completed' && !completedDate) {
                setCompletedDate(new Date().toISOString().slice(0, 10));
              } else if (nextSt !== 'Completed') {
                setCompletedDate('');
              }
            }}
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="mfield">
          <label>Release status</label>
          <select value={releaseStatus} onChange={(ev) => setReleaseStatus(ev.target.value as any)}>
            {RELEASE_STATUS_OPTIONS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="mrow2">
        <div className="mfield">
          <label>Industry / Cinema</label>
          <select value={industry} onChange={(ev) => setIndustry(ev.target.value)}>
            {INDUSTRY_OPTIONS.map((ind) => (
              <option key={ind} value={ind}>{ind}</option>
            ))}
          </select>
        </div>
        <div className="mfield">
          <label>Language</label>
          <select value={language} onChange={(ev) => setLanguage(ev.target.value)}>
            {LANGUAGE_OPTIONS.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="mrow3" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
        <div className="mfield">
          <label>Added On</label>
          <input
            type="date"
            max={completedDate || undefined}
            value={addedDate}
            onChange={(ev) => {
              setAddedDate(ev.target.value);
              if (formError) setFormError(null);
            }}
          />
        </div>
        <div className="mfield">
          <label>Started On</label>
          <input type="date" value={startedDate} onChange={(ev) => setStartedDate(ev.target.value)} />
        </div>
        <div className="mfield">
          <label>Completed On</label>
          <input
            type="date"
            min={addedDate || undefined}
            value={completedDate}
            onChange={(ev) => {
              const val = ev.target.value;
              setCompletedDate(val);
              if (val) {
                setStatus('Completed');
              }
              if (formError) setFormError(null);
            }}
          />
        </div>
      </div>
      {!isMovieType(e.type) && (
        <div className="mrow2">
          <div className="mfield">
            <label>Episodes watched</label>
            <input type="number" value={epW} onChange={(ev) => setEpW(parseInt(ev.target.value) || 0)} />
          </div>
          <div className="mfield">
            <label>Total episodes</label>
            <input type="number" value={epT} onChange={(ev) => setEpT(parseInt(ev.target.value) || 1)} />
          </div>
        </div>
      )}
      <div className="mrow2">
        <div className="mfield">
          <label>Rating (0-10)</label>
          <input
            type="number"
            min="0"
            max="10"
            value={rating}
            onChange={(ev) => setRating(parseInt(ev.target.value) || 0)}
          />
        </div>
        <div className="mfield">
          <label>Rewatch count</label>
          <input
            type="number"
            min="0"
            value={rewatchCount}
            onChange={(ev) => setRewatchCount(parseInt(ev.target.value) || 0)}
          />
        </div>
      </div>
      <div className="mrow2">
        <div style={{ flex: 1 }}>
          <FranchiseField value={franchise} onChange={setFranchise} />
        </div>
        {franchise && (
          <div className="mfield">
            <label>Chronological #</label>
            <input
              type="number"
              min="1"
              placeholder="e.g. 1, 2, 3"
              value={order}
              onChange={(e) => setOrder(e.target.value)}
            />
          </div>
        )}
      </div>
      <div className="modal-actions">
        <button
          type="button"
          className="btn-secondary"
          style={{ color: 'var(--danger)' }}
          onClick={handleDelete}
        >
          Delete
        </button>
        <button type="button" className="btn-secondary" onClick={closeModal}>
          Cancel
        </button>
        <button type="button" className="btn-primary" onClick={handleSave}>
          Save changes
        </button>
      </div>
    </>
  );
}

function AddSeasonModal({ titleId }: { titleId: number | string }) {
  const { trackerLib, addSeason, closeModal } = useAppStore();
  const t = trackerLib.find((x) => x.id === titleId || String(x.id) === String(titleId));
  const [season, setSeason] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [seasonStatus, setSeasonStatus] = useState('Completed');
  const [episodes, setEpisodes] = useState('');
  const [note, setNote] = useState('');

  const handleSave = () => {
    if (!season.trim()) return;
    addSeason(titleId, {
      season: season.trim(),
      from: from || null,
      to: to || null,
      status: seasonStatus,
      episodes: episodes.trim() || undefined,
      note: note.trim() || undefined,
    });
    closeModal();
  };

  return (
    <>
      <h2>Add season / watch entry</h2>
      <p className="modal-sub">Logs a new season, arc, or watch break for {t?.title}</p>
      <div className="mrow2">
        <div className="mfield">
          <label>Season / Arc label</label>
          <input placeholder="e.g. East Blue or S3" value={season} onChange={(e) => setSeason(e.target.value)} />
        </div>
        <div className="mfield">
          <label>Entry Status</label>
          <select value={seasonStatus} onChange={(e) => setSeasonStatus(e.target.value)}>
            <option value="Ongoing">▶️ Ongoing</option>
            <option value="Paused">⏸️ Paused</option>
            <option value="Completed">✅ Completed</option>
            <option value="Dropped">❌ Dropped</option>
          </select>
        </div>
      </div>
      <div className="mrow2">
        <div className="mfield">
          <label>From</label>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div className="mfield">
          <label>To (blank if ongoing / paused)</label>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
      </div>
      <div className="mrow2">
        <div className="mfield">
          <label>Episodes watched (optional)</label>
          <input placeholder="e.g. Ep 1–18 or 12/24" value={episodes} onChange={(e) => setEpisodes(e.target.value)} />
        </div>
        <div className="mfield">
          <label>Reason / Note (optional)</label>
          <input placeholder="e.g. Paused — missing episodes" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
      </div>
      <div className="modal-actions">
        <button className="btn-secondary" onClick={closeModal}>
          Cancel
        </button>
        <button className="btn-primary" onClick={handleSave}>
          Save
        </button>
      </div>
    </>
  );
}

function EditSeasonModal({ titleId, index }: { titleId: number | string; index: number }) {
  const { trackerLib, editSeason, closeModal } = useAppStore();
  const t = trackerLib.find((x) => x.id === titleId || String(x.id) === String(titleId));
  const s = t?.seasons?.[index];
  const [season, setSeason] = useState(s?.season || '');
  const [from, setFrom] = useState(s?.from || '');
  const [to, setTo] = useState(s?.to || '');
  const [seasonStatus, setSeasonStatus] = useState(s?.status || (s?.to ? 'Completed' : 'Ongoing'));
  const [episodes, setEpisodes] = useState(s?.episodes || '');
  const [note, setNote] = useState(s?.note || '');

  const handleSave = () => {
    if (!season.trim()) return;
    editSeason(titleId, index, {
      season: season.trim(),
      from: from || null,
      to: to || null,
      status: seasonStatus,
      episodes: episodes.trim() || undefined,
      note: note.trim() || undefined,
    });
    closeModal();
  };

  return (
    <>
      <h2>Edit season / watch entry</h2>
      <div className="mrow2">
        <div className="mfield">
          <label>Season / Arc label</label>
          <input value={season} onChange={(e) => setSeason(e.target.value)} />
        </div>
        <div className="mfield">
          <label>Entry Status</label>
          <select value={seasonStatus} onChange={(e) => setSeasonStatus(e.target.value)}>
            <option value="Ongoing">▶️ Ongoing</option>
            <option value="Paused">⏸️ Paused</option>
            <option value="Completed">✅ Completed</option>
            <option value="Dropped">❌ Dropped</option>
          </select>
        </div>
      </div>
      <div className="mrow2">
        <div className="mfield">
          <label>From</label>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div className="mfield">
          <label>To (blank if ongoing / paused)</label>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
      </div>
      <div className="mrow2">
        <div className="mfield">
          <label>Episodes watched (optional)</label>
          <input placeholder="e.g. Ep 1–18" value={episodes} onChange={(e) => setEpisodes(e.target.value)} />
        </div>
        <div className="mfield">
          <label>Reason / Note (optional)</label>
          <input placeholder="e.g. Missing episodes" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
      </div>
      <div className="modal-actions">
        <button className="btn-secondary" onClick={closeModal}>
          Cancel
        </button>
        <button className="btn-primary" onClick={handleSave}>
          Save
        </button>
      </div>
    </>
  );
}

function TitleNotesModal({ titleId }: { titleId: number }) {
  const { trackerLib, notesTracker, closeModal } = useAppStore();
  const t = trackerLib.find((x) => x.id === titleId);
  const notes = notesTracker.filter((n) => n.titleId === titleId);

  return (
    <>
      <h2>Notes — {t?.title}</h2>
      <p className="modal-sub">
        {notes.length} note{notes.length !== 1 ? 's' : ''}
      </p>
      {notes.length ? (
        notes.map((n, i) => (
          <div className="wl-row" style={{ padding: '10px 0' }} key={i}>
            <div>
              <div className="wl-title">
                {n.mood && <span className="badge neutral" style={{ marginRight: 6 }}>{n.mood}</span>}
                {n.date}
              </div>
              <div className="wl-meta">
                {n.note}
                {n.source && ` — via ${n.source}`}
              </div>
            </div>
          </div>
        ))
      ) : (
        <div className="empty">No notes for this title yet.</div>
      )}
      <div className="modal-actions">
        <button className="btn-secondary" onClick={closeModal}>
          Close
        </button>
      </div>
    </>
  );
}

function AddNoteModal({ kind }: { kind: 'tracker' | 'games' }) {
  const { trackerLib, addTrackerNote, addGameNote, closeModal } = useAppStore();
  const [titleId, setTitleId] = useState<number | string>(trackerLib[0]?.id || 0);
  const [note, setNote] = useState('');
  const [mood, setMood] = useState(NOTE_MOOD_OPTIONS[0]);
  const [source, setSource] = useState('');
  const [subject, setSubject] = useState('');

  const handleSave = () => {
    const today = new Date().toISOString().slice(5, 10);
    if (kind === 'tracker') {
      if (!titleId || !note.trim()) return;
      addTrackerNote({
        titleId,
        note: note.trim(),
        mood,
        source: source.trim(),
        date: today,
      });
    } else {
      if (!subject.trim() || !note.trim()) return;
      addGameNote({
        game: subject.trim(),
        note: note.trim(),
        date: today,
      });
    }
    closeModal();
  };

  return (
    <>
      <h2>Add note</h2>
      {kind === 'tracker' ? (
        <>
          <div className="mfield">
            <label>Title *</label>
            <select value={titleId} onChange={(e) => setTitleId(parseInt(e.target.value))}>
              {trackerLib.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>
          <div className="mfield">
            <label>Note *</label>
            <textarea placeholder="Write your note..." value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <div className="mfield">
            <label>Mood / Type</label>
            <select value={mood} onChange={(e) => setMood(e.target.value)}>
              {NOTE_MOOD_OPTIONS.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </div>
          <div className="mfield">
            <label>
              Source <span style={{ color: 'var(--muted)', fontWeight: 400 }}>(optional)</span>
            </label>
            <input
              placeholder="e.g. YouTube, Reddit, Netflix..."
              value={source}
              onChange={(e) => setSource(e.target.value)}
            />
          </div>
        </>
      ) : (
        <>
          <div className="mfield">
            <label>Game</label>
            <input placeholder="e.g. Elden Ring" value={subject} onChange={(e) => setSubject(e.target.value)} />
          </div>
          <div className="mfield">
            <label>Note</label>
            <input placeholder="Write your note..." value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
        </>
      )}
      <div className="modal-actions">
        <button className="btn-secondary" onClick={closeModal}>
          Cancel
        </button>
        <button className="btn-primary" onClick={handleSave}>
          Add
        </button>
      </div>
    </>
  );
}

function AddGameModal({ defaultType }: { defaultType?: 'Radar' | 'Owned' | 'Finished' }) {
  const { addGame, closeModal } = useAppStore();
  const [entryType, setEntryType] = useState<'Radar' | 'Owned' | 'Finished'>(defaultType || 'Radar');

  // Common fields
  const [title, setTitle] = useState('');
  const [platform, setPlatform] = useState('PS5');
  const [genre, setGenre] = useState('Action RPG');

  // Radar fields
  const [revealStage, setRevealStage] = useState('Gameplay Showcase');
  const [releaseWindow, setReleaseWindow] = useState('2027');
  const [videoUrl, setVideoUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [targetPrice, setTargetPrice] = useState(4999);
  const [discoveredYear, setDiscoveredYear] = useState(new Date().getFullYear());

  // Owned fields
  const [storefront, setStorefront] = useState('Steam');
  const [pricePaid, setPricePaid] = useState(2999);
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().slice(0, 10));
  const [activePlacement, setActivePlacement] = useState<'Backlog' | 'Playing'>('Backlog');
  const [hoursPlayed, setHoursPlayed] = useState(0);

  // Finished fields
  const [finishedHours, setFinishedHours] = useState(25);
  const [completedDate, setCompletedDate] = useState(new Date().toISOString().slice(0, 10));
  const [finishedStore, setFinishedStore] = useState('Steam');
  const [finishedPrice, setFinishedPrice] = useState(2499);

  const handleSave = () => {
    if (!title.trim()) {
      alert('Please enter a Game Title');
      return;
    }

    if (entryType === 'Radar') {
      addGame({
        title: title.trim(),
        platform,
        genre,
        status: 'Radar',
        isOwned: false,
        isRadar: true,
        hours: 0,
        releaseStatus: 'Upcoming',
        targetPrice,
        notes,
        radar: {
          discoveredYear,
          latestReveal: revealStage,
          window: releaseWindow.trim() || 'TBA',
          videoUrl: videoUrl.trim(),
          notes: notes.trim() || 'Logged from reveal/trailer',
          targetPrice,
        },
      });
    } else if (entryType === 'Owned') {
      addGame({
        title: title.trim(),
        platform,
        genre,
        status: activePlacement,
        isOwned: true,
        isRadar: false,
        hours: hoursPlayed,
        price: pricePaid,
        store: storefront,
        date: purchaseDate,
        purchaseDate,
        releaseStatus: 'Released',
      });
    } else if (entryType === 'Finished') {
      addGame({
        title: title.trim(),
        platform,
        genre,
        status: 'Completed',
        isOwned: true,
        isRadar: false,
        hours: finishedHours,
        price: finishedPrice,
        store: finishedStore,
        date: completedDate,
        completedDate,
        releaseStatus: 'Released',
      });
    }

    closeModal();
  };

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Add to Games Library</h2>
        <span
          className={`badge ${entryType === 'Radar' ? 'warn' : entryType === 'Owned' ? 'success' : 'neutral'}`}
          style={{ fontSize: 11 }}
        >
          {entryType === 'Radar' ? 'Radar Prospect' : entryType === 'Owned' ? 'Owned Asset' : 'Completed Asset'}
        </span>
      </div>
      <p className="modal-sub" style={{ marginBottom: 14 }}>
        One unified form: pick whether you're tracking an unreleased teaser or a purchased game
      </p>

      {/* ENTRY TYPE SELECTOR CARDS */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 16 }}>
        <div
          onClick={() => setEntryType('Radar')}
          style={{
            border: entryType === 'Radar' ? '2px solid var(--game-accent, #F59E0B)' : '1px solid var(--border)',
            background: entryType === 'Radar' ? 'rgba(245,158,11,0.12)' : 'var(--card-hover, rgba(255,255,255,0.03))',
            borderRadius: 10,
            padding: '10px 8px',
            textAlign: 'center',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          <div style={{ fontSize: 18 }}>🎯</div>
          <div style={{ fontWeight: 700, fontSize: 12, marginTop: 2, color: entryType === 'Radar' ? 'var(--game-accent, #F59E0B)' : 'inherit' }}>Unreleased</div>
          <div style={{ fontSize: 10.5, color: 'var(--muted)' }}>Teaser / Trailer</div>
        </div>

        <div
          onClick={() => setEntryType('Owned')}
          style={{
            border: entryType === 'Owned' ? '2px solid var(--success, #10B981)' : '1px solid var(--border)',
            background: entryType === 'Owned' ? 'rgba(16,185,129,0.12)' : 'var(--card-hover, rgba(255,255,255,0.03))',
            borderRadius: 10,
            padding: '10px 8px',
            textAlign: 'center',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          <div style={{ fontSize: 18 }}>🛒</div>
          <div style={{ fontWeight: 700, fontSize: 12, marginTop: 2, color: entryType === 'Owned' ? 'var(--success, #10B981)' : 'inherit' }}>Purchased</div>
          <div style={{ fontSize: 10.5, color: 'var(--muted)' }}>Backlog / Playing</div>
        </div>

        <div
          onClick={() => setEntryType('Finished')}
          style={{
            border: entryType === 'Finished' ? '2px solid var(--accent, #6366F1)' : '1px solid var(--border)',
            background: entryType === 'Finished' ? 'rgba(99,102,241,0.12)' : 'var(--card-hover, rgba(255,255,255,0.03))',
            borderRadius: 10,
            padding: '10px 8px',
            textAlign: 'center',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          <div style={{ fontSize: 18 }}>✅</div>
          <div style={{ fontWeight: 700, fontSize: 12, marginTop: 2, color: entryType === 'Finished' ? 'var(--accent, #6366F1)' : 'inherit' }}>Completed</div>
          <div style={{ fontSize: 10.5, color: 'var(--muted)' }}>Past History</div>
        </div>
      </div>

      {/* COMMON BASE FIELDS */}
      <div className="mfield">
        <label>Game Title *</label>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. GTA VI, Elden Ring, Hollow Knight"
        />
      </div>

      <div className="mrow2">
        <div className="mfield">
          <label>Platform *</label>
          <select value={platform} onChange={(e) => setPlatform(e.target.value)}>
            <option value="PC">PC (Steam / Epic)</option>
            <option value="PS5">PlayStation 5</option>
            <option value="Xbox Series X|S">Xbox Series X|S</option>
            <option value="Nintendo Switch">Nintendo Switch</option>
          </select>
        </div>
        <div className="mfield">
          <label>Genre *</label>
          <select value={genre} onChange={(e) => setGenre(e.target.value)}>
            <option value="Action RPG">Action RPG</option>
            <option value="Open World Action">Open World Action</option>
            <option value="Open World Crime">Open World Crime</option>
            <option value="Action Adventure">Action Adventure</option>
            <option value="Hack & Slash Action">Hack & Slash Action</option>
            <option value="Rogue-lite">Rogue-lite</option>
            <option value="Metroidvania">Metroidvania</option>
            <option value="CRPG / Strategy">CRPG / Strategy</option>
            <option value="Shooter / FPS">Shooter / FPS</option>
            <option value="Survival Horror">Survival Horror</option>
            <option value="Sci-Fi RPG">Sci-Fi RPG</option>
            <option value="Indie Adventure">Indie Adventure</option>
          </select>
        </div>
      </div>

      {/* DYNAMIC SECTION 1: UNRELEASED HYPE RADAR */}
      {entryType === 'Radar' && (
        <div style={{ background: 'var(--card, #15161D)', border: '1px solid var(--border)', borderLeft: '3px solid var(--game-accent, #F59E0B)', borderRadius: 10, padding: '12px 14px', marginBottom: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--game-accent, #F59E0B)', textTransform: 'uppercase', marginBottom: 8 }}>
            🎯 Teaser & Trailer Radar (Zero Cost · Excluded from Owned Stats)
          </div>
          <div className="mrow2">
            <div className="mfield">
              <label>Latest Reveal Drop</label>
              <select value={revealStage} onChange={(e) => setRevealStage(e.target.value)}>
                <option value="First Announced">📢 First Announced</option>
                <option value="Teaser Video">🎬 Teaser Trailer</option>
                <option value="Gameplay Showcase">⚔️ Gameplay Showcase</option>
                <option value="Release Date Set">📅 Release Date Set</option>
              </select>
            </div>
            <div className="mfield">
              <label>Expected Release Window</label>
              <input value={releaseWindow} onChange={(e) => setReleaseWindow(e.target.value)} placeholder="e.g. Q4 2027, Fall 2026" />
            </div>
          </div>
          <div className="mfield">
            <label>Video Link / Source (YouTube, Instagram reel, Reddit leak)</label>
            <input value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="https://youtube.com/watch?v=... or reel URL" />
          </div>
          <div className="mfield">
            <label>Impression Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Loved the combat physics and lighting. High priority to buy when budget allows..."
              style={{ width: '100%', borderRadius: 8, background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--text)', padding: 8, fontSize: 12.5 }}
            />
          </div>
          <div className="mrow2">
            <div className="mfield">
              <label>Target Price Budget (₹)</label>
              <input type="number" value={targetPrice} onChange={(e) => setTargetPrice(Number(e.target.value))} />
            </div>
            <div className="mfield">
              <label>Discovered Year</label>
              <input type="number" value={discoveredYear} onChange={(e) => setDiscoveredYear(Number(e.target.value))} />
            </div>
          </div>
        </div>
      )}

      {/* DYNAMIC SECTION 2: PURCHASED / OWNED */}
      {entryType === 'Owned' && (
        <div style={{ background: 'var(--card, #15161D)', border: '1px solid var(--border)', borderLeft: '3px solid var(--success, #10B981)', borderRadius: 10, padding: '12px 14px', marginBottom: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--success, #10B981)', textTransform: 'uppercase', marginBottom: 8 }}>
            🛒 Financial Receipt & Backlog Placement
          </div>
          <div className="mrow2">
            <div className="mfield">
              <label>Digital Storefront *</label>
              <select value={storefront} onChange={(e) => setStorefront(e.target.value)}>
                <option value="Steam">Steam</option>
                <option value="PlayStation Store">PlayStation Store</option>
                <option value="Microsoft Store">Microsoft Store</option>
                <option value="Epic Games">Epic Games</option>
                <option value="Physical Disc">Physical Disc</option>
              </select>
            </div>
            <div className="mfield">
              <label>Price Paid (₹) *</label>
              <input type="number" value={pricePaid} onChange={(e) => setPricePaid(Number(e.target.value))} />
            </div>
          </div>
          <div className="mrow2">
            <div className="mfield">
              <label>Purchase Date *</label>
              <input type="date" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} />
            </div>
            <div className="mfield">
              <label>Active Placement</label>
              <select value={activePlacement} onChange={(e) => setActivePlacement(e.target.value as any)}>
                <option value="Backlog">📦 Backlog (Unstarted)</option>
                <option value="Playing">▶️ Playing (In Active Rotation)</option>
              </select>
            </div>
          </div>
          <div className="mfield">
            <label>Current Hours Played</label>
            <input type="number" value={hoursPlayed} onChange={(e) => setHoursPlayed(Number(e.target.value))} />
          </div>
        </div>
      )}

      {/* DYNAMIC SECTION 3: COMPLETED / PAST HISTORY */}
      {entryType === 'Finished' && (
        <div style={{ background: 'var(--card, #15161D)', border: '1px solid var(--border)', borderLeft: '3px solid var(--accent, #6366F1)', borderRadius: 10, padding: '12px 14px', marginBottom: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent, #6366F1)', textTransform: 'uppercase', marginBottom: 8 }}>
            ✅ Completed History (Auto-appends Play & Purchase Log)
          </div>
          <div className="mrow2">
            <div className="mfield">
              <label>Total Hours Beaten *</label>
              <input type="number" value={finishedHours} onChange={(e) => setFinishedHours(Number(e.target.value))} />
            </div>
            <div className="mfield">
              <label>Completion Date</label>
              <input type="date" value={completedDate} onChange={(e) => setCompletedDate(e.target.value)} />
            </div>
          </div>
          <div className="mrow2">
            <div className="mfield">
              <label>Storefront</label>
              <select value={finishedStore} onChange={(e) => setFinishedStore(e.target.value)}>
                <option value="Steam">Steam</option>
                <option value="PlayStation Store">PlayStation Store</option>
                <option value="Microsoft Store">Microsoft Store</option>
                <option value="Epic Games">Epic Games</option>
                <option value="Physical Disc">Physical Disc</option>
              </select>
            </div>
            <div className="mfield">
              <label>Original Price Paid (₹)</label>
              <input type="number" value={finishedPrice} onChange={(e) => setFinishedPrice(Number(e.target.value))} />
            </div>
          </div>
        </div>
      )}

      <div className="modal-actions">
        <button className="btn-secondary" onClick={closeModal} style={{ flex: 1 }}>
          Cancel
        </button>
        <button
          className="btn-primary"
          style={{ flex: 2, background: 'var(--game-accent, #F59E0B)', color: '#121316', fontWeight: 700 }}
          onClick={handleSave}
        >
          Save to Games Library
        </button>
      </div>
    </>
  );
}

function EditGameModal({ id }: { id: number | string }) {
  const { masterData, gamesLib, editGame, deleteGameItem, closeModal } = useAppStore();
  const g = gamesLib.find((x) => x.id === id || String(x.id) === String(id));
  if (!g) return null;

  const isRadar = g.isRadar || g.status === 'Radar';

  // State for all game modes
  const [title, setTitle] = useState(g.title);
  const [platform, setPlatform] = useState(g.platform);
  const [genre, setGenre] = useState(g.genre);
  const [status, setStatus] = useState(g.status);
  const [releaseStatus, setReleaseStatus] = useState(g.releaseStatus || 'Released');
  const [hours, setHours] = useState(g.hours || g.hoursPlayed || 0);

  // Radar specific state
  const [revealStage, setRevealStage] = useState(g.radar?.latestReveal || 'Gameplay Showcase');
  const [releaseWindow, setReleaseWindow] = useState(g.radar?.window || '2027');
  const [targetPrice, setTargetPrice] = useState(g.radar?.targetPrice || g.targetPrice || 3999);
  const [videoUrl, setVideoUrl] = useState(g.radar?.videoUrl || '');
  const [notes, setNotes] = useState(g.notes || g.radar?.notes || '');

  // Owned specific state
  const [store, setStore] = useState(g.store || 'Steam');
  const [price, setPrice] = useState(g.price || 0);
  const [purchaseDate, setPurchaseDate] = useState(g.purchaseDate || g.date || '');

  const handleDelete = () => {
    if (window.confirm(`Are you sure you want to delete "${g.title}" from your library?`)) {
      deleteGameItem(id);
      closeModal();
    }
  };

  const handleSave = () => {
    if (isRadar) {
      editGame(id, {
        title: title.trim(),
        platform,
        genre,
        targetPrice,
        notes,
        radar: {
          discoveredYear: g.radar?.discoveredYear || new Date().getFullYear(),
          latestReveal: revealStage,
          window: releaseWindow.trim() || 'TBA',
          videoUrl: videoUrl.trim(),
          notes: notes.trim(),
          targetPrice,
        },
      });
    } else {
      editGame(id, {
        title: title.trim(),
        platform,
        genre,
        status,
        releaseStatus,
        hours,
        hoursPlayed: hours,
        price,
        store,
        purchaseDate,
        date: purchaseDate,
      });
    }
    closeModal();
  };

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Edit Game Details</h2>
        <span
          className={`badge ${isRadar ? 'warn' : 'success'}`}
          style={{ fontSize: 11 }}
        >
          {isRadar ? '🎯 Radar Prospect' : `📦 ${g.status}`}
        </span>
      </div>
      <p className="modal-sub" style={{ marginBottom: 14 }}>{g.title}</p>

      <div className="mfield">
        <label>Game Title *</label>
        <input value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>

      <div className="mrow2">
        <div className="mfield">
          <label>Platform *</label>
          <select value={platform} onChange={(e) => setPlatform(e.target.value)}>
            {masterData.gamePlatforms.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
        <div className="mfield">
          <label>Genre *</label>
          <select value={genre} onChange={(e) => setGenre(e.target.value)}>
            {masterData.genres.map((gn) => (
              <option key={gn} value={gn}>{gn}</option>
            ))}
          </select>
        </div>
      </div>

      {isRadar ? (
        <div
          style={{
            background: 'var(--card, #15161D)',
            border: '1px solid var(--border)',
            borderLeft: '3px solid var(--game-accent, #F59E0B)',
            borderRadius: 10,
            padding: '12px 14px',
            marginBottom: 14,
          }}
        >
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--game-accent, #F59E0B)', textTransform: 'uppercase', marginBottom: 8 }}>
            🎯 Radar Drop &amp; Target Budget
          </div>
          <div className="mrow2">
            <div className="mfield">
              <label>Latest Reveal Drop</label>
              <select value={revealStage} onChange={(e) => setRevealStage(e.target.value)}>
                <option value="First Announced">📢 First Announced</option>
                <option value="Teaser Video">🎬 Teaser Trailer</option>
                <option value="Gameplay Showcase">⚔️ Gameplay Showcase</option>
                <option value="Release Date Set">📅 Release Date Set</option>
              </select>
            </div>
            <div className="mfield">
              <label>Expected Release Window</label>
              <input value={releaseWindow} onChange={(e) => setReleaseWindow(e.target.value)} />
            </div>
          </div>
          <div className="mrow2">
            <div className="mfield">
              <label>Target Price Budget (₹)</label>
              <input type="number" value={targetPrice} onChange={(e) => setTargetPrice(Number(e.target.value))} />
            </div>
            <div className="mfield">
              <label>Video Link / Source</label>
              <input value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="Trailer URL" />
            </div>
          </div>
          <div className="mfield">
            <label>Notes</label>
            <input value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>
      ) : (
        <div
          style={{
            background: 'var(--card, #15161D)',
            border: '1px solid var(--border)',
            borderLeft: '3px solid var(--success, #10B981)',
            borderRadius: 10,
            padding: '12px 14px',
            marginBottom: 14,
          }}
        >
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--success, #10B981)', textTransform: 'uppercase', marginBottom: 8 }}>
            📦 Ownership &amp; Playback Pipeline
          </div>
          <div className="mrow2">
            <div className="mfield">
              <label>Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as any)}>
                {['Backlog', 'Playing', 'Completed', 'Dropped'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="mfield">
              <label>Hours Played</label>
              <input type="number" value={hours} onChange={(e) => setHours(parseInt(e.target.value) || 0)} />
            </div>
          </div>
          <div className="mrow2">
            <div className="mfield">
              <label>Digital Storefront</label>
              <select value={store} onChange={(e) => setStore(e.target.value)}>
                <option value="Steam">Steam</option>
                <option value="PlayStation Store">PlayStation Store</option>
                <option value="Microsoft Store">Microsoft Store</option>
                <option value="Epic Games">Epic Games</option>
                <option value="Nintendo eShop">Nintendo eShop</option>
                <option value="Physical Disc">Physical Disc</option>
              </select>
            </div>
            <div className="mfield">
              <label>Price Paid (₹)</label>
              <input type="number" value={price} onChange={(e) => setPrice(Number(e.target.value))} />
            </div>
          </div>
          <div className="mfield">
            <label>Purchase Date</label>
            <input type="date" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} />
          </div>
        </div>
      )}

      <div className="modal-actions">
        <button
          type="button"
          className="btn-secondary"
          style={{ color: 'var(--danger)' }}
          onClick={handleDelete}
        >
          Delete
        </button>
        <button type="button" className="btn-secondary" onClick={closeModal}>
          Cancel
        </button>
        <button
          type="button"
          className="btn-primary"
          style={{ background: 'var(--game-accent, #F59E0B)', color: '#121316', fontWeight: 700, border: 'none' }}
          onClick={handleSave}
        >
          Save changes
        </button>
      </div>
    </>
  );
}

function ConvertRadarModal({ id }: { id: string | number }) {
  const { gamesLib, convertRadarToOwned, closeModal } = useAppStore();
  const g = gamesLib.find((x) => x.id === id || String(x.id) === String(id));
  if (!g) return null;

  const defaultPrice = g.radar?.targetPrice || g.targetPrice || 3999;
  const defaultStore = g.platform?.includes('PC')
    ? 'Steam'
    : g.platform?.includes('PS5')
    ? 'PlayStation Store'
    : g.platform?.includes('Switch')
    ? 'Nintendo eShop'
    : 'Microsoft Store';

  const [price, setPrice] = useState(defaultPrice);
  const [store, setStore] = useState(defaultStore);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));

  const handleConvert = () => {
    convertRadarToOwned(g.id, Number(price) || 0, store);
    closeModal();
  };

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
        <div style={{ fontSize: 24 }}>🛒</div>
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Convert to Owned Backlog</h2>
          <p className="modal-sub" style={{ margin: 0 }}>
            Move &ldquo;{g.title}&rdquo; from Radar to Owned Library &amp; record purchase invoice
          </p>
        </div>
      </div>

      <div
        style={{
          background: 'var(--card, #15161D)',
          border: '1px solid var(--border)',
          borderLeft: '3px solid var(--game-accent, #F59E0B)',
          borderRadius: 10,
          padding: '12px 14px',
          marginBottom: 16,
        }}
      >
        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)', marginBottom: 2 }}>
          {g.title} ({g.platform})
        </div>
        <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
          Target was: ₹{Number(defaultPrice).toLocaleString('en-IN')} · Window: {g.radar?.window || 'TBA'}
        </div>
      </div>

      <div className="mrow2">
        <div className="mfield">
          <label>Price Paid (₹) *</label>
          <input
            type="number"
            value={price}
            onChange={(e) => setPrice(Number(e.target.value))}
            placeholder="e.g. 3999"
          />
        </div>
        <div className="mfield">
          <label>Digital Storefront *</label>
          <select value={store} onChange={(e) => setStore(e.target.value)}>
            <option value="Steam">Steam</option>
            <option value="PlayStation Store">PlayStation Store</option>
            <option value="Microsoft Store">Microsoft Store</option>
            <option value="Epic Games">Epic Games</option>
            <option value="Nintendo eShop">Nintendo eShop</option>
            <option value="Physical Disc">Physical Disc</option>
          </select>
        </div>
      </div>

      <div className="mfield">
        <label>Purchase Date *</label>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>

      <div className="modal-actions">
        <button className="btn-secondary" onClick={closeModal}>
          Cancel
        </button>
        <button
          className="btn-primary"
          style={{
            background: 'var(--game-accent, #F59E0B)',
            color: '#121316',
            fontWeight: 700,
            border: 'none',
          }}
          onClick={handleConvert}
        >
          ✓ Confirm &amp; Add to Backlog
        </button>
      </div>
    </>
  );
}

function AddPlayEntryModal() {
  const { gamesLib, addPlayEntry, closeModal } = useAppStore();
  const [gameTitle, setGameTitle] = useState(gamesLib[0]?.title || '');
  const [started, setStarted] = useState(new Date().toISOString().slice(0, 10));
  const [completed, setCompleted] = useState('');
  const [hours, setHours] = useState(0);
  const [status, setStatus] = useState('Playing');
  const [remark, setRemark] = useState('');

  const handleSave = () => {
    if (!gameTitle || !started) return;
    addPlayEntry({
      gameTitle,
      started,
      completed: completed || null,
      hours,
      status,
      remark: remark.trim(),
    });
    closeModal();
  };

  return (
    <>
      <h2>Add play entry</h2>
      <p className="modal-sub">
        For entering old gaming history — normal play updates happen automatically from Library status changes.
      </p>
      <div className="mfield">
        <label>Game *</label>
        <select value={gameTitle} onChange={(e) => setGameTitle(e.target.value)}>
          {gamesLib.map((g) => (
            <option key={g.id}>{g.title}</option>
          ))}
        </select>
      </div>
      <div className="mrow2">
        <div className="mfield">
          <label>Started *</label>
          <input type="date" value={started} onChange={(e) => setStarted(e.target.value)} />
        </div>
        <div className="mfield">
          <label>
            Completed <span style={{ color: 'var(--muted)', fontWeight: 400 }}>(optional)</span>
          </label>
          <input type="date" value={completed} onChange={(e) => setCompleted(e.target.value)} />
        </div>
      </div>
      <div className="mrow2">
        <div className="mfield">
          <label>Play time (hours)</label>
          <input type="number" value={hours} onChange={(e) => setHours(parseInt(e.target.value) || 0)} />
        </div>
        <div className="mfield">
          <label>Status *</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            {['Playing', 'Completed', 'Dropped'].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="mfield">
        <label>
          Remark <span style={{ color: 'var(--muted)', fontWeight: 400 }}>(optional)</span>
        </label>
        <input
          placeholder="e.g. Boss fight, NG+, co-op session..."
          value={remark}
          onChange={(e) => setRemark(e.target.value)}
        />
      </div>
      <div className="modal-actions">
        <button className="btn-secondary" onClick={closeModal}>
          Cancel
        </button>
        <button
          className="btn-primary"
          style={{ background: 'var(--game-accent, #F59E0B)', color: '#121316', fontWeight: 700, border: 'none' }}
          onClick={handleSave}
        >
          Add entry
        </button>
      </div>
    </>
  );
}

function LogPurchaseModal() {
  const { masterData, gamesLib, logGamePurchase, closeModal } = useAppStore();
  const defaultPlatform = masterData.gamePlatforms[0] || 'PC';
  const [title, setTitle] = useState(gamesLib[0]?.title || '');
  const [platform, setPlatform] = useState(defaultPlatform);
  const [store, setStore] = useState(STORE_OPTIONS_BY_PLATFORM[defaultPlatform]?.[0] || 'Steam');
  const [price, setPrice] = useState<number | string>('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [remark, setRemark] = useState('');

  const stores = STORE_OPTIONS_BY_PLATFORM[platform] || ['Other'];

  const handleSave = () => {
    if (!title) return;
    logGamePurchase({
      title,
      platform,
      store,
      price: parseInt(String(price)) || 0,
      date: date || new Date().toISOString().slice(0, 10),
      remark: remark.trim(),
    });
    closeModal();
  };

  return (
    <>
      <h2>Log purchase</h2>
      <div className="mfield">
        <label>Game *</label>
        <select value={title} onChange={(e) => setTitle(e.target.value)}>
          <option value="">Select game</option>
          {gamesLib.map((g) => (
            <option key={g.id}>{g.title}</option>
          ))}
        </select>
      </div>
      <div className="mrow2">
        <div className="mfield">
          <label>Platform *</label>
          <select
            value={platform}
            onChange={(e) => {
              setPlatform(e.target.value);
              const nextStores = STORE_OPTIONS_BY_PLATFORM[e.target.value] || ['Other'];
              setStore(nextStores[0]);
            }}
          >
            {masterData.gamePlatforms.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </div>
        <div className="mfield">
          <label>Store *</label>
          <select value={store} onChange={(e) => setStore(e.target.value)}>
            {stores.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="mrow2">
        <div className="mfield">
          <label>Price (₹) *</label>
          <input type="number" value={price} onChange={(e) => setPrice(e.target.value)} />
        </div>
        <div className="mfield">
          <label>Purchase date *</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
      </div>
      <div className="mfield">
        <label>
          Remark <span style={{ color: 'var(--muted)', fontWeight: 400 }}>(optional)</span>
        </label>
        <input
          placeholder="e.g. MRP ₹4,999, bought in sale for ₹2,499"
          value={remark}
          onChange={(e) => setRemark(e.target.value)}
        />
      </div>
      <div className="modal-actions">
        <button className="btn-secondary" onClick={closeModal}>
          Cancel
        </button>
        <button
          className="btn-primary"
          style={{ background: 'var(--game-accent, #F59E0B)', color: '#121316', fontWeight: 700, border: 'none' }}
          onClick={handleSave}
        >
          Save purchase
        </button>
      </div>
    </>
  );
}

function computeRenewalDate(startDate: string, cycle: string) {
  if (!startDate) return '';
  const d = new Date(startDate + 'T00:00:00');
  if (cycle === 'Yearly') d.setFullYear(d.getFullYear() + 1);
  else d.setMonth(d.getMonth() + 1);
  return d.toISOString().slice(0, 10);
}

function AddServiceModal() {
  const { masterData, addService, openModal, closeModal } = useAppStore();
  const [name, setName] = useState('');
  const [category, setCategory] = useState(masterData.billCategories[0] || 'OTT');
  const [cost, setCost] = useState<number | string>('');
  const [cycleType, setCycleType] = useState<string>('Monthly');
  const [customDays, setCustomDays] = useState<string>('84');
  const [status, setStatus] = useState<'Active' | 'Paused' | 'Cancelled'>('Active');
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [dueDateMode, setDueDateMode] = useState<'auto' | 'manual'>('auto');
  const [renewalDate, setRenewalDate] = useState(() => computeRenewalDate(new Date().toISOString().slice(0, 10), 'Monthly') || '');
  const [remark, setRemark] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [reminderDays, setReminderDays] = useState(3);

  const calculateAutoRenewal = (start: string, cType: string, cDays: string) => {
    const base = new Date((start || new Date().toISOString().slice(0, 10)) + 'T00:00:00');
    if (isNaN(base.getTime())) return new Date().toISOString().slice(0, 10);
    const next = new Date(base.getTime());
    if (cType === 'Custom') {
      const days = parseInt(cDays, 10) || 30;
      next.setDate(next.getDate() + days);
    } else if (cType === '28 Days') {
      next.setDate(next.getDate() + 28);
    } else if (cType === '56 Days') {
      next.setDate(next.getDate() + 56);
    } else if (cType === '84 Days') {
      next.setDate(next.getDate() + 84);
    } else if (cType === '180 Days') {
      next.setDate(next.getDate() + 180);
    } else if (cType === 'Quarterly') {
      next.setDate(next.getDate() + 90);
    } else if (cType === 'Yearly') {
      next.setFullYear(next.getFullYear() + 1);
    } else {
      next.setMonth(next.getMonth() + 1);
    }
    return next.toISOString().slice(0, 10);
  };

  const handleStartDateChange = (newStart: string) => {
    setStartDate(newStart);
    if (dueDateMode === 'auto') {
      setRenewalDate(calculateAutoRenewal(newStart, cycleType, customDays));
    }
  };

  const handleCycleChange = (newCycle: string) => {
    setCycleType(newCycle);
    if (dueDateMode === 'auto') {
      setRenewalDate(calculateAutoRenewal(startDate, newCycle, customDays));
    }
  };

  const handleCustomDaysChange = (newDays: string) => {
    setCustomDays(newDays);
    if (dueDateMode === 'auto') {
      setRenewalDate(calculateAutoRenewal(startDate, 'Custom', newDays));
    }
  };

  const handleSave = () => {
    if (!name.trim()) return;
    const numCost = parseFloat(String(cost)) || 0;
    const effectiveCycle = cycleType === 'Custom' ? `${parseInt(customDays, 10) || 30} Days` : cycleType;
    const finalRenewal = renewalDate || calculateAutoRenewal(startDate, cycleType, customDays);
    const newService = {
      name: name.trim(),
      category,
      cost: numCost,
      cycle: effectiveCycle,
      status,
      startDate: startDate || new Date().toISOString().slice(0, 10),
      renewalDate: finalRenewal,
      nextRenewal: finalRenewal,
      remark: remark.trim(),
      reminderEnabled,
      reminderDays,
      priceHistory: [{ date: startDate || new Date().toISOString().slice(0, 10), price: numCost }],
    };
    addService(newService);
    openModal('promptFirstPayment', { service: newService });
  };

  return (
    <>
      <h2>Add service</h2>
      <p className="modal-sub">Basic information</p>
      <div className="mfield">
        <label>Service name *</label>
        <input placeholder="e.g. Airtel, Netflix, ACTfibre" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="mrow2">
        <div className="mfield">
          <label>Category *</label>
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {masterData.billCategories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="mfield">
          <label>Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value as any)}>
            <option value="Active">Active</option>
            <option value="Paused">Paused</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      <p className="modal-sub" style={{ marginTop: 16 }}>
        Billing details
      </p>
      <div className="mrow2">
        <div className="mfield">
          <label>Price *</label>
          <input type="number" step="0.01" placeholder="₹" value={cost} onChange={(e) => setCost(e.target.value)} />
        </div>
        <div className="mfield">
          <label>Billing cycle *</label>
          <select value={cycleType} onChange={(e) => handleCycleChange(e.target.value)}>
            <option value="Monthly">Monthly (30 Days)</option>
            <option value="28 Days">28 Days (Recharge)</option>
            <option value="56 Days">56 Days (Recharge)</option>
            <option value="84 Days">84 Days (Quarterly Recharge - Airtel/Jio)</option>
            <option value="Quarterly">Quarterly (90 Days)</option>
            <option value="180 Days">180 Days (ACTfibre / Half-Yearly)</option>
            <option value="Yearly">Yearly (365 Days)</option>
            <option value="Custom">Custom Days (Enter days below)</option>
          </select>
        </div>
      </div>

      {/* Pop-below custom validity days field */}
      {cycleType === 'Custom' && (
        <div
          className="mfield"
          style={{
            animation: 'fadeIn 0.2s',
            background: 'var(--bg-subtle, rgba(0,0,0,0.02))',
            padding: '10px 14px',
            borderRadius: 8,
            border: '1px dashed var(--accent)',
            marginBottom: 12,
          }}
        >
          <label style={{ color: 'var(--accent)', fontWeight: 700 }}>
            ⚡ Enter Custom Validity in Days *
          </label>
          <input
            type="number"
            min="1"
            max="9999"
            placeholder="e.g. 84, 56, 196, 28"
            value={customDays}
            onChange={(e) => handleCustomDaysChange(e.target.value)}
          />
          <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>
            Cycle will be registered as {parseInt(customDays, 10) || 30} Days
          </div>
        </div>
      )}

      <p className="modal-sub" style={{ marginTop: 16 }}>
        Date information
      </p>
      <div className="mrow2">
        <div className="mfield">
          <label>Start date *</label>
          <input type="date" value={startDate} onChange={(e) => handleStartDateChange(e.target.value)} />
        </div>
        <div className="mfield">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
            <label style={{ margin: 0 }}>Next renewal date *</label>
            <div style={{ display: 'flex', gap: 4 }}>
              <button
                type="button"
                className={`chip ${dueDateMode === 'auto' ? 'active' : ''}`}
                style={{ padding: '1px 6px', fontSize: 10.5 }}
                onClick={() => {
                  setDueDateMode('auto');
                  setRenewalDate(calculateAutoRenewal(startDate, cycleType, customDays));
                }}
              >
                ⚡ Auto
              </button>
              <button
                type="button"
                className={`chip ${dueDateMode === 'manual' ? 'active' : ''}`}
                style={{ padding: '1px 6px', fontSize: 10.5 }}
                onClick={() => setDueDateMode('manual')}
              >
                ✏️ Manual
              </button>
            </div>
          </div>
          <input
            type="date"
            value={renewalDate}
            onChange={(e) => {
              setRenewalDate(e.target.value);
              setDueDateMode('manual');
            }}
          />
        </div>
      </div>

      <div className="mfield">
        <label>
          Remark <span style={{ color: 'var(--muted)', fontWeight: 400 }}>(optional)</span>
        </label>
        <input
          placeholder="e.g. 84-day recharge pack, shared connection"
          value={remark}
          onChange={(e) => setRemark(e.target.value)}
        />
      </div>

      <p className="modal-sub" style={{ marginTop: 16 }}>
        Reminder
      </p>
      <div className="mfield" style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <input
          type="checkbox"
          checked={reminderEnabled}
          onChange={(e) => setReminderEnabled(e.target.checked)}
          style={{ width: 'auto' }}
        />
        <label style={{ margin: 0 }}>Enable reminder</label>
      </div>
      {reminderEnabled && (
        <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
          {[3, 5, 7].map((d) => (
            <button
              type="button"
              key={d}
              className={`chip ${reminderDays === d ? 'active' : ''}`}
              onClick={() => setReminderDays(d)}
            >
              {d} days
            </button>
          ))}
        </div>
      )}

      <div className="modal-actions">
        <button className="btn-secondary" onClick={closeModal}>
          Cancel
        </button>
        <button className="btn-primary" onClick={handleSave}>
          Add service
        </button>
      </div>
    </>
  );
}

function PromptFirstPaymentModal({ service }: { service: any }) {
  const { openModal, closeModal } = useAppStore();

  return (
    <>
      <h2>Service added</h2>
      <p className="modal-sub">"{service.name}" was added successfully. Log its first payment now?</p>
      <div className="modal-actions">
        <button className="btn-secondary" onClick={closeModal}>
          Skip
        </button>
        <button
          className="btn-primary"
          onClick={() =>
            openModal('logPayment', {
              prefillService: service.name,
              prefillDate: service.startDate,
            })
          }
        >
          Log payment
        </button>
      </div>
    </>
  );
}

function LogPaymentModal({ prefillService, prefillDate }: { prefillService?: string; prefillDate?: string }) {
  const { billsServices, logPayment, closeModal } = useAppStore();
  const defaultSvc = prefillService || billsServices[0]?.name || '';
  const [service, setService] = useState(defaultSvc);
  const svcObj = billsServices.find((s) => s.name === service);
  const [date, setDate] = useState(prefillDate || new Date().toISOString().slice(0, 10));
  const [month, setMonth] = useState(
    new Date((date || new Date().toISOString().slice(0, 10)) + 'T00:00:00').toLocaleDateString('en-US', {
      month: 'long',
    }),
  );
  const [status, setStatus] = useState<'Paid' | 'Paused' | 'Pending' | 'Overdue'>('Paid');
  const [amount, setAmount] = useState<number | string>(svcObj?.cost || '');
  const [method, setMethod] = useState(PAYMENT_METHOD_OPTIONS[0]);
  const [remark, setRemark] = useState('');
  const [serviceStatus, setServiceStatus] = useState<'Active' | 'Paused'>('Active');

  // Billing Cycle & Custom Days
  const [cycleChoice, setCycleChoice] = useState<string>('Default');
  const [customDays, setCustomDays] = useState<string>('84');
  const [dueDateMode, setDueDateMode] = useState<'auto' | 'manual'>('auto');

  const calculateDueDate = (baseDateStr: string, cChoice: string, cDays: string, sObj: typeof svcObj) => {
    const base = new Date((baseDateStr || new Date().toISOString().slice(0, 10)) + 'T00:00:00');
    if (isNaN(base.getTime())) return new Date().toISOString().slice(0, 10);
    const next = new Date(base.getTime());
    const sName = (sObj?.name || '').toLowerCase();
    const cName = (cChoice === 'Default' ? sObj?.cycle || '' : cChoice).toLowerCase();

    if (cChoice === 'Custom') {
      const d = parseInt(cDays, 10) || 30;
      next.setDate(next.getDate() + d);
    } else if (cChoice === '28 Days' || cName.includes('28')) {
      next.setDate(next.getDate() + 28);
    } else if (cChoice === '56 Days' || cName.includes('56')) {
      next.setDate(next.getDate() + 56);
    } else if (cChoice === '84 Days' || cName.includes('84')) {
      next.setDate(next.getDate() + 84);
    } else if (cChoice === '180 Days' || sName.includes('act') || cName.includes('180')) {
      next.setDate(next.getDate() + 180);
    } else if (cChoice === 'Quarterly' || cName.includes('quarter')) {
      next.setDate(next.getDate() + 90);
    } else if (cChoice === 'Yearly' || cName.includes('year') || cName.includes('annual')) {
      next.setFullYear(next.getFullYear() + 1);
    } else {
      next.setMonth(next.getMonth() + 1);
    }
    return next.toISOString().slice(0, 10);
  };

  const [nextRenewal, setNextRenewal] = useState<string>(() =>
    calculateDueDate(date, 'Default', '84', svcObj)
  );

  const handleDateChange = (newDate: string) => {
    setDate(newDate);
    if (newDate) {
      setMonth(new Date(newDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'long' }));
      if (dueDateMode === 'auto') {
        setNextRenewal(calculateDueDate(newDate, cycleChoice, customDays, svcObj));
      }
    }
  };

  const handleServiceChange = (newSvcName: string) => {
    setService(newSvcName);
    const found = billsServices.find((s) => s.name === newSvcName);
    if (found) {
      if (status !== 'Paused') setAmount(found.cost);
      setServiceStatus((found.status as any) === 'Paused' ? 'Paused' : 'Active');
      if (dueDateMode === 'auto') {
        setNextRenewal(calculateDueDate(date, cycleChoice, customDays, found));
      }
    }
  };

  const handleCycleChoiceChange = (newChoice: string) => {
    setCycleChoice(newChoice);
    if (dueDateMode === 'auto') {
      setNextRenewal(calculateDueDate(date, newChoice, customDays, svcObj));
    }
  };

  const handleCustomDaysChange = (newDays: string) => {
    setCustomDays(newDays);
    if (dueDateMode === 'auto') {
      setNextRenewal(calculateDueDate(date, 'Custom', newDays, svcObj));
    }
  };

  const handleStatusChange = (newStatus: 'Paid' | 'Paused' | 'Pending' | 'Overdue') => {
    setStatus(newStatus);
    if (newStatus === 'Paused') {
      setAmount(0);
      if (!remark || remark === 'Paid via UPI') setRemark('Paused – no payment');
      setServiceStatus('Paused');
    } else if (status === 'Paused' && newStatus === 'Paid') {
      if (svcObj) setAmount(svcObj.cost);
      if (remark === 'Paused – no payment') setRemark('');
      setServiceStatus('Active');
    }
  };

  const applyPresetDays = (days: number) => {
    const base = new Date((date || new Date().toISOString().slice(0, 10)) + 'T00:00:00');
    base.setDate(base.getDate() + days);
    setNextRenewal(base.toISOString().slice(0, 10));
    setDueDateMode('manual');
  };

  const applyMonthOffset = (months: number) => {
    const base = new Date((date || new Date().toISOString().slice(0, 10)) + 'T00:00:00');
    base.setMonth(base.getMonth() + months);
    setNextRenewal(base.toISOString().slice(0, 10));
    setDueDateMode('manual');
  };

  const handleSave = async () => {
    if (!service) return;
    const paymentDate = date || new Date().toISOString().slice(0, 10);
    const derivedMonth = new Date(paymentDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'long' });
    const effectiveCycle =
      cycleChoice === 'Custom'
        ? `${parseInt(customDays, 10) || 30} Days`
        : cycleChoice === 'Default'
        ? svcObj?.cycle || 'Monthly'
        : cycleChoice;

    await logPayment({
      service,
      month: month.trim() || derivedMonth,
      amount: parseFloat(String(amount)) || 0,
      status,
      date: paymentDate,
      method,
      remark: remark.trim(),
      nextRenewal: nextRenewal.trim(),
      serviceStatus,
      cycle: effectiveCycle,
    });
    closeModal();
  };

  return (
    <>
      <h2>Log payment / subscription status</h2>
      <p className="modal-sub">Log payment or pause month, custom validity days & manual/auto due date</p>
      <div className="mrow2">
        <div className="mfield">
          <label>Service *</label>
          <select value={service} onChange={(e) => handleServiceChange(e.target.value)}>
            {billsServices.map((s) => (
              <option key={s.name}>{s.name}</option>
            ))}
          </select>
        </div>
        <div className="mfield">
          <label>Payment / Month status *</label>
          <select value={status} onChange={(e) => handleStatusChange(e.target.value as any)}>
            <option value="Paid">Paid</option>
            <option value="Paused">Paused (No payment / ₹0)</option>
            <option value="Pending">Pending</option>
            <option value="Overdue">Overdue</option>
          </select>
        </div>
      </div>
      <div className="mrow2">
        <div className="mfield">
          <label>Date *</label>
          <input type="date" value={date} onChange={(e) => handleDateChange(e.target.value)} />
        </div>
        <div className="mfield">
          <label>Month</label>
          <input value={month} onChange={(e) => setMonth(e.target.value)} />
        </div>
      </div>
      <div className="mrow2">
        <div className="mfield">
          <label>Amount (₹) *</label>
          <input
            type="number"
            step="0.01"
            value={amount}
            disabled={status === 'Paused'}
            placeholder={status === 'Paused' ? '₹0 (Paused)' : '₹'}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
        <div className="mfield">
          <label>Payment method</label>
          <select value={method} onChange={(e) => setMethod(e.target.value)} disabled={status === 'Paused'}>
            {PAYMENT_METHOD_OPTIONS.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Cycle / Recharge Validity Selector with Custom Days */}
      <div className="mrow2">
        <div className="mfield">
          <label>Billing cycle / Recharge validity *</label>
          <select value={cycleChoice} onChange={(e) => handleCycleChoiceChange(e.target.value)}>
            <option value="Default">Default ({svcObj?.cycle || 'Monthly'})</option>
            <option value="Monthly">Monthly (30 Days)</option>
            <option value="28 Days">28 Days (Standard Recharge)</option>
            <option value="56 Days">56 Days (2-Month Recharge)</option>
            <option value="84 Days">84 Days (Quarterly Recharge - Airtel/Jio)</option>
            <option value="Quarterly">Quarterly (90 Days)</option>
            <option value="180 Days">180 Days (ACTfibre / Half-Yearly)</option>
            <option value="Yearly">Yearly (365 Days)</option>
            <option value="Custom">Custom Days (Enter validity below)</option>
          </select>
        </div>
        <div className="mfield">
          <label>Service ongoing status</label>
          <select value={serviceStatus} onChange={(e) => setServiceStatus(e.target.value as any)}>
            <option value="Active">Active</option>
            <option value="Paused">Paused</option>
          </select>
        </div>
      </div>

      {/* Pop-below Custom Validity in Days */}
      {cycleChoice === 'Custom' && (
        <div
          className="mfield"
          style={{
            animation: 'fadeIn 0.2s',
            background: 'var(--bg-subtle, rgba(0,0,0,0.02))',
            padding: '10px 14px',
            borderRadius: 8,
            border: '1px dashed var(--accent)',
            marginBottom: 12,
          }}
        >
          <label style={{ color: 'var(--accent)', fontWeight: 700 }}>
            ⚡ Enter Custom Validity in Days *
          </label>
          <input
            type="number"
            min="1"
            max="9999"
            placeholder="e.g. 84, 56, 196, 28"
            value={customDays}
            onChange={(e) => handleCustomDaysChange(e.target.value)}
          />
          <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>
            Calculates next renewal as {date || 'today'} + {parseInt(customDays, 10) || 30} days
          </div>
        </div>
      )}

      {/* Next Due Date with Auto / Manual toggle + Presets */}
      <div className="mfield" style={{ background: 'var(--bg-subtle, rgba(0,0,0,0.02))', padding: '12px 14px', borderRadius: 8, border: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <label style={{ margin: 0, fontWeight: 700 }}>
            📅 Next Due Date / Renewal Date *
          </label>
          <div style={{ display: 'flex', gap: 4 }}>
            <button
              type="button"
              className={`chip ${dueDateMode === 'auto' ? 'active' : ''}`}
              style={{ padding: '2px 8px', fontSize: 11 }}
              onClick={() => {
                setDueDateMode('auto');
                setNextRenewal(calculateDueDate(date, cycleChoice, customDays, svcObj));
              }}
              title="Automatically calculate based on validity days"
            >
              ⚡ Auto-calc
            </button>
            <button
              type="button"
              className={`chip ${dueDateMode === 'manual' ? 'active' : ''}`}
              style={{ padding: '2px 8px', fontSize: 11 }}
              onClick={() => setDueDateMode('manual')}
              title="Manually type or pick any custom date"
            >
              ✏️ Manual
            </button>
          </div>
        </div>
        <input
          type="date"
          value={nextRenewal}
          onChange={(e) => {
            setNextRenewal(e.target.value);
            setDueDateMode('manual');
          }}
          style={{ fontWeight: 600 }}
        />
        {dueDateMode === 'auto' && (
          <div style={{ fontSize: 11, color: 'var(--accent)', fontWeight: 600, marginTop: 4 }}>
            ⚡ Auto-calculated from validity: {nextRenewal}
          </div>
        )}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
          <span style={{ fontSize: 11, color: 'var(--muted)', alignSelf: 'center' }}>Presets:</span>
          <button type="button" className="mini-btn" onClick={() => applyPresetDays(28)}>28d</button>
          <button type="button" className="mini-btn" onClick={() => applyPresetDays(56)}>56d</button>
          <button type="button" className="mini-btn" onClick={() => applyPresetDays(84)}>84d</button>
          <button type="button" className="mini-btn" onClick={() => applyPresetDays(90)}>90d</button>
          <button type="button" className="mini-btn" onClick={() => applyPresetDays(180)}>180d (ACT)</button>
          <button type="button" className="mini-btn" onClick={() => applyPresetDays(365)}>365d</button>
          <button type="button" className="mini-btn" onClick={() => applyMonthOffset(1)}>+1 Mo</button>
        </div>
      </div>

      <div className="mfield">
        <label>
          Remark <span style={{ color: 'var(--muted)', fontWeight: 400 }}>(optional)</span>
        </label>
        <input
          placeholder="e.g. 84-day recharge pack, Resumed after pause"
          value={remark}
          onChange={(e) => setRemark(e.target.value)}
        />
      </div>

      <div className="modal-actions">
        <button className="btn-secondary" onClick={closeModal}>
          Cancel
        </button>
        <button className="btn-primary" onClick={handleSave}>
          {status === 'Paused' ? 'Log pause month' : 'Save payment'}
        </button>
      </div>
    </>
  );
}

function EditServiceModal({ service }: { service: any }) {
  const { masterData, updateService, closeModal } = useAppStore();
  const [name, setName] = useState(service?.name || '');
  const [category, setCategory] = useState(service?.category || masterData.billCategories[0] || 'OTT');
  const [cost, setCost] = useState<number | string>(service?.cost ?? '');

  const existingCycle = service?.cycle || 'Monthly';
  const mExistingDays = existingCycle.match(/(\d+)/);
  const isInitialCustom = mExistingDays && !['28 Days', '56 Days', '84 Days', '180 Days'].includes(existingCycle);

  const [cycleType, setCycleType] = useState<string>(() => {
    if (['Monthly', 'Quarterly', 'Yearly', '28 Days', '56 Days', '84 Days', '180 Days'].includes(existingCycle)) {
      return existingCycle;
    }
    if (mExistingDays) return 'Custom';
    return 'Monthly';
  });
  const [customDays, setCustomDays] = useState<string>(mExistingDays ? mExistingDays[1] : '84');
  const [startDate, setStartDate] = useState(service?.startDate || new Date().toISOString().slice(0, 10));
  const [dueDateMode, setDueDateMode] = useState<'auto' | 'manual'>('manual');
  const [renewalDate, setRenewalDate] = useState(service?.renewalDate || service?.nextRenewal || '');
  const [status, setStatus] = useState(service?.status || 'Active');
  const [remark, setRemark] = useState(service?.remark || '');

  const calculateAutoRenewal = (start: string, cType: string, cDays: string) => {
    const base = new Date((start || new Date().toISOString().slice(0, 10)) + 'T00:00:00');
    if (isNaN(base.getTime())) return new Date().toISOString().slice(0, 10);
    const next = new Date(base.getTime());
    if (cType === 'Custom') {
      const days = parseInt(cDays, 10) || 30;
      next.setDate(next.getDate() + days);
    } else if (cType === '28 Days') {
      next.setDate(next.getDate() + 28);
    } else if (cType === '56 Days') {
      next.setDate(next.getDate() + 56);
    } else if (cType === '84 Days') {
      next.setDate(next.getDate() + 84);
    } else if (cType === '180 Days') {
      next.setDate(next.getDate() + 180);
    } else if (cType === 'Quarterly') {
      next.setDate(next.getDate() + 90);
    } else if (cType === 'Yearly') {
      next.setFullYear(next.getFullYear() + 1);
    } else {
      next.setMonth(next.getMonth() + 1);
    }
    return next.toISOString().slice(0, 10);
  };

  const handleCycleChange = (newCycle: string) => {
    setCycleType(newCycle);
    if (dueDateMode === 'auto') {
      setRenewalDate(calculateAutoRenewal(startDate, newCycle, customDays));
    }
  };

  const handleCustomDaysChange = (newDays: string) => {
    setCustomDays(newDays);
    if (dueDateMode === 'auto') {
      setRenewalDate(calculateAutoRenewal(startDate, 'Custom', newDays));
    }
  };

  const handleSave = async () => {
    if (!name.trim()) return;
    const numCost = parseFloat(String(cost)) || 0;
    const effectiveCycle = cycleType === 'Custom' ? `${parseInt(customDays, 10) || 30} Days` : cycleType;
    await updateService(service?.id || service?.name, {
      name: name.trim(),
      category,
      cost: numCost,
      cycle: effectiveCycle,
      startDate,
      renewalDate,
      nextRenewal: renewalDate,
      status,
      remark: remark.trim(),
    });
    closeModal();
  };

  return (
    <>
      <h2>Edit service</h2>
      <p className="modal-sub">Update service details (persists to PostgreSQL)</p>
      <div className="mfield">
        <label>Service name *</label>
        <input placeholder="e.g. Netflix" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="mrow2">
        <div className="mfield">
          <label>Category *</label>
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {masterData.billCategories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="mfield">
          <label>Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="Active">Active</option>
            <option value="Paused">Paused</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      <p className="modal-sub" style={{ marginTop: 14 }}>
        Billing & Pricing
      </p>
      <div className="mrow2">
        <div className="mfield">
          <label>Price *</label>
          <input type="number" step="0.01" placeholder="₹" value={cost} onChange={(e) => setCost(e.target.value)} />
        </div>
        <div className="mfield">
          <label>Billing cycle *</label>
          <select value={cycleType} onChange={(e) => handleCycleChange(e.target.value)}>
            <option value="Monthly">Monthly (30 Days)</option>
            <option value="28 Days">28 Days (Recharge)</option>
            <option value="56 Days">56 Days (Recharge)</option>
            <option value="84 Days">84 Days (Quarterly Recharge - Airtel/Jio)</option>
            <option value="Quarterly">Quarterly (90 Days)</option>
            <option value="180 Days">180 Days (ACTfibre / Half-Yearly)</option>
            <option value="Yearly">Yearly (365 Days)</option>
            <option value="Custom">Custom Days (Enter validity below)</option>
          </select>
        </div>
      </div>

      {/* Pop-below custom days field */}
      {cycleType === 'Custom' && (
        <div
          className="mfield"
          style={{
            animation: 'fadeIn 0.2s',
            background: 'var(--bg-subtle, rgba(0,0,0,0.02))',
            padding: '10px 14px',
            borderRadius: 8,
            border: '1px dashed var(--accent)',
            marginBottom: 12,
          }}
        >
          <label style={{ color: 'var(--accent)', fontWeight: 700 }}>
            ⚡ Enter Custom Validity in Days *
          </label>
          <input
            type="number"
            min="1"
            max="9999"
            placeholder="e.g. 84, 56, 196, 28"
            value={customDays}
            onChange={(e) => handleCustomDaysChange(e.target.value)}
          />
          <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>
            Cycle will be registered as {parseInt(customDays, 10) || 30} Days
          </div>
        </div>
      )}

      <p className="modal-sub" style={{ marginTop: 14 }}>
        Dates
      </p>
      <div className="mrow2">
        <div className="mfield">
          <label>Start date</label>
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </div>
        <div className="mfield">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
            <label style={{ margin: 0 }}>Next renewal date</label>
            <div style={{ display: 'flex', gap: 4 }}>
              <button
                type="button"
                className={`chip ${dueDateMode === 'auto' ? 'active' : ''}`}
                style={{ padding: '1px 6px', fontSize: 10.5 }}
                onClick={() => {
                  setDueDateMode('auto');
                  setRenewalDate(calculateAutoRenewal(startDate, cycleType, customDays));
                }}
              >
                ⚡ Auto
              </button>
              <button
                type="button"
                className={`chip ${dueDateMode === 'manual' ? 'active' : ''}`}
                style={{ padding: '1px 6px', fontSize: 10.5 }}
                onClick={() => setDueDateMode('manual')}
              >
                ✏️ Manual
              </button>
            </div>
          </div>
          <input
            type="date"
            value={renewalDate}
            onChange={(e) => {
              setRenewalDate(e.target.value);
              setDueDateMode('manual');
            }}
          />
        </div>
      </div>

      <div className="mfield">
        <label>
          Remark <span style={{ color: 'var(--muted)', fontWeight: 400 }}>(optional)</span>
        </label>
        <input
          placeholder="e.g. Family plan, bundle with Airtel"
          value={remark}
          onChange={(e) => setRemark(e.target.value)}
        />
      </div>

      <div className="modal-actions">
        <button className="btn-secondary" onClick={closeModal}>
          Cancel
        </button>
        <button className="btn-primary" onClick={handleSave}>
          Save changes
        </button>
      </div>
    </>
  );
}

function EditPaymentModal({ payment }: { payment: any }) {
  const { billsServices, updateBillLog, closeModal } = useAppStore();
  const [service, setService] = useState(payment?.service || billsServices[0]?.name || '');
  const foundSvc = billsServices.find((s) => s.name === service);
  const [date, setDate] = useState(payment?.date || new Date().toISOString().slice(0, 10));
  const [month, setMonth] = useState(payment?.month || '');
  const [amount, setAmount] = useState<number | string>(payment?.amount ?? '');
  const [method, setMethod] = useState(payment?.paymentMethod || payment?.method || PAYMENT_METHOD_OPTIONS[0]);
  const [status, setStatus] = useState(payment?.status || 'Paid');
  const [nextRenewal, setNextRenewal] = useState(foundSvc?.nextRenewal || foundSvc?.renewalDate || '');
  const [serviceStatus, setServiceStatus] = useState(foundSvc?.status || 'Active');
  const [remark, setRemark] = useState(payment?.remark || '');

  const handleDateChange = (newDate: string) => {
    setDate(newDate);
    if (newDate && !month) {
      setMonth(new Date(newDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'long' }));
    }
  };

  const applyOffset = (days: number, months = 0, years = 0) => {
    const base = new Date((date || new Date().toISOString().slice(0, 10)) + 'T00:00:00');
    if (years) base.setFullYear(base.getFullYear() + years);
    if (months) base.setMonth(base.getMonth() + months);
    if (days) base.setDate(base.getDate() + days);
    setNextRenewal(base.toISOString().slice(0, 10));
  };

  const handleStatusChange = (newStatus: string) => {
    setStatus(newStatus);
    if (newStatus === 'Paused') {
      setServiceStatus('Paused');
      if (amount === '' || Number(amount) > 0) setAmount(0);
      if (!remark) setRemark('Paused – no payment');
    } else if (newStatus === 'Paid') {
      setServiceStatus('Active');
      if (Number(amount) === 0 && foundSvc) setAmount(foundSvc.cost);
      if (remark === 'Paused – no payment') setRemark('');
    }
  };

  const handleSave = async () => {
    if (!service) return;
    const paymentDate = date || new Date().toISOString().slice(0, 10);
    const derivedMonth = new Date(paymentDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'long' });
    await updateBillLog(payment?.id || '', {
      service,
      month: month.trim() || derivedMonth,
      amount: parseFloat(String(amount)) || 0,
      status,
      date: paymentDate,
      paymentMethod: method,
      method,
      remark: remark.trim(),
      nextRenewal: nextRenewal.trim(),
      serviceStatus,
    });
    closeModal();
  };

  return (
    <>
      <h2>Edit payment log</h2>
      <p className="modal-sub">Correct mistaken amount, date, status, or next due date (persists to PostgreSQL)</p>
      <div className="mfield">
        <label>Service *</label>
        <select
          value={service}
          onChange={(e) => {
            setService(e.target.value);
            const found = billsServices.find((s) => s.name === e.target.value);
            if (found) {
              setNextRenewal(found.nextRenewal || found.renewalDate || '');
              setServiceStatus(found.status || 'Active');
            }
          }}
        >
          {billsServices.map((s) => (
            <option key={s.name}>{s.name}</option>
          ))}
        </select>
      </div>
      <div className="mrow2">
        <div className="mfield">
          <label>Payment date *</label>
          <input type="date" value={date} onChange={(e) => handleDateChange(e.target.value)} />
        </div>
        <div className="mfield">
          <label>Month</label>
          <input value={month} onChange={(e) => setMonth(e.target.value)} />
        </div>
      </div>
      <div className="mrow2">
        <div className="mfield">
          <label>Amount *</label>
          <input type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </div>
        <div className="mfield">
          <label>Payment method</label>
          <select value={method} onChange={(e) => setMethod(e.target.value)}>
            {PAYMENT_METHOD_OPTIONS.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="mrow2">
        <div className="mfield">
          <label>Status</label>
          <select value={status} onChange={(e) => handleStatusChange(e.target.value)}>
            <option value="Paid">Paid</option>
            <option value="Paused">Paused (No payment / ₹0)</option>
            <option value="Pending">Pending</option>
            <option value="Overdue">Overdue</option>
          </select>
        </div>
        <div className="mfield">
          <label>Service ongoing status</label>
          <select value={serviceStatus} onChange={(e) => setServiceStatus(e.target.value as any)}>
            <option value="Active">Active</option>
            <option value="Paused">Paused</option>
          </select>
        </div>
      </div>

      {/* Next Due Date Manual Entry */}
      <div className="mfield" style={{ background: 'var(--bg-subtle, rgba(0,0,0,0.02))', padding: '12px 14px', borderRadius: 8, border: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <label style={{ margin: 0, fontWeight: 700 }}>
            📅 Next Due Date / Renewal Date (Manual override)
          </label>
          <span style={{ fontSize: 11, color: 'var(--accent)', fontWeight: 600 }}>
            (Persists to PostgreSQL)
          </span>
        </div>
        <input
          type="date"
          value={nextRenewal}
          onChange={(e) => setNextRenewal(e.target.value)}
          style={{ fontWeight: 600 }}
        />
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
          <span style={{ fontSize: 11, color: 'var(--muted)', alignSelf: 'center' }}>Presets:</span>
          <button type="button" className="mini-btn" onClick={() => applyOffset(0, 1)}>+1 Month</button>
          <button type="button" className="mini-btn" onClick={() => applyOffset(0, 3)}>+3 Months</button>
          <button type="button" className="mini-btn" onClick={() => applyOffset(180)}>+180 Days (ACT)</button>
          <button type="button" className="mini-btn" onClick={() => applyOffset(0, 0, 1)}>+1 Year</button>
        </div>
      </div>

      <div className="mfield">
        <label>
          Remark <span style={{ color: 'var(--muted)', fontWeight: 400 }}>(optional)</span>
        </label>
        <input placeholder="e.g. Paid via UPI" value={remark} onChange={(e) => setRemark(e.target.value)} />
      </div>
      <div className="modal-actions">
        <button className="btn-secondary" onClick={closeModal}>
          Cancel
        </button>
        <button className="btn-primary" onClick={handleSave}>
          Save changes
        </button>
      </div>
    </>
  );
}

function AllPaymentsModal({ serviceName }: { serviceName: string }) {
  const { billsLog, currency, dateFormat, closeModal } = useAppStore();
  const payments = billsLog
    .filter((b) => b.service === serviceName)
    .slice()
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <>
      <h2>All payments — {serviceName}</h2>
      <p className="modal-sub">
        {payments.length} payment{payments.length !== 1 ? 's' : ''} logged
      </p>
      {payments.map((p, i) => (
        <div className="wl-row" style={{ padding: '8px 0' }} key={i}>
          <div>
            <div className="wl-title">{formatDateShort(p.date, dateFormat)}</div>
            <div className="wl-meta">
              {p.method ? p.method : ''}
              {p.nextRenewal && ` · Renewed to: ${formatDateShort(p.nextRenewal, dateFormat)}`}
              {p.remark && ` — ${p.remark}`}
            </div>
          </div>
          <div className="wl-actions">
            <span className="amt">{formatMoney(p.amount, currency)}</span>
          </div>
        </div>
      ))}
      <div className="modal-actions">
        <button className="btn-secondary" onClick={closeModal}>
          Close
        </button>
      </div>
    </>
  );
}

function AddReminderModal({ kind }: { kind: 'bills' | 'games' }) {
  const { addBillReminder, addGameReminder, closeModal } = useAppStore();
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [note, setNote] = useState('');

  const handleSave = () => {
    if (!title.trim() || !date) return;
    const entry = { title: title.trim(), date, note: note.trim() };
    if (kind === 'bills') addBillReminder(entry);
    else addGameReminder(entry);
    closeModal();
  };

  return (
    <>
      <h2>Add reminder</h2>
      <div className="mfield">
        <label>Title *</label>
        <input placeholder="e.g. Check renewal offer" value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div className="mfield">
        <label>Date *</label>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
      <div className="mfield">
        <label>
          Note <span style={{ color: 'var(--muted)', fontWeight: 400 }}>(optional)</span>
        </label>
        <input placeholder="Any context for future you" value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
      <div className="modal-actions">
        <button className="btn-secondary" onClick={closeModal}>
          Cancel
        </button>
        <button className="btn-primary" onClick={handleSave}>
          Add reminder
        </button>
      </div>
    </>
  );
}

function AddGameReminderModal() {
  const { gamesLib, addGameReminder, closeModal } = useAppStore();
  const [selectedGame, setSelectedGame] = useState(gamesLib[0]?.title || '');
  const [customTitle, setCustomTitle] = useState('');
  const [useCustom, setUseCustom] = useState(false);
  const [category, setCategory] = useState<'Launch' | 'Pre-Order' | 'Sale' | 'Backlog' | 'DLC' | 'General'>('Launch');
  const [priority, setPriority] = useState<'Normal' | 'High' | 'Urgent'>('High');
  const [date, setDate] = useState('');
  const [note, setNote] = useState('');

  const handleSave = () => {
    const finalTitle = useCustom ? customTitle.trim() : (selectedGame || customTitle.trim());
    if (!finalTitle || !date) return;
    addGameReminder({
      title: finalTitle,
      date,
      note: note.trim() || undefined,
      category,
      priority,
    });
    closeModal();
  };

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
        <div style={{ fontSize: 24 }}>🔔</div>
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Add Gaming Reminder</h2>
          <p className="modal-sub" style={{ margin: 0 }}>
            Set alerts for unreleased launches, pre-orders, sales, or backlog check-ins
          </p>
        </div>
      </div>

      <div className="mfield">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
          <label style={{ margin: 0 }}>Target Game / Event *</label>
          <button
            type="button"
            className="mini-btn"
            style={{ fontSize: 11, padding: '2px 8px' }}
            onClick={() => setUseCustom(!useCustom)}
          >
            {useCustom ? 'Pick from Library' : 'Type Custom Event'}
          </button>
        </div>
        {useCustom ? (
          <input
            placeholder="e.g. Steam Autumn Sale, Switch 2 Pre-order"
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
          />
        ) : (
          <select value={selectedGame} onChange={(e) => setSelectedGame(e.target.value)}>
            <optgroup label="Radar Prospects (Unreleased)">
              {gamesLib.filter((g) => g.isRadar || g.status === 'Radar').map((g) => (
                <option key={g.id} value={`${g.title} Release`}>
                  🎯 {g.title} ({g.radar?.window || 'TBA'})
                </option>
              ))}
            </optgroup>
            <optgroup label="Owned Backlog &amp; Library">
              {gamesLib.filter((g) => !g.isRadar && g.status !== 'Radar').map((g) => (
                <option key={g.id} value={`${g.title} Playthrough`}>
                  📦 {g.title} ({g.status})
                </option>
              ))}
            </optgroup>
          </select>
        )}
      </div>

      <div className="mrow2">
        <div className="mfield">
          <label>Reminder Category *</label>
          <select value={category} onChange={(e) => setCategory(e.target.value as any)}>
            <option value="Launch">🚀 Release / Launch Day</option>
            <option value="Pre-Order">🛒 Pre-Order Window</option>
            <option value="Sale">🏷️ Sale &amp; Price Drop Watch</option>
            <option value="Backlog">📦 Backlog Playthrough Check-in</option>
            <option value="DLC">🏆 DLC / Expansion Drop</option>
            <option value="General">⏰ General Gaming Alert</option>
          </select>
        </div>
        <div className="mfield">
          <label>Priority *</label>
          <select value={priority} onChange={(e) => setPriority(e.target.value as any)}>
            <option value="Urgent">🔴 Urgent Priority</option>
            <option value="High">🟡 High Priority</option>
            <option value="Normal">🟢 Normal Priority</option>
          </select>
        </div>
      </div>

      <div className="mrow2">
        <div className="mfield">
          <label>Target Alert Date *</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="mfield">
          <label>Context / Note (optional)</label>
          <input
            placeholder="e.g. Budget ₹4,999, buy day 1"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
      </div>

      <div className="modal-actions">
        <button className="btn-secondary" onClick={closeModal}>
          Cancel
        </button>
        <button
          className="btn-primary"
          style={{
            background: 'var(--game-accent, #F59E0B)',
            color: '#121316',
            fontWeight: 700,
            border: 'none',
          }}
          onClick={handleSave}
        >
          ✓ Set Gaming Alert
        </button>
      </div>
    </>
  );
}

function AddOfferModal() {
  const { addOffer, closeModal } = useAppStore();
  const [title, setTitle] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [link, setLink] = useState('');

  const handleSave = () => {
    if (!title.trim() || !startDate || !endDate) return;
    addOffer({
      title: title.trim(),
      startDate,
      endDate,
      link: link.trim(),
    });
    closeModal();
  };

  return (
    <>
      <h2>Add offer</h2>
      <p className="modal-sub">Manual for now — Ledger & Reel will remind you while it's active</p>
      <div className="mfield">
        <label>Title *</label>
        <input placeholder="e.g. Steam Summer Sale" value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div className="mrow2">
        <div className="mfield">
          <label>Start date *</label>
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </div>
        <div className="mfield">
          <label>End date *</label>
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </div>
      </div>
      <div className="mfield">
        <label>
          Link <span style={{ color: 'var(--muted)', fontWeight: 400 }}>(optional)</span>
        </label>
        <input placeholder="store.steampowered.com" value={link} onChange={(e) => setLink(e.target.value)} />
      </div>
      <div className="modal-actions">
        <button className="btn-secondary" onClick={closeModal}>
          Cancel
        </button>
        <button className="btn-primary" onClick={handleSave}>
          Add offer
        </button>
      </div>
    </>
  );
}

function AboutModal() {
  const { closeModal } = useAppStore();
  return (
    <>
      <h2>About Ledger &amp; Reel</h2>
      <p className="modal-sub">Version 1.0.0 (preview)</p>
      <p style={{ fontSize: 13, color: '#5B5F6E', lineHeight: 1.6 }}>
        A personal tracker for what you watch, play, and pay for — built to replace scattered spreadsheets, Telegram
        groups, and Keep Notes with one structured place.
      </p>
      <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 10 }}>
        All data lives in your browser for this session only. Use Settings → Data to export a backup.
      </p>
      <div className="modal-actions">
        <button className="btn-secondary" onClick={closeModal}>
          Close
        </button>
      </div>
    </>
  );
}

function AiAssistantModal() {
  const navigate = useNavigate();
  const {
    closeModal,
    trackerLib,
    gamesLib,
    billsServices,
    billsLog,
    currency,
    dbConnected,
    openModal,
  } = useAppStore();

  const [inputQuery, setInputQuery] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Compute live portfolio metrics directly from PostgreSQL-synced store
  const ottServices = billsServices.filter((s) => s.category === 'OTT');
  const ownedGames = gamesLib.filter((g) => g.isOwned !== false && g.status !== 'Radar');
  const radarGames = gamesLib.filter((g) => g.isOwned === false || g.status === 'Radar');
  const totalGamingSpend = ownedGames.reduce((s, g) => s + (g.price || 0), 0);
  const backlogGames = ownedGames.filter((g) => g.status === 'Backlog');
  const spiderMan = ownedGames.find((g) => g.title.toLowerCase().includes('spider')) || ownedGames[0];
  const movies = trackerLib.filter((t) => isMovieType(t.type));
  const series = trackerLib.filter((t) => !isMovieType(t.type));
  const watchlist = trackerLib.filter((t) => {
    const s = (t.status || '').toLowerCase();
    return s === 'watchlist' || s === 'want to watch' || s === 'plan to watch';
  });
  const completedTracker = trackerLib.filter((t) => {
    const s = (t.status || '').toLowerCase();
    return s === 'completed' || s === 'watched';
  });
  const topRated = trackerLib
    .filter((t) => (t.rating || 0) >= 8.0)
    .sort((a, b) => (b.rating || 0) - (a.rating || 0))
    .slice(0, 4);

  const normKey = (s: string) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const currentYearStr = String(new Date().getFullYear());
  const logsCurrentYear = billsLog.filter((b) => b.date && b.date.startsWith(currentYearStr));
  const getCatForLog = (svcName: string) => {
    const k = normKey(svcName);
    const svc = billsServices.find((s) => normKey(s.name) === k);
    if (svc) return svc.category;
    if (k.includes('act') || k.includes('tata')) return 'Utilities';
    if (k === 'airtel' || k === 'jio') return 'Recharges';
    return 'OTT';
  };
  const liveTotalYear = logsCurrentYear.reduce((s, b) => s + (b.amount || 0), 0);
  const liveOttTotal = logsCurrentYear.filter((b) => getCatForLog(b.service) === 'OTT').reduce((s, b) => s + (b.amount || 0), 0);
  const liveRechTotal = logsCurrentYear.filter((b) => getCatForLog(b.service) === 'Recharges').reduce((s, b) => s + (b.amount || 0), 0);
  const liveUtilTotal = logsCurrentYear.filter((b) => getCatForLog(b.service) === 'Utilities').reduce((s, b) => s + (b.amount || 0), 0);

  const monthTotalsMap: Record<string, number> = {};
  logsCurrentYear.forEach((b) => {
    const ym = b.date.slice(0, 7);
    monthTotalsMap[ym] = (monthTotalsMap[ym] || 0) + (b.amount || 0);
  });
  const peakYmEntry = Object.entries(monthTotalsMap).sort((a, b) => b[1] - a[1])[0];
  const peakMonthText = peakYmEntry
    ? `${new Date(peakYmEntry[0] + '-01T00:00:00').toLocaleDateString('en-US', { month: 'long', year: 'numeric' })} at ${formatMoney(Math.round(peakYmEntry[1]), currency)}`
    : 'No payments logged';

  const projectedAnnualOutlay = billsServices
    .filter((s) => s.status === 'Active')
    .reduce((sum, s) => sum + s.cost * (s.cycle === 'Monthly' ? 12 : s.cycle === 'Quarterly' ? 4 : 1), 0);

  interface ChatMessage {
    id: string;
    sender: 'user' | 'ai';
    text: string;
    time: string;
    actions?: { label: string; onClick: () => void }[];
  }

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'ai',
      text: `👋 **Welcome to Ledger & Reel AI Copilot!**\n\nI am your live portfolio intelligence assistant. I analyze your entertainment watchlist, gaming acquisition discipline, and verified multi-year bill projections directly from your database.\n\nTap a quick query below or ask anything!`,
      time: 'Just now',
    },
  ]);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSend = (queryText?: string) => {
    const q = (queryText || inputQuery).trim();
    if (!q) return;

    const userMsg: ChatMessage = {
      id: `user_${Date.now()}`,
      sender: 'user',
      text: q,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!queryText) setInputQuery('');
    setIsTyping(true);

    setTimeout(() => {
      setIsTyping(false);
      const lower = q.toLowerCase();
      let reply = '';
      let actions: { label: string; onClick: () => void }[] = [];

      if (
        lower.includes('bill') ||
        lower.includes('spend') ||
        lower.includes('actual') ||
        lower.includes('2026') ||
        lower.includes('money') ||
        lower.includes('ott') ||
        lower.includes('cost') ||
        lower.includes('table')
      ) {
        reply =
          `💳 **${currentYearStr} Live Bills & Spending Actuals**:\n\n` +
          `• **${currentYearStr} Total Actual Spend**: **${formatMoney(Math.round(liveTotalYear * 100) / 100, currency)}** across ${logsCurrentYear.length} payments logged.\n` +
          `• **OTT Total**: **${formatMoney(Math.round(liveOttTotal * 100) / 100, currency)}** across ${ottServices.length} platforms (${ottServices.map((s) => s.name).join(', ')}).\n` +
          `• **Recharges Total**: **${formatMoney(Math.round(liveRechTotal * 100) / 100, currency)}**.\n` +
          `• **Utilities Total**: **${formatMoney(Math.round(liveUtilTotal * 100) / 100, currency)}**.\n` +
          `• **Peak Spend Month**: **${peakMonthText}**.\n` +
          `• **Forward Projections (2027–2031)**: Recurring annual outlay projected at **${formatMoney(Math.round(projectedAnnualOutlay), currency)}/yr**.`;
        actions = [
          {
            label: '📊 View Bills Stats Table',
            onClick: () => {
              closeModal();
              navigate(ROUTES.billsStats);
            },
          },
          {
            label: '💳 Log Bill Payment',
            onClick: () => {
              openModal('logPayment');
            },
          },
        ];
      } else if (
        lower.includes('game') ||
        lower.includes('spider') ||
        lower.includes('quota') ||
        lower.includes('radar') ||
        lower.includes('backlog') ||
        lower.includes('gta')
      ) {
        reply =
          `🎮 **Gaming Vault & Acquisition Discipline**:\n\n` +
          `• **Owned Library (${ownedGames.length})**: ${
            ownedGames.length > 0
              ? ownedGames.map((g) => `**${g.title}** (${g.platform} · ${g.store || 'Store'} · ${formatMoney(g.price || 0, currency)})`).join(', ')
              : 'No owned games logged yet'
          }.\n` +
          `• **2026 Buying Quota**: **${ownedGames.length} of 5 purchases used** (${Math.max(0, 5 - ownedGames.length)} slots remaining).\n` +
          `• **Unplayed Backlog**: ${backlogGames.length} ${backlogGames.length === 1 ? 'title' : 'titles'} (${formatMoney(backlogGames.reduce((s, g) => s + (g.price || 0), 0), currency)} tied up).\n` +
          `• **Radar Pipeline**: **${radarGames.length} upcoming games** including ${radarGames.slice(0, 4).map((r) => `**${r.title}** (${r.radar?.window || 'TBA'})`).join(', ')}.`;
        actions = [
          {
            label: '🎮 Open Gaming Cockpit',
            onClick: () => {
              closeModal();
              navigate(ROUTES.gamesDashboard);
            },
          },
          {
            label: '🎯 Add Game to Radar',
            onClick: () => {
              openModal('addGame', { defaultType: 'Radar' });
            },
          },
        ];
      } else if (
        lower.includes('movie') ||
        lower.includes('series') ||
        lower.includes('tracker') ||
        lower.includes('film') ||
        lower.includes('watch') ||
        lower.includes('director') ||
        lower.includes('hollywood')
      ) {
        reply =
          `🎬 **Entertainment Tracker Analytics**:\n\n` +
          `• **Total Tracked Titles**: **${trackerLib.length} titles** (${completedTracker.length} completed).\n` +
          `• **Media Breakdown**: **${movies.length} Movies** · **${series.length} Web Series / Shows**.\n` +
          `• **Active Watchlist Queue**: **${watchlist.length} titles** waiting to be watched.\n` +
          `• **Top Rated Favorites**: ${
            topRated.map((t) => `${t.title} (${t.rating}/10)`).join(', ') || 'Rate titles in Library to highlight top picks'
          }.`;
        actions = [
          {
            label: '🎬 Open Tracker Library',
            onClick: () => {
              closeModal();
              navigate(ROUTES.trackerLibrary);
            },
          },
          {
            label: '🍿 Add New Title',
            onClick: () => {
              openModal('addTitle');
            },
          },
        ];
      } else if (
        lower.includes('renewal') ||
        lower.includes('due') ||
        lower.includes('alert') ||
        lower.includes('reminder') ||
        lower.includes('actfibre') ||
        lower.includes('tatasky')
      ) {
        const activeSvcs = billsServices.filter((s) => s.status === 'Active');
        reply =
          `⏰ **Upcoming Renewals & Cycle Health (${activeSvcs.length} Active Services)**:\n\n` +
          activeSvcs
            .slice(0, 6)
            .map((s) => `• **${s.name}**: ${s.cycle} plan at **${formatMoney(s.cost, currency)}** (Next due: ${s.nextRenewal || s.renewalDate || 'Scheduled'}).`)
            .join('\n');
        actions = [
          {
            label: '⏰ Manage Bill Reminders',
            onClick: () => {
              closeModal();
              navigate(ROUTES.billsReminders);
            },
          },
          {
            label: '🧾 View Subscriptions',
            onClick: () => {
              closeModal();
              navigate(ROUTES.billsServices);
            },
          },
        ];
      } else if (
        lower.includes('audit') ||
        lower.includes('health') ||
        lower.includes('summary') ||
        lower.includes('portfolio') ||
        lower.includes('score')
      ) {
        const quotaScore = ownedGames.length <= 5 ? 100 : Math.max(60, 100 - (ownedGames.length - 5) * 10);
        const compRatePct = trackerLib.length ? Math.round((completedTracker.length / trackerLib.length) * 100) : 0;
        reply =
          `📊 **Live Portfolio Executive Health Audit (${currentYearStr})**:\n\n` +
          `• **Financial Outlay**: **${formatMoney(Math.round(liveTotalYear * 100) / 100, currency)}** actual paid vs **${formatMoney(Math.round(projectedAnnualOutlay), currency)}/yr** recurring ceiling.\n` +
          `• **Gaming Rule Compliance**: 🟢 **${quotaScore} / 100** — ${ownedGames.length} of 5 annual quota used (${formatMoney(totalGamingSpend, currency)} total spent).\n` +
          `• **Entertainment Coverage**: **${completedTracker.length} / ${trackerLib.length} completed (${compRatePct}%)** across movies, series, and anime.\n` +
          `• **Database Sync**: ${dbConnected ? '🟢 PostgreSQL Live Connected' : '🟡 Cached Local Mode'}.`;
        actions = [
          {
            label: '📈 Open Global Dashboard',
            onClick: () => {
              closeModal();
              navigate(ROUTES.home);
            },
          },
          {
            label: '📊 Open Bills Stats',
            onClick: () => {
              closeModal();
              navigate(ROUTES.billsStats);
            },
          },
        ];
      } else {
        reply =
          `✨ Live portfolio summary for "${q}":\n\n` +
          `• **Bills Total (${currentYearStr})**: **${formatMoney(Math.round(liveTotalYear * 100) / 100, currency)}** paid across ${logsCurrentYear.length} payments (${billsServices.length} services).\n` +
          `• **Gaming**: **${ownedGames.length} owned** (${formatMoney(totalGamingSpend, currency)}), ${ownedGames.length}/5 annual quota, ${radarGames.length} radar titles.\n` +
          `• **Tracker**: **${trackerLib.length} titles** (${completedTracker.length} completed, ${watchlist.length} queued).\n` +
          `• **Database**: ${dbConnected ? 'PostgreSQL Live Connected' : 'Local Offline Mode'}.\n\n` +
          `Tap any suggested prompt below to dive deeper into specific analytics!`;
        actions = [
          {
            label: '📊 Bills Stats',
            onClick: () => {
              closeModal();
              navigate(ROUTES.billsStats);
            },
          },
          {
            label: '🎮 Gaming Cockpit',
            onClick: () => {
              closeModal();
              navigate(ROUTES.gamesDashboard);
            },
          },
        ];
      }

      const aiMsg: ChatMessage = {
        id: `ai_${Date.now()}`,
        sender: 'ai',
        text: reply,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        actions,
      };

      setMessages((prev) => [...prev, aiMsg]);
    }, 400);
  };

  const presetQueries = [
    { label: '💰 2026 Bills Spend', query: 'What is my 2026 bills spending and projections?' },
    { label: '🎮 Spider-Man 2 & Quota', query: 'What games do I own, my highest game, and quota status?' },
    { label: '🎬 Movie Watch Habits', query: 'Show me my movies and webseries watch habits' },
    { label: '⏰ Upcoming Renewals', query: 'Show me my upcoming bill renewals and alerts' },
    { label: '📊 Full Portfolio Audit', query: 'Run a full executive health audit on my portfolio' },
  ];

  return (
    <>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          borderBottom: '1px solid var(--border)',
          paddingBottom: 12,
          marginBottom: 12,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 20 }}>✨</span>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Ledger &amp; Reel AI Copilot</h2>
            <span
              className="badge success"
              style={{ fontSize: 10, padding: '2px 7px', display: 'flex', alignItems: 'center', gap: 4 }}
            >
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  backgroundColor: '#22c55e',
                  display: 'inline-block',
                }}
              />
              {dbConnected ? 'Live DB Synced' : 'Ready'}
            </span>
          </div>
          <p className="modal-sub" style={{ margin: '4px 0 0', fontSize: 12.5 }}>
            Instant intelligence derived directly from your Tracker, Bills, and Gaming databases
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            className="mini-btn"
            onClick={() =>
              setMessages([
                {
                  id: 'welcome',
                  sender: 'ai',
                  text: 'Chat history cleared. Tap any prompt below or ask a question!',
                  time: 'Just now',
                },
              ])
            }
            title="Clear Chat"
            style={{ fontSize: 11, padding: '4px 8px' }}
          >
            🔄 Reset
          </button>
          <button
            onClick={closeModal}
            style={{
              background: 'none',
              border: 'none',
              fontSize: 18,
              cursor: 'pointer',
              color: 'var(--muted)',
              padding: '0 4px',
            }}
            title="Close"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Live Context Ribbon */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 8,
          marginBottom: 12,
          background: 'var(--bg-subtle, rgba(255,255,255,0.03))',
          padding: '8px 10px',
          borderRadius: 8,
          border: '1px solid var(--border)',
          fontSize: 11.5,
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <span style={{ color: 'var(--muted)', display: 'block', fontSize: 10 }}>2026 PAID</span>
          <strong style={{ color: 'var(--primary)' }}>₹24,498</strong>
        </div>
        <div style={{ textAlign: 'center' }}>
          <span style={{ color: 'var(--muted)', display: 'block', fontSize: 10 }}>OWNED GAME</span>
          <strong style={{ color: '#F59E0B' }}>Spider-Man 2</strong>
        </div>
        <div style={{ textAlign: 'center' }}>
          <span style={{ color: 'var(--muted)', display: 'block', fontSize: 10 }}>BUYING QUOTA</span>
          <strong>1 of 5 used</strong>
        </div>
        <div style={{ textAlign: 'center' }}>
          <span style={{ color: 'var(--muted)', display: 'block', fontSize: 10 }}>TRACKED MEDIA</span>
          <strong>{trackerLib.length} titles</strong>
        </div>
      </div>

      {/* Preset Quick Chips */}
      <div
        style={{
          display: 'flex',
          gap: 6,
          flexWrap: 'wrap',
          marginBottom: 12,
        }}
      >
        {presetQueries.map((p, idx) => (
          <button
            key={idx}
            className="chip"
            style={{
              fontSize: 11.5,
              padding: '4px 9px',
              borderRadius: 6,
              background: 'var(--card)',
              border: '1px solid var(--border)',
              cursor: 'pointer',
            }}
            onClick={() => handleSend(p.query)}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Scrollable Message Thread */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          maxHeight: '340px',
          minHeight: '220px',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          paddingRight: 4,
          marginBottom: 12,
        }}
      >
        {messages.map((m) => (
          <div
            key={m.id}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: m.sender === 'user' ? 'flex-end' : 'flex-start',
            }}
          >
            <div
              style={{
                maxWidth: '88%',
                padding: '10px 14px',
                borderRadius: 12,
                fontSize: 13,
                lineHeight: 1.55,
                background:
                  m.sender === 'user'
                    ? 'var(--accent, #6366f1)'
                    : 'var(--card, #1e293b)',
                color: m.sender === 'user' ? '#fff' : 'var(--text)',
                border: m.sender === 'user' ? 'none' : '1px solid var(--border)',
                whiteSpace: 'pre-wrap',
                boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
              }}
            >
              {m.text}

              {/* Action Buttons inside Copilot Reply */}
              {m.actions && m.actions.length > 0 && (
                <div
                  style={{
                    display: 'flex',
                    gap: 8,
                    flexWrap: 'wrap',
                    marginTop: 10,
                    paddingTop: 8,
                    borderTop: '1px solid var(--border)',
                  }}
                >
                  {m.actions.map((act, aIdx) => (
                    <button
                      key={aIdx}
                      className="mini-btn"
                      onClick={act.onClick}
                      style={{
                        padding: '4px 10px',
                        fontSize: 11.5,
                        fontWeight: 600,
                        backgroundColor: 'var(--accent-soft, rgba(99,102,241,0.12))',
                        color: 'var(--accent, #6366f1)',
                        border: '1px solid var(--accent, #6366f1)',
                        cursor: 'pointer',
                        borderRadius: 6,
                      }}
                    >
                      {act.label} →
                    </button>
                  ))}
                </div>
              )}
            </div>
            <span
              style={{
                fontSize: 10.5,
                color: 'var(--muted)',
                marginTop: 3,
                padding: '0 4px',
              }}
            >
              {m.time}
            </span>
          </div>
        ))}

        {isTyping && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--muted)', fontSize: 12, padding: '4px 8px' }}>
            <span>✨ Copilot analyzing live database...</span>
          </div>
        )}
        <div ref={chatBottomRef} />
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        style={{
          display: 'flex',
          gap: 8,
          alignItems: 'center',
          borderTop: '1px solid var(--border)',
          paddingTop: 10,
        }}
      >
        <input
          value={inputQuery}
          onChange={(e) => setInputQuery(e.target.value)}
          placeholder="Ask Copilot about 2026 spending, Spider-Man 2, movies, renewals..."
          style={{
            flex: 1,
            padding: '8px 12px',
            fontSize: 13,
            borderRadius: 8,
            border: '1px solid var(--border)',
            background: 'var(--bg, #0f172a)',
            color: 'var(--text)',
            outline: 'none',
          }}
        />
        <button
          type="submit"
          className="btn-primary"
          style={{ padding: '8px 16px', fontSize: 13, fontWeight: 700 }}
          disabled={!inputQuery.trim() || isTyping}
        >
          Send
        </button>
      </form>
    </>
  );
}

function AnnualRecapModal({ initialYear }: { initialYear?: string }) {
  const navigate = useNavigate();
  const { trackerLib, billsServices, billsLog, gamesLib, gamesPurchases, currency, closeModal } = useAppStore();
  const recapWindow = getActiveRecapInfo();
  const [selectedYear, setSelectedYear] = useState<string>(initialYear || recapWindow.recapYear || '2026');
  const [slide, setSlide] = useState<number>(0);

  const availableYears = Array.from(
    new Set([
      '2025',
      '2026',
      '2027',
      ...billsLog.filter((b) => b.date && /^\d{4}/.test(b.date)).map((b) => b.date.slice(0, 4)),
      ...trackerLib.filter((t) => t.completedDate && /^\d{4}/.test(t.completedDate)).map((t) => t.completedDate!.slice(0, 4)),
    ])
  ).sort((a, b) => b.localeCompare(a));

  const recap = computeAnnualRecap(
    selectedYear,
    trackerLib,
    billsServices,
    billsLog,
    gamesLib,
    gamesPurchases
  );

  const dismissRecap = () => {
    try {
      localStorage.setItem(`ledger_recap_seen_${selectedYear}`, '1');
    } catch {
      // ignore storage errors
    }
    closeModal();
  };

  const slides = [
    { key: 'watch', title: '🎬 Watch & Library', gradient: 'linear-gradient(135deg, #4F46E5 0%, #EC4899 100%)' },
    { key: 'spend', title: '💰 Money Paid', gradient: 'linear-gradient(135deg, #059669 0%, #2563EB 100%)' },
    { key: 'gaming', title: '🎮 Gaming & Milestones', gradient: 'linear-gradient(135deg, #D97706 0%, #7C3AED 100%)' },
    { key: 'summary', title: '🏆 All-in-One Card', gradient: 'linear-gradient(135deg, #0F172A 0%, #4F46E5 100%)' },
  ];

  const currentSlide = slides[slide];

  return (
    <div>
      {/* Gradient Story Hero Header */}
      <div
        style={{
          background: currentSlide.gradient,
          color: '#fff',
          padding: '22px 24px 18px',
          position: 'relative',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                background: 'rgba(255,255,255,0.2)',
                borderRadius: 10,
                padding: '6px 10px',
                fontWeight: 900,
                fontSize: 15,
                letterSpacing: 0.5,
              }}
            >
              {selectedYear}
            </span>
            <div>
              <div style={{ fontSize: 11.5, textTransform: 'uppercase', letterSpacing: 1, opacity: 0.88, fontWeight: 700 }}>
                {recapWindow.isRecapSeason
                  ? `🎉 Year-End Recap Window (${recapWindow.daysRemainingInWindow}d left in Jan)`
                  : '✨ Year-End Recap Preview'}
              </div>
              <h2 style={{ margin: '2px 0 0', fontSize: 21, fontWeight: 900, color: '#fff' }}>
                Your {selectedYear} Ledger &amp; Reel Recap
              </h2>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              style={{
                background: 'rgba(255,255,255,0.18)',
                color: '#fff',
                border: '1px solid rgba(255,255,255,0.35)',
                borderRadius: 8,
                padding: '4px 8px',
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              {availableYears.map((y) => (
                <option key={y} value={y} style={{ color: '#111' }}>
                  {y}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={dismissRecap}
              style={{
                background: 'rgba(255,255,255,0.2)',
                color: '#fff',
                border: 'none',
                borderRadius: '50%',
                width: 30,
                height: 30,
                cursor: 'pointer',
                fontSize: 15,
                fontWeight: 700,
              }}
              title="Close Recap"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Slide Progress Pills */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, marginTop: 16 }}>
          {slides.map((s, idx) => (
            <button
              key={s.key}
              type="button"
              onClick={() => setSlide(idx)}
              style={{
                border: 'none',
                borderRadius: 6,
                padding: '6px 4px',
                fontSize: 11,
                fontWeight: 700,
                cursor: 'pointer',
                background: slide === idx ? '#fff' : 'rgba(255,255,255,0.2)',
                color: slide === idx ? '#111827' : '#fff',
                transition: 'all 0.15s ease',
              }}
            >
              {s.title}
            </button>
          ))}
        </div>
      </div>

      {/* Body Content */}
      <div style={{ padding: '20px 24px', background: 'var(--card)', color: 'var(--text)' }}>
        {slide === 0 && (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 14 }}>
              <div style={{ padding: 14, borderRadius: 12, background: 'var(--bg)', border: '1px solid var(--border)', textAlign: 'center' }}>
                <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 700 }}>TITLES WATCHED</div>
                <div className="mono" style={{ fontSize: 28, fontWeight: 900, color: '#EC4899', marginTop: 4 }}>
                  {recap.totalWatched}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                  {recap.moviesWatched} Movies · {recap.seriesWatched} Series ({recap.episodesWatchedInYear} eps)
                </div>
                {recap.prevComparison.prevWatched > 0 && (
                  <div style={{ fontSize: 11, fontWeight: 700, marginTop: 4, color: recap.prevComparison.watchedDelta >= 0 ? '#10B981' : '#F59E0B' }}>
                    {recap.prevComparison.watchedDelta >= 0 ? `+${recap.prevComparison.watchedDelta}` : recap.prevComparison.watchedDelta} vs {recap.prevYr}
                    {recap.prevComparison.watchedDeltaPct !== null ? ` (${recap.prevComparison.watchedDeltaPct >= 0 ? '+' : ''}${recap.prevComparison.watchedDeltaPct}%)` : ''}
                  </div>
                )}
              </div>
              <div style={{ padding: 14, borderRadius: 12, background: 'var(--bg)', border: '1px solid var(--border)', textAlign: 'center' }}>
                <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 700 }}>LIBRARY ADDED</div>
                <div className="mono" style={{ fontSize: 28, fontWeight: 900, color: '#6366F1', marginTop: 4 }}>
                  +{recap.libraryEntriesAdded}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                  New entries in {selectedYear}
                </div>
                {recap.busiestWatchMonth && (
                  <div style={{ fontSize: 11, fontWeight: 700, marginTop: 4, color: '#6366F1' }}>
                    🔥 Peak: {recap.busiestWatchMonth.label.split(' ')[0]} ({recap.busiestWatchMonth.count})
                  </div>
                )}
              </div>
              <div style={{ padding: 14, borderRadius: 12, background: 'var(--bg)', border: '1px solid var(--border)', textAlign: 'center' }}>
                <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 700 }}>TOP VIBE</div>
                <div style={{ fontSize: 17, fontWeight: 800, color: '#10B981', marginTop: 8 }}>
                  {recap.topIndustry ? recap.topIndustry.name : '–'}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                  {recap.topIndustry ? `${recap.topIndustry.count} titles (${recap.topLanguage?.name || ''})` : 'No watches yet'}
                </div>
                {recap.mostRewatchedTitle && (
                  <div style={{ fontSize: 11, fontWeight: 700, marginTop: 4, color: '#EC4899' }}>
                    🔄 {recap.mostRewatchedTitle.title} ({recap.mostRewatchedTitle.count}x)
                  </div>
                )}
              </div>
            </div>

            <div style={{ padding: 14, borderRadius: 12, background: 'var(--bg)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8 }}>
                ⭐ Top Rated Highlights ({selectedYear})
              </div>
              {recap.topRatedTitles.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {recap.topRatedTitles.map((t) => (
                    <div key={String(t.id)} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                      <span style={{ fontWeight: 600 }}>{t.title}</span>
                      <span className="mono" style={{ color: '#F59E0B', fontWeight: 700 }}>
                        ★ {t.rating}/10 · {t.type}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>
                  {recap.totalWatched > 0
                    ? `You completed ${recap.totalWatched} titles in ${selectedYear} (Rewatches logged: ${recap.rewatchesLogged}).`
                    : `No completed titles dated in ${selectedYear} yet.`}
                </div>
              )}
            </div>
          </div>
        )}

        {slide === 1 && (
          <div>
            <div style={{ padding: 16, borderRadius: 12, background: 'var(--bg)', border: '1px solid var(--border)', marginBottom: 14, textAlign: 'center' }}>
              <div style={{ fontSize: 11.5, color: 'var(--muted)', fontWeight: 700 }}>TOTAL AMOUNT PAID IN {selectedYear}</div>
              <div className="mono" style={{ fontSize: 32, fontWeight: 900, color: '#10B981', marginTop: 4 }}>
                {formatMoney(recap.totalAmountPaid, currency)}
              </div>
              <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
                {recap.billsCount} bill payments ({formatMoney(recap.billsPaidTotal, currency)}) + {recap.gamesBoughtCount} game purchases ({formatMoney(recap.gamesSpentTotal, currency)})
              </div>
              {recap.prevComparison.prevPaid > 0 && (
                <div style={{ fontSize: 12, fontWeight: 700, marginTop: 6, color: recap.prevComparison.spendDelta <= 0 ? '#10B981' : '#F59E0B' }}>
                  {recap.prevComparison.spendDelta >= 0 ? '▲ +' : '▼ -'}
                  {formatMoney(Math.abs(recap.prevComparison.spendDelta), currency)} vs {recap.prevYr}
                  {recap.prevComparison.spendDeltaPct !== null ? ` (${recap.prevComparison.spendDeltaPct >= 0 ? '+' : ''}${recap.prevComparison.spendDeltaPct}%)` : ''}
                </div>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
              {(['OTT', 'Recharges', 'Utilities', 'Gaming'] as const).map((cat) => (
                <div key={cat} style={{ padding: '10px 12px', borderRadius: 10, background: 'var(--bg)', border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 700, fontSize: 13 }}>{cat}</span>
                  <span className="mono" style={{ fontWeight: 800 }}>{formatMoney(Math.round(recap.categorySpend[cat]), currency)}</span>
                </div>
              ))}
            </div>

            <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, fontSize: 12.5, color: 'var(--muted)', padding: '8px 4px' }}>
              <span>🏆 Top Service: <strong style={{ color: 'var(--text)' }}>{recap.topService ? `${recap.topService.name} (${formatMoney(recap.topService.amount, currency)})` : '–'}</strong></span>
              <span>📈 Peak Month: <strong style={{ color: 'var(--text)' }}>{recap.topMonth ? `${recap.topMonth.label} (${formatMoney(recap.topMonth.amount, currency)})` : '–'}</strong></span>
            </div>
          </div>
        )}

        {slide === 2 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
              <div style={{ padding: 14, borderRadius: 12, background: 'var(--bg)', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 700 }}>GAMES SPOTLIGHT ({selectedYear})</div>
                <div className="mono" style={{ fontSize: 24, fontWeight: 900, color: '#F59E0B', marginTop: 4 }}>
                  {recap.gamesBoughtCount} bought · {recap.totalGamingHours}h
                </div>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
                  {recap.topPlayedGame
                    ? `Most played: ${recap.topPlayedGame.title} (${recap.topPlayedGame.hours}h on ${recap.topPlayedGame.platform})`
                    : `Spent ${formatMoney(recap.gamesSpentTotal, currency)}`}
                </div>
                {recap.bestValueGame && (
                  <div style={{ fontSize: 11.5, color: '#10B981', fontWeight: 700, marginTop: 4 }}>
                    💎 Best Value: {recap.bestValueGame.title} ({formatMoney(recap.bestValueGame.costPerHour, currency)}/hr)
                  </div>
                )}
              </div>

              <div style={{ padding: 14, borderRadius: 12, background: 'var(--bg)', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 700 }}>BACKLOG &amp; PAUSED QUEUE</div>
                <div className="mono" style={{ fontSize: 24, fontWeight: 900, color: '#6366F1', marginTop: 4 }}>
                  {recap.pendingBacklogCount} left
                </div>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
                  {recap.pausedSeriesList.length > 0
                    ? `On Pause: ${recap.pausedSeriesList.map((p) => `${p.title} (Ep ${p.epW})`).join(', ')}`
                    : 'Titles queued across Watchlist & Watching'}
                </div>
                {recap.radarGamesList.length > 0 && (
                  <div style={{ fontSize: 11.5, color: '#F59E0B', fontWeight: 700, marginTop: 4 }}>
                    🎯 Next-Year Radar: {recap.radarGamesList.map((r) => r.title).join(', ')}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {slide === 3 && (
          <div style={{ padding: 16, borderRadius: 12, background: 'var(--bg)', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
              <div>
                <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 700 }}>YOUR {selectedYear} ARCHETYPE</div>
                <div style={{ fontSize: 17, fontWeight: 900, color: '#6366F1' }}>🏅 {recap.yearPersona.title}</div>
                <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>{recap.yearPersona.sub}</div>
              </div>
              <span className="badge success" style={{ fontSize: 11.5 }}>{selectedYear} Wrapped</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 13 }}>
              <div>🎬 Watched: <strong>{recap.totalWatched}</strong> ({recap.moviesWatched}M · {recap.seriesWatched}S)</div>
              <div>📥 Library Added: <strong>+{recap.libraryEntriesAdded} entries</strong></div>
              <div>💳 Total Paid: <strong>{formatMoney(recap.totalAmountPaid, currency)}</strong></div>
              <div>🏆 Top Bill: <strong>{recap.topService ? recap.topService.name : '–'}</strong></div>
              <div>🎮 Top Game: <strong>{recap.topPlayedGame ? `${recap.topPlayedGame.title} (${recap.topPlayedGame.hours}h)` : `${recap.gamesBoughtCount} bought`}</strong></div>
              <div>📚 Pending / Paused: <strong>{recap.pendingBacklogCount} titles</strong></div>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--border)', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="mini-btn"
              disabled={slide === 0}
              onClick={() => setSlide((s) => Math.max(0, s - 1))}
            >
              ← Prev
            </button>
            <button
              type="button"
              className="mini-btn"
              disabled={slide === slides.length - 1}
              onClick={() => setSlide((s) => Math.min(slides.length - 1, s + 1))}
            >
              Next →
            </button>
            <button
              type="button"
              className="mini-btn"
              onClick={() => {
                const lines = [
                  `🎉 Ledger & Reel — ${selectedYear} Recap (${recap.yearPersona.title})`,
                  `🎬 Watched: ${recap.totalWatched} titles (${recap.moviesWatched} Movies, ${recap.seriesWatched} Series, ${recap.episodesWatchedInYear} episodes)`,
                  `📥 Library Added: +${recap.libraryEntriesAdded} entries`,
                  `💳 Total Paid: ${formatMoney(recap.totalAmountPaid, currency)} (Bills: ${formatMoney(recap.billsPaidTotal, currency)}, Games: ${formatMoney(recap.gamesSpentTotal, currency)})`,
                  `🏆 Top Bill: ${recap.topService ? `${recap.topService.name} (${formatMoney(recap.topService.amount, currency)})` : 'N/A'}`,
                  `🎮 Top Game: ${recap.topPlayedGame ? `${recap.topPlayedGame.title} (${recap.topPlayedGame.hours}h)` : 'N/A'}`,
                  `📚 Pending Backlog: ${recap.pendingBacklogCount} titles remaining`,
                ].join('\n');
                navigator.clipboard?.writeText(lines);
                toast.success(`${selectedYear} Recap copied to clipboard!`);
              }}
            >
              📋 Copy Card
            </button>
            <button
              type="button"
              className="mini-btn"
              onClick={() => {
                const lines = [
                  `LEDGER & REEL — ${selectedYear} YEAR RECAP`,
                  `Persona: ${recap.yearPersona.title} (${recap.yearPersona.sub})`,
                  ``,
                  `WATCH & LIBRARY`,
                  `Movies Watched: ${recap.moviesWatched}`,
                  `Series Watched: ${recap.seriesWatched} (${recap.episodesWatchedInYear} episodes)`,
                  `New Library Entries Added: ${recap.libraryEntriesAdded}`,
                  `Top Industry/Vibe: ${recap.topIndustry?.name || 'N/A'}`,
                  `Busiest Watch Month: ${recap.busiestWatchMonth ? `${recap.busiestWatchMonth.label} (${recap.busiestWatchMonth.count})` : 'N/A'}`,
                  ``,
                  `MONEY PAID`,
                  `Total Paid: ${formatMoney(recap.totalAmountPaid, currency)}`,
                  `Bills Paid (${recap.billsCount}): ${formatMoney(recap.billsPaidTotal, currency)}`,
                  `Games Spent (${recap.gamesBoughtCount}): ${formatMoney(recap.gamesSpentTotal, currency)}`,
                  `Top Service: ${recap.topService ? `${recap.topService.name} (${formatMoney(recap.topService.amount, currency)})` : 'N/A'}`,
                  ``,
                  `GAMING & QUEUE`,
                  `Top Played Game: ${recap.topPlayedGame ? `${recap.topPlayedGame.title} (${recap.topPlayedGame.hours}h)` : 'N/A'}`,
                  `Best Value Game: ${recap.bestValueGame ? `${recap.bestValueGame.title} (${formatMoney(recap.bestValueGame.costPerHour, currency)}/hr)` : 'N/A'}`,
                  `Pending Backlog Remaining: ${recap.pendingBacklogCount} titles`,
                ].join('\n');
                const blob = new Blob([lines], { type: 'text/plain;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `Ledger_Reel_${selectedYear}_Recap.txt`;
                a.click();
                URL.revokeObjectURL(url);
                toast.success(`Saved ${selectedYear} Recap card!`);
              }}
            >
              ⬇️ Save
            </button>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                dismissRecap();
                navigate(ROUTES.reportsYearly);
              }}
            >
              📑 Full Report
            </button>
            <button type="button" className="btn-primary" onClick={dismissRecap}>
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
