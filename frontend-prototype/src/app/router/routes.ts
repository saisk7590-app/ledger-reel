// Central route path constants — screens and nav both reference these,
// so a path never needs to be typed as a raw string in two places.

export const ROUTES = {
  home: '/',
  timeline: '/timeline',
  globalDashboard: '/dashboard',
  globalAnalytics: '/analytics',
  globalStats: '/stats',

  reportsSummary: '/reports/summary',
  reportsDetailed: '/reports/details',
  reportsQuarterly: '/reports/quarterly',
  reportsHalfYearly: '/reports/half-yearly',
  reportsYearly: '/reports/yearly',

  trackerDashboard: '/tracker',
  trackerAnalytics: '/tracker/analytics',
  trackerStats: '/tracker/stats',
  trackerLibrary: '/tracker/library',
  trackerWatchlist: '/tracker/watchlist',
  trackerWatchLog: '/tracker/watch-log',
  trackerTitleDetail: '/tracker/title/:id',
  trackerFranchise: '/tracker/franchise/:id',

  billsDashboard: '/bills',
  billsAnalytics: '/bills/analytics',
  billsStats: '/bills/stats',
  billsServices: '/bills/services',
  billsServiceDetail: '/bills/services/:id',
  billsLog: '/bills/log',
  billsReminders: '/bills/reminders',

  gamesDashboard: '/games',
  gamesAnalytics: '/games/analytics',
  gamesStats: '/games/stats',
  gamesLibrary: '/games/library',
  gamesPlayLog: '/games/play-log',
  gamesPurchaseLog: '/games/purchase-log',
  gamesDetail: '/games/title/:id',
  gamesReminders: '/games/reminders',

  workspaceMovies: '/workspaces/movies',
  workspaceGames: '/workspaces/games',

  settings: '/settings',
  masterData: '/master-data',
} as const;
