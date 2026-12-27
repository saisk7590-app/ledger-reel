import type { TrackerItem } from '@data/models';

// Prototype-phase fake data, shaped exactly like the future API response
// so `useTrackerData()` can swap this for a real fetch with zero changes downstream.
export const trackerMock: TrackerItem[] = [
  { id: 't1', title: 'Andor', type: 'Web Series', status: 'Watching', region: 'Non-Indian', industry: 'Hollywood', language: 'English', rating: 9, releaseYear: 2022, startedDate: '2026-08-01', completedDate: null, franchiseId: 'f1' },
  { id: 't2', title: 'Oppenheimer', type: 'Movie', status: 'Completed', region: 'Non-Indian', industry: 'Hollywood', language: 'English', rating: 10, releaseYear: 2023, startedDate: '2026-07-10', completedDate: '2026-07-10', franchiseId: null },
  { id: 't3', title: 'Kalki 2898 AD', type: 'Indian Movie', status: 'Completed', region: 'Indian', industry: 'Tollywood', language: 'Telugu', rating: 7, releaseYear: 2024, startedDate: '2026-06-20', completedDate: '2026-06-21', franchiseId: null },
  { id: 't4', title: 'Squid Game', type: 'K-Drama', status: 'Completed', region: 'Non-Indian', industry: 'Other', language: 'Korean', rating: 8, releaseYear: 2021, startedDate: '2026-05-01', completedDate: '2026-05-15', franchiseId: null },
  { id: 't5', title: 'Frieren', type: 'Anime Series', status: 'Watching', region: 'Non-Indian', industry: 'Other', language: 'Japanese', rating: 9, releaseYear: 2023, startedDate: '2026-09-01', completedDate: null, franchiseId: null },
  { id: 't6', title: 'Pushpa 2', type: 'Indian Movie', status: 'Want to Watch', region: 'Indian', industry: 'Tollywood', language: 'Telugu', rating: null, releaseYear: 2024, startedDate: null, completedDate: null, franchiseId: null },
  { id: 't7', title: 'Dune: Part Two', type: 'Movie', status: 'Completed', region: 'Non-Indian', industry: 'Hollywood', language: 'English', rating: 9, releaseYear: 2024, startedDate: '2026-04-11', completedDate: '2026-04-11', franchiseId: 'f2' },
  { id: 't8', title: 'The Bear', type: 'OTT Original Series', status: 'Dropped', region: 'Non-Indian', industry: 'Hollywood', language: 'English', rating: 6, releaseYear: 2022, startedDate: '2026-03-01', completedDate: null, franchiseId: null },
];
