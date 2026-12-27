export type GameStatus = 'Backlog' | 'Playing' | 'Completed' | 'Dropped';
export type GamePlatform = 'PC' | 'PS5' | 'PS4' | 'Xbox' | 'Xbox Series X|S' | 'Nintendo Switch' | 'Mobile' | 'Other';

export interface GameItem {
  id: string;
  title: string;
  genre: string;
  platform: GamePlatform;
  status: GameStatus;
  hoursPlayed: number;
  startedDate: string | null;
  completedDate: string | null;
}
