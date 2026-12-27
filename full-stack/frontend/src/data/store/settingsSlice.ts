import { create } from 'zustand';
import type { ThemeName } from '@theme/tokens';

// UI-only state — never data. Filters/selections/theme, not table rows.
interface SettingsState {
  theme: ThemeName;
  currency: string;
  dateFormat: string;
  setTheme: (t: ThemeName) => void;
  setCurrency: (c: string) => void;
  setDateFormat: (f: string) => void;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  theme: 'light',
  currency: 'INR',
  dateFormat: 'DD Mon',
  setTheme: (theme) => set({ theme }),
  setCurrency: (currency) => set({ currency }),
  setDateFormat: (dateFormat) => set({ dateFormat }),
}));
