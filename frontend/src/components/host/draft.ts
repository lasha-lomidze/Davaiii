import { useSyncExternalStore } from 'react';

import { type City, EVENTS, type FeedEvent, type Squad, type VibeKey, type When } from '@/components/discover/data';
import { type Geo, hoodCenter } from '@/components/discover/geo';
import { formatClock } from '@/components/event/details';

export type Mode = 'in-person' | 'remote' | 'flexible';
/** How the host picks the start: quick presets, or any calendar day. */
export type Moment = 'now' | 'tonight' | 'weekend' | 'date';
export type Cost = 'free' | 'split' | 'fixed';

export type Draft = {
  title: string;
  vibe: VibeKey | null;
  cover: string | null;
  /** Up to two extra photos next to the cover ("Extra angle", "Atmosphere"). */
  gallery: (string | null)[];
  rundown: string;
  when: Moment;
  /** Chosen day as local 'YYYY-MM-DD', used when `when` is 'date'. */
  date: string | null;
  /** Minutes since midnight. Ignored when `when` is 'now'. */
  startMin: number;
  durationMin: number;
  mode: Mode;
  hood: string | null;
  address: string;
  doorCode: boolean;
  capacity: number;
  cost: Cost;
  price: string;
  instant: boolean;
  question: string;
};

export const EMPTY_DRAFT: Draft = {
  title: '',
  vibe: null,
  cover: null,
  gallery: [null, null],
  rundown: '',
  when: 'tonight',
  date: null,
  startMin: 20 * 60 + 30,
  durationMin: 150,
  mode: 'in-person',
  hood: null,
  address: '',
  doorCode: true,
  capacity: 8,
  cost: 'free',
  price: '',
  instant: true,
  question: '',
};

export const TITLE_MIN = 3;
export const TITLE_MAX = 80;
export const RUNDOWN_MAX = 400;
export const MIN_CAPACITY = 2;
export const MAX_CAPACITY = 30;

/** Preset lengths; anything from LONG_DURATION up is set with the "4h+" stepper. */
export const DURATIONS = [60, 90, 120, 150, 180];
export const LONG_DURATION = 240;
export const MAX_DURATION = 12 * 60;
export const DURATION_STEP = 30;

/** 90 -> "1.5h", 270 -> "4.5h", 240 -> "4h" */
export function formatDuration(min: number) {
  const h = min / 60;
  return `${Number.isInteger(h) ? h : h.toFixed(1)}h`;
}

/** "11:00 PM", or "1:30 AM (next day)" when it runs past midnight. */
export function endLabel(startMin: number, durationMin: number) {
  const end = startMin + durationMin;
  return `${formatClock(end)}${end >= 1440 ? ' (next day)' : ''}`;
}

export const COVERS: Record<VibeKey, string[]> = {
  music: ['davai-vinyl', 'davai-synth', 'davai-rooftop'],
  food: ['davai-tacos', 'davai-dumpling', 'davai-supper'],
  arts: ['davai-ceramic', 'davai-film', 'davai-paint'],
  outdoors: ['davai-run', 'davai-boulder', 'davai-park'],
  tech: ['davai-hack', 'davai-chess', 'davai-laptop'],
  nightlife: ['davai-cinema', 'davai-neon', 'davai-club'],
};
export const coverUrl = (seed: string) => `https://picsum.photos/seed/${seed}/900/600`;

export const RUNDOWN_PROMPTS = [
  { label: 'What to bring', text: 'Bring: ' },
  { label: 'Vibe check', text: 'The vibe: ' },
  { label: 'Skill level', text: 'Skill level: all welcome, zero experience needed. ' },
];

/** One-tap starters per vibe: fill the name (and the description, if it's still empty). */
export const IDEAS: Record<VibeKey, { title: string; rundown: string }[]> = {
  music: [
    { title: 'Vinyl swap & listening night', rundown: 'Bring 2–3 records you love, we take turns playing a track and talking about it.' },
    { title: 'Open jam in the park', rundown: 'Any instrument, any level. We find a sunny spot and see what happens.' },
    { title: 'Karaoke, no judgement', rundown: 'Small room, big songs. Terrible singers especially welcome.' },
  ],
  food: [
    { title: 'Dumpling folding party', rundown: 'I bring dough and fillings, we fold, cook and eat together.' },
    { title: 'Street food crawl', rundown: 'Three stops, small plates at each. We split as we go.' },
    { title: 'Sunday brunch, new faces', rundown: 'Easy brunch at a cosy café. Come hungry and curious.' },
  ],
  arts: [
    { title: 'Sketch & coffee', rundown: 'Bring a notebook, we draw whatever is around us. Zero skill needed.' },
    { title: 'Indie film + chat after', rundown: 'We watch a short indie film, then grab a drink and talk about it.' },
    { title: 'Gallery hop', rundown: 'A slow walk through two or three small galleries nearby.' },
  ],
  outdoors: [
    { title: 'Easy sunset run', rundown: 'A relaxed 5 km at chatting pace. Nobody gets left behind.' },
    { title: 'Frisbee in the park', rundown: 'Casual throws, a picnic blanket and snacks. Just show up.' },
    { title: 'Bouldering for beginners', rundown: 'First time? Perfect. We help each other figure out the routes.' },
  ],
  tech: [
    { title: 'Side-project co-working', rundown: 'Bring your laptop and that project you keep postponing. Coffee on the side.' },
    { title: 'Chess & coffee', rundown: 'Casual games, all levels. I bring two boards.' },
    { title: 'AI tinkering night', rundown: 'Show what you are building or just come to learn. Very relaxed.' },
  ],
  nightlife: [
    { title: 'Spontaneous dance night', rundown: 'We meet for a drink first, then head to a club together.' },
    { title: 'Bar quiz squad', rundown: 'Looking for teammates for tonight’s pub quiz. Trivia nerds welcome.' },
    { title: 'Rooftop drinks', rundown: 'Chill drinks with a view. Come solo, leave with friends.' },
  ],
};

/** What the feed card says when the host skips the description. */
export const DEFAULT_BLURB: Record<VibeKey, string> = {
  music: 'A relaxed get-together around music. Come as you are.',
  food: 'Good food, new people, easy conversation.',
  arts: 'A low-key creative hangout. No experience needed.',
  outdoors: 'Fresh air and good company. All levels welcome.',
  tech: 'Curious minds, laptops optional. Very relaxed.',
  nightlife: 'A spontaneous night out with new people.',
};

/** Quick group sizes; the stepper fine-tunes. */
export const GROUP_SIZES = [
  { n: 4, label: 'Tiny', icon: 'cafe-outline' },
  { n: 8, label: 'Cozy', icon: 'people-outline' },
  { n: 14, label: 'Lively', icon: 'happy-outline' },
  { n: 25, label: 'Party', icon: 'sparkles-outline' },
] as const;

export function capacityHint(n: number) {
  if (n <= 4) return 'Tiny table, big conversations';
  if (n <= 8) return 'Sweet spot for deep banter';
  if (n <= 14) return 'Lively group, easy to mingle';
  if (n <= 20) return 'Proper crowd';
  return 'Full-on party';
}

export function squadFor(n: number): Squad {
  return n <= 8 ? 'intimate' : n <= 20 ? 'medium' : 'party';
}

export function costLabel(d: Draft) {
  if (d.cost === 'free') return 'Free';
  const p = d.price.trim();
  if (d.cost === 'split') return p ? `~€${p}` : 'Split';
  return p ? `€${p}` : '€';
}

export type Errors = Partial<Record<'title' | 'vibe' | 'hood' | 'price' | 'start' | 'date', string>>;

/* ---------- calendar dates (local time, 'YYYY-MM-DD') ---------- */

export const MAX_DAYS_AHEAD = 90;
const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function dateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function parseKey(key: string) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

/** Whole calendar days from `now`'s date to `key` (DST-safe). */
export function daysUntil(key: string, now: Date) {
  const a = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const t = parseKey(key);
  const b = Date.UTC(t.getFullYear(), t.getMonth(), t.getDate());
  return Math.round((b - a) / 86_400_000);
}

/** "Thu, Dec 17" */
export function formatDay(key: string) {
  const d = parseKey(key);
  return `${DAY[d.getDay()]}, ${MONTH[d.getMonth()]} ${d.getDate()}`;
}

const minutesNow = (now: Date) => now.getHours() * 60 + now.getMinutes();

/** Minutes from `now` until the draft starts, plus the feed's time label. */
export function schedule(d: Draft, now: Date) {
  if (d.when === 'now') return { startsIn: 15, time: 'Starting in 15 min' };
  const nowMin = minutesNow(now);
  if (d.when === 'tonight') {
    return { startsIn: d.startMin - nowMin, time: `Tonight, ${formatClock(d.startMin)}` };
  }
  if (d.when === 'date') {
    const days = d.date ? daysUntil(d.date, now) : 0;
    const day = !d.date ? 'Pick a date' : days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : formatDay(d.date);
    return { startsIn: days * 1440 + d.startMin - nowMin, time: `${day}, ${formatClock(d.startMin)}` };
  }
  // This weekend: the next Saturday (or today/tomorrow if already the weekend and still ahead).
  const day = now.getDay();
  let days = (6 - day + 7) % 7;
  if ((day === 6 || day === 0) && d.startMin <= nowMin) days = day === 6 ? 1 : 6;
  if (day === 0 && d.startMin > nowMin) days = 0;
  const target = (day + days) % 7;
  return { startsIn: days * 1440 + d.startMin - nowMin, time: `${DAY[target]}, ${formatClock(d.startMin)}` };
}

export function validate(d: Draft, now: Date): Errors {
  const e: Errors = {};
  if (!d.vibe) e.vibe = 'Pick a vibe so the right people find it.';
  if (d.title.trim().length < TITLE_MIN) e.title = 'Give it a short name (a few words is plenty).';
  if (d.mode !== 'remote' && !d.hood) e.hood = 'Pick the area you’re meeting in.';
  if (d.cost !== 'free' && !(Number(d.price) > 0)) e.price = 'Enter an amount, or switch to Free.';
  if (d.when === 'date') {
    if (!d.date) e.date = 'Pick the day on the calendar.';
    else if (daysUntil(d.date, now) < 0) e.date = 'That day has already passed.';
    else if (daysUntil(d.date, now) > MAX_DAYS_AHEAD) e.date = `Pick a day within the next ${MAX_DAYS_AHEAD} days.`;
  }
  if ((d.when === 'tonight' || (d.when === 'date' && !e.date)) && schedule(d, now).startsIn < 10)
    e.start = 'That time has already passed: pick a later time or “Right now”.';
  return e;
}


/** Which Discover tab a draft lands in. */
export function feedBucket(d: Draft, now: Date): When {
  if (d.when !== 'date') return d.when;
  if (!d.date) return 'later';
  const days = daysUntil(d.date, now);
  if (days <= 0) return 'tonight';
  const dow = parseKey(d.date).getDay();
  // Upcoming Sat/Sun of this week (before the following Monday) counts as "this weekend".
  const daysToSunday = (7 - now.getDay()) % 7;
  if ((dow === 6 || dow === 0) && days <= daysToSunday) return 'weekend';
  return 'later';
}

/** The feed event this draft becomes (also used for the live preview). */
export function toEvent(d: Draft, city: City, now: Date, id = 'preview'): FeedEvent {
  const { startsIn, time } = schedule(d, now);
  const hood = d.mode === 'remote' ? 'Online' : (d.hood ?? 'Your neighborhood');
  return {
    id,
    city,
    title: d.title.trim() || 'Your Davai title',
    blurb: d.rundown.trim() || DEFAULT_BLURB[d.vibe ?? 'music'],
    image: d.cover ?? coverUrl(COVERS[d.vibe ?? 'music'][0]),
    vibe: d.vibe ?? 'music',
    when: feedBucket(d, now),
    startsIn,
    time,
    place: d.mode === 'remote' ? 'Video call' : d.address.trim() || 'Exact spot shared after joining',
    hood,
    host: 'You',
    superhost: false,
    rating: 5,
    reviews: 0,
    going: [],
    goingCount: 0,
    spotsLeft: d.capacity,
    squad: squadFor(d.capacity),
    instant: d.instant,
    free: d.cost === 'free',
    price: d.cost === 'free' ? undefined : costLabel(d),
    durationMin: d.durationMin,
  };
}

export function geoFor(d: Draft, city: City): Geo {
  const c = hoodCenter(city, d.hood, EVENTS);
  return {
    ...c,
    transit: { lines: 'Transit', stop: d.hood ?? city, walkMin: 5 },
    entry: d.doorCode
      ? 'Door code is sent privately to approved guests'
      : d.address.trim() || 'The host will share the entrance in chat',
  };
}

/* ---------- saved draft (web: localStorage) ---------- */

const KEY = 'davai.hostDraft';
const listeners = new Set<() => void>();

function read(): string | null {
  try {
    return globalThis.localStorage?.getItem(KEY) ?? null;
  } catch {
    return null;
  }
}

export function saveDraft(d: Draft) {
  // Local file previews (blob: URLs) don't survive a reload, so don't store them.
  const local = (u: string | null) => (u?.startsWith('blob:') ? null : u);
  const keep = { ...d, cover: local(d.cover), gallery: d.gallery.map(local) };
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(keep));
  } catch {
    return false;
  }
  listeners.forEach((l) => l());
  return true;
}

export function clearDraft() {
  try {
    globalThis.localStorage?.removeItem(KEY);
  } catch {
    // nothing to clear
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

/** The saved draft, if any (null during server render). */
export function useSavedDraft(): Draft | null {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  if (!raw) return null;
  try {
    return { ...EMPTY_DRAFT, ...(JSON.parse(raw) as Partial<Draft>) };
  } catch {
    return null;
  }
}
