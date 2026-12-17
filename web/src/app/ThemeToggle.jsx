import { useState } from 'react';
import { Icon } from '../shared/ui/Icon.jsx';

function readTheme() {
  try {
    return (
      localStorage.getItem('boja-theme') ||
      (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    );
  } catch {
    return 'light';
  }
}

export function ThemeToggle() {
  const [theme, setTheme] = useState(readTheme);
  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('boja-theme', next);
    } catch {
      /* Theme still works for this page. */
    }
    setTheme(next);
  }
  return (
    <button
      className="theme-toggle"
      type="button"
      onClick={toggleTheme}
      aria-label="Ganti tema gelap atau terang"
    >
      <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
    </button>
  );
}
