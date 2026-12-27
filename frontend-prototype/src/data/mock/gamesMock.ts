import type { GameItem } from '@data/models';

export const gamesMock: GameItem[] = [
  { id: 'g1', title: 'Baldur\'s Gate 3', genre: 'RPG', platform: 'PC', status: 'Completed', hoursPlayed: 92, startedDate: '2026-06-01', completedDate: '2026-07-20' },
  { id: 'g2', title: 'Helldivers 2', genre: 'Action', platform: 'PS5', status: 'Playing', hoursPlayed: 34, startedDate: '2026-08-15', completedDate: null },
  { id: 'g3', title: 'Elden Ring', genre: 'RPG', platform: 'PC', status: 'Completed', hoursPlayed: 110, startedDate: '2025-01-10', completedDate: '2025-03-02' },
  { id: 'g4', title: 'Balatro', genre: 'Strategy', platform: 'Mobile', status: 'Playing', hoursPlayed: 18, startedDate: '2026-09-01', completedDate: null },
  { id: 'g5', title: 'Hades II', genre: 'Action', platform: 'PC', status: 'Backlog', hoursPlayed: 0, startedDate: null, completedDate: null },
];
