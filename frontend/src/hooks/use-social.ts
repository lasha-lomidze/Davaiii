import { createPersistedStore, parseStringArray } from '@/hooks/create-store';

/* ---------- following (profile ids) ---------- */

const follows = createPersistedStore<string[]>('davai.follows', [], parseStringArray);
// Hook-named aliases so the React Compiler never memoizes these calls away.
const useFollows = follows.use;

export function useFollowing(profileId: string) {
  const ids = useFollows();
  const following = ids.includes(profileId);
  const toggle = () =>
    follows.set((cur) => (cur.includes(profileId) ? cur.filter((x) => x !== profileId) : [...cur, profileId]));
  return [following, toggle] as const;
}

export function useFollowingCount() {
  return useFollows().length;
}

/* ---------- joins (event id -> state) ---------- */

export type JoinState = 'idle' | 'requested' | 'joined';
/** Only events the user has acted on have an entry. */
type Joins = Partial<Record<string, Exclude<JoinState, 'idle'>>>;

const joins = createPersistedStore<Joins>('davai.joins', {}, (raw) => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const out: Joins = {};
  for (const [k, v] of Object.entries(raw)) if (v === 'requested' || v === 'joined') out[k] = v;
  return out;
});

const useAllJoins = joins.use;

/** Sets one event's join state outside a component (e.g. an Undo action). */
export function setJoinState(eventId: string, next: JoinState) {
  joins.set((cur) => {
    const copy = { ...cur };
    if (next === 'idle') delete copy[eventId];
    else copy[eventId] = next;
    return copy;
  });
}

export function useJoin(eventId: string) {
  const all = useAllJoins();
  const state: JoinState = all[eventId] ?? 'idle';
  const set = (next: JoinState) => setJoinState(eventId, next);
  return [state, set] as const;
}

export function useJoins() {
  return useAllJoins();
}
