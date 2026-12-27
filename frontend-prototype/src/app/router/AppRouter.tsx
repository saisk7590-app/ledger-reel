import { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Shell } from '../Shell';
import { ROUTES } from './routes';

const lazyScreen = <T extends Record<string, any>>(
  loader: () => Promise<T>,
  exportName: keyof T
) =>
  lazy(async () => {
    const mod = await loader();
    return { default: mod[exportName] };
  });

const HomeScreen = lazyScreen(() => import('@modules/home'), 'HomeScreen');
const TimelineScreen = lazyScreen(() => import('@modules/home'), 'TimelineScreen');
const DashboardScreen = lazyScreen(() => import('@modules/home'), 'DashboardScreen');
const AnalyticsScreen = lazyScreen(() => import('@modules/home'), 'AnalyticsScreen');
const StatsScreen = lazyScreen(() => import('@modules/home'), 'StatsScreen');

const ReportsScreen = lazyScreen(() => import('@modules/reports'), 'ReportsScreen');

const TrackerDashboardScreen = lazyScreen(() => import('@modules/tracker'), 'TrackerDashboardScreen');
const TrackerAnalyticsScreen = lazyScreen(() => import('@modules/tracker'), 'TrackerAnalyticsScreen');
const TrackerStatsScreen = lazyScreen(() => import('@modules/tracker'), 'TrackerStatsScreen');
const LibraryScreen = lazyScreen(() => import('@modules/tracker'), 'LibraryScreen');
const WatchLogScreen = lazyScreen(() => import('@modules/tracker'), 'WatchLogScreen');
const TitleDetailScreen = lazyScreen(() => import('@modules/tracker'), 'TitleDetailScreen');
const FranchiseScreen = lazyScreen(() => import('@modules/tracker'), 'FranchiseScreen');

const BillsDashboardScreen = lazyScreen(() => import('@modules/bills'), 'BillsDashboardScreen');
const BillsAnalyticsScreen = lazyScreen(() => import('@modules/bills'), 'BillsAnalyticsScreen');
const BillsStatsScreen = lazyScreen(() => import('@modules/bills'), 'BillsStatsScreen');
const ServicesScreen = lazyScreen(() => import('@modules/bills'), 'ServicesScreen');
const ServiceDetailScreen = lazyScreen(() => import('@modules/bills'), 'ServiceDetailScreen');
const BillLogScreen = lazyScreen(() => import('@modules/bills'), 'BillLogScreen');
const BillsRemindersScreen = lazyScreen(() => import('@modules/bills'), 'RemindersScreen');

const GamesDashboardScreen = lazyScreen(() => import('@modules/games'), 'GamesDashboardScreen');
const GamesAnalyticsScreen = lazyScreen(() => import('@modules/games'), 'GamesAnalyticsScreen');
const GamesStatsScreen = lazyScreen(() => import('@modules/games'), 'GamesStatsScreen');
const GamesLibraryScreen = lazyScreen(() => import('@modules/games'), 'GamesLibraryScreen');
const PlayLogScreen = lazyScreen(() => import('@modules/games'), 'PlayLogScreen');
const PurchaseLogScreen = lazyScreen(() => import('@modules/games'), 'PurchaseLogScreen');
const GameDetailScreen = lazyScreen(() => import('@modules/games'), 'GameDetailScreen');
const GamesRemindersScreen = lazyScreen(() => import('@modules/games'), 'GamesRemindersScreen');

const MoviesWorkspaceScreen = lazyScreen(() => import('@modules/workspaces'), 'MoviesWorkspaceScreen');
const GamesWorkspaceScreen = lazyScreen(() => import('@modules/workspaces'), 'GamesWorkspaceScreen');

const SettingsScreen = lazyScreen(() => import('@modules/settings'), 'SettingsScreen');
const MasterDataScreen = lazyScreen(() => import('@modules/masterdata'), 'MasterDataScreen');

function RouteFallback() {
  return (
    <div className="page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 260, color: 'var(--muted)', fontSize: 13 }}>
      Loading view...
    </div>
  );
}

export function AppRouter() {
  return (
    <Shell>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path={ROUTES.home} element={<HomeScreen />} />
          <Route path={ROUTES.timeline} element={<TimelineScreen />} />
          <Route path={ROUTES.globalDashboard} element={<DashboardScreen />} />
          <Route path={ROUTES.globalAnalytics} element={<AnalyticsScreen />} />
          <Route path={ROUTES.globalStats} element={<StatsScreen />} />

          <Route path={ROUTES.reportsSummary} element={<ReportsScreen mode="summary" defaultTab="quarterly" />} />
          <Route path={ROUTES.reportsDetailed} element={<ReportsScreen mode="reports" defaultTab="quarterly" />} />
          <Route path={ROUTES.reportsQuarterly} element={<ReportsScreen mode="reports" defaultTab="quarterly" />} />
          <Route path={ROUTES.reportsHalfYearly} element={<ReportsScreen mode="reports" defaultTab="half-yearly" />} />
          <Route path={ROUTES.reportsYearly} element={<ReportsScreen mode="reports" defaultTab="yearly" />} />

          <Route path={ROUTES.trackerDashboard} element={<TrackerDashboardScreen />} />
          <Route path={ROUTES.trackerAnalytics} element={<TrackerAnalyticsScreen />} />
          <Route path={ROUTES.trackerStats} element={<TrackerStatsScreen />} />
          <Route path={ROUTES.trackerLibrary} element={<LibraryScreen />} />
          <Route path={ROUTES.trackerWatchlist} element={<Navigate to="/tracker/library?status=watchlist" replace />} />
          <Route path={ROUTES.trackerWatchLog} element={<WatchLogScreen />} />
          <Route path={ROUTES.trackerTitleDetail} element={<TitleDetailScreen />} />
          <Route path={ROUTES.trackerFranchise} element={<FranchiseScreen />} />

          <Route path={ROUTES.billsDashboard} element={<BillsDashboardScreen />} />
          <Route path={ROUTES.billsAnalytics} element={<BillsAnalyticsScreen />} />
          <Route path={ROUTES.billsStats} element={<BillsStatsScreen />} />
          <Route path={ROUTES.billsServices} element={<ServicesScreen />} />
          <Route path={ROUTES.billsServiceDetail} element={<ServiceDetailScreen />} />
          <Route path={ROUTES.billsLog} element={<BillLogScreen />} />
          <Route path={ROUTES.billsReminders} element={<BillsRemindersScreen />} />

          <Route path={ROUTES.gamesDashboard} element={<GamesDashboardScreen />} />
          <Route path={ROUTES.gamesAnalytics} element={<GamesAnalyticsScreen />} />
          <Route path={ROUTES.gamesStats} element={<GamesStatsScreen />} />
          <Route path={ROUTES.gamesLibrary} element={<GamesLibraryScreen />} />
          <Route path={ROUTES.gamesPlayLog} element={<PlayLogScreen />} />
          <Route path={ROUTES.gamesPurchaseLog} element={<PurchaseLogScreen />} />
          <Route path={ROUTES.gamesDetail} element={<GameDetailScreen />} />
          <Route path={ROUTES.gamesReminders} element={<GamesRemindersScreen />} />

          <Route path={ROUTES.workspaceMovies} element={<MoviesWorkspaceScreen />} />
          <Route path={ROUTES.workspaceGames} element={<GamesWorkspaceScreen />} />

          <Route path={ROUTES.settings} element={<SettingsScreen />} />
          <Route path={ROUTES.masterData} element={<MasterDataScreen />} />
        </Routes>
      </Suspense>
    </Shell>
  );
}
