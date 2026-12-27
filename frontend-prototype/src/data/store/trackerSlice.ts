import { create } from 'zustand';
import type { TrackerItem } from '@data/models';

interface TrackerUiState {
  statusFilter: string[];
  regionFilter: string[];
  setStatusFilter: (v: string[]) => void;
  setRegionFilter: (v: string[]) => void;
  // Local-only additions until a real backend exists — merged into
  // useTrackerData()'s result so every screen sees new items instantly.
  localItems: TrackerItem[];
  addItem: (item: TrackerItem) => void;
}

export const useTrackerStore = create<TrackerUiState>((set) => ({
  statusFilter: [],
  regionFilter: [],
  setStatusFilter: (statusFilter) => set({ statusFilter }),
  setRegionFilter: (regionFilter) => set({ regionFilter }),
  localItems: [],
  addItem: (item) => set((s) => ({ localItems: [item, ...s.localItems] })),
}));
