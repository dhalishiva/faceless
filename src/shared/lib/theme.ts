import { useSyncExternalStore } from 'react';

export type Theme = 'light' | 'dark';

/** Shared with public/theme.js, which sets the first theme before the page draws. */
const STORAGE_KEY = 'storyloop.theme';
const BAR_COLOUR: Record<Theme, string> = { light: '#ffd21f', dark: '#0d1428' };

const listeners = new Set<() => void>();
const deviceQuery = () => window.matchMedia('(prefers-color-scheme: dark)');
const deviceTheme = (): Theme => (deviceQuery().matches ? 'dark' : 'light');

function savedTheme(): Theme | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'light' || saved === 'dark' ? saved : null;
  } catch {
    return null;
  }
}

function apply(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR_COLOUR[theme]);
  listeners.forEach((notify) => notify());
}

const refresh = () => apply(savedTheme() ?? deviceTheme());

/** Remembers the choice, unless it matches the device, which it then keeps following. */
export function setTheme(theme: Theme): void {
  try {
    if (theme === deviceTheme()) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Storage blocked. The choice lasts for this visit.
  }
  apply(theme);
}

function subscribe(notify: () => void): () => void {
  const query = deviceQuery();
  listeners.add(notify);
  query.addEventListener('change', refresh);
  window.addEventListener('storage', refresh);
  return () => {
    listeners.delete(notify);
    query.removeEventListener('change', refresh);
    window.removeEventListener('storage', refresh);
  };
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, () => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'));
}
