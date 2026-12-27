import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { ROUTES } from './router/routes';

function IconSvg({ name }: { name: string }) {
  const icons: Record<string, string> = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    trend: '<polyline points="3 17 9 11 13 15 21 6"/><polyline points="14 6 21 6 21 13"/>',
    list: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>',
    report: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="8" y2="17"/><line x1="12" y1="11" x2="12" y2="17"/><line x1="16" y1="15" x2="16" y2="17"/>',
  };
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      dangerouslySetInnerHTML={{ __html: icons[name] || '' }}
    />
  );
}

interface NavItemDef {
  name: string;
  path: string;
  icon?: string;
  exact?: boolean;
}

interface NavSectionDef {
  label: string | null;
  items: NavItemDef[];
}

const NAV_CONFIG: NavSectionDef[] = [
  {
    label: 'Overview',
    items: [
      { name: 'Home', path: ROUTES.home, icon: 'home', exact: true },
      { name: 'Timeline', path: ROUTES.timeline, icon: 'clock' },
      { name: 'Dashboard', path: ROUTES.globalDashboard, icon: 'grid' },
      { name: 'Analytics', path: ROUTES.globalAnalytics, icon: 'trend' },
      { name: 'Stats', path: ROUTES.globalStats, icon: 'list' },
    ],
  },
  {
    label: 'Reports',
    items: [
      { name: 'Summary', path: ROUTES.reportsSummary, icon: 'report' },
      { name: 'Reports', path: ROUTES.reportsDetailed, icon: 'list' },
    ],
  },
  {
    label: 'Tracker',
    items: [
      { name: 'Dashboard', path: ROUTES.trackerDashboard, exact: true },
      { name: 'Analytics', path: ROUTES.trackerAnalytics },
      { name: 'Stats', path: ROUTES.trackerStats },
      { name: 'Library', path: ROUTES.trackerLibrary },
      { name: 'Watch Log', path: ROUTES.trackerWatchLog },
    ],
  },
  {
    label: 'Bills',
    items: [
      { name: 'Dashboard', path: ROUTES.billsDashboard, exact: true },
      { name: 'Analytics', path: ROUTES.billsAnalytics },
      { name: 'Stats', path: ROUTES.billsStats },
      { name: 'Services', path: ROUTES.billsServices },
      { name: 'Bill Log', path: ROUTES.billsLog },
      { name: 'Reminders', path: ROUTES.billsReminders },
    ],
  },
  {
    label: 'Games',
    items: [
      { name: 'Dashboard', path: ROUTES.gamesDashboard, exact: true },
      { name: 'Analytics', path: ROUTES.gamesAnalytics },
      { name: 'Stats', path: ROUTES.gamesStats },
      { name: 'Library', path: ROUTES.gamesLibrary },
      { name: 'Play Log', path: ROUTES.gamesPlayLog },
      { name: 'Purchase Log', path: ROUTES.gamesPurchaseLog },
      { name: 'Reminders', path: ROUTES.gamesReminders },
    ],
  },
  {
    label: 'Workspaces',
    items: [
      { name: 'Movies', path: ROUTES.workspaceMovies },
      { name: 'Games', path: ROUTES.workspaceGames },
    ],
  },
  {
    label: 'System',
    items: [
      { name: 'Settings', path: ROUTES.settings },
      { name: 'Master Data', path: ROUTES.masterData },
    ],
  },
];

export function Sidebar() {
  const navigate = useNavigate();
  const [flyoutOpen, setFlyoutOpen] = useState(false);
  const [flyoutTop, setFlyoutTop] = useState(160);

  useEffect(() => {
    const handleDocClick = () => setFlyoutOpen(false);
    window.addEventListener('click', handleDocClick);
    return () => window.removeEventListener('click', handleDocClick);
  }, []);

  const openFlyout = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    setFlyoutTop(Math.max(16, rect.top));
    setFlyoutOpen(!flyoutOpen);
  };

  return (
    <div className="sidebar">
      <div className="brand">
        <div className="brand-icon">
          <svg
            width="19"
            height="19"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#fff"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
          </svg>
        </div>
        <div>
          <div className="brand-name">Ledger &amp; Reel</div>
          <div className="brand-sub">Personal admin</div>
        </div>
      </div>

      <div id="navContainer">
        {NAV_CONFIG.map((sec, secIdx) => (
          <div key={secIdx} className={`nav-group${secIdx > 0 && sec.label ? ' divider' : ''}`}>
            {sec.label && <div className="nav-label">{sec.label}</div>}
            {sec.items.map((item, itemIdx) => (
              <div key={itemIdx} style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <NavLink
                  to={item.path}
                  end={item.exact}
                  className={({ isActive }) => `nav-item${isActive ? ' active' : ''}${item.icon ? '' : ' sub'}`}
                  style={{ flex: 1 }}
                >
                  {item.icon && <IconSvg name={item.icon} />}
                  <span>{item.name}</span>
                </NavLink>
                {item.name === 'Library' && (
                  <button
                    type="button"
                    title="Active Catalogs & Universes"
                    onClick={openFlyout}
                    style={{
                      position: 'absolute',
                      right: 6,
                      background: 'none',
                      border: 'none',
                      color: 'var(--muted)',
                      fontSize: 12,
                      cursor: 'pointer',
                      padding: '2px 4px',
                      borderRadius: 4,
                    }}
                  >
                    ⊞
                  </button>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>

      {flyoutOpen && (
        <div
          className="flyout-popup"
          style={{ top: flyoutTop, left: 254 }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flyout-header">Active Catalogs</div>
          <div
            className="flyout-item"
            onClick={() => {
              navigate('/tracker/library?catalog=hollywood');
              setFlyoutOpen(false);
            }}
          >
            <span>🎬</span> Hollywood
          </div>
          <div
            className="flyout-item"
            onClick={() => {
              navigate('/tracker/library?catalog=indian');
              setFlyoutOpen(false);
            }}
          >
            <span>🇮🇳</span> Indian Cinema
          </div>
          <div
            className="flyout-item"
            onClick={() => {
              navigate('/tracker/library?catalog=tv_dramas');
              setFlyoutOpen(false);
            }}
          >
            <span>📺</span> TV Dramas &amp; Shows
          </div>
          <div
            className="flyout-item"
            onClick={() => {
              navigate('/tracker/library?catalog=anime');
              setFlyoutOpen(false);
            }}
          >
            <span>⛩️</span> Anime
          </div>
          <div
            className="flyout-item"
            onClick={() => {
              navigate('/tracker/library?catalog=western_anime');
              setFlyoutOpen(false);
            }}
          >
            <span>🤠</span> Western Anime
          </div>
          <div className="flyout-divider" />
          <div
            className="flyout-item"
            onClick={() => {
              navigate('/tracker/library?catalog=franchises');
              setFlyoutOpen(false);
            }}
          >
            <span>📂</span> Franchises &amp; Universes
          </div>
        </div>
      )}
    </div>
  );
}
