import { useSyncExternalStore } from 'react';

/**
 * Tiny app-wide store, persisted to localStorage on web.
 * - The saved value is loaded on the first subscription (after mount), so server-rendered
 *   HTML always uses `initial` and hydration never mismatches.
 * - `parse` validates what comes back from storage; return null to ignore it.
 */
export function createPersistedStore<T>(key: string, initial: T, parse: (raw: unknown) => T | null) {
  let state = initial;
  let hydrated = false;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());

  function subscribe(listener: () => void) {
    listeners.add(listener);
    if (!hydrated) {
      hydrated = true;
      try {
        const raw = globalThis.localStorage?.getItem(key);
        const value = raw ? parse(JSON.parse(raw)) : null;
        if (value !== null) {
          state = value;
          emit();
        }
      } catch {
        // Storage unavailable or corrupt: keep the initial value.
      }
    }
    return () => {
      listeners.delete(listener);
    };
  }

  function set(next: T | ((prev: T) => T)) {
    state = typeof next === 'function' ? (next as (prev: T) => T)(state) : next;
    try {
      globalThis.localStorage?.setItem(key, JSON.stringify(state));
    } catch {
      // Not persisted; still works for this session.
    }
    emit();
  }

  const get = () => state;
  const getServer = () => initial;

  function use() {
    return useSyncExternalStore(subscribe, get, getServer);
  }

  return { get, set, use };
}

export const parseStringArray = (raw: unknown) =>
  Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : null;
