export type TrackerStatus = 'Want to Watch' | 'Watching' | 'Completed' | 'Dropped';
export type TrackerType =
  | 'Movie' | 'Anime Movie' | 'Indian Movie' | 'OTT Original Movie'
  | 'Web Series' | 'Anime Series' | 'K-Drama' | 'C-Drama' | 'J-Drama'
  | 'Thai BL' | 'Indian Series' | 'OTT Original Series';

export interface TrackerItem {
  id: string;
  title: string;
  type: TrackerType;
  status: TrackerStatus;
  region: 'Indian' | 'Non-Indian';
  industry: string;
  language: string;
  rating: number | null;
  releaseYear: number;
  startedDate: string | null;
  completedDate: string | null;
  franchiseId: string | null;
}
