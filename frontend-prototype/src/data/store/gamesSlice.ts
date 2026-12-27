import { create } from 'zustand';
import type { GameItem } from '@data/models';

interface GamesUiState {
  statusFilter: string | 'All';
  setStatusFilter: (v: string | 'All') => void;
  localItems: GameItem[];
  addItem: (item: GameItem) => void;
}

export const useGamesStore = create<GamesUiState>((set) => ({
  statusFilter: 'All',
  setStatusFilter: (statusFilter) => set({ statusFilter }),
  localItems: [],
  addItem: (item) => set((s) => ({ localItems: [item, ...s.localItems] })),
}));
