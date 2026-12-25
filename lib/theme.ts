export type Theme = 'light' | 'dark';
const listeners = new Set<() => void>();

/** Runs before the first paint, so a saved light theme never flashes dark. */
export const themeScript = `try{if(localStorage.getItem('theme')==='light')document.documentElement.dataset.theme='light'}catch{}`;

export const getTheme = (): Theme => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');

export function toggleTheme() {
  const theme = getTheme() === 'light' ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem('theme', theme);
  } catch {
    // Some private modes block storage. The choice then lasts until the page closes.
  }
  listeners.forEach((listen) => listen());
}

export function onTheme(listen: () => void) {
  listeners.add(listen);
  return () => {
    listeners.delete(listen);
  };
}
