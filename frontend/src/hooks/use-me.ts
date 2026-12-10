import type { VibeKey } from '@/components/discover/data';
import { createPersistedStore } from '@/hooks/create-store';

/** The signed-in user's editable profile. Local until auth is wired to the backend. */
export type Me = {
  name: string;
  handle: string;
  pronouns: string;
  bio: string;
  hood: string | null;
  vibes: VibeKey[];
  freeTonight: boolean;
  memberSince: string;
};

export const DEFAULT_ME: Me = {
  name: 'You',
  handle: 'you',
  pronouns: '',
  bio: '',
  hood: null,
  vibes: [],
  freeTonight: false,
  memberSince: 'Dec 2026',
};

const VIBE_KEYS = ['music', 'food', 'arts', 'outdoors', 'tech', 'nightlife'];

const store = createPersistedStore<Me>('davai.me', DEFAULT_ME, (raw) => {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<Me>;
  const str = (v: unknown, fallback: string) => (typeof v === 'string' ? v : fallback);
  return {
    name: str(r.name, DEFAULT_ME.name).slice(0, 40) || DEFAULT_ME.name,
    handle: str(r.handle, DEFAULT_ME.handle).slice(0, 24) || DEFAULT_ME.handle,
    pronouns: str(r.pronouns, '').slice(0, 16),
    bio: str(r.bio, '').slice(0, 200),
    hood: typeof r.hood === 'string' ? r.hood : null,
    vibes: Array.isArray(r.vibes) ? (r.vibes.filter((v) => VIBE_KEYS.includes(v)) as VibeKey[]) : [],
    freeTonight: r.freeTonight === true,
    memberSince: str(r.memberSince, DEFAULT_ME.memberSince),
  };
});

export const useMe = store.use;
export const updateMe = (patch: Partial<Me>) => store.set((cur) => ({ ...cur, ...patch }));
