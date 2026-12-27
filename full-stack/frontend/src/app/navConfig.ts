import {
  Home, Clock, LayoutGrid, TrendingUp, List,
  Film, Tv, Gamepad2, Settings, Database, FileBarChart2,
} from 'lucide-react';
import { ROUTES } from './router/routes';

export interface NavItem {
  label: string;
  path: string;
  icon?: typeof Home;
}
export interface NavSection {
  label: string | null;
  items: NavItem[];
}

// Mirrors the original prototype's sidebar sections/order.
export const NAV_SECTIONS: NavSection[] = [
  {
    label: 'Overview',
    items: [
      { label: 'Home', path: ROUTES.home, icon: Home },
      { label: 'Timeline', path: ROUTES.timeline, icon: Clock },
      { label: 'Dashboard', path: ROUTES.globalDashboard, icon: LayoutGrid },
      { label: 'Analytics', path: ROUTES.globalAnalytics, icon: TrendingUp },
      { label: 'Stats', path: ROUTES.globalStats, icon: List },
    ],
  },
  {
    label: 'Reports',
    items: [
      { label: 'Summary', path: ROUTES.reportsSummary, icon: FileBarChart2 },
      { label: 'Reports', path: ROUTES.reportsDetailed },
    ],
  },
  {
    label: 'Tracker',
    items: [
      { label: 'Dashboard', path: ROUTES.trackerDashboard, icon: Film },
      { label: 'Analytics', path: ROUTES.trackerAnalytics },
      { label: 'Stats', path: ROUTES.trackerStats },
      { label: 'Library', path: ROUTES.trackerLibrary },
      { label: 'Watchlist', path: ROUTES.trackerWatchlist },
      { label: 'Watch Log', path: ROUTES.trackerWatchLog },
    ],
  },
  {
    label: 'Bills',
    items: [
      { label: 'Dashboard', path: ROUTES.billsDashboard, icon: List },
      { label: 'Analytics', path: ROUTES.billsAnalytics },
      { label: 'Stats', path: ROUTES.billsStats },
      { label: 'Services', path: ROUTES.billsServices },
      { label: 'Bill Log', path: ROUTES.billsLog },
      { label: 'Reminders', path: ROUTES.billsReminders },
    ],
  },
  {
    label: 'Games',
    items: [
      { label: 'Dashboard', path: ROUTES.gamesDashboard, icon: Gamepad2 },
      { label: 'Analytics', path: ROUTES.gamesAnalytics },
      { label: 'Stats', path: ROUTES.gamesStats },
      { label: 'Library', path: ROUTES.gamesLibrary },
      { label: 'Play Log', path: ROUTES.gamesPlayLog },
      { label: 'Purchase Log', path: ROUTES.gamesPurchaseLog },
      { label: 'Reminders', path: ROUTES.gamesReminders },
    ],
  },
  {
    label: 'Workspaces',
    items: [
      { label: 'Movies', path: ROUTES.workspaceMovies, icon: Film },
      { label: 'Games', path: ROUTES.workspaceGames, icon: Tv },
    ],
  },
  {
    label: null,
    items: [
      { label: 'Settings', path: ROUTES.settings, icon: Settings },
      { label: 'Master Data', path: ROUTES.masterData, icon: Database },
    ],
  },
];
