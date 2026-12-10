import { useSyncExternalStore } from 'react';

import { type City, cityInfo, DEFAULT_CITY, isCity } from '@/components/discover/data';

/**
 * App-wide location: the selected city and, optionally, one of its neighborhoods
 * (null = the whole city). Shared by the navbar, hero, footer, Discover and search.
 *
 * Invariant: `hood` is always null or a neighborhood of `city`. Switching city
 * resets the neighborhood so a Berlin neighborhood can never leak into Vienna.
 */
type Location = { city: City; hood: string | null };

const STORAGE_KEY = 'davai.location';
let state: Location = { city: DEFAULT_CITY, hood: null };
let hydrated = false;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((l) => l());

function validHood(city: City, hood: unknown): string | null {
  return typeof hood === 'string' && cityInfo(city).hoods.includes(hood) ? hood : null;
}

function persist() {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage unavailable (private mode, native): selection just isn't remembered.
  }
}

/** Restore the last choice on web. Runs on first subscribe (after mount) so SSR markup still matches. */
function hydrate() {
  if (hydrated) return;
  hydrated = true;
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw) as Partial<Location>;
    if (!isCity(saved.city)) return;
    state = { city: saved.city, hood: validHood(saved.city, saved.hood) };
    emit();
  } catch {
    // Corrupt or unavailable storage: keep defaults.
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  hydrate();
  return () => {
    listeners.delete(listener);
  };
}

function update(next: Location) {
  if (next.city === state.city && next.hood === state.hood) return;
  state = next;
  persist();
  emit();
}

export function setCity(city: City) {
  if (city === state.city) return;
  update({ city, hood: null });
}

export function setNeighborhood(hood: string | null) {
  update({ city: state.city, hood: validHood(state.city, hood) });
}

const getState = () => state;
const getServerState = (): Location => ({ city: DEFAULT_CITY, hood: null });
const SERVER_STATE = getServerState();

export function useLocation() {
  return useSyncExternalStore(subscribe, getState, () => SERVER_STATE);
}

export function useCity() {
  return [useLocation().city, setCity] as const;
}

export function useNeighborhood() {
  return [useLocation().hood, setNeighborhood] as const;
}
