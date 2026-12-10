import { createPersistedStore, parseStringArray } from '@/hooks/create-store';

/** Saved (hearted) event ids, shared between feed cards, the detail page and the profile. */
const store = createPersistedStore<string[]>('davai.saved', [], parseStringArray);

export function toggleSaved(id: string) {
  store.set((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
}

export function useSaved(id: string) {
  const ids = store.use();
  return [ids.includes(id), () => toggleSaved(id)] as const;
}

export function useSavedIds() {
  return store.use();
}
