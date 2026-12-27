import { create } from 'zustand';

import { persist, createJSONStorage } from 'zustand/middleware';

import { REAL_INDIAN_TRACKER } from './indianTrackerData';

// Immediately apply saved theme if present to avoid theme flash on reload

try {

  const saved = localStorage.getItem('ledger_reel_storage');

  if (saved) {

    const parsed = JSON.parse(saved);

    const th = parsed?.state?.theme;

    if (th) {

      let effective = th;

      if (effective === 'system') {

        effective =

          window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';

      }

      if (effective === 'light') {

        document.documentElement.removeAttribute('data-theme');

      } else {

        document.documentElement.setAttribute('data-theme', effective);

      }

    }

  }

} catch {

  // Ignore localStorage parsing error

}

export interface Season {

  season: string;

  from: string | null;

  to: string | null;

  status?: string;

  episodes?: string;

  note?: string;

}

export type MediaCatalog = 'hollywood' | 'indian' | 'tv_dramas' | 'anime' | 'western_anime';

export type CatalogType = MediaCatalog | 'franchises';

export interface FranchiseMeta {

  id: string;

  name: string;

  catalog: MediaCatalog;

  desc: string;

}

export const INITIAL_FRANCHISES: FranchiseMeta[] = [

  { id: 'LCU', name: 'Lokesh Cinematic Universe (LCU)', catalog: 'indian', desc: 'Kaithi, Vikram, Leo cinematic timeline' },

  { id: 'MCU', name: 'Marvel Cinematic Universe (MCU)', catalog: 'hollywood', desc: 'Iron Man, Avengers, Phase 1-6' },

  { id: 'YRF_SPY', name: 'YRF Spy Universe', catalog: 'indian', desc: 'Tiger, War, Pathaan crossover timeline' },

  { id: 'HARRY_POTTER', name: 'Wizarding World', catalog: 'hollywood', desc: 'Harry Potter & Fantastic Beasts' },

  { id: 'DEMON_SLAYER', name: 'Demon Slayer Saga', catalog: 'anime', desc: 'Kimetsu no Yaiba series & feature films' },

  { id: 'DC', name: 'DC Extended Universe (DCEU)', catalog: 'hollywood', desc: 'Snyderverse and DC superhero continuity' },

];

export interface TrackerItem {

  id: number | string;

  title: string;

  type: string;

  region: string;

  industry: string;

  language: string;

  status: 'Want to Watch' | 'Watching' | 'Paused' | 'Completed' | 'Dropped' | 'Watchlist' | string;

  releaseStatus: 'Released' | 'Upcoming';

  availability?: string;

  epW: number;

  epT: number;

  rating: number;

  completedDate?: string | null;

  startedDate?: string | null;

  addedDate: string;

  releaseYear?: number;

  franchise?: string;

  seasons?: Season[];

  rewatchCount?: number;

  totalSeasonsKnown?: number | null;

  catalog?: MediaCatalog;

  format?: 'Movie' | 'Series';

  order?: number;

  notes?: string;

}

export interface GameRadarMeta {
  discoveredYear: number;
  latestReveal: string;
  window: string;
  videoUrl?: string;
  notes?: string;
  targetPrice: number;
}

export interface GameItem {
  id: number | string;
  title: string;
  platform: string;
  genre: string;
  status: 'Radar' | 'Wishlist' | 'Backlog' | 'Playing' | 'Completed' | 'Dropped' | string;
  releaseStatus: 'Released' | 'Coming Soon' | 'Upcoming';
  hours: number;
  hoursPlayed?: number;
  isOwned?: boolean;
  isRadar?: boolean;
  price?: number;
  store?: string;
  date?: string;
  purchaseDate?: string;
  startedDate: string | null;
  completedDate: string | null;
  notes?: string;
  radar?: GameRadarMeta;
  targetPrice?: number;
}

export interface GamePlayLogEntry {
  id?: string | number;
  gameTitle: string;
  started: string;
  completed: string | null;
  hours: number;
  status: string;
  date?: string;
  remark?: string;
}

export interface GamePurchase {
  id?: string | number;
  title: string;
  platform: string;
  store: string;
  price: number;
  date: string;
  remark?: string;
}

export interface GameComingSoon {

  title: string;

  expected: string;

  notify: boolean;

}

export interface TrackerNote {

  titleId: number | string;

  note: string;

  mood: string;

  source: string;

  date: string;

}

export interface GameNote {

  game: string;

  note: string;

  date: string;

}

export interface PricePoint {

  date: string;

  price: number;

}

export interface BillService {

  id?: string;

  name: string;

  category: string;

  cost: number;

  cycle: 'Monthly' | 'Quarterly' | 'Yearly' | string;

  renewalDate: string;

  nextRenewal?: string;

  startDate: string;

  status?: string;

  remark?: string;

  reminderEnabled?: boolean;

  reminderDays?: number;

  priceHistory?: PricePoint[];

}

export interface BillPayment {
  id?: string;
  service: string;
  month: string;
  amount: number;
  status: 'Paid' | 'Pending' | 'Overdue' | 'Paused' | string;
  date: string;
  paymentMethod?: string;
  method?: string;
  remark?: string;
  nextRenewal?: string;
  serviceStatus?: 'Active' | 'Paused' | 'Cancelled' | string;
  cycle?: string;
}

export interface CustomReminder {
  id?: string;
  title: string;
  date: string;
  note?: string;
  notes?: string;
  category?: 'Launch' | 'Pre-Order' | 'Sale' | 'Backlog' | 'DLC' | 'General';
  priority?: 'Urgent' | 'High' | 'Normal';
  gameId?: string | number;
  serviceId?: string;
  serviceName?: string;
  amount?: number;
  isCompleted?: boolean;
}

export interface OfferItem {
  id?: string;
  title: string;
  startDate: string;
  endDate: string;
  link?: string;
}

export interface BudgetCaps {
  monthly: {
    OTT: number;
    Recharges: number;
    Utilities: number;
    Gaming: number;
  };
}

export interface ExecutiveGoals {
  annualOutflowCap: number;
  maxActiveOtt: number;
  maxGamesPerYear: number;
  targetBacklogClearPct: number;
}

export const DEFAULT_BUDGET_CAPS: BudgetCaps = {
  monthly: {
    OTT: 1500,
    Recharges: 800,
    Utilities: 1200,
    Gaming: 3500,
  },
};

export const DEFAULT_EXECUTIVE_GOALS: ExecutiveGoals = {
  annualOutflowCap: 60000,
  maxActiveOtt: 4,
  maxGamesPerYear: 5,
  targetBacklogClearPct: 75,
};

export interface MasterData {

  types: string[];

  regions: string[];

  industries: string[];

  languages: string[];

  billCategories: string[];

  gamePlatforms: string[];

  genres: string[];

}

export const STATUS_OPTIONS = ['Want to Watch', 'Watching', 'Paused', 'Completed', 'Dropped'] as const;

export const TYPE_OPTIONS = [

  'Movie',

  'Anime Movie',

  'Indian Movie',

  'OTT Original Movie',

  'Web Series',

  'Anime Series',

  'K-Drama',

  'C-Drama',

  'J-Drama',

  'Thai BL',

  'Indian Series',

  'OTT Original Series',

];

export const MOVIE_TYPES = ['Movie', 'Anime Movie', 'Indian Movie', 'OTT Original Movie'];

export function isMovieType(t: string) {

  return MOVIE_TYPES.includes(t);

}

export function typeCategoryBucket(t: string) {

  if (t.includes('Anime')) return 'Anime';

  if (isMovieType(t)) return 'Movies';

  return 'Web Series';

}

export function getCatalogForTrackerItem(item: TrackerItem): MediaCatalog {
  if (item.catalog) return item.catalog;
  const t = (item.type || '').toLowerCase();
  const ind = (item.industry || '').toLowerCase();
  const reg = (item.region || '').toLowerCase();

  if (t.includes('western') || ind.includes('western')) return 'western_anime';
  if (t.includes('anime')) return 'anime';
  if (reg === 'indian' || ['tollywood', 'bollywood', 'kollywood', 'mollywood', 'sandalwood'].includes(ind)) return 'indian';
  if (t.includes('series') || t.includes('drama') || t.includes('show')) return 'tv_dramas';
  return 'hollywood';
}

export type NormalizedStatus = 'library' | 'watchlist' | 'watching' | 'paused' | 'watched' | 'dropped';

export function normalizeStatus(status: string): NormalizedStatus {

  const s = (status || '').toLowerCase().trim();

  if (s === 'completed' || s === 'watched') return 'watched';

  if (s === 'watching') return 'watching';

  if (s === 'paused' || s === 'on hold' || s === 'on-hold') return 'paused';

  if (s === 'watchlist' || s === 'want to watch') return 'watchlist';

  if (s === 'dropped') return 'dropped';

  return 'library';

}

export const RELEASE_STATUS_OPTIONS = ['Released', 'Upcoming'];

export const AVAILABILITY_OPTIONS = ['Not Available Yet', 'Available', 'Waiting for OTT'];

export const REGION_OPTIONS = ['Indian', 'Non-Indian'];

export const INDUSTRY_OPTIONS = ['Tollywood', 'Bollywood', 'Kollywood', 'Mollywood', 'Sandalwood', 'Hollywood', 'Anime', 'Other'];

export const LANGUAGE_OPTIONS = ['Telugu', 'Hindi', 'Tamil', 'Malayalam', 'Kannada', 'English', 'Japanese', 'Korean', 'Spanish', 'German', 'Other'];

export const PALETTE = ['#4F46E5', '#7C6EF0', '#A79CF5', '#1E9E6B', '#D98C1D', '#E0483E', '#2FA8C9', '#C9A227', '#8B7EE8', '#5FBF8F', '#D67AB1', '#7A93C4'];

export function colorAt(i: number) {

  return PALETTE[i % PALETTE.length];

}

export const GENRE_OPTIONS = ['Action', 'RPG', 'Sports', 'Strategy', 'Simulation', 'Horror', 'Adventure', 'Puzzle', 'Fighting', 'Other'];

export const GAME_RELEASE_STATUS_OPTIONS = ['Released', 'Coming Soon'];

export const GAME_PLATFORM_OPTIONS = ['PC', 'PS5', 'PS4', 'Xbox', 'Xbox Series X|S', 'Nintendo Switch', 'Mobile', 'Other'];

export const STORE_OPTIONS_BY_PLATFORM: Record<string, string[]> = {

  PC: ['Steam', 'Epic Games Store', 'GOG', 'Microsoft Store', 'Other'],

  PS5: ['PlayStation Store', 'Other'],

  PS4: ['PlayStation Store', 'Other'],

  Xbox: ['Xbox Store', 'Microsoft Store', 'Other'],

  'Xbox Series X|S': ['Xbox Store', 'Microsoft Store', 'Other'],

  'Nintendo Switch': ['Nintendo eShop', 'Other'],

  Mobile: ['Google Play', 'App Store', 'Other'],

  Other: ['Other'],

};

export const BILL_CATEGORIES = ['OTT', 'Utilities', 'Recharges', 'Other'];

export const PAYMENT_METHOD_OPTIONS = ['UPI', 'Card', 'Netbanking', 'Cash', 'Auto-debit', 'Other'];

export const NOTE_MOOD_OPTIONS = ['Reaction', 'Review', 'Theory', 'Favourite Quote', 'Recommendation', 'Rant', 'Lore / Continuity'];

export const CURRENCY_OPTIONS = [

  { code: 'INR', symbol: '₹' },

  { code: 'USD', symbol: '$' },

  { code: 'EUR', symbol: '€' },

  { code: 'GBP', symbol: '£' },

];

export const DATE_FORMAT_OPTIONS = ['DD Mon', 'DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'];

export const THEME_OPTIONS = [

  { key: 'system', label: 'System' },

  { key: 'light', label: 'Light' },

  { key: 'dark', label: 'Dark' },

  { key: 'oled', label: 'OLED' },

  { key: 'blue', label: 'Blue' },

  { key: 'green', label: 'Green' },

];

export const REAL_HOLLYWOOD_MOVIES: TrackerItem[] = [
  {
    id: 2001,
    title: "Ready or Not",
    type: "Movie",
    catalog: "hollywood",
    format: 'Movie',
    region: 'Non-Indian',
    industry: "Hollywood",
    language: "English",
    status: 'Completed',
    releaseYear: 2019,
    releaseStatus: "Released",
    availability: 'Available',
    epW: 1,
    epT: 1,
    rating: 8,
    completedDate: "2026-07-12",
    startedDate: "2026-07-12",
    addedDate: "2026-10-23",
    rewatchCount: 1,
    seasons: [],
  },
  {
    id: 2002,
    title: "The Bad Guys",
    type: "Western Animation",
    catalog: "western_anime",
    format: 'Movie',
    region: 'Non-Indian',
    industry: "Western Animation",
    language: "English",
    status: 'Completed',
    releaseYear: 2022,
    releaseStatus: "Released",
    availability: 'Available',
    epW: 1,
    epT: 1,
    rating: 8,
    completedDate: "2026-07-17",
    startedDate: "2026-07-17",
    addedDate: "2026-10-23",
    rewatchCount: 1,
    franchise: "Bad Guys",
    seasons: [],
  },
  {
    id: 2003,
    title: "The Bad Guys 2",
    type: "Western Animation",
    catalog: "western_anime",
    format: 'Movie',
    region: 'Non-Indian',
    industry: "Western Animation",
    language: "English",
    status: 'Completed',
    releaseYear: 2025,
    releaseStatus: "Released",
    availability: 'Available',
    epW: 1,
    epT: 1,
    rating: 8,
    completedDate: "2026-07-21",
    startedDate: "2026-07-21",
    addedDate: "2026-10-23",
    rewatchCount: 1,
    franchise: "Bad Guys",
    seasons: [],
  },
  {
    id: 2004,
    title: "The Devil Wears Prada",
    type: "Movie",
    catalog: "hollywood",
    format: 'Movie',
    region: 'Non-Indian',
    industry: "Hollywood",
    language: "English",
    status: 'Completed',
    releaseYear: 2006,
    releaseStatus: "Released",
    availability: 'Available',
    epW: 1,
    epT: 1,
    rating: 8,
    completedDate: "2026-07-27",
    startedDate: "2026-07-27",
    addedDate: "2026-10-23",
    rewatchCount: 1,
    seasons: [],
  },
  {
    id: 2005,
    title: "F1",
    type: "Movie",
    catalog: "hollywood",
    format: 'Movie',
    region: 'Non-Indian',
    industry: "Hollywood",
    language: "English",
    status: 'Completed',
    releaseYear: 2025,
    releaseStatus: "Released",
    availability: 'Available',
    epW: 1,
    epT: 1,
    rating: 8,
    completedDate: "2026-08-02",
    startedDate: "2026-08-02",
    addedDate: "2026-10-23",
    rewatchCount: 1,
    seasons: [],
  },
  {
    id: 2006,
    title: "Omniscient Reader",
    type: "Movie",
    catalog: "hollywood",
    format: 'Movie',
    region: 'Non-Indian',
    industry: "Hollywood",
    language: "Korean",
    status: 'Completed',
    releaseYear: 2025,
    releaseStatus: "Released",
    availability: 'Available',
    epW: 1,
    epT: 1,
    rating: 8,
    completedDate: "2026-08-08",
    startedDate: "2026-08-08",
    addedDate: "2026-10-23",
    rewatchCount: 1,
    seasons: [],
  },
  {
    id: 2007,
    title: "Nosferatu",
    type: "Movie",
    catalog: "hollywood",
    format: 'Movie',
    region: 'Non-Indian',
    industry: "Hollywood",
    language: "English",
    status: 'Completed',
    releaseYear: 2024,
    releaseStatus: "Released",
    availability: 'Available',
    epW: 1,
    epT: 1,
    rating: 8,
    completedDate: "2026-08-13",
    startedDate: "2026-08-13",
    addedDate: "2026-10-23",
    rewatchCount: 1,
    seasons: [],
  },
  {
    id: 2008,
    title: "Mickey 17",
    type: "Movie",
    catalog: "hollywood",
    format: 'Movie',
    region: 'Non-Indian',
    industry: "Hollywood",
    language: "English",
    status: 'Completed',
    releaseYear: 2025,
    releaseStatus: "Released",
    availability: 'Available',
    epW: 1,
    epT: 1,
    rating: 8,
    completedDate: "2026-08-19",
    startedDate: "2026-08-19",
    addedDate: "2026-10-23",
    rewatchCount: 1,
    seasons: [],
  },
  {
    id: 2009,
    title: "Weapons",
    type: "Movie",
    catalog: "hollywood",
    format: 'Movie',
    region: 'Non-Indian',
    industry: "Hollywood",
    language: "English",
    status: 'Completed',
    releaseYear: 2026,
    releaseStatus: "Released",
    availability: 'Available',
    epW: 1,
    epT: 1,
    rating: 8,
    completedDate: "2026-08-24",
    startedDate: "2026-08-24",
    addedDate: "2026-10-23",
    rewatchCount: 1,
    seasons: [],
  },
  {
    id: 2010,
    title: "Avatar: Aang, The Last Airbender (2026)",
    type: "Western Animation",
    catalog: "western_anime",
    format: 'Movie',
    region: 'Non-Indian',
    industry: "Western Animation",
    language: "English",
    status: 'Completed',
    releaseYear: 2026,
    releaseStatus: "Released",
    availability: 'Available',
    epW: 1,
    epT: 1,
    rating: 8,
    completedDate: "2026-08-30",
    startedDate: "2026-08-30",
    addedDate: "2026-10-23",
    rewatchCount: 1,
    notes: "Animated film, Paramount+",
    seasons: [],
  },
  {
    id: 2011,
    title: "Zootopia 2",
    type: "Western Animation",
    catalog: "western_anime",
    format: 'Movie',
    region: 'Non-Indian',
    industry: "Western Animation",
    language: "English",
    status: 'Completed',
    releaseYear: 2025,
    releaseStatus: "Released",
    availability: 'Available',
    epW: 1,
    epT: 1,
    rating: 8,
    completedDate: "2026-09-04",
    startedDate: "2026-09-04",
    addedDate: "2026-10-23",
    rewatchCount: 1,
    seasons: [],
  },
  {
    id: 2012,
    title: "Ratatouille",
    type: "Western Animation",
    catalog: "western_anime",
    format: 'Movie',
    region: 'Non-Indian',
    industry: "Western Animation",
    language: "English",
    status: 'Completed',
    releaseYear: 2007,
    releaseStatus: "Released",
    availability: 'Available',
    epW: 1,
    epT: 1,
    rating: 8,
    completedDate: "2026-09-08",
    startedDate: "2026-09-08",
    addedDate: "2026-10-23",
    rewatchCount: 1,
    seasons: [],
  },
  {
    id: 2013,
    title: "Project Hail Mary",
    type: "Movie",
    catalog: "hollywood",
    format: 'Movie',
    region: 'Non-Indian',
    industry: "Hollywood",
    language: "English",
    status: 'Completed',
    releaseYear: 2026,
    releaseStatus: "Released",
    availability: 'Available',
    epW: 1,
    epT: 1,
    rating: 8,
    completedDate: "2026-09-13",
    startedDate: "2026-09-13",
    addedDate: "2026-10-23",
    rewatchCount: 1,
    seasons: [],
  },
  {
    id: 2014,
    title: "Fight Club",
    type: "Movie",
    catalog: "hollywood",
    format: 'Movie',
    region: 'Non-Indian',
    industry: "Hollywood",
    language: "English",
    status: 'Completed',
    releaseYear: 1999,
    releaseStatus: "Released",
    availability: 'Available',
    epW: 1,
    epT: 1,
    rating: 8,
    completedDate: "2026-09-19",
    startedDate: "2026-09-19",
    addedDate: "2026-10-23",
    rewatchCount: 1,
    seasons: [],
  },
  {
    id: 2015,
    title: "Drop",
    type: "Movie",
    catalog: "hollywood",
    format: 'Movie',
    region: 'Non-Indian',
    industry: "Hollywood",
    language: "English",
    status: 'Completed',
    releaseYear: 2025,
    releaseStatus: "Released",
    availability: 'Available',
    epW: 1,
    epT: 1,
    rating: 8,
    completedDate: "2026-09-23",
    startedDate: "2026-09-23",
    addedDate: "2026-10-23",
    rewatchCount: 1,
    seasons: [],
  },
  {
    id: 2016,
    title: "Obsession",
    type: "Movie",
    catalog: "hollywood",
    format: 'Movie',
    region: 'Non-Indian',
    industry: "Hollywood",
    language: "English",
    status: 'Completed',
    releaseYear: 2024,
    releaseStatus: "Released",
    availability: 'Available',
    epW: 1,
    epT: 1,
    rating: 8,
    completedDate: "2026-09-27",
    startedDate: "2026-09-27",
    addedDate: "2026-10-23",
    rewatchCount: 1,
    notes: "Horror, Curry Barker",
    seasons: [],
  },
  {
    id: 2017,
    title: "Mortal Kombat",
    type: "Movie",
    catalog: "hollywood",
    format: 'Movie',
    region: 'Non-Indian',
    industry: "Hollywood",
    language: "English",
    status: 'Completed',
    releaseYear: 2021,
    releaseStatus: "Released",
    availability: 'Available',
    epW: 1,
    epT: 1,
    rating: 8,
    completedDate: "2026-10-01",
    startedDate: "2026-10-01",
    addedDate: "2026-10-23",
    rewatchCount: 1,
    seasons: [],
  },
  {
    id: 2018,
    title: "The Colony (2026)",
    type: "Movie",
    catalog: "hollywood",
    format: 'Movie',
    region: 'Non-Indian',
    industry: "Hollywood",
    language: "Korean",
    status: 'Completed',
    releaseYear: 2026,
    releaseStatus: "Released",
    availability: 'Available',
    epW: 1,
    epT: 1,
    rating: 8,
    completedDate: "2026-10-04",
    startedDate: "2026-10-04",
    addedDate: "2026-10-23",
    rewatchCount: 1,
    notes: "Colony, Yeon Sang-ho zombie film",
    seasons: [],
  },
  {
    id: 2019,
    title: "The Runner",
    type: "Movie",
    catalog: "hollywood",
    format: 'Movie',
    region: 'Non-Indian',
    industry: "Hollywood",
    language: "English",
    status: 'Completed',
    releaseYear: 2025,
    releaseStatus: "Released",
    availability: 'Available',
    epW: 1,
    epT: 1,
    rating: 8,
    completedDate: "2026-10-07",
    startedDate: "2026-10-07",
    addedDate: "2026-10-23",
    rewatchCount: 1,
    notes: "Gal Gadot, Prime Video",
    seasons: [],
  },
  {
    id: 2020,
    title: "The Shadow Strays",
    type: "Movie",
    catalog: "hollywood",
    format: 'Movie',
    region: 'Non-Indian',
    industry: "Hollywood",
    language: "Indonesian",
    status: 'Completed',
    releaseYear: 2024,
    releaseStatus: "Released",
    availability: 'Available',
    epW: 1,
    epT: 1,
    rating: 8,
    completedDate: "2026-10-09",
    startedDate: "2026-10-09",
    addedDate: "2026-10-23",
    rewatchCount: 1,
    seasons: [],
  },
  {
    id: 2021,
    title: "The End of Oak Street",
    type: "Movie",
    catalog: "hollywood",
    format: 'Movie',
    region: 'Non-Indian',
    industry: "Hollywood",
    language: "English",
    status: 'Completed',
    releaseYear: 2025,
    releaseStatus: "Released",
    availability: 'Available',
    epW: 1,
    epT: 1,
    rating: 8,
    completedDate: "2026-10-11",
    startedDate: "2026-10-11",
    addedDate: "2026-10-23",
    rewatchCount: 1,
    seasons: [],
  },
  {
    id: 2022,
    title: "Supergirl",
    type: "Movie",
    catalog: "hollywood",
    format: 'Movie',
    region: 'Non-Indian',
    industry: "Hollywood",
    language: "English",
    status: 'Completed',
    releaseYear: 2026,
    releaseStatus: "Released",
    availability: 'Available',
    epW: 1,
    epT: 1,
    rating: 8,
    completedDate: "2026-10-12",
    startedDate: "2026-10-12",
    addedDate: "2026-10-23",
    rewatchCount: 1,
    franchise: "DC",
    seasons: [],
  },
  {
    id: 2023,
    title: "Disclosure Day",
    type: "Movie",
    catalog: "hollywood",
    format: 'Movie',
    region: 'Non-Indian',
    industry: "Hollywood",
    language: "English",
    status: 'Completed',
    releaseYear: 2025,
    releaseStatus: "Released",
    availability: 'Available',
    epW: 1,
    epT: 1,
    rating: 8,
    completedDate: "2026-10-13",
    startedDate: "2026-10-13",
    addedDate: "2026-10-23",
    rewatchCount: 1,
    seasons: [],
  },
  {
    id: 2024,
    title: "Super Mario Bros 1",
    type: "Western Animation",
    catalog: "western_anime",
    format: 'Movie',
    region: 'Non-Indian',
    industry: "Western Animation",
    language: "English",
    status: 'Completed',
    releaseYear: 2023,
    releaseStatus: "Released",
    availability: 'Available',
    epW: 1,
    epT: 1,
    rating: 8,
    completedDate: "2026-10-23",
    startedDate: "2026-10-23",
    addedDate: "2026-10-23",
    rewatchCount: 1,
    franchise: "Super Mario",
    seasons: [],
  },
  {
    id: 2025,
    title: "Super Mario Bros 2",
    type: "Western Animation",
    catalog: "western_anime",
    format: 'Movie',
    region: 'Non-Indian',
    industry: "Western Animation",
    language: "English",
    status: 'Completed',
    releaseYear: 2026,
    releaseStatus: "Released",
    availability: 'Available',
    epW: 1,
    epT: 1,
    rating: 8,
    completedDate: "2026-10-23",
    startedDate: "2026-10-23",
    addedDate: "2026-10-23",
    rewatchCount: 1,
    franchise: "Super Mario",
    seasons: [],
  },
  {
    id: 2026,
    title: "Apocalypse z the new world",
    type: "Movie",
    catalog: "hollywood",
    format: 'Movie',
    region: 'Non-Indian',
    industry: "Hollywood",
    language: "Spanish",
    status: 'Completed',
    releaseYear: 2024,
    releaseStatus: "Released",
    availability: 'Available',
    epW: 1,
    epT: 1,
    rating: 8,
    completedDate: "2026-10-30",
    startedDate: "2026-10-30",
    addedDate: "2026-11-05",
    rewatchCount: 1,
    seasons: [],
  },
];

export const NON_INDIAN_TRACKER: TrackerItem[] = [

  {

    id: 106,

    title: 'Mugen Train',

    type: 'Anime Movie',

    catalog: 'anime',

    format: 'Movie',

    region: 'Non-Indian',

    industry: 'Anime',

    language: 'Japanese',

    status: 'Completed',

    epW: 1,

    epT: 1,

    rating: 9,

    completedDate: '2021-05-12',

    startedDate: null,

    addedDate: '2021-05-01',

    releaseYear: 2020,

    releaseStatus: 'Released',

    availability: 'Available',

    rewatchCount: 1,

    franchise: 'DEMON_SLAYER',

    order: 2,

  },

  {

    id: 1,

    title: 'Money Heist',

    type: 'Web Series',

    catalog: 'tv_dramas',

    format: 'Series',

    region: 'Non-Indian',

    industry: 'Other',

    language: 'Spanish',

    status: 'Completed',

    epW: 41,

    epT: 41,

    rating: 9,

    completedDate: '2026-07-18',

    addedDate: '2026-06-01',

    startedDate: '2026-06-01',

    releaseStatus: 'Released',

    availability: 'Available',

    rewatchCount: 1,

    seasons: [

      { season: 'Part 1', from: '2026-06-01', to: '2026-06-10' },

      { season: 'Part 2', from: '2026-06-12', to: '2026-06-20' },

      { season: 'Part 3', from: '2026-06-25', to: '2026-07-05' },

      { season: 'Part 4', from: '2026-07-08', to: '2026-07-18' },

    ],

  },

  {

    id: 2,

    title: 'One Piece',

    type: 'Anime Series',

    catalog: 'anime',

    format: 'Series',

    region: 'Non-Indian',

    industry: 'Anime',

    language: 'Japanese',

    status: 'Watching',

    epW: 18,

    epT: 1089,

    rating: 0,

    completedDate: null,

    startedDate: '2026-05-10',

    addedDate: '2026-05-10',

    releaseStatus: 'Released',

    availability: 'Available',

    rewatchCount: 0,

    seasons: [{ season: 'Season 1', from: '2026-05-10', to: null }],

  },

  {

    id: 4,

    title: 'Stranger Things',

    type: 'Web Series',

    catalog: 'tv_dramas',

    format: 'Series',

    region: 'Non-Indian',

    industry: 'Hollywood',

    language: 'English',

    status: 'Want to Watch',

    epW: 0,

    epT: 34,

    rating: 0,

    completedDate: null,

    startedDate: null,

    addedDate: '2026-08-01',

    seasons: [],

    releaseStatus: 'Released',

    availability: 'Available',

    rewatchCount: 0,

  },

  {

    id: 6,

    title: 'JJK Season 2',

    type: 'Anime Series',

    catalog: 'anime',

    format: 'Series',

    region: 'Non-Indian',

    industry: 'Anime',

    language: 'Japanese',

    status: 'Completed',

    epW: 23,

    epT: 23,

    rating: 9,

    completedDate: '2026-07-20',

    startedDate: '2026-06-15',

    addedDate: '2026-06-15',

    releaseStatus: 'Released',

    availability: 'Available',

    rewatchCount: 1,

    seasons: [{ season: 'Season 2', from: '2026-06-15', to: '2026-07-20' }],

  },

  ...REAL_HOLLYWOOD_MOVIES,
];

export const INITIAL_TRACKER: TrackerItem[] = [

  ...REAL_INDIAN_TRACKER,

  ...NON_INDIAN_TRACKER,

];

export const INITIAL_GAMES: GameItem[] = [
  // Radar Items (Unreleased/Unowned Watchlist & Wishlist)
  {
    id: 'RADAR001',
    title: 'GTA VI',
    platform: 'PS5',
    genre: 'Open World Crime',
    status: 'Radar',
    isOwned: false,
    isRadar: true,
    hours: 0,
    radar: {
      discoveredYear: 2022,
      latestReveal: 'Gameplay Showcase',
      window: '2027',
      notes: 'Announced 2022. Loved Vice City trailer. Day 1 buy when budget allows.',
      targetPrice: 4999,
    },
    releaseStatus: 'Upcoming',
    startedDate: null,
    completedDate: null,
  },
  {
    id: 'RADAR002',
    title: "Marvel's Wolverine",
    platform: 'PS5',
    genre: 'Action Adventure',
    status: 'Radar',
    isOwned: false,
    isRadar: true,
    hours: 0,
    radar: {
      discoveredYear: 2021,
      latestReveal: 'Teaser Video',
      window: 'TBA',
      notes: 'Insomniac teaser. Waiting for full gameplay showcase.',
      targetPrice: 3999,
    },
    releaseStatus: 'Upcoming',
    startedDate: null,
    completedDate: null,
  },
  {
    id: 'RADAR003',
    title: 'Phantom Blade Zero',
    platform: 'PC',
    genre: 'Hack & Slash Action',
    status: 'Radar',
    isOwned: false,
    isRadar: true,
    hours: 0,
    radar: {
      discoveredYear: 2024,
      latestReveal: 'Gameplay Showcase',
      window: '2027',
      notes: 'Saw gameplay on Insta reel. Fast paced combat like Wukong.',
      targetPrice: 2499,
    },
    releaseStatus: 'Upcoming',
    startedDate: null,
    completedDate: null,
  },
  {
    id: 'RADAR004',
    title: 'Elden Ring',
    platform: 'PC',
    genre: 'Action RPG',
    status: 'Radar',
    isOwned: false,
    isRadar: true,
    hours: 0,
    radar: {
      discoveredYear: 2026,
      latestReveal: 'Shadow of the Erdtree',
      window: 'Wait for Sale',
      notes: 'High priority backlog wishlist. Buy on Steam discount.',
      targetPrice: 3999,
    },
    releaseStatus: 'Upcoming',
    startedDate: null,
    completedDate: null,
  },
  {
    id: 'RADAR005',
    title: 'Hades II',
    platform: 'PC',
    genre: 'Rogue-lite',
    status: 'Radar',
    isOwned: false,
    isRadar: true,
    hours: 0,
    radar: {
      discoveredYear: 2026,
      latestReveal: 'Early Access',
      window: 'Wait for 1.0 Launch',
      notes: 'Loved Hades 1. Waiting for full 1.0 release.',
      targetPrice: 899,
    },
    releaseStatus: 'Upcoming',
    startedDate: null,
    completedDate: null,
  },
  {
    id: 'RADAR006',
    title: "Baldur's Gate 3",
    platform: 'PS5',
    genre: 'CRPG',
    status: 'Radar',
    isOwned: false,
    isRadar: true,
    hours: 0,
    radar: {
      discoveredYear: 2026,
      latestReveal: 'Patch 7',
      window: 'Wishlist',
      notes: 'Acclaimed RPG. Consider buying when PS Store drops price.',
      targetPrice: 3499,
    },
    releaseStatus: 'Upcoming',
    startedDate: null,
    completedDate: null,
  },
  {
    id: 'RADAR007',
    title: 'Cyberpunk 2077',
    platform: 'PC',
    genre: 'Action RPG',
    status: 'Radar',
    isOwned: false,
    isRadar: true,
    hours: 0,
    radar: {
      discoveredYear: 2026,
      latestReveal: 'Phantom Liberty',
      window: 'Next Steam Sale',
      notes: 'Targeting Ultimate Edition bundle.',
      targetPrice: 2499,
    },
    releaseStatus: 'Upcoming',
    startedDate: null,
    completedDate: null,
  },
  {
    id: 'RADAR008',
    title: 'Hollow Knight',
    platform: 'PC',
    genre: 'Metroidvania',
    status: 'Radar',
    isOwned: false,
    isRadar: true,
    hours: 0,
    radar: {
      discoveredYear: 2026,
      latestReveal: 'Silksong News',
      window: 'Wishlist',
      notes: 'Cheap gem on Steam sale.',
      targetPrice: 349,
    },
    releaseStatus: 'Upcoming',
    startedDate: null,
    completedDate: null,
  },
  {
    id: 'RADAR009',
    title: 'Starfield',
    platform: 'Xbox Series X|S',
    genre: 'Sci-Fi RPG',
    status: 'Radar',
    isOwned: false,
    isRadar: true,
    hours: 0,
    radar: {
      discoveredYear: 2026,
      latestReveal: 'Shattered Space',
      window: 'Game Pass / Sale',
      notes: 'Wait for deep discount.',
      targetPrice: 4999,
    },
    releaseStatus: 'Upcoming',
    startedDate: null,
    completedDate: null,
  },
  {
    id: 'RADAR010',
    title: 'God of War Ragnarök',
    platform: 'PS5',
    genre: 'Action',
    status: 'Radar',
    isOwned: false,
    isRadar: true,
    hours: 0,
    radar: {
      discoveredYear: 2026,
      latestReveal: 'Valhalla DLC',
      window: 'Wait for Sale',
      notes: 'Targeting under 3000 on PS Store.',
      targetPrice: 2999,
    },
    releaseStatus: 'Upcoming',
    startedDate: null,
    completedDate: null,
  },
  // Owned Titles (Verified from Bills Excel Gaming_Records)
  {
    id: 'GAME001',
    title: "Marvel's Spider-Man 2",
    platform: 'PC',
    genre: 'Action Adventure',
    status: 'Backlog',
    isOwned: true,
    isRadar: false,
    hours: 0,
    price: 3215.33,
    store: 'Epic Games',
    date: '2026-05-28',
    startedDate: null,
    completedDate: null,
    releaseStatus: 'Released',
    notes: 'Epic games sale (from Bills Excel Gaming_Records)',
  },
];

export const INITIAL_BILLS_SERVICES: BillService[] = [

  {

    name: 'Netflix',

    category: 'OTT',

    cost: 499,

    cycle: 'Monthly',

    renewalDate: '2026-12-01',

    startDate: '2026-06-01',

    priceHistory: [

      { date: '2026-06-01', price: 649 },

      { date: '2026-10-01', price: 499 },

    ],

  },

  {

    name: 'Airtel Xstream',

    category: 'OTT',

    cost: 159,

    cycle: 'Monthly',

    renewalDate: '2026-12-01',

    startDate: '2026-10-01',

    priceHistory: [

      { date: '2026-10-01', price: 159 },

    ],

  },

  {

    name: 'ETVwin',

    category: 'OTT',

    cost: 699,

    cycle: 'Yearly',

    renewalDate: '2027-05-01',

    startDate: '2026-05-01',

    priceHistory: [

      { date: '2026-05-01', price: 699 },

    ],

  },

  {

    name: 'Crunchyroll',

    category: 'OTT',

    cost: 475,

    cycle: 'Yearly',

    renewalDate: '2027-08-01',

    startDate: '2026-08-01',

    priceHistory: [

      { date: '2026-08-01', price: 475 },

    ],

  },

  {

    name: 'JioHotstar',

    category: 'OTT',

    cost: 1193,

    cycle: 'Yearly',

    renewalDate: '2027-09-01',

    startDate: '2026-08-01',

    priceHistory: [

      { date: '2026-08-01', price: 1099 },

      { date: '2026-09-01', price: 1193 },

    ],

  },

  {

    name: 'Jio',

    category: 'Recharges',

    cost: 3599,

    cycle: 'Yearly',

    renewalDate: '2027-09-14',

    startDate: '2026-09-14',

    priceHistory: [

      { date: '2026-09-14', price: 3599 },

    ],

  },

  {

    name: 'Airtel',

    category: 'Recharges',

    cost: 2249,

    cycle: 'Yearly',

    renewalDate: '2027-09-28',

    startDate: '2026-07-05',

    priceHistory: [

      { date: '2026-07-05', price: 979 },

      { date: '2026-09-28', price: 2249 },

    ],

  },

  {

    name: 'ACTfibre',

    category: 'Utilities',

    cost: 3600,

    cycle: 'Quarterly',

    renewalDate: '2026-11-06',

    startDate: '2026-05-10',

    priceHistory: [

      { date: '2026-05-10', price: 3600 },

      { date: '2026-10-01', price: 706.82 },

    ],

  },

  {

    name: 'Tata Sky',

    category: 'Utilities',

    cost: 2034,

    cycle: 'Quarterly',

    renewalDate: '2026-12-31',

    startDate: '2026-06-18',

    priceHistory: [

      { date: '2026-06-18', price: 2034 },

      { date: '2026-10-03', price: 1650 },

    ],

  },

];

export const INITIAL_BILLS_LOG: BillPayment[] = [
  { id: 'bill001', service: 'ETVwin', month: 'May', amount: 699, status: 'Paid', date: '2026-05-01', paymentMethod: 'Card', nextRenewal: '2027-05-01' },
  { id: 'bill002', service: 'ACTfibre', month: 'May', amount: 3600, status: 'Paid', date: '2026-05-10', paymentMethod: 'UPI', nextRenewal: '2026-11-06' },
  { id: 'bill003', service: 'Netflix', month: 'June', amount: 649, status: 'Paid', date: '2026-06-01', paymentMethod: 'Auto-debit', nextRenewal: '2026-07-01' },
  { id: 'bill004', service: 'Tata Sky', month: 'June', amount: 2034, status: 'Paid', date: '2026-06-18', paymentMethod: 'UPI', nextRenewal: '2026-12-31' },
  { id: 'bill005', service: 'Netflix', month: 'July', amount: 649, status: 'Paid', date: '2026-07-01', paymentMethod: 'Auto-debit', nextRenewal: '2026-08-01' },
  { id: 'bill006', service: 'Airtel', month: 'July', amount: 979, status: 'Paid', date: '2026-07-05', paymentMethod: 'UPI', nextRenewal: '2026-09-27' },
  { id: 'bill007', service: 'Crunchyroll', month: 'August', amount: 475, status: 'Paid', date: '2026-08-01', paymentMethod: 'Card', nextRenewal: '2027-08-01' },
  { id: 'bill008', service: 'Netflix', month: 'August', amount: 0, status: 'Paused', date: '2026-08-01', paymentMethod: 'Auto-debit' },
  { id: 'bill009', service: 'JioHotstar', month: 'August', amount: 1099, status: 'Paid', date: '2026-08-01', paymentMethod: 'Card', nextRenewal: '2027-08-01' },
  { id: 'bill010', service: 'Netflix', month: 'September', amount: 0, status: 'Paused', date: '2026-09-01', paymentMethod: 'Auto-debit' },
  { id: 'bill011', service: 'JioHotstar', month: 'September', amount: 1193, status: 'Paid', date: '2026-09-01', paymentMethod: 'Card', nextRenewal: '2027-09-01' },
  { id: 'bill012', service: 'Jio', month: 'September', amount: 3599, status: 'Paid', date: '2026-09-14', paymentMethod: 'UPI', nextRenewal: '2027-09-14' },
  { id: 'bill013', service: 'Airtel', month: 'September', amount: 2249, status: 'Paid', date: '2026-09-28', paymentMethod: 'UPI', nextRenewal: '2027-09-28' },
  { id: 'bill014', service: 'Airtel Xstream', month: 'October', amount: 159, status: 'Paid', date: '2026-10-01', paymentMethod: 'Auto-debit', nextRenewal: '2026-11-01' },
  { id: 'bill015', service: 'Netflix', month: 'October', amount: 499, status: 'Paid', date: '2026-10-01', paymentMethod: 'Auto-debit', nextRenewal: '2026-11-01' },
  { id: 'bill016', service: 'ACTfibre', month: 'October', amount: 706.82, status: 'Paid', date: '2026-10-01', paymentMethod: 'UPI' },
  { id: 'bill017', service: 'Tata Sky', month: 'October', amount: 1650, status: 'Paid', date: '2026-10-03', paymentMethod: 'UPI' },
  { id: 'bill018', service: 'Airtel Xstream', month: 'November', amount: 159, status: 'Paid', date: '2026-11-01', paymentMethod: 'Auto-debit', nextRenewal: '2026-12-01' },
  { id: 'bill019', service: 'Netflix', month: 'November', amount: 499, status: 'Paid', date: '2026-11-01', paymentMethod: 'Auto-debit', nextRenewal: '2026-12-01' },
  { id: 'bill020', service: 'ACTfibre', month: 'November', amount: 3600, status: 'Paid', date: '2026-11-07', paymentMethod: 'UPI', nextRenewal: '2027-05-03' },
];

export const INITIAL_GAMES_PURCHASES: GamePurchase[] = [
  {
    id: 'GPUR001',
    title: "Marvel's Spider-Man 2",
    platform: 'PC',
    store: 'Epic Games',
    price: 3215.33,
    date: '2026-05-28',
  },
];

export interface AppState {

  trackerLib: TrackerItem[];

  gamesLib: GameItem[];

  gamesPlayLog: GamePlayLogEntry[];

  gamesPurchases: GamePurchase[];

  gamesComingSoon: GameComingSoon[];

  notesTracker: TrackerNote[];

  notesGames: GameNote[];

  billsServices: BillService[];

  billsLog: BillPayment[];

  billsCustomReminders: CustomReminder[];

  gamesCustomReminders: CustomReminder[];

  offersList: OfferItem[];

  waitingNextSeason: { title: string; note: string }[];

  awaitingOTT: { title: string; note: string }[];

  franchiseFullNames: Record<string, string>;

  franchisesList: FranchiseMeta[];

  masterData: MasterData;

  theme: string;

  currency: string;

  dateFormat: string;

  itemsPerPage: number;

  notifPrefs: {

    enabled: boolean;

    bills: boolean;

    renewals: boolean;

    releases: boolean;

    offers: boolean;

  };

  activeModal: {

    name: string;

    props?: any;

  } | null;

  // PostgreSQL Database Connection State

  dbConnected: boolean;

  isSyncing: boolean;

  dbError: string | null;

  dbStats: {

    servicesCount: number;

    logsCount: number;

    lastSynced: string | null;

  };

  // Actions

  setTheme: (theme: string) => void;

  setCurrency: (code: string) => void;

  setDateFormat: (fmt: string) => void;

  setItemsPerPage: (count: number) => void;

  toggleNotifPref: (key: 'enabled' | 'bills' | 'renewals' | 'releases' | 'offers') => void;

  openModal: (name: string, props?: any) => void;

  closeModal: () => void;

  // Tracker Actions

  addTitle: (title: Omit<TrackerItem, 'id'> | TrackerItem) => Promise<any> | void;

  editTitle: (id: number | string, updates: Partial<TrackerItem>) => void;

  deleteTrackerItem: (id: number | string) => void;

  saveToWatchlist: (id: number | string) => void;

  markWatched: (id: number | string) => void;

  incrementEpisode: (id: number | string) => void;

  incrementRewatch: (id: number | string) => void;

  setStatus: (id: number | string, status: TrackerItem['status']) => void;

  addSeason: (titleId: number | string, season: Season) => void;

  editSeason: (titleId: number | string, index: number, season: Season) => void;

  deleteSeason: (titleId: number | string, index: number) => void;

  addTrackerNote: (note: TrackerNote) => void;

  deleteTrackerNote: (index: number) => void;

  registerFranchise: (short: string, full: string, catalog?: MediaCatalog, desc?: string) => void;

  fetchTrackerFromDb: () => Promise<{ success: boolean; count: number }>;

    // Games Actions
  addGame: (game: Partial<GameItem>) => void;
  editGame: (id: number | string, updates: Partial<GameItem>) => void;
  deleteGameItem: (id: number | string) => void;
  convertRadarToOwned: (id: number | string, price: number, store?: string) => Promise<any>;
  addGamePlayHours: (id: number | string, hoursToAdd: number) => Promise<any>;
  changeGameStatus: (id: number | string, newStatus: string) => Promise<any>;
  fetchGamesFromDb: () => Promise<{ success: boolean; count: number }>;
  addPlayEntry: (entry: GamePlayLogEntry) => void;
  logGamePurchase: (purchase: GamePurchase) => void;
  toggleGameNotify: (index: number) => void;
  addGameNote: (note: GameNote) => void;
  deleteGameNote: (index: number) => void;
  addGameReminder: (rem: CustomReminder) => void;
  deleteGameReminder: (index: number) => void;

  // Bills & PostgreSQL Actions

  fetchBillsFromDb: () => Promise<{ success: boolean; servicesCount: number; logsCount: number }>;

  addService: (service: BillService) => void | Promise<any>;

  updateService: (idOrName: string, updates: Partial<BillService>) => Promise<boolean>;

  deleteBillService: (idOrName: string) => Promise<boolean>;

  logPayment: (payment: BillPayment) => void | Promise<any>;

  updateBillLog: (id: string, updates: Partial<BillPayment>) => Promise<boolean>;

  deleteBillLog: (id: string) => Promise<boolean>;

  addBillReminder: (rem: CustomReminder) => void;

  deleteBillReminder: (index: number) => void;

  // Offers

  addOffer: (offer: OfferItem) => void;

  // Master Data & Settings PostgreSQL Sync
  budgetCaps: BudgetCaps;
  executiveGoals: ExecutiveGoals;
  setBudgetCaps: (caps: BudgetCaps) => void;
  setExecutiveGoals: (goals: ExecutiveGoals) => void;
  fetchMasterDataFromDb: () => Promise<boolean>;
  fetchSettingsFromDb: () => Promise<boolean>;
  addMDItem: (category: keyof MasterData, value: string) => void;
  deleteMDItem: (category: keyof MasterData, index: number) => void;

  // Import / Export

  importAllData: (data: Partial<AppState>) => void;

}

export const useAppStore = create<AppState>()(

  persist(

    (set, get) => ({

  trackerLib: INITIAL_TRACKER,

  gamesLib: INITIAL_GAMES,

  gamesPlayLog: INITIAL_GAMES.filter((g) => g.startedDate).map((g) => ({

    gameTitle: g.title,

    started: g.startedDate!,

    completed: g.completedDate,

    hours: g.hours,

    status: g.status,

  })),

  gamesPurchases: INITIAL_GAMES_PURCHASES,

  gamesComingSoon: [

    { title: 'Elden Ring 2', expected: 'Q1 2027', notify: true },

    { title: 'GTA VI', expected: '2027', notify: true },

  ],

  notesTracker: [

    { titleId: 1, note: 'Recommended by a friend, watch before the sequel.', mood: 'Recommendation', source: 'Reddit', date: '08-05' },

    { titleId: 2, note: 'Skip filler arcs 55-77 per the guide.', mood: 'Lore / Continuity', source: '', date: '07-02' },

  ],

  notesGames: [

    { game: 'Elden Ring', note: "Use the Bloodhound's Fang build, farm runes at the beginning.", date: '06-14' },

  ],

  billsServices: INITIAL_BILLS_SERVICES,

  billsLog: INITIAL_BILLS_LOG,

  dbConnected: false,

  isSyncing: false,

  dbError: null,

  dbStats: {

    servicesCount: 0,

    logsCount: 0,

    lastSynced: null,

  },

  billsCustomReminders: [

    { title: 'Check Airtel renewal offer', date: '2026-09-18', note: 'They usually run a discount before renewal' },

  ],

  gamesCustomReminders: [

    { title: 'Steam Autumn Sale usually starts', date: '2026-11-25', note: 'Check wishlist prices' },

  ],

  offersList: [],

  waitingNextSeason: [

    { title: 'Money Heist Part 5', note: 'Airs later this year' },

    { title: 'Stranger Things S5', note: 'TBA' },

  ],

  awaitingOTT: [

    { title: 'A new superhero movie', note: 'Expected: Netflix' },

    { title: 'An indie drama', note: 'Expected: Prime Video' },

  ],

  franchisesList: [...INITIAL_FRANCHISES],

  franchiseFullNames: {

    MCU: 'Marvel Cinematic Universe (MCU)',

    DC: 'DC Extended Universe (DCEU)',

    LCU: 'Lokesh Cinematic Universe (LCU)',

    YRF_SPY: 'YRF Spy Universe',

    HARRY_POTTER: 'Wizarding World',

    DEMON_SLAYER: 'Demon Slayer Saga',

  },

  masterData: {

    types: [...TYPE_OPTIONS],

    regions: [...REGION_OPTIONS],

    industries: [...INDUSTRY_OPTIONS],

    languages: [...LANGUAGE_OPTIONS],

    billCategories: [...BILL_CATEGORIES],

    gamePlatforms: [...GAME_PLATFORM_OPTIONS],

    genres: [...GENRE_OPTIONS],

  },

  theme: 'light',

  currency: 'INR',

  dateFormat: 'DD Mon',

  itemsPerPage: 25,

  budgetCaps: { ...DEFAULT_BUDGET_CAPS, monthly: { ...DEFAULT_BUDGET_CAPS.monthly } },

  executiveGoals: { ...DEFAULT_EXECUTIVE_GOALS },

  notifPrefs: {

    enabled: true,

    bills: true,

    renewals: true,

    releases: true,

    offers: true,

  },

  activeModal: null,

  setTheme: (theme: string) => {

    let effective = theme;

    if (effective === 'system') {

      effective = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';

    }

    if (effective === 'light') {

      document.documentElement.removeAttribute('data-theme');

    } else {

      document.documentElement.setAttribute('data-theme', effective);

    }

    set({ theme });
    fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: 'theme', value: theme }),
    }).catch(() => {});
  },

  setCurrency: (currency: string) => {
    set({ currency });
    fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: 'currency', value: currency }),
    }).catch(() => {});
  },

  setDateFormat: (dateFormat: string) => {
    set({ dateFormat });
    fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: 'dateFormat', value: dateFormat }),
    }).catch(() => {});
  },

  setItemsPerPage: (itemsPerPage: number) => set({ itemsPerPage }),

  toggleNotifPref: (key) =>

    set((state) => ({

      notifPrefs: { ...state.notifPrefs, [key]: !state.notifPrefs[key] },

    })),

  openModal: (name, props) => set({ activeModal: { name, props } }),

  closeModal: () => set({ activeModal: null }),

  addTitle: async (item) => {
    const tempId = 'temp-' + Date.now();
    const todayStr = new Date().toISOString().slice(0, 10);
    const newItem: TrackerItem = {
      ...item,
      id: tempId,
      addedDate: item.addedDate || todayStr,
      catalog: item.catalog || getCatalogForTrackerItem(item as TrackerItem),
    };
    set((state) => ({
      trackerLib: [newItem, ...state.trackerLib],
    }));

    try {
      const res = await fetch('/api/tracker', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newItem),
      });
      if (res.ok) {
        const saved = await res.json();
        if (saved && saved.id) {
          set((state) => ({
            trackerLib: state.trackerLib.map((t) =>
              t.id === tempId ? { ...t, ...saved, id: saved.id } : t
            ),
            dbConnected: true,
          }));
          return saved;
        }
      } else {
        console.warn('[PostgreSQL Sync] POST /api/tracker failed:', res.status);
      }
    } catch (e) {
      console.warn('[PostgreSQL Sync] Could not save new title to backend:', e);
    }
    return newItem;
  },

  editTitle: (id, updates) => {
    set((state) => ({
      trackerLib: state.trackerLib.map((t) => (t.id === id || String(t.id) === String(id) ? { ...t, ...updates } : t)),
    }));

    fetch('/api/tracker/' + encodeURIComponent(String(id)), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    }).catch((e) => console.warn('[PostgreSQL Sync] Could not sync title update to backend:', e));
  },

  deleteTrackerItem: (id) => {
    set((state) => ({
      trackerLib: state.trackerLib.filter((t) => t.id !== id && String(t.id) !== String(id)),
      notesTracker: state.notesTracker.filter((n) => n.titleId !== id && String(n.titleId) !== String(id)),
      activeModal: null,
    }));

    fetch('/api/tracker/' + encodeURIComponent(String(id)), {
      method: 'DELETE',
    }).catch((e) => console.warn('[PostgreSQL Sync] Could not delete title from backend:', e));
  },

  saveToWatchlist: (id) => {
    set((state) => ({
      trackerLib: state.trackerLib.map((t) => (t.id === id || String(t.id) === String(id) ? { ...t, status: 'Want to Watch' } : t)),
    }));
    fetch('/api/tracker/' + encodeURIComponent(String(id)), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Want to Watch' }),
    }).catch((e) => console.warn('[PostgreSQL Sync] Could not sync watchlist update to backend:', e));
  },

  markWatched: (id) => {
    let updatedItem: TrackerItem | null = null;
    set((state) => ({
      trackerLib: state.trackerLib.map((t) => {
        if (t.id === id || String(t.id) === String(id)) {
          const updated = {
            ...t,
            status: 'Completed',
            epW: !isMovieType(t.type) ? t.epT : t.epW,
            rewatchCount: Math.max(1, (t.rewatchCount || 0) + 1),
            completedDate: new Date().toISOString().slice(0, 10),
          };
          updatedItem = updated;
          return updated;
        }
        return t;
      }),
    }));
    if (updatedItem) {
      fetch('/api/tracker/' + encodeURIComponent(String(id)), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'Completed',
          epW: (updatedItem as TrackerItem).epW,
          rewatchCount: (updatedItem as TrackerItem).rewatchCount,
          completedDate: (updatedItem as TrackerItem).completedDate,
        }),
      }).catch((e) => console.warn('[PostgreSQL Sync] Could not sync markWatched to backend:', e));
    }
  },

  incrementRewatch: (id) => {
    let nextRewatch = 1;
    const completedDate = new Date().toISOString().slice(0, 10);
    set((state) => ({
      trackerLib: state.trackerLib.map((t) => {
        if (t.id === id || String(t.id) === String(id)) {
          nextRewatch = (t.rewatchCount || 1) + 1;
          return {
            ...t,
            status: 'Completed',
            rewatchCount: nextRewatch,
            completedDate,
          };
        }
        return t;
      }),
    }));
    fetch('/api/tracker/' + encodeURIComponent(String(id)), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'Completed',
        rewatchCount: nextRewatch,
        completedDate,
      }),
    }).catch((e) => console.warn('[PostgreSQL Sync] Could not sync incrementRewatch to backend:', e));
  },

  incrementEpisode: (id: number | string) => {
    let updatedPayload: any = null;
    set((state) => ({
      trackerLib: state.trackerLib.map((t) => {
        if (t.id === id || String(t.id) === String(id)) {
          const currentEp = t.epW || 0;
          const nextEp = currentEp + 1;
          const isFinished = t.epT ? nextEp >= t.epT : false;
          const status = isFinished ? 'Completed' : 'Watching';
          const completedDate = isFinished ? new Date().toISOString().slice(0, 10) : t.completedDate;
          const rewatchCount = isFinished ? Math.max(1, (t.rewatchCount || 0) + 1) : t.rewatchCount;
          updatedPayload = {
            epW: nextEp,
            status,
            completedDate,
            rewatchCount,
          };
          return {
            ...t,
            epW: nextEp,
            status,
            completedDate,
            rewatchCount,
          };
        }
        return t;
      }),
    }));
    if (updatedPayload) {
      fetch('/api/tracker/' + encodeURIComponent(String(id)), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedPayload),
      }).catch((e) => console.warn('[PostgreSQL Sync] Could not sync incrementEpisode to backend:', e));
    }
  },

  setStatus: (id, status) => {
    let payload: any = null;
    set((state) => ({
      trackerLib: state.trackerLib.map((t) => {
        if (t.id !== id && String(t.id) !== String(id)) return t;
        const norm = normalizeStatus(status);
        const prevNorm = normalizeStatus(t.status);
        const isWatched = norm === 'watched';
        const wasWatched = prevNorm === 'watched';
        const nextRewatches = isWatched && !wasWatched ? Math.max(1, (t.rewatchCount || 0) + 1) : (t.rewatchCount || 0);
        const completedDate = isWatched ? (t.completedDate || new Date().toISOString().slice(0, 10)) : null;
        payload = {
          status,
          rewatchCount: nextRewatches,
          completedDate,
        };
        return {
          ...t,
          status,
          rewatchCount: nextRewatches,
          completedDate,
        };
      }),
    }));
    if (payload) {
      fetch('/api/tracker/' + encodeURIComponent(String(id)), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).catch((e) => console.warn('[PostgreSQL Sync] Could not sync status to backend:', e));
    }
  },

  addSeason: (titleId, season) => {
    let nextSeasons: Season[] = [];
    set((state) => ({
      trackerLib: state.trackerLib.map((t) => {
        if (t.id === titleId || String(t.id) === String(titleId)) {
          nextSeasons = [...(t.seasons || []), season];
          return { ...t, seasons: nextSeasons };
        }
        return t;
      }),
    }));
    fetch('/api/tracker/' + encodeURIComponent(String(titleId)), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ seasons: nextSeasons, totalSeasons: nextSeasons.length }),
    }).catch((e) => console.warn('[PostgreSQL Sync] Could not sync season add to backend:', e));
  },

  editSeason: (titleId, index, season) => {
    let nextSeasons: Season[] = [];
    set((state) => ({
      trackerLib: state.trackerLib.map((t) => {
        if (t.id !== titleId && String(t.id) !== String(titleId)) return t;
        const newSeasons = [...(t.seasons || [])];
        newSeasons[index] = season;
        nextSeasons = newSeasons;
        return { ...t, seasons: newSeasons };
      }),
    }));
    fetch('/api/tracker/' + encodeURIComponent(String(titleId)), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ seasons: nextSeasons, totalSeasons: nextSeasons.length }),
    }).catch((e) => console.warn('[PostgreSQL Sync] Could not sync season edit to backend:', e));
  },

  deleteSeason: (titleId, index) => {
    let nextSeasons: Season[] = [];
    set((state) => ({
      trackerLib: state.trackerLib.map((t) => {
        if (t.id !== titleId && String(t.id) !== String(titleId)) return t;
        const newSeasons = [...(t.seasons || [])];
        newSeasons.splice(index, 1);
        nextSeasons = newSeasons;
        return { ...t, seasons: newSeasons };
      }),
    }));
    fetch('/api/tracker/' + encodeURIComponent(String(titleId)), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ seasons: nextSeasons, totalSeasons: nextSeasons.length }),
    }).catch((e) => console.warn('[PostgreSQL Sync] Could not sync season delete to backend:', e));
  },

  addTrackerNote: (note) =>

    set((state) => ({

      notesTracker: [note, ...state.notesTracker],

    })),

  deleteTrackerNote: (index) =>

    set((state) => {

      const copy = [...state.notesTracker];

      copy.splice(index, 1);

      return { notesTracker: copy };

    }),

  registerFranchise: (short, full, catalog, desc) =>

    set((state) => {

      const nextNames = { ...state.franchiseFullNames, [short]: full || short };

      const exists = (state.franchisesList || []).some((f) => f.id === short);

      const nextList = exists

        ? (state.franchisesList || []).map((f) =>

            f.id === short

              ? { ...f, name: full || f.name, catalog: catalog || f.catalog, desc: desc || f.desc }

              : f,

          )

        : [

            ...(state.franchisesList || INITIAL_FRANCHISES),

            {

              id: short,

              name: full || short,

              catalog: catalog || 'hollywood',

              desc: desc || `${full || short} cinematic universe`,

            },

          ];

      return { franchiseFullNames: nextNames, franchisesList: nextList };

    }),

      fetchGamesFromDb: async () => {
    try {
      const [gRes, pRes, lRes, rRes] = await Promise.all([
        fetch('/api/games'),
        fetch('/api/games/purchases'),
        fetch('/api/games/play-logs'),
        fetch('/api/games/reminders'),
      ]);
      if (!gRes.ok) throw new Error('Games API error: ' + gRes.status);
      const gamesData = await gRes.json();
      const purchasesData = pRes.ok ? await pRes.json() : [];
      const playLogsData = lRes.ok ? await lRes.json() : [];
      const remindersData = rRes.ok ? await rRes.json() : [];

      if (Array.isArray(gamesData) && gamesData.length > 0) {
        set({
          gamesLib: gamesData,
          gamesPurchases: Array.isArray(purchasesData) && purchasesData.length > 0 ? purchasesData : INITIAL_GAMES_PURCHASES,
          gamesPlayLog: Array.isArray(playLogsData) ? playLogsData : get().gamesPlayLog,
          gamesCustomReminders: Array.isArray(remindersData) && remindersData.length > 0 ? remindersData : get().gamesCustomReminders,
          dbConnected: true,
        });
        return { success: true, count: gamesData.length };
      }
    } catch (e) {
      console.warn('[PostgreSQL Sync] Could not fetch games from backend:', e);
    }
    return { success: false, count: 0 };
  },

  addGame: (game) => {
    const tempId = game.id || (game.status === 'Radar' ? 'r_' + Date.now() : 'g_' + Date.now());
    const today = new Date().toISOString().slice(0, 10);
    const resolvedStatus = game.status || 'Backlog';
    const newGame: GameItem = {
      title: game.title || 'Untitled Game',
      platform: game.platform || 'PC',
      genre: game.genre || 'Action',
      ...game,
      id: tempId,
      status: resolvedStatus,
      isOwned: game.isOwned !== undefined ? game.isOwned : resolvedStatus !== 'Radar',
      hours: game.hours || 0,
      releaseStatus: game.releaseStatus || (resolvedStatus === 'Radar' ? 'Upcoming' : 'Released'),
      startedDate: game.startedDate || (resolvedStatus === 'Playing' ? today : null),
      completedDate: game.completedDate || (resolvedStatus === 'Completed' ? today : null),
    };

    set((state) => {
      const nextGames = [newGame, ...state.gamesLib];
      const nextPurchases = [...state.gamesPurchases];
      const nextPlayLog = [...state.gamesPlayLog];

      if (newGame.isOwned && (newGame.price || newGame.store)) {
        nextPurchases.unshift({
          id: 'p_' + tempId,
          title: newGame.title,
          platform: newGame.platform,
          store: newGame.store || 'Steam',
          price: newGame.price || 0,
          date: newGame.date || newGame.purchaseDate || today,
        });
      }

      if (newGame.status === 'Playing' || newGame.status === 'Completed' || newGame.hours > 0) {
        nextPlayLog.unshift({
          id: 'l_' + tempId,
          gameTitle: newGame.title,
          started: newGame.startedDate || today,
          completed: newGame.status === 'Completed' ? (newGame.completedDate || today) : null,
          hours: newGame.hours,
          status: newGame.status,
          date: newGame.date || today,
        });
      }

      return { gamesLib: nextGames, gamesPurchases: nextPurchases, gamesPlayLog: nextPlayLog };
    });

    fetch('/api/games', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newGame),
    })
      .then(async (res) => {
        if (res.ok) {
          const saved = await res.json();
          if (saved && saved.id) {
            set((state) => ({
              gamesLib: state.gamesLib.map((g) => (g.id === tempId ? { ...g, ...saved } : g)),
              dbConnected: true,
            }));
          }
          await get().fetchGamesFromDb();
        }
      })
      .catch((e) => console.warn('[PostgreSQL Sync] Could not save new game to backend:', e));
  },

  editGame: (id, updates) => {
    const today = new Date().toISOString().slice(0, 10);
    set((state) => {
      const prev = state.gamesLib.find((g) => g.id === id || String(g.id) === String(id));
      if (!prev) return state;
      const oldStatus = prev.status;
      const newStatus = updates.status || oldStatus;
      const nextGames = state.gamesLib.map((g) => (g.id === id || String(g.id) === String(id) ? { ...g, ...updates } : g));
      const nextPlayLog = [...state.gamesPlayLog];

      if (oldStatus !== newStatus) {
        const openEntry = nextPlayLog.find((p) => p.gameTitle === prev.title && !p.completed);
        if ((oldStatus === 'Backlog' || oldStatus === 'Wishlist' || oldStatus === 'Radar') && newStatus === 'Playing' && !openEntry) {
          nextPlayLog.unshift({ gameTitle: prev.title, started: today, completed: null, hours: updates.hours ?? prev.hours, status: 'Playing' });
        } else if (oldStatus === 'Playing' && newStatus === 'Completed') {
          if (openEntry) {
            openEntry.completed = today;
            openEntry.status = 'Completed';
          } else {
            nextPlayLog.unshift({ gameTitle: prev.title, started: prev.startedDate || today, completed: today, hours: updates.hours ?? prev.hours, status: 'Completed' });
          }
        }
      }
      return { gamesLib: nextGames, gamesPlayLog: nextPlayLog };
    });

    fetch('/api/games/' + encodeURIComponent(String(id)), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    }).catch((e) => console.warn('[PostgreSQL Sync] Could not sync game update to backend:', e));
  },

  deleteGameItem: (id) => {
    set((state) => ({
      gamesLib: state.gamesLib.filter((g) => g.id !== id && String(g.id) !== String(id)),
      activeModal: null,
    }));
    fetch('/api/games/' + encodeURIComponent(String(id)), {
      method: 'DELETE',
    }).catch((e) => console.warn('[PostgreSQL Sync] Could not delete game from backend:', e));
  },

  convertRadarToOwned: async (id, price, store) => {
    const today = new Date().toISOString().slice(0, 10);
    set((state) => {
      const nextPurchases = [...state.gamesPurchases];
      const nextGames = state.gamesLib.map((g) => {
        if (g.id === id || String(g.id) === String(id)) {
          const chosenStore = store || (g.platform.includes('PC') ? 'Steam' : g.platform.includes('PS5') ? 'PlayStation Store' : 'Microsoft Store');
          const updated: GameItem = {
            ...g,
            isOwned: true,
            isRadar: false,
            status: 'Backlog',
            price: price,
            store: chosenStore,
            date: today,
            purchaseDate: today,
            hours: 0,
            releaseStatus: 'Released',
          };
          nextPurchases.unshift({
            id: 'p_' + id,
            title: g.title,
            platform: g.platform,
            store: chosenStore,
            price: price,
            date: today,
          });
          return updated;
        }
        return g;
      });
      return { gamesLib: nextGames, gamesPurchases: nextPurchases };
    });

    try {
      const res = await fetch('/api/games/' + encodeURIComponent(String(id)) + '/convert-to-purchased', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ price, store, date: today }),
      });
      if (res.ok) await get().fetchGamesFromDb();
    } catch (e) {
      console.warn('[PostgreSQL Sync] Convert to purchased failed:', e);
    }
  },

  addGamePlayHours: async (id, hoursToAdd) => {
    const today = new Date().toISOString().slice(0, 10);
    set((state) => {
      const nextPlayLog = [...state.gamesPlayLog];
      const nextGames = state.gamesLib.map((g) => {
        if (g.id === id || String(g.id) === String(id)) {
          const nextHours = (g.hours || 0) + hoursToAdd;
          nextPlayLog.unshift({
            id: 'l_' + Date.now(),
            gameTitle: g.title,
            started: g.startedDate || today,
            completed: g.completedDate,
            hours: nextHours,
            status: g.status,
            date: today,
          });
          return { ...g, hours: nextHours, startedDate: g.startedDate || today };
        }
        return g;
      });
      return { gamesLib: nextGames, gamesPlayLog: nextPlayLog };
    });

    try {
      const res = await fetch('/api/games/' + encodeURIComponent(String(id)) + '/add-hours', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hours: hoursToAdd }),
      });
      if (res.ok) await get().fetchGamesFromDb();
    } catch (e) {
      console.warn('[PostgreSQL Sync] Add game hours failed:', e);
    }
  },

  changeGameStatus: async (id, newStatus) => {
    const today = new Date().toISOString().slice(0, 10);
    set((state) => ({
      gamesLib: state.gamesLib.map((g) => {
        if (g.id === id || String(g.id) === String(id)) {
          return {
            ...g,
            status: newStatus,
            completedDate: newStatus === 'Completed' ? (g.completedDate || today) : g.completedDate,
            startedDate: newStatus === 'Playing' ? (g.startedDate || today) : g.startedDate,
          };
        }
        return g;
      }),
    }));

    try {
      await fetch('/api/games/' + encodeURIComponent(String(id)), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
    } catch (e) {
      console.warn('[PostgreSQL Sync] Update game status failed:', e);
    }
  },

  addPlayEntry: async (entry) => {
    set((state) => ({
      gamesPlayLog: [entry, ...state.gamesPlayLog],
    }));
    try {
      const res = await fetch('/api/games/play-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameTitle: entry.gameTitle,
          started: entry.started,
          completed: entry.completed,
          hours: entry.hours,
          status: entry.status,
          date: entry.date || entry.started,
          remark: entry.remark || '',
        }),
      });
      if (res.ok) await get().fetchGamesFromDb();
    } catch (e) {
      console.warn('[PostgreSQL Sync] Could not save play log entry:', e);
    }
  },

  logGamePurchase: async (purchase) => {
    set((state) => ({
      gamesPurchases: [purchase, ...state.gamesPurchases],
    }));
    try {
      const res = await fetch('/api/games/purchases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: purchase.title,
          platform: purchase.platform,
          store: purchase.store,
          price: purchase.price,
          date: purchase.date,
          remark: purchase.remark || '',
        }),
      });
      if (res.ok) await get().fetchGamesFromDb();
    } catch (e) {
      console.warn('[PostgreSQL Sync] Could not save game purchase:', e);
    }
  },

  toggleGameNotify: (index) =>
    set((state) => {
      const copy = [...state.gamesComingSoon];
      copy[index] = { ...copy[index], notify: !copy[index].notify };
      return { gamesComingSoon: copy };
    }),

  addGameNote: (note) =>
    set((state) => ({
      notesGames: [note, ...state.notesGames],
    })),

  deleteGameNote: (index) =>
    set((state) => {
      const copy = [...state.notesGames];
      copy.splice(index, 1);
      return { notesGames: copy };
    }),

  addGameReminder: (rem) => {
    const tempId = rem.id || 'gr_' + Date.now();
    const fullRem = { ...rem, id: tempId };
    set((state) => ({
      gamesCustomReminders: [fullRem, ...state.gamesCustomReminders],
    }));
    fetch('/api/games/reminders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fullRem),
    }).catch((e) => console.warn('[PostgreSQL Sync] Could not save game reminder:', e));
  },

  deleteGameReminder: (index) => {
    const rem = get().gamesCustomReminders[index];
    set((state) => {
      const copy = [...state.gamesCustomReminders];
      copy.splice(index, 1);
      return { gamesCustomReminders: copy };
    });
    if (rem && rem.id) {
      fetch('/api/games/reminders/' + encodeURIComponent(rem.id), {
        method: 'DELETE',
      }).catch((e) => console.warn('[PostgreSQL Sync] Could not delete game reminder:', e));
    }
  },

  fetchTrackerFromDb: async () => {
    try {
      const res = await fetch('/api/tracker');
      if (!res.ok) throw new Error('Tracker API error: ' + res.status);
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        set((state) => {
          // Keep optimistic in-flight additions
          const pending = state.trackerLib.filter(
            (item) => typeof item.id === 'string' && item.id.startsWith('temp-')
          );
          const merged = [...pending, ...data];
          merged.sort((a, b) => {
            const dateA = a.addedDate || (a as any).createdAt || (a as any).added_date || '';
            const dateB = b.addedDate || (b as any).createdAt || (b as any).added_date || '';
            if (dateA !== dateB) return dateB.localeCompare(dateA);
            return String(b.id).localeCompare(String(a.id), undefined, { numeric: true });
          });
          return { trackerLib: merged, dbConnected: true };
        });
        return { success: true, count: data.length };
      }
    } catch (e) {
      console.warn('[PostgreSQL Sync] Could not fetch tracker from backend:', e);
    }
    return { success: false, count: 0 };
  },

  fetchBillsFromDb: async () => {

    set({ isSyncing: true });

    try {

      const [resServices, resLogs, resReminders] = await Promise.all([
        fetch('/api/bills/services'),
        fetch('/api/bills/logs'),
        fetch('/api/bills/reminders'),
      ]);

      if (!resServices.ok || !resLogs.ok) {
        throw new Error(`API error: services ${resServices.status}, logs ${resLogs.status}`);
      }

      const servicesData = await resServices.json();
      const logsData = await resLogs.json();
      const remindersData = resReminders.ok ? await resReminders.json() : [];

      if (Array.isArray(servicesData) && Array.isArray(logsData)) {

        const mappedServices: BillService[] = servicesData.map((s: any) => ({

          id: s.id,

          name: s.name,

          category: s.category || 'OTT',

          cost: Number(s.cost) || 0,

          cycle: s.cycle || 'Monthly',

          renewalDate: s.nextRenewal || s.next_renewal || s.renewalDate || '',

          nextRenewal: s.nextRenewal || s.next_renewal || s.renewalDate || '',

          startDate: s.startDate || s.start_date || '',

          status: s.status || 'Active',

          remark: s.remark || '',

          priceHistory: s.priceHistory || [{ date: s.startDate || s.start_date || '2026-01-01', price: Number(s.cost) || 0 }],

        }));

        const mappedLogs: BillPayment[] = logsData.map((l: any) => ({
          id: l.id,
          service: l.service || l.service_name || '',
          month: l.month || '',
          amount: Number(l.amount) || 0,
          status: l.status || 'Paid',
          date: l.date || '',
          paymentMethod: l.paymentMethod || l.payment_method || 'UPI',
          method: l.paymentMethod || l.payment_method || 'UPI',
          nextRenewal: l.nextRenewal || l.next_renewal || '',
          remark: l.remark || '',
          cycle: l.cycle || '',
        }));

        const currentLogs = get().billsLog;
        const dbLogIds = new Set(mappedLogs.map((l) => l.id));
        // Keep any newly added local logs that are pending sync so they NEVER vanish
        const localPendingLogs = currentLogs.filter((l) => (l as any)._pendingSync && !dbLogIds.has(l.id));
        const mergedLogs = [...localPendingLogs, ...mappedLogs];

        set({
          billsServices: mappedServices,
          billsLog: mergedLogs,
          billsCustomReminders: Array.isArray(remindersData) && remindersData.length > 0 ? remindersData : get().billsCustomReminders,
          dbConnected: true,
          dbError: null,
          isSyncing: false,
          dbStats: {
            servicesCount: mappedServices.length,
            logsCount: mergedLogs.length,
            lastSynced: new Date().toLocaleTimeString(),
          },
        });

        return { success: true, servicesCount: mappedServices.length, logsCount: mappedLogs.length };

      }

      throw new Error('Invalid JSON format from backend');

    } catch (err: any) {

      set({

        dbConnected: false,

        dbError: err?.message || 'Backend offline',

        isSyncing: false,

      });

      return { success: false, servicesCount: 0, logsCount: 0 };

    }

  },

  addService: async (service: BillService) => {
    const normSvc: BillService = {
      ...service,
      renewalDate: service.renewalDate || service.nextRenewal || '',
      nextRenewal: service.renewalDate || service.nextRenewal || '',
    };
    set((state) => ({
      billsServices: [normSvc, ...state.billsServices.filter((s) => s.name !== service.name)],
    }));
    try {
      const res = await fetch('/api/bills/services', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: service.name,
          category: service.category,
          cost: service.cost,
          cycle: service.cycle,
          nextRenewal: normSvc.renewalDate,
          startDate: service.startDate,
          remark: service.remark,
          status: service.status || 'Active',
        }),
      });
      if (res.ok) {
        await get().fetchBillsFromDb();
        return true;
      }
    } catch (e) {
      console.warn('[PostgreSQL Sync] Could not save service to backend:', e);
    }
    return false;
  },

  updateService: async (idOrName: string, updates: Partial<BillService>) => {
    set((state) => ({
      billsServices: state.billsServices.map((s) =>
        s.id === idOrName || s.name === idOrName ? { ...s, ...updates } : s,
      ),
    }));
    try {
      const res = await fetch(`/api/bills/services/${encodeURIComponent(idOrName)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: updates.name,
          category: updates.category,
          cost: updates.cost,
          cycle: updates.cycle,
          status: updates.status,
          nextRenewal: updates.renewalDate || updates.nextRenewal,
          startDate: updates.startDate,
          remark: updates.remark,
        }),
      });
      if (res.ok) {
        await get().fetchBillsFromDb();
      }
      return res.ok;
    } catch (e) {
      console.warn('[PostgreSQL Sync] Could not update service in backend:', e);
      return false;
    }
  },

  deleteBillService: async (idOrName: string) => {
    set((state) => ({
      billsServices: state.billsServices.filter((s) => s.id !== idOrName && s.name !== idOrName),
      billsLog: state.billsLog.filter((l) => l.service !== idOrName),
    }));
    try {
      const res = await fetch(`/api/bills/services/${encodeURIComponent(idOrName)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        await get().fetchBillsFromDb();
      }
      return res.ok;
    } catch (e) {
      console.warn('[PostgreSQL Sync] Could not delete service from backend:', e);
      return false;
    }
  },

  logPayment: async (payment: BillPayment) => {
    // Generate next sequential 'bill01', 'bill02', ...
    const existingIds = get()
      .billsLog.map((l) => l.id)
      .filter((id): id is string => typeof id === 'string' && id.startsWith('bill'));
    const maxNum = existingIds.reduce((max, id) => {
      const num = parseInt(id.slice(4), 10);
      return !isNaN(num) && num > max ? num : max;
    }, 0);
    const generatedId = payment.id || `bill${String(maxNum + 1).padStart(3, '0')}`;
    const paymentWithId = { ...payment, id: generatedId, _pendingSync: true };

    const normKey = (s: string) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const targetKey = normKey(payment.service);

    const advanceRenewal = (currDateStr: string, payDateStr: string, cycle: string, svcName: string) => {
      const cur = currDateStr ? new Date(currDateStr + (currDateStr.length <= 10 ? 'T00:00:00' : '')) : null;
      const pay = payDateStr ? new Date(payDateStr + (payDateStr.length <= 10 ? 'T00:00:00' : '')) : new Date();
      const base = cur && !isNaN(cur.getTime()) && cur >= pay ? cur : pay;
      const sLow = svcName.toLowerCase();
      const cLow = (cycle || '').toLowerCase();

      const next = new Date(base.getTime());
      const mDays = cLow.match(/(\d+)/);
      if (sLow.includes('act') || cLow.includes('180')) {
        next.setDate(next.getDate() + 180);
      } else if (mDays && parseInt(mDays[1], 10) > 1 && parseInt(mDays[1], 10) !== 12) {
        next.setDate(next.getDate() + parseInt(mDays[1], 10));
      } else if (cLow.includes('month')) {
        next.setMonth(next.getMonth() + 1);
      } else if (cLow.includes('quarter')) {
        next.setDate(next.getDate() + 90);
      } else if (cLow.includes('year') || cLow.includes('annual')) {
        next.setFullYear(next.getFullYear() + 1);
      } else {
        next.setDate(next.getDate() + 30);
      }
      return next.toISOString().slice(0, 10);
    };

    let computedRenewal = payment.nextRenewal?.trim() || '';

    set((state) => ({
      billsServices: state.billsServices.map((s) => {
        if (normKey(s.name) === targetKey) {
          const effectiveCycle = payment.cycle || s.cycle;
          const manualRenewal = payment.nextRenewal && payment.nextRenewal.trim().length >= 8 && payment.nextRenewal.trim() > payment.date;
          const newRenewal = manualRenewal
            ? payment.nextRenewal!.trim()
            : advanceRenewal(s.renewalDate || s.nextRenewal || '', payment.date, effectiveCycle, s.name);
          computedRenewal = newRenewal;
          const newStatus = payment.serviceStatus || (payment.status === 'Paused' ? 'Paused' : 'Active');
          return {
            ...s,
            cycle: effectiveCycle,
            renewalDate: newRenewal,
            nextRenewal: newRenewal,
            status: newStatus,
          };
        }
        return s;
      }),
      billsLog: [{ ...paymentWithId, nextRenewal: computedRenewal || paymentWithId.nextRenewal }, ...state.billsLog],
    }));
    try {
      const res = await fetch('/api/bills/logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: paymentWithId.id,
          service: payment.service,
          month: payment.month,
          amount: payment.amount,
          status: payment.status,
          date: payment.date,
          paymentMethod: payment.paymentMethod || payment.method || 'UPI',
          nextRenewal: computedRenewal || payment.nextRenewal,
          serviceStatus: payment.serviceStatus,
          cycle: payment.cycle,
          remark: payment.remark,
        }),
      });
      if (res.ok) {
        await get().fetchBillsFromDb();
        return true;
      }
    } catch (e) {
      console.warn('[PostgreSQL Sync] Could not save payment log to backend:', e);
    }
    return false;
  },

  updateBillLog: async (logId: string, updates: Partial<BillPayment>) => {
    const normKey = (s: string) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    set((state) => {
      let updatedServices = state.billsServices;
      if (updates.nextRenewal || updates.serviceStatus || updates.cycle) {
        const targetName = updates.service || state.billsLog.find((l) => l.id === logId)?.service;
        if (targetName) {
          const k = normKey(targetName);
          updatedServices = state.billsServices.map((s) => {
            if (normKey(s.name) === k) {
              return {
                ...s,
                ...(updates.cycle ? { cycle: updates.cycle } : {}),
                ...(updates.nextRenewal ? { renewalDate: updates.nextRenewal, nextRenewal: updates.nextRenewal } : {}),
                ...(updates.serviceStatus ? { status: updates.serviceStatus } : {}),
              };
            }
            return s;
          });
        }
      }
      return {
        billsLog: state.billsLog.map((l) => (l.id === logId ? { ...l, ...updates } : l)),
        billsServices: updatedServices,
      };
    });
    try {
      const res = await fetch(`/api/bills/logs/${encodeURIComponent(logId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service: updates.service,
          month: updates.month,
          amount: updates.amount,
          status: updates.status,
          date: updates.date,
          paymentMethod: updates.paymentMethod || updates.method,
          nextRenewal: updates.nextRenewal,
          serviceStatus: updates.serviceStatus,
          cycle: updates.cycle,
          remark: updates.remark,
        }),
      });
      if (res.ok) {
        await get().fetchBillsFromDb();
      }
      return res.ok;
    } catch (e) {
      console.warn('[PostgreSQL Sync] Could not update bill log in backend:', e);
      return false;
    }
  },

  deleteBillLog: async (logId: string) => {
    set((state) => ({
      billsLog: state.billsLog.filter((l) => l.id !== logId),
    }));
    try {
      const res = await fetch(`/api/bills/logs/${encodeURIComponent(logId)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        await get().fetchBillsFromDb();
      }
      return res.ok;
    } catch (e) {
      console.warn('[PostgreSQL Sync] Could not delete bill log from backend:', e);
      return false;
    }
  },

  addBillReminder: (rem) => {
    const tempId = rem.id || 'br_' + Date.now();
    const fullRem = { ...rem, id: tempId };
    set((state) => ({
      billsCustomReminders: [fullRem, ...state.billsCustomReminders],
    }));
    fetch('/api/bills/reminders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fullRem),
    }).catch((e) => console.warn('[PostgreSQL Sync] Could not save bill reminder:', e));
  },

  deleteBillReminder: (index) => {
    const rem = get().billsCustomReminders[index];
    set((state) => {
      const copy = [...state.billsCustomReminders];
      copy.splice(index, 1);
      return { billsCustomReminders: copy };
    });
    if (rem && rem.id) {
      fetch('/api/bills/reminders/' + encodeURIComponent(rem.id), {
        method: 'DELETE',
      }).catch((e) => console.warn('[PostgreSQL Sync] Could not delete bill reminder:', e));
    }
  },

  addOffer: (offer) =>

    set((state) => ({

      offersList: [offer, ...state.offersList],

    })),

  fetchMasterDataFromDb: async () => {
    try {
      const res = await fetch('/api/master-data');
      if (res.ok) {
        const data = await res.json();
        if (data && data.sections) {
          set((state) => {
            const currentMD = { ...state.masterData };
            const s = data.sections;
            const mergeList = (orig: string[], incoming?: string[]) =>
              Array.isArray(incoming) && incoming.length > 0
                ? Array.from(new Set([...orig, ...incoming]))
                : orig;

            currentMD.types = mergeList(currentMD.types, s.types);
            currentMD.regions = mergeList(currentMD.regions, s.regions);
            currentMD.industries = mergeList(currentMD.industries, s.industries);
            currentMD.languages = mergeList(currentMD.languages, s.languages);
            currentMD.billCategories = mergeList(currentMD.billCategories, s.billCategories);
            currentMD.gamePlatforms = mergeList(currentMD.gamePlatforms, s.gamePlatforms);
            currentMD.genres = mergeList(currentMD.genres, s.genres);

            return { masterData: currentMD };
          });
          return true;
        }
      }
    } catch {
      // offline fallback
    }
    return false;
  },

  fetchSettingsFromDb: async () => {
    try {
      const res = await fetch('/api/settings');
      if (res.ok) {
        const data = await res.json();
        if (data && data.settings) {
          const s = data.settings;
          set((state) => {
            let parsedCaps = state.budgetCaps;
            let parsedGoals = state.executiveGoals;
            try {
              if (s.budgetCaps) parsedCaps = { monthly: { ...state.budgetCaps.monthly, ...JSON.parse(s.budgetCaps).monthly } };
            } catch { /* ignore */ }
            try {
              if (s.executiveGoals) parsedGoals = { ...state.executiveGoals, ...JSON.parse(s.executiveGoals) };
            } catch { /* ignore */ }
            return {
              theme: s.theme || state.theme,
              currency: s.currency || state.currency,
              dateFormat: s.dateFormat || state.dateFormat,
              budgetCaps: parsedCaps,
              executiveGoals: parsedGoals,
            };
          });
          return true;
        }
      }
    } catch {
      // offline fallback
    }
    return false;
  },

  setBudgetCaps: (budgetCaps: BudgetCaps) => {
    set({ budgetCaps });
    fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ budgetCaps: JSON.stringify(budgetCaps) }),
    }).catch(() => {});
  },

  setExecutiveGoals: (executiveGoals: ExecutiveGoals) => {
    set({ executiveGoals });
    fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ executiveGoals: JSON.stringify(executiveGoals) }),
    }).catch(() => {});
  },

  addMDItem: (category, value) => {
    set((state) => {
      const list = state.masterData[category];
      if (list.includes(value)) return state;
      return {
        masterData: {
          ...state.masterData,
          [category]: [...list, value],
        },
      };
    });
    fetch('/api/master-data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ section: category, value }),
    }).catch(() => {});
  },

  deleteMDItem: (category, index) => {
    const val = get().masterData[category][index];
    set((state) => {
      const list = [...state.masterData[category]];
      list.splice(index, 1);
      return {
        masterData: {
          ...state.masterData,
          [category]: list,
        },
      };
    });
    if (val) {
      fetch('/api/master-data', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ section: category, value: val }),
      }).catch(() => {});
    }
  },

  importAllData: (data) =>

    set((state) => ({

      ...state,

      ...data,

    })),

    }),

    {

      name: 'ledger_reel_storage',

      storage: createJSONStorage(() => localStorage),

      partialize: (state) => {

        const { activeModal, isSyncing, dbError, ...rest } = state;

        return rest;

      },

      onRehydrateStorage: () => (state) => {

        if (state) {

          // If stored state has legacy dummy services like Electricity or old 2024 dates, refresh to real 2026 Excel data

          if (state.billsServices?.some((s) => s.name === 'Electricity' || s.name === 'Prime Video')) {

            state.billsServices = INITIAL_BILLS_SERVICES;

            state.billsLog = INITIAL_BILLS_LOG;

          }

        }

        if (state?.theme) {

          let effective = state.theme;

          if (effective === 'system') {

            effective =

              window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';

          }

          if (effective === 'light') {

            document.documentElement.removeAttribute('data-theme');

          } else {

            document.documentElement.setAttribute('data-theme', effective);

          }

        }

      },

    },

  ),

);

export function useCurrencySymbol() {

  const currency = useAppStore((s) => s.currency);

  return (CURRENCY_OPTIONS.find((c) => c.code === currency) || CURRENCY_OPTIONS[0]).symbol;

}

export function formatMoney(n: number, currency = 'INR') {

  const sym = (CURRENCY_OPTIONS.find((c) => c.code === currency) || CURRENCY_OPTIONS[0]).symbol;

  return sym + n.toLocaleString('en-IN');

}

export function formatDateShort(iso: string | null | undefined, format = 'DD Mon') {

  if (!iso) return '–';

  const d = new Date(iso + (String(iso).length <= 10 && !String(iso).includes('T') ? 'T00:00:00' : ''));

  if (isNaN(d.getTime())) return iso;

  const dd = String(d.getDate()).padStart(2, '0');

  const mm = String(d.getMonth() + 1).padStart(2, '0');

  const yyyy = d.getFullYear();

  const monShort = d.toLocaleDateString('en-US', { month: 'short' });

  switch (format) {

    case 'DD/MM/YYYY':

      return `${dd}/${mm}/${yyyy}`;

    case 'MM/DD/YYYY':

      return `${mm}/${dd}/${yyyy}`;

    case 'YYYY-MM-DD':

      return `${yyyy}-${mm}-${dd}`;

    default:

      return `${dd} ${monShort}`;

  }

}
