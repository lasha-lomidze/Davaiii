import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

import { nativeMode } from '@/constants/electric';
import { THEME_STORAGE_KEY } from '@/constants/palette';
import { createPersistedStore } from '@/hooks/create-store';

export type ColorMode = 'light' | 'dark';

const isWebPlatform = Platform.OS === 'web';
const isBrowser = isWebPlatform && typeof document !== 'undefined';

/* ---------------- Web: CSS variables, switched live ---------------- */

/** Web-only light / dark preference. Light is the default; the choice is remembered. */
const webStore = createPersistedStore<ColorMode>(THEME_STORAGE_KEY, 'light', (raw) =>
  raw === 'light' || raw === 'dark' ? raw : null,
);
// Named like a hook so the React Compiler treats it as one: a bare `webStore.use()` call gets
// memoized away after the first render, which crashed the switch ("fewer hooks than expected").
const useWebMode = webStore.use;

function savedWebMode(): ColorMode {
  try {
    return JSON.parse(globalThis.localStorage?.getItem(THEME_STORAGE_KEY) ?? 'null') === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function applyToDocument(mode: ColorMode) {
  if (!isBrowser) return;
  const root = document.documentElement;
  if (mode === 'dark') root.setAttribute('data-theme', 'dark');
  else root.removeAttribute('data-theme');
}

// Apply the saved theme as soon as the bundle runs, before React hydrates the page.
applyToDocument(savedWebMode());

/** Screen point a theme switch starts from (the toggle's centre). Used by the native reveal. */
export type SwitchOrigin = { x: number; y: number };

let toggleTimer: ReturnType<typeof setTimeout> | undefined;

function switchWebTheme(mode: ColorMode) {
  const root = document.documentElement;
  // The toggle's own motion (knob glide, stars, clouds) only animates during a switch (see global.css),
  // so a saved dark theme doesn't play the animation on page load.
  root.classList.add('tt-anim');
  clearTimeout(toggleTimer);
  toggleTimer = setTimeout(() => root.classList.remove('tt-anim'), 1000);

  // Swap the theme instantly: CSS variables repaint in one frame. No page snapshot / view transition
  // and no page-wide colour transitions, which froze the page for up to a second.
  applyToDocument(mode);
  webStore.set(mode);
}

/* ---------------- Native: palette fixed per bundle, switch = fade + reload ---------------- */

/** The theme the native app is switching to (drives the full-screen cross-fade), if any. */
let pending: ColorMode | null = null;
let pendingOrigin: SwitchOrigin | null = null;
/** Where on screen the pending switch was tapped (the reveal grows from there), if known. */
export const getPendingOrigin = () => pendingOrigin;
const pendingListeners = new Set<() => void>();

export function usePendingColorMode() {
  return useSyncExternalStore(
    (l) => {
      pendingListeners.add(l);
      return () => pendingListeners.delete(l);
    },
    () => pending,
    () => null,
  );
}

/* ---------------- Shared API ---------------- */

export function useColorMode() {
  const webMode = useWebMode();
  const pendingMode = usePendingColorMode();
  // Native: show the target state on the switch while the fade plays.
  const mode: ColorMode = isWebPlatform ? webMode : (pendingMode ?? nativeMode);
  return { mode, isDark: mode === 'dark' };
}

export function setColorMode(mode: ColorMode, origin?: SwitchOrigin) {
  if (isWebPlatform) {
    if (!isBrowser || mode === webStore.get()) return;
    switchWebTheme(mode);
    return;
  }
  if (pending || mode === nativeMode) return;
  pendingOrigin = origin ?? null;
  pending = mode; // <ThemeTransition /> reveals the new theme, saves the choice and reloads.
  pendingListeners.forEach((l) => l());
}

const currentMode = (): ColorMode => (isWebPlatform ? webStore.get() : (pending ?? nativeMode));

/** Flips the theme and returns the mode now in effect. */
export function toggleColorMode(origin?: SwitchOrigin): ColorMode {
  setColorMode(currentMode() === 'dark' ? 'light' : 'dark', origin);
  return currentMode();
}

/**
 * Call from the root layout (web) whenever the mode changes: keeps <html> in step with the stored
 * choice. Reads storage directly, so a first render that still says "light" can't undo a saved
 * dark theme.
 */
export function syncColorModeToDocument() {
  if (!isBrowser) return;
  applyToDocument(savedWebMode());
}
