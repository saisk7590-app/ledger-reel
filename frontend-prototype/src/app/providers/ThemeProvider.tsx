import { createContext, useContext, useEffect, ReactNode } from 'react';
import { useAppStore } from '@data/store/useAppStore';
import { ThemeName } from '@theme/tokens';

interface ThemeContextValue {
  theme: ThemeName;
  setTheme: (t: ThemeName) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useAppStore((s) => s.theme) as ThemeName;
  const setStoreTheme = useAppStore((s) => s.setTheme);

  useEffect(() => {
    let effective = theme;
    if (effective === 'system') {
      effective =
        window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    if (effective === 'light') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', effective);
    }
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme: setStoreTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useThemeContext() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useThemeContext must be used within ThemeProvider');
  return ctx;
}
