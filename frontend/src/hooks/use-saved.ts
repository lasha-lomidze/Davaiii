import { useSyncExternalStore } from 'react';

/** Saved (hearted) event ids, shared between feed cards and the detail page. Persisted on web. */
const STORAGE_KEY = 'davai.saved';
let saved: ReadonlySet<string> = new Set();
let hydrated = false;
const listeners = new Set<() => void>();
const EMPTY: ReadonlySet<string> = new Set();

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!hydrated) {
    hydrated = true;
    try {
      const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
      const ids = raw ? (JSON.parse(raw) as unknown) : null;
      if (Array.isArray(ids)) {
        saved = new Set(ids.filter((x): x is string => typeof x === 'string'));
        emit();
      }
    } catch {
      // Storage unavailable or corrupt: start empty.
    }
  }
  return () => {
    listeners.delete(listener);
  };
}

export function toggleSaved(id: string) {
  const next = new Set(saved);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  saved = next;
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify([...next]));
  } catch {
    // Not persisted; still works for this session.
  }
  emit();
}

export function useSaved(id: string) {
  const set = useSyncExternalStore(subscribe, () => saved, () => EMPTY);
  return [set.has(id), () => toggleSaved(id)] as const;
}
