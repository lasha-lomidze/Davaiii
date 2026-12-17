import { Platform } from 'react-native';

import { THEME_STORAGE_KEY } from '@/constants/palette';
import { createPersistedStore } from '@/hooks/create-store';

export type ColorMode = 'light' | 'dark';

const isBrowser = Platform.OS === 'web' && typeof document !== 'undefined';

/** Web-only light / dark preference. Light is the default; the choice is remembered. */
const store = createPersistedStore<ColorMode>(THEME_STORAGE_KEY, 'light', (raw) =>
  raw === 'light' || raw === 'dark' ? raw : null,
);

function savedMode(): ColorMode {
  try {
    return JSON.parse(globalThis.localStorage?.getItem(THEME_STORAGE_KEY) ?? 'null') === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

let animTimer: ReturnType<typeof setTimeout> | undefined;

function applyToDocument(mode: ColorMode, animate: boolean) {
  if (!isBrowser) return;
  const root = document.documentElement;
  if (animate) {
    // Cross-fade colors only while switching (see global.css), so normal hovers stay snappy.
    root.classList.add('theme-anim');
    clearTimeout(animTimer);
    animTimer = setTimeout(() => root.classList.remove('theme-anim'), 500);
  }
  if (mode === 'dark') root.setAttribute('data-theme', 'dark');
  else root.removeAttribute('data-theme');
}

// Apply the saved theme as soon as the bundle runs, before React hydrates the page.
applyToDocument(savedMode(), false);

export function useColorMode() {
  const mode = store.use();
  return { mode, isDark: mode === 'dark' };
}

export function setColorMode(mode: ColorMode) {
  if (!isBrowser) return;
  store.set(mode);
  applyToDocument(mode, true);
}

export function toggleColorMode() {
  setColorMode(store.get() === 'dark' ? 'light' : 'dark');
}

/**
 * Call from the root layout (web) whenever the mode changes: keeps <html> in step with the stored
 * choice. Reads storage directly, so a first render that still says "light" can't undo a saved
 * dark theme.
 */
export function syncColorModeToDocument() {
  if (!isBrowser) return;
  applyToDocument(savedMode(), false);
}
