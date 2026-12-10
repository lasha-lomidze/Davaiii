import { useSyncExternalStore } from 'react';

/** App-wide selected neighborhood (null = all of the city). Shared by navbar, hero and Discover. */
let current: string | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setNeighborhood(next: string | null) {
  if (next === current) return;
  current = next;
  listeners.forEach((l) => l());
}

export function useNeighborhood() {
  const hood = useSyncExternalStore(subscribe, () => current, () => current);
  return [hood, setNeighborhood] as const;
}
