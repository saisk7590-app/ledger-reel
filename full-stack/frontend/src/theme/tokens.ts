// Design tokens — mirrors the theme system from the original prototype
// (light / dark / oled / blue / green), exposed as CSS custom properties
// so Tailwind utility classes (bg-surface, text-muted, etc.) stay theme-aware.

export type ThemeName = 'system' | 'light' | 'dark' | 'oled' | 'blue' | 'green';

export const THEMES: Record<Exclude<ThemeName, 'system'>, Record<string, string>> = {
  light: {
    '--bg': '#F5F6FA', '--surface': '#FFFFFF', '--border': '#E7E9F0',
    '--text': '#1A1D26', '--muted': '#8A8FA3', '--accent': '#4F46E5',
    '--accent-soft': '#EEF0FF', '--success': '#1E9E6B', '--success-soft': '#E7F7F0',
    '--danger': '#E0483E', '--danger-soft': '#FDEDEC', '--warn': '#D98C1D', '--warn-soft': '#FDF3E3',
  },
  dark: {
    '--bg': '#15161C', '--surface': '#1E2028', '--border': '#2C2F3A',
    '--text': '#EDEEF3', '--muted': '#8B90A3', '--accent': '#7C6EF0',
    '--accent-soft': '#2A2650', '--success': '#34C98C', '--success-soft': '#123324',
    '--danger': '#F06860', '--danger-soft': '#3B1A18', '--warn': '#E4A94A', '--warn-soft': '#3A2C10',
  },
  oled: {
    '--bg': '#000000', '--surface': '#0B0C10', '--border': '#232530',
    '--text': '#F2F2F5', '--muted': '#84899C', '--accent': '#8A7DFF',
    '--accent-soft': '#1D1840', '--success': '#2FD696', '--success-soft': '#0E2A1C',
    '--danger': '#F2726A', '--danger-soft': '#301412', '--warn': '#E9B155', '--warn-soft': '#302408',
  },
  blue: {
    '--bg': '#EAF2FB', '--surface': '#FFFFFF', '--border': '#D3E3F5',
    '--text': '#12263F', '--muted': '#5D7A9A', '--accent': '#1E6FE0',
    '--accent-soft': '#DDEBFF', '--success': '#1E9E6B', '--success-soft': '#E7F7F0',
    '--danger': '#E0483E', '--danger-soft': '#FDEDEC', '--warn': '#D98C1D', '--warn-soft': '#FDF3E3',
  },
  green: {
    '--bg': '#EFF7F1', '--surface': '#FFFFFF', '--border': '#D7EBDC',
    '--text': '#152B1C', '--muted': '#5E8069', '--accent': '#1E9E6B',
    '--accent-soft': '#E1F5E9', '--success': '#1E9E6B', '--success-soft': '#E7F7F0',
    '--danger': '#E0483E', '--danger-soft': '#FDEDEC', '--warn': '#D98C1D', '--warn-soft': '#FDF3E3',
  },
};

export function applyTheme(name: ThemeName) {
  const root = document.documentElement;
  const effective = name === 'system'
    ? (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    : name;
  const tokens = THEMES[effective];
  Object.entries(tokens).forEach(([k, v]) => root.style.setProperty(k, v));
  if (effective === 'light') {
    root.removeAttribute('data-theme');
  } else {
    root.dataset.theme = effective;
  }
}
