import { useEffect, useState } from 'react';

type Theme = 'light' | 'dark';

function getInitialTheme(): Theme {
  if (typeof window === 'undefined') return 'light';
  const stored = window.localStorage.getItem('jam-atlas-theme');
  if (stored === 'light' || stored === 'dark') return stored;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    window.localStorage.setItem('jam-atlas-theme', theme);
  }, [theme]);

  return (
    <button
      type="button"
      className="btn"
      onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
      aria-label={theme === 'light' ? 'Gece haritası temasına geç' : 'Parşömen temasına geç'}
    >
      {theme === 'light' ? '🌙 Gece Haritası' : '☀️ Parşömen'}
    </button>
  );
}
