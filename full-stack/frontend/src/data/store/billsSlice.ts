import { create } from 'zustand';
import type { BillService } from '@data/models';

interface BillsUiState {
  categoryFilter: string | 'All';
  setCategoryFilter: (v: string | 'All') => void;
  localItems: BillService[];
  addItem: (item: BillService) => void;
}

export const useBillsStore = create<BillsUiState>((set) => ({
  categoryFilter: 'All',
  setCategoryFilter: (categoryFilter) => set({ categoryFilter }),
  localItems: [],
  addItem: (item) => set((s) => ({ localItems: [item, ...s.localItems] })),
}));
