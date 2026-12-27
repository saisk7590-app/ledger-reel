import React, { ReactNode, useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { ModalRoot } from '@components/modals/ModalRoot';
import { useAppStore, formatMoney, formatDateShort } from '@data/store/useAppStore';
import { ROUTES } from './router/routes';
import { getActiveRecapInfo, computeAnnualRecap } from '@utils/executiveInsights';

export function Shell({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const {
    trackerLib,
    gamesLib,
    gamesPurchases,
    billsServices,
    billsLog,
    notesTracker,
    billsCustomReminders,
    gamesCustomReminders,
    gamesComingSoon,
    offersList,
    notifPrefs,
    currency,
    dateFormat,
    activeModal,
    openModal,
    closeModal,
    dbConnected,
    isSyncing,
    dbError,
    dbStats,
    fetchBillsFromDb,
    fetchTrackerFromDb,
    fetchGamesFromDb,
    fetchMasterDataFromDb,
    fetchSettingsFromDb,
  } = useAppStore();

  const syncAll = () => {
    fetchBillsFromDb();
    fetchTrackerFromDb();
    fetchGamesFromDb();
    fetchMasterDataFromDb();
    fetchSettingsFromDb();
  };

  // Initial and periodic fetch from PostgreSQL backend
  useEffect(() => {
    syncAll();
    const interval = setInterval(() => {
      syncAll();
    }, 20000);
    return () => clearInterval(interval);
  }, [fetchBillsFromDb, fetchTrackerFromDb, fetchGamesFromDb, fetchMasterDataFromDb, fetchSettingsFromDb]);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  // Notification panel state
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [notifTab, setNotifTab] = useState<'All' | 'Bills' | 'Offers' | 'Reminders' | 'System'>('All');
  const [dismissedNotifIds, setDismissedNotifIds] = useState<string[]>([]);

  const recapInfo = getActiveRecapInfo();
  const recapSummary = computeAnnualRecap(
    recapInfo.recapYear,
    trackerLib,
    billsServices,
    billsLog,
    gamesLib,
    gamesPurchases
  );

  // Auto-open Year Recap popup once during Dec 31 or all 31 days of January
  useEffect(() => {
    if (!recapInfo.isRecapSeason) return;
    try {
      const seenKey = `ledger_recap_seen_${recapInfo.recapYear}`;
      if (!localStorage.getItem(seenKey) && !activeModal) {
        const timer = setTimeout(() => {
          openModal('annualRecap', { year: recapInfo.recapYear });
        }, 700);
        return () => clearTimeout(timer);
      }
    } catch {
      // ignore storage errors
    }
  }, [recapInfo.isRecapSeason, recapInfo.recapYear, activeModal, openModal]);

  // Quick Add menu state
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);

  interface NotifItem {
    id: string;
    icon: string;
    text: string;
    detail: string;
    cat: string;
    linkPath?: string;
    onClick?: () => void;
  }

  // Compute notifications
  const billNotifications: NotifItem[] = [];
  if (notifPrefs.enabled && notifPrefs.bills) {
    billsServices.forEach((s) => {
      const hist = s.priceHistory;
      if (hist && hist.length >= 2) {
        const [prev, latest] = hist.slice(-2);
        if (latest.price > prev.price) {
          billNotifications.push({
            id: `bill_inc_${s.id}`,
            icon: '⚠️',
            text: `${s.name} price increased`,
            detail: `${formatMoney(prev.price, currency)} → ${formatMoney(latest.price, currency)}`,
            cat: 'Bills',
            linkPath: ROUTES.billsServices,
          });
        } else if (latest.price < prev.price) {
          billNotifications.push({
            id: `bill_dec_${s.id}`,
            icon: '🎉',
            text: `${s.name} price decreased`,
            detail: `${formatMoney(prev.price, currency)} → ${formatMoney(latest.price, currency)}`,
            cat: 'Bills',
            linkPath: ROUTES.billsServices,
          });
        }
      }
    });
    billsLog
      .filter((b) => b.status === 'Overdue')
      .forEach((b) => {
        billNotifications.push({
          id: `bill_overdue_${b.id}`,
          icon: '❌',
          text: `${b.service} bill is overdue`,
          detail: formatMoney(b.amount, currency),
          cat: 'Bills',
          linkPath: ROUTES.billsLog,
        });
      });
  }

  const renewalNotifications: NotifItem[] = [];
  if (notifPrefs.enabled && notifPrefs.renewals) {
    billsServices.forEach((s) => {
      const ren = s.nextRenewal || s.renewalDate;
      if (ren) {
        const daysToRenew = Math.round(
          (new Date(ren + 'T00:00:00').getTime() - new Date(new Date().toDateString()).getTime()) / 86400000,
        );
        if (daysToRenew <= 3 && daysToRenew >= 0) {
          renewalNotifications.push({
            id: `renew_${s.id}`,
            icon: '⏰',
            text: daysToRenew === 0 ? `${s.name} renews today` : `${s.name} renews in ${daysToRenew} day${daysToRenew > 1 ? 's' : ''}`,
            detail: `${formatMoney(s.cost, currency)} · ${s.cycle}`,
            cat: 'Bills',
            linkPath: ROUTES.billsReminders,
          });
        }
      }
    });
  }

  const offerNotifications: NotifItem[] = [];
  if (notifPrefs.enabled && notifPrefs.offers) {
    const today = new Date().toDateString();
    offersList.forEach((o) => {
      const start = new Date(o.startDate);
      const end = new Date(o.endDate);
      if (new Date(today) >= start && new Date(today) <= end) {
        offerNotifications.push({
          id: `offer_${o.id || o.title}`,
          icon: '🔥',
          text: o.title,
          detail: `Until ${formatDateShort(o.endDate, dateFormat)}${o.link ? ' · ' + o.link : ''}`,
          cat: 'Offers',
        });
      }
    });
  }

  const reminderNotifications: NotifItem[] = [];
  if (notifPrefs.enabled) {
    const getDaysLeftLabel = (dateStr: string) => {
      if (!dateStr) return '';
      const days = Math.round(
        (new Date(dateStr + 'T00:00:00').getTime() - new Date(new Date().toDateString()).getTime()) / 86400000,
      );
      if (days < 0) return `${Math.abs(days)} day${Math.abs(days) !== 1 ? 's' : ''} overdue`;
      if (days === 0) return 'today';
      return `${days} day${days !== 1 ? 's' : ''} left`;
    };

    billsCustomReminders.forEach((r) =>
      reminderNotifications.push({
        id: `br_${r.id || r.title}`,
        icon: '⏰',
        text: r.title,
        detail: `${formatDateShort(r.date, dateFormat)} · ${getDaysLeftLabel(r.date)}`,
        cat: 'Reminders',
        linkPath: ROUTES.billsReminders,
      }),
    );
    gamesCustomReminders.forEach((r) =>
      reminderNotifications.push({
        id: `gr_${r.id || r.title}`,
        icon: '🎮',
        text: r.title,
        detail: `${formatDateShort(r.date, dateFormat)} · ${getDaysLeftLabel(r.date)}`,
        cat: 'Reminders',
        linkPath: ROUTES.gamesReminders,
      }),
    );
    if (notifPrefs.releases) {
      gamesComingSoon
        .filter((g) => g.notify)
        .forEach((g) =>
          reminderNotifications.push({
            id: `rel_${g.title}`,
            icon: '🔔',
            text: `${g.title} releases`,
            detail: `Expected: ${g.expected}`,
            cat: 'Reminders',
            linkPath: ROUTES.gamesReminders,
          }),
        );
    }
  }

  const systemNotifications: NotifItem[] = dbConnected
    ? [
        {
          id: 'sys_db_conn',
          icon: '🐘',
          text: 'PostgreSQL Connected',
          detail: `Database: ledger_reel_db on localhost:5432 · ${billsServices.length} services synced`,
          cat: 'System',
          linkPath: ROUTES.settings,
        },
      ]
    : [
        {
          id: 'sys_db_off',
          icon: '⚠️',
          text: 'PostgreSQL Disconnected',
          detail: 'Backend offline. Run "python run.py" in full-stack/backend to connect.',
          cat: 'System',
          linkPath: ROUTES.settings,
        },
      ];

  const recapNotification: NotifItem = {
    id: `recap_${recapInfo.recapYear}`,
    icon: '🎉',
    text: recapInfo.isRecapSeason
      ? `Your ${recapInfo.recapYear} Year Recap is here!`
      : `${recapInfo.recapYear} Year Recap (Auto-launches Dec 31 – Jan 31)`,
    detail: `${recapSummary.totalWatched} watched · +${recapSummary.libraryEntriesAdded} library entries · ${formatMoney(recapSummary.totalAmountPaid, currency)} paid — Click to view`,
    cat: 'System',
    onClick: () => {
      setIsNotifOpen(false);
      openModal('annualRecap', { year: recapInfo.recapYear });
    },
  };

  const allNotifs = (notifPrefs.enabled
    ? [
        recapNotification,
        ...billNotifications,
        ...renewalNotifications,
        ...offerNotifications,
        ...reminderNotifications,
        ...systemNotifications,
      ]
    : [recapNotification]).filter((n) => !dismissedNotifIds.includes(n.id));

  const shownNotifs = notifTab === 'All' ? allNotifs : allNotifs.filter((n) => n.cat === notifTab);

  // Global search filtering
  const q = searchQuery.trim().toLowerCase();
  const searchResults: { label: string; items: { title: string; meta: string; onClick: () => void }[] }[] = [];
  if (q) {
    const tHits = trackerLib.filter((e) => e.title.toLowerCase().includes(q)).slice(0, 5);
    if (tHits.length) {
      searchResults.push({
        label: 'Tracker',
        items: tHits.map((e) => ({
          title: e.title,
          meta: `${e.type} · ${e.status}`,
          onClick: () => {
            navigate(ROUTES.trackerTitleDetail.replace(':id', String(e.id)));
            setIsSearchOpen(false);
            setSearchQuery('');
          },
        })),
      });
    }

    const gHits = gamesLib.filter((g) => g.title.toLowerCase().includes(q)).slice(0, 5);
    if (gHits.length) {
      searchResults.push({
        label: 'Games',
        items: gHits.map((g) => ({
          title: g.title,
          meta: `${g.platform} · ${g.status}`,
          onClick: () => {
            navigate(ROUTES.gamesDetail.replace(':id', String(g.id)));
            setIsSearchOpen(false);
            setSearchQuery('');
          },
        })),
      });
    }

    const sHits = billsServices.filter((s) => s.name.toLowerCase().includes(q)).slice(0, 5);
    if (sHits.length) {
      searchResults.push({
        label: 'Bills',
        items: sHits.map((s) => ({
          title: s.name,
          meta: `${s.category} · ${formatMoney(s.cost, currency)}/mo`,
          onClick: () => {
            navigate(ROUTES.billsServiceDetail.replace(':id', encodeURIComponent(s.name)));
            setIsSearchOpen(false);
            setSearchQuery('');
          },
        })),
      });
    }

    const nHits = notesTracker.filter((n) => n.note.toLowerCase().includes(q)).slice(0, 3);
    if (nHits.length) {
      searchResults.push({
        label: 'Notes',
        items: nHits.map((n) => {
          const t = trackerLib.find((x) => x.id === n.titleId);
          return {
            title: t ? t.title : 'Note',
            meta: n.note,
            onClick: () => {
              if (t) navigate(ROUTES.trackerTitleDetail.replace(':id', String(t.id)));
              else navigate(ROUTES.trackerLibrary);
              setIsSearchOpen(false);
              setSearchQuery('');
            },
          };
        }),
      });
    }
  }

  // Keyboard shortcut listener
  useEffect(() => {
    const handleKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        closeModal();
        setIsNotifOpen(false);
        setIsQuickAddOpen(false);
        setIsSearchOpen(false);
      }
      if (ev.ctrlKey || ev.metaKey) {
        if (ev.key === 'n' || ev.key === 'N') {
          ev.preventDefault();
          setIsQuickAddOpen((prev) => !prev);
        } else if (ev.key === 'f' || ev.key === 'F') {
          ev.preventDefault();
          searchRef.current?.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [closeModal]);

  // Click outside listener
  useEffect(() => {
    const handleClick = (ev: MouseEvent) => {
      const target = ev.target as HTMLElement;
      if (!target.closest('.search-box')) setIsSearchOpen(false);
      if (!target.closest('.bell-wrap')) setIsNotifOpen(false);
      if (!target.closest('#quickAddFab') && !target.closest('#quickAddMenu')) setIsQuickAddOpen(false);
    };
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);

  return (
    <div className="shell">
      <Sidebar />

      <div className="main">
        {/* TOPBAR */}
        <div className="topbar">
          <div className="search-box">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <path d="M21 21l-4.3-4.3" />
            </svg>
            <input
              ref={searchRef}
              id="globalSearch"
              placeholder="Search titles, games, bills..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setIsSearchOpen(Boolean(e.target.value.trim()));
              }}
              onFocus={() => {
                if (searchQuery.trim()) setIsSearchOpen(true);
              }}
            />
            {isSearchOpen && (
              <div
                id="globalSearchResults"
                className="search-results-panel open"
                style={{ left: 0, top: 'calc(100% + 8px)', width: 360, maxHeight: 400, overflowY: 'auto' }}
              >
                {!searchResults.length ? (
                  <div className="empty">No matches for "{searchQuery}"</div>
                ) : (
                  searchResults.map((sec, sIdx) => (
                    <div key={sIdx}>
                      <div className="fp-title" style={{ marginTop: sIdx > 0 ? 8 : 0 }}>
                        {sec.label}
                      </div>
                      {sec.items.map((item, iIdx) => (
                        <div
                          key={iIdx}
                          className="wl-row"
                          style={{ padding: '8px 10px', cursor: 'pointer' }}
                          onClick={item.onClick}
                        >
                          <div>
                            <div className="wl-title">{item.title}</div>
                            <div className="wl-meta">{item.meta}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          <div className="topbar-right" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {/* Database Connection Pill */}
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                padding: '4px 10px',
                borderRadius: 20,
                backgroundColor: dbConnected ? 'rgba(34, 197, 94, 0.12)' : 'rgba(239, 68, 68, 0.12)',
                border: `1px solid ${dbConnected ? 'rgba(34, 197, 94, 0.35)' : 'rgba(239, 68, 68, 0.35)'}`,
                fontSize: 12,
                fontWeight: 500,
                color: dbConnected ? '#15803d' : '#b91c1c',
                cursor: 'pointer',
                userSelect: 'none',
                transition: 'all 0.2s ease',
              }}
              title={
                dbConnected
                  ? `Connected to PostgreSQL database 'ledger_reel_db' (pgAdmin 4). ${billsServices.length} services, ${trackerLib.length} titles & ${gamesLib.length} games loaded. Click to refresh.`
                  : "Backend disconnected. PostgreSQL not reachable. Click to retry connection, or run 'python run.py' in full-stack/backend."
              }
              onClick={() => syncAll()}
            >
              <span
                style={{
                  display: 'inline-block',
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  backgroundColor: dbConnected ? '#22c55e' : '#ef4444',
                  boxShadow: dbConnected ? '0 0 6px rgba(34, 197, 94, 0.8)' : '0 0 6px rgba(239, 68, 68, 0.8)',
                }}
              />
              <span>
                {dbConnected
                  ? `PostgreSQL: Live (${billsServices.length} svcs · ${trackerLib.length} titles · ${gamesLib.length} games)`
                  : 'PostgreSQL: Offline'}
              </span>
              {isSyncing ? (
                <span style={{ fontSize: 11, opacity: 0.7 }}>...</span>
              ) : !dbConnected ? (
                <button
                  type="button"
                  style={{
                    marginLeft: 2,
                    padding: '1px 6px',
                    fontSize: 10,
                    fontWeight: 600,
                    backgroundColor: '#ef4444',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 4,
                    cursor: 'pointer',
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    syncAll();
                  }}
                >
                  Retry
                </button>
              ) : null}
            </div>

            <button
              className="mini-btn"
              onClick={() => openModal('annualRecap', { year: recapInfo.recapYear })}
              style={{
                padding: '6px 11px',
                fontSize: 12,
                fontWeight: 700,
                background: 'linear-gradient(135deg, rgba(79,70,229,0.14), rgba(236,72,153,0.14))',
                border: '1px solid rgba(99,102,241,0.35)',
                color: 'var(--text)',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
              }}
              title="View your Year Recap popup (auto-appears Dec 31 through Jan 31)"
            >
              🎉 {recapInfo.recapYear} Recap
            </button>

            <div
              className="bell-wrap"
              onClick={(e) => {
                e.stopPropagation();
                setIsSearchOpen(false);
                setIsNotifOpen((prev) => !prev);
              }}
            >
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2">
                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.7 21a2 2 0 0 1-3.4 0" />
              </svg>
              {allNotifs.length > 0 && (
                <div
                  className="bell-dot"
                  id="bellDot"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 10,
                    fontWeight: 700,
                    color: '#fff',
                    minWidth: 16,
                    height: 16,
                    borderRadius: 8,
                    background: '#ef4444',
                    top: -4,
                    right: -6,
                    padding: '0 4px',
                  }}
                >
                  {allNotifs.length}
                </div>
              )}

              {isNotifOpen && (
                <div
                  id="notifPanel"
                  className="search-results-panel open"
                  style={{
                    right: 0,
                    left: 'auto',
                    top: 'calc(100% + 12px)',
                    width: 380,
                    maxHeight: 460,
                    overflowY: 'auto',
                    boxShadow: '0 12px 32px rgba(0,0,0,0.3)',
                    borderRadius: 12,
                    border: '1px solid var(--border)',
                    padding: '14px',
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <div className="fp-title" style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>
                      Notifications ({allNotifs.length})
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {allNotifs.length > 0 && (
                        <button
                          className="mini-btn"
                          style={{ fontSize: 10.5 }}
                          onClick={() => setDismissedNotifIds(allNotifs.map((n) => n.id))}
                          title="Dismiss all notifications"
                        >
                          Clear all
                        </button>
                      )}
                      <button
                        className="mini-btn"
                        style={{ fontSize: 10.5 }}
                        onClick={() => {
                          setIsNotifOpen(false);
                          openModal('addOffer');
                        }}
                      >
                        + Add offer
                      </button>
                    </div>
                  </div>

                  <div className="filter-row" style={{ marginBottom: 12 }}>
                    {(['All', 'Bills', 'Offers', 'Reminders', 'System'] as const).map((t) => (
                      <button
                        key={t}
                        className={`chip ${notifTab === t ? 'active' : ''}`}
                        style={{ padding: '4px 10px', fontSize: 11 }}
                        onClick={() => setNotifTab(t)}
                      >
                        {t}
                      </button>
                    ))}
                  </div>

                  {shownNotifs.length ? (
                    shownNotifs.map((n, idx) => (
                      <div
                        className="wl-row"
                        style={{
                          padding: '10px 8px',
                          borderRadius: 8,
                          cursor: n.onClick || n.linkPath ? 'pointer' : 'default',
                          transition: 'background 0.15s ease',
                          marginBottom: 4,
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                        key={n.id || idx}
                        onClick={() => {
                          if (n.onClick) {
                            n.onClick();
                          } else if (n.linkPath) {
                            navigate(n.linkPath);
                            setIsNotifOpen(false);
                          }
                        }}
                      >
                        <div style={{ flex: 1, paddingRight: 8 }}>
                          <div className="wl-title" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                            <span>{n.icon}</span>
                            <span>{n.text}</span>
                          </div>
                          <div className="wl-meta" style={{ fontSize: 11.5, marginTop: 2 }}>
                            {n.detail}
                          </div>
                        </div>

                        <button
                          className="mini-btn"
                          style={{
                            padding: '1px 5px',
                            fontSize: 11,
                            color: 'var(--muted)',
                            border: 'none',
                            background: 'transparent',
                            cursor: 'pointer',
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            setDismissedNotifIds((prev) => [...prev, n.id]);
                          }}
                          title="Dismiss"
                        >
                          ✕
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="empty" style={{ padding: '24px 0' }}>
                      No notifications in this view.
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="profile">
              <div className="avatar">YD</div>
              <div>
                <div className="profile-name">Your Ledger</div>
                <div className="profile-sub">Personal use</div>
              </div>
            </div>
          </div>
        </div>

        {/* CONTENT */}
        <div className="content">{children}</div>

        {/* BOTTOM APP INFO BAR */}
        <div className="app-info-bar">
          <span>Copyright © Ledger &amp; Reel 2026. All Rights Reserved.</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <button
              onClick={() => openModal('about')}
              title="About"
              style={{
                background: 'none',
                border: '1px solid var(--border)',
                borderRadius: '50%',
                width: 18,
                height: 18,
                fontSize: 11,
                color: 'var(--muted)',
                cursor: 'pointer',
                lineHeight: 1,
                padding: 0,
              }}
            >
              ?
            </button>
            <span>Version: 1.0.0</span>
          </span>
        </div>
      </div>

      {/* QUICK ADD FAB (SPEED DIAL) */}
      <div style={{ position: 'fixed', bottom: 58, right: 88, zIndex: 90 }}>
        <button
          id="quickAddFab"
          onClick={(e) => {
            e.stopPropagation();
            setIsQuickAddOpen((prev) => !prev);
          }}
          title={isQuickAddOpen ? 'Close Quick Menu (Esc)' : '⚡ Quick Actions (Speed Dial)'}
          style={{
            width: 52,
            height: 52,
            borderRadius: '50%',
            background: isQuickAddOpen ? 'var(--danger, #EF4444)' : 'var(--card, #1e293b)',
            border: `2px solid ${isQuickAddOpen ? 'var(--danger, #EF4444)' : 'var(--border)'}`,
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.35)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'transform 0.2s ease, background 0.2s ease, border-color 0.2s ease',
            transform: isQuickAddOpen ? 'rotate(45deg)' : 'none',
          }}
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke={isQuickAddOpen ? '#fff' : 'var(--text)'}
            strokeWidth="2.5"
            strokeLinecap="round"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>

        {isQuickAddOpen && (
          <div
            id="quickAddMenu"
            style={{
              position: 'absolute',
              right: 0,
              bottom: 'calc(100% + 12px)',
              width: 250,
              background: 'var(--card, #1e293b)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              boxShadow: '0 16px 36px rgba(0, 0, 0, 0.45)',
              overflow: 'hidden',
              zIndex: 100,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 14px',
                background: 'var(--bg-subtle, rgba(255,255,255,0.03))',
                borderBottom: '1px solid var(--border)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 13 }}>⚡</span>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: 'var(--text)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                  }}
                >
                  Quick Actions
                </span>
              </div>
              <span
                className="badge"
                style={{ fontSize: 10, padding: '2px 6px', background: 'var(--accent-soft)', color: 'var(--accent)' }}
              >
                Speed Dial
              </span>
            </div>

            {/* SECTION 1: ENTERTAINMENT */}
            <div
              style={{
                padding: '8px 12px 4px',
                fontSize: 11,
                fontWeight: 700,
                color: 'var(--muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              🎬 Entertainment
            </div>
            <div
              className="quick-item"
              onClick={() => {
                setIsQuickAddOpen(false);
                openModal('addTitle');
              }}
              style={{
                padding: '7px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                cursor: 'pointer',
                fontSize: 13,
                color: 'var(--text)',
                transition: 'background 0.15s',
              }}
            >
              <span style={{ fontSize: 14 }}>🍿</span>
              <span>Add Movie / Web Series</span>
            </div>
            <div
              className="quick-item"
              onClick={() => {
                setIsQuickAddOpen(false);
                openModal('addNote', { kind: 'tracker' });
              }}
              style={{
                padding: '7px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                cursor: 'pointer',
                fontSize: 13,
                color: 'var(--text)',
                transition: 'background 0.15s',
              }}
            >
              <span style={{ fontSize: 14 }}>📝</span>
              <span>Tracker Note</span>
            </div>

            {/* SECTION 2: GAMING */}
            <div
              style={{
                padding: '8px 12px 4px',
                fontSize: 11,
                fontWeight: 700,
                color: 'var(--muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                borderTop: '1px solid var(--border)',
                marginTop: 4,
              }}
            >
              🎮 Gaming Vault
            </div>
            <div
              className="quick-item"
              onClick={() => {
                setIsQuickAddOpen(false);
                openModal('addGame');
              }}
              style={{
                padding: '7px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                cursor: 'pointer',
                fontSize: 13,
                color: 'var(--text)',
                transition: 'background 0.15s',
              }}
            >
              <span style={{ fontSize: 14 }}>🎮</span>
              <span>Add Game / Radar Title</span>
            </div>
            <div
              className="quick-item"
              onClick={() => {
                setIsQuickAddOpen(false);
                openModal('addPlayEntry');
              }}
              style={{
                padding: '7px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                cursor: 'pointer',
                fontSize: 13,
                color: 'var(--text)',
                transition: 'background 0.15s',
              }}
            >
              <span style={{ fontSize: 14 }}>⏱️</span>
              <span>Log Play Hours</span>
            </div>
            <div
              className="quick-item"
              onClick={() => {
                setIsQuickAddOpen(false);
                openModal('logPurchase');
              }}
              style={{
                padding: '7px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                cursor: 'pointer',
                fontSize: 13,
                color: 'var(--text)',
                transition: 'background 0.15s',
              }}
            >
              <span style={{ fontSize: 14 }}>🎯</span>
              <span>Log Game Purchase</span>
            </div>

            {/* SECTION 3: BILLS & RECHARGES */}
            <div
              style={{
                padding: '8px 12px 4px',
                fontSize: 11,
                fontWeight: 700,
                color: 'var(--muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                borderTop: '1px solid var(--border)',
                marginTop: 4,
              }}
            >
              💳 Bills &amp; Utilities
            </div>
            <div
              className="quick-item"
              onClick={() => {
                setIsQuickAddOpen(false);
                openModal('logPayment');
              }}
              style={{
                padding: '7px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                cursor: 'pointer',
                fontSize: 13,
                color: 'var(--text)',
                transition: 'background 0.15s',
              }}
            >
              <span style={{ fontSize: 14 }}>💳</span>
              <span>Log Bill Payment</span>
            </div>
            <div
              className="quick-item"
              onClick={() => {
                setIsQuickAddOpen(false);
                openModal('addService');
              }}
              style={{
                padding: '7px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                cursor: 'pointer',
                fontSize: 13,
                color: 'var(--text)',
                transition: 'background 0.15s',
              }}
            >
              <span style={{ fontSize: 14 }}>🧾</span>
              <span>Add Tracked Service</span>
            </div>
            <div
              className="quick-item"
              onClick={() => {
                setIsQuickAddOpen(false);
                openModal('addReminder');
              }}
              style={{
                padding: '7px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                cursor: 'pointer',
                fontSize: 13,
                color: 'var(--text)',
                transition: 'background 0.15s',
              }}
            >
              <span style={{ fontSize: 14 }}>⏰</span>
              <span>Set Bill Reminder</span>
            </div>

            <div
              style={{
                padding: '6px 14px',
                background: 'var(--bg-subtle, rgba(255,255,255,0.03))',
                borderTop: '1px solid var(--border)',
                fontSize: 11,
                color: 'var(--muted)',
                textAlign: 'center',
                marginTop: 4,
              }}
            >
              Click outside to close
            </div>
          </div>
        )}
      </div>

      {/* AI ASSISTANT FAB (EXECUTIVE COPILOT) */}
      <div style={{ position: 'fixed', bottom: 58, right: 26, zIndex: 90 }}>
        <button
          id="aiFab"
          onClick={() => openModal('aiStub')}
          title="✨ AI Executive Copilot (Instant Portfolio Intelligence)"
          style={{
            position: 'relative',
            width: 52,
            height: 52,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #6366F1, #8B5CF6, #EC4899)',
            border: 'none',
            boxShadow: '0 8px 24px rgba(99, 102, 241, 0.45)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'transform 0.2s ease, box-shadow 0.2s ease',
          }}
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#fff"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 3l1.9 4.6L18.5 9l-4.6 1.9L12 15.5l-1.9-4.6L5.5 9l4.6-1.9z" />
            <path d="M19 14l.9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9z" />
          </svg>
          <span
            style={{
              position: 'absolute',
              top: 2,
              right: 2,
              width: 10,
              height: 10,
              borderRadius: '50%',
              backgroundColor: '#22c55e',
              border: '2px solid #0f172a',
              boxShadow: '0 0 6px #22c55e',
            }}
            title="Copilot Live Synced"
          />
        </button>
      </div>

      {/* GLOBAL MODAL ROOT */}
      <ModalRoot />
    </div>
  );
}
