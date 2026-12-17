import { createContext, useLayoutEffect, useState } from 'react';

export const themes = { system: 'System', light: 'Light', dark: 'Dark' } as const;
type Theme = keyof typeof themes;

function readTheme(): Theme {
  const saved = localStorage.getItem('darkMode');
  if (saved === 'enabled' || saved === 'dark') return 'dark';
  if (saved === 'disabled' || saved === 'light') return 'light';
  return 'system';
}

export function useThemePreference() {
  const [theme, setTheme] = useState(readTheme);
  useLayoutEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => document.body.classList.toggle('dark', theme === 'dark' || (theme === 'system' && media.matches));
    apply();
    if (theme !== 'system') return;
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);

  function choose(value: string) {
    if (value !== 'light' && value !== 'dark' && value !== 'system') return;
    localStorage.setItem('darkMode', value);
    setTheme(value);
  }
  return { theme, choose };
}

export const ThemeContext = createContext<ReturnType<typeof useThemePreference>>({ theme: 'system', choose: () => {} });
