import { useSettingsStore } from '@data/store/settingsSlice';
import { useTheme } from '@hooks/useTheme';
import type { ThemeName } from '@theme/tokens';

const THEME_LABELS: Record<ThemeName, string> = {
  system: 'System', light: 'Light', dark: 'Dark', oled: 'OLED', blue: 'Blue', green: 'Green',
};

export function ThemePicker() {
  const storedTheme = useSettingsStore((s) => s.theme);
  const setStoredTheme = useSettingsStore((s) => s.setTheme);
  const { setTheme } = useTheme();

  function handleChange(t: ThemeName) {
    setStoredTheme(t);
    setTheme(t);
  }

  return (
    <div className="flex flex-wrap gap-2">
      {(Object.keys(THEME_LABELS) as ThemeName[]).map((t) => (
        <button
          key={t}
          onClick={() => handleChange(t)}
          className={`rounded-card border px-3 py-1.5 text-xs font-medium ${
            storedTheme === t ? 'border-accent bg-accent-soft text-accent' : 'border-border text-muted'
          }`}
        >
          {THEME_LABELS[t]}
        </button>
      ))}
    </div>
  );
}
