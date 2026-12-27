import { useQuery } from '@tanstack/react-query';
import { gamesMock } from '@data/mock/gamesMock';
import type { GameItem } from '@data/models';

async function fetchGames(): Promise<GameItem[]> {
  await new Promise((r) => setTimeout(r, 150));
  return gamesMock;
}

export function useGamesData() {
  return useQuery({ queryKey: ['games', 'library'], queryFn: fetchGames });
}
