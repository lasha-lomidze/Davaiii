import { type City, EVENTS, type FeedEvent, type VibeKey } from '@/components/discover/data';
import { getEventDetails } from '@/components/event/details';
import type { IconName } from '@/components/landing/ui';
import type { Me } from '@/hooks/use-me';

/**
 * Profile view-models. Host profiles are derived from the events each host runs (deterministic
 * per host, so pages are stable); the signed-in user's profile comes from their edits plus their
 * real activity in the app. Replace with backend data when it exists.
 */

export type Kudo = {
  id: string;
  author: string;
  role: string;
  text: string;
  rating: number;
  tags: string[];
  ago: string;
};
export type PastDavai = {
  id: string;
  title: string;
  image: string;
  when: string;
  joined: number;
  rating: number;
  /** A few of the people who came, for the avatar stack. */
  going: string[];
};
export type Gear = { title: string; items: { label: string; value: string; note: string }[] };

export type Profile = {
  id: string;
  isMe: boolean;
  name: string;
  handle: string;
  pronouns: string;
  bio: string;
  city: City;
  hood: string | null;
  memberSince: string;
  superhost: boolean;
  title: string;
  badges: { label: string; icon: IconName }[];
  stats: { hosted: number; joined: number; followers: number; showUp: number; rating: number | null; reviews: number };
  trust: { id: boolean; instagram: boolean; reliability: number; karma: number };
  freeTonight: boolean;
  upcoming: FeedEvent[];
  past: PastDavai[];
  kudos: Kudo[];
  gear: Gear | null;
};

export function profileSlug(name: string) {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

const BIO: Record<VibeKey, string> = {
  music:
    'Spontaneous record-spinner and natural-wine enthusiast. Always down for sunset sessions and impromptu rooftop listening parties.',
  food: 'Home cook who believes the best friendships start around a stove. I host loud, messy, delicious dinners for strangers.',
  arts: 'Maker of slightly wonky things. I run calm, hands-on creative nights where nobody needs to be “good at art”.',
  outdoors: 'Weekend adventurer and chatty-pace runner. If it’s outside and involves snacks at the end, I’m in.',
  tech: 'Engineer by day, builder of useless-but-beautiful things by night. Hack nights with strangers are my love language.',
  nightlife:
    'Night owl with good taste in sound systems. I host the kind of evenings that start calm and end in great stories.',
};

const BADGES: Record<VibeKey, { label: string; icon: IconName }[]> = {
  music: [
    { label: 'Vinyl Archivist', icon: 'disc-outline' },
    { label: 'Rooftop Regular', icon: 'sunny-outline' },
  ],
  food: [
    { label: 'Supper Club Host', icon: 'restaurant-outline' },
    { label: 'Spice Wizard', icon: 'flame-outline' },
  ],
  arts: [
    { label: 'Studio Night Host', icon: 'color-palette-outline' },
    { label: 'Patient Teacher', icon: 'school-outline' },
  ],
  outdoors: [
    { label: 'Nobody Left Behind', icon: 'walk-outline' },
    { label: 'Early Riser', icon: 'alarm-outline' },
  ],
  tech: [
    { label: 'Demo Day MC', icon: 'mic-outline' },
    { label: 'Pair Programmer', icon: 'git-branch-outline' },
  ],
  nightlife: [
    { label: 'Night Owl', icon: 'moon-outline' },
    { label: 'Safe Space Keeper', icon: 'shield-checkmark-outline' },
  ],
};

const PAST: Record<VibeKey, string[]> = {
  music: ['Friday Night Synth Jam & Pizza', 'Sunday Vinyl Brunch'],
  food: ['Hand-Pulled Noodle Night', 'Midnight Pancake Club'],
  arts: ['Linocut & Lo-Fi Evening', 'Collage Club at the Canal'],
  outdoors: ['Golden Gate Sunrise Run (5k)', 'Lake Loop & Pretzels'],
  tech: ['Tiny Game Jam', 'Build-a-Bot Saturday'],
  nightlife: ['Disco Basement Takeover', 'Late Karaoke Showdown'],
};

const GEAR: Record<VibeKey, Gear> = {
  music: {
    title: 'The Living Room Soundsystem',
    items: [
      { label: 'Turntables', value: '2× Technics 1210 MK2', note: 'Ortofon Concorde' },
      { label: 'Rotary mixer', value: 'Omnitronic TRM-202', note: 'Warm analog summing' },
      { label: 'Acoustic space', value: '75 m², high ceilings', note: 'Max 12 listeners' },
    ],
  },
  food: {
    title: 'The Supper Club Kitchen',
    items: [
      { label: 'Stations', value: '4 prep stations', note: 'Gas + induction' },
      { label: 'Table', value: 'One 14-seat oak table', note: 'Mixed seating' },
      { label: 'Dietary', value: 'Veggie option always', note: 'Tell me allergies' },
    ],
  },
  arts: {
    title: 'The Studio Setup',
    items: [
      { label: 'Wheels', value: '3 electric wheels', note: 'Beginner friendly' },
      { label: 'Materials', value: 'Clay, glazes, tools', note: 'All included' },
      { label: 'Space', value: 'Ground-floor studio', note: 'Max 8 makers' },
    ],
  },
  outdoors: {
    title: 'The Route Kit',
    items: [
      { label: 'Pace', value: '6:30–7:00 min/km', note: 'Conversational' },
      { label: 'Distance', value: '5–7 km loops', note: 'Shortcut options' },
      { label: 'After', value: 'Bakery or bar stop', note: 'Always' },
    ],
  },
  tech: {
    title: 'The Hack Night Rig',
    items: [
      { label: 'Power', value: '24 outlets + Wi-Fi 6', note: 'Bring a laptop' },
      { label: 'Kits', value: 'Arduinos & LEDs', note: 'Free to use' },
      { label: 'Screen', value: 'Projector for demos', note: '2 min each' },
    ],
  },
  nightlife: {
    title: 'The After-Dark Setup',
    items: [
      { label: 'Sound', value: 'Funktion-One mini', note: 'Tuned for the room' },
      { label: 'Lights', value: 'Warm, low, no strobes', note: 'Eyes welcome' },
      { label: 'Care', value: 'Water & chill corner', note: 'Hosts on site' },
    ],
  },
};

const KUDO_AUTHORS = [
  { name: 'Adam Mertens', role: 'Weekend regular' },
  { name: 'Rosa Klein', role: 'Late Night Hackathon' },
  { name: 'Tariq Mansour', role: 'Morning Bouldering Crew' },
  { name: 'Nina Duarte', role: 'Sunday Vintage Seeker' },
  { name: 'Elena Rostova', role: 'First-time Davaier' },
  { name: 'Jonas Thiel', role: 'Superfan' },
];
const KUDO_TEXT = [
  (first: string) =>
    `${first} creates the best spontaneous gatherings. Amazing music, immaculate pizza, and somehow everyone feels totally welcome within 5 minutes.`,
  (first: string) =>
    `The ${'rooftop sound system'} was incredible, and ${first} has a real talent for making strangers talk. Can’t wait for the next one.`,
  (first: string) =>
    `Jumped onto a midnight invite and ended up staying until 2. ${first} brought amazing energy and everyone left with new friends.`,
  (first: string) =>
    `Zero friction. Everything started on time and the vibes were immaculate. 10/10 would drop in again.`,
];
const KUDO_TAGS = [
  ['Warmest Host', 'High Voltage'],
  ['Curator', 'Free Snacks'],
  ['Vibe Champion', 'Punctual'],
  ['Reliable Davaier', 'Welcoming'],
];
const AGO = ['2 days ago', '5 days ago', '1 week ago', '2 weeks ago'];

function kudosFor(name: string, seed: number): Kudo[] {
  const first = name.split(' ')[0];
  return KUDO_TEXT.map((t, i) => {
    const a = KUDO_AUTHORS[(seed + i) % KUDO_AUTHORS.length];
    return {
      id: `k${i}`,
      author: a.name,
      role: a.role,
      text: t(first),
      rating: i === 2 && seed % 2 ? 4 : 5,
      tags: KUDO_TAGS[(seed + i) % KUDO_TAGS.length],
      ago: AGO[i],
    };
  });
}

/** All host profiles that exist (one per distinct host name). */
export function hostSlugs() {
  return [...new Set(EVENTS.filter((e) => e.host !== 'You').map((e) => profileSlug(e.host)))];
}

export function hostProfile(slug: string): Profile | null {
  const events = EVENTS.filter((e) => e.host !== 'You' && profileSlug(e.host) === slug);
  if (!events.length) return null;
  const first = events[0];
  const seed = hash(slug);
  const vibe = first.vibe;
  const reviews = events.reduce((s, e) => s + e.reviews, 0);
  const rating = events.reduce((s, e) => s + e.rating * e.reviews, 0) / Math.max(1, reviews);
  const hosted = 8 + (seed % 40) + (reviews % 20);
  return {
    id: slug,
    isMe: false,
    name: first.host,
    handle: slug.replace(/-/g, ''),
    pronouns: ['she/her', 'he/him', 'they/them'][seed % 3],
    bio: BIO[vibe],
    city: first.city,
    hood: first.hood,
    memberSince: `${['Mar', 'Jun', 'Sep', 'Nov'][seed % 4]} ${2023 + (seed % 3)}`,
    superhost: first.superhost,
    title: getEventDetails(first).hostTitle,
    badges: [
      ...(first.superhost ? [{ label: 'Top Host', icon: 'trophy-outline' as IconName }] : []),
      ...BADGES[vibe],
      { label: 'Spontaneous Spark', icon: 'flash-outline' },
    ],
    stats: {
      hosted,
      joined: 20 + (seed % 70),
      followers: 120 + (seed % 1100),
      showUp: 92 + (seed % 8),
      rating: Math.round(rating * 100) / 100,
      reviews,
    },
    trust: { id: true, instagram: seed % 3 !== 0, reliability: 95 + (seed % 5), karma: 780 + (seed % 200) },
    freeTonight: events.some((e) => e.when === 'now' || e.when === 'tonight'),
    upcoming: [...events].sort((a, b) => a.startsIn - b.startsIn),
    past: PAST[vibe].map((title, i) => ({
      id: `${slug}-past-${i}`,
      title,
      image: `https://picsum.photos/seed/${slug}-past-${i}/400/300`,
      when: i === 0 ? 'Last Fri' : '2 weeks ago',
      joined: 6 + ((seed + i) % 9),
      rating: i === 0 ? 5 : 4.9,
      going: [0, 1, 2].map((j) => KUDO_AUTHORS[(seed + i + j) % KUDO_AUTHORS.length].name),
    })),
    kudos: kudosFor(first.host, seed),
    gear: GEAR[vibe],
  };
}

export function meProfile(
  me: Me,
  activity: { hosted: FeedEvent[]; joined: number; following: number; city: City },
): Profile {
  const mainVibe = me.vibes[0] ?? activity.hosted[0]?.vibe;
  return {
    id: 'me',
    isMe: true,
    name: me.name,
    handle: me.handle,
    pronouns: me.pronouns,
    bio: me.bio,
    city: activity.city,
    hood: me.hood,
    memberSince: me.memberSince,
    superhost: false,
    title: mainVibe ? getVibeTitle(mainVibe) : 'New to Davai',
    badges: [
      ...(activity.hosted.length ? [{ label: 'First Host', icon: 'rocket-outline' as IconName }] : []),
      ...(activity.joined ? [{ label: 'Drop-in Debut', icon: 'flash-outline' as IconName }] : []),
      ...me.vibes.map((v) => BADGES[v][0]),
    ],
    stats: {
      hosted: activity.hosted.length,
      joined: activity.joined,
      followers: 0,
      showUp: 100,
      rating: null,
      reviews: 0,
    },
    trust: {
      id: false,
      instagram: false,
      reliability: 100,
      karma: 100 + activity.hosted.length * 50 + activity.joined * 20,
    },
    freeTonight: me.freeTonight,
    upcoming: activity.hosted,
    past: [],
    kudos: [],
    gear: null,
  };
}

function getVibeTitle(v: VibeKey) {
  return {
    music: 'Music lover',
    food: 'Supper club enthusiast',
    arts: 'Creative maker',
    outdoors: 'Outdoor explorer',
    tech: 'Builder & tinkerer',
    nightlife: 'Night owl',
  }[v];
}
