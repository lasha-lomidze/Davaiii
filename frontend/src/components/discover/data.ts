import type { IconName } from '@/components/landing/ui';

export type When = 'now' | 'tonight' | 'weekend';
export type Squad = 'intimate' | 'medium' | 'party';
export type VibeKey = 'music' | 'food' | 'arts' | 'outdoors' | 'tech' | 'nightlife';

export const VIBES: { key: VibeKey; label: string; icon: IconName }[] = [
  { key: 'music', label: 'Music & Vinyl', icon: 'musical-notes' },
  { key: 'food', label: 'Food & Drinks', icon: 'restaurant' },
  { key: 'arts', label: 'Arts & Creative', icon: 'color-palette' },
  { key: 'outdoors', label: 'Outdoors & Sport', icon: 'bicycle' },
  { key: 'tech', label: 'Tech & Hacks', icon: 'code-slash' },
  { key: 'nightlife', label: 'Nightlife & Dance', icon: 'sparkles' },
];

export const SQUADS: { key: Squad; range: string; label: string }[] = [
  { key: 'intimate', range: '4–8', label: 'Intimate' },
  { key: 'medium', range: '12–20', label: 'Medium' },
  { key: 'party', range: '30+', label: 'Party' },
];

export const WHEN_TABS: { key: When | 'all'; label: string; icon?: IconName }[] = [
  { key: 'all', label: 'All' },
  { key: 'now', label: 'Happening Now', icon: 'flash' },
  { key: 'tonight', label: 'Tonight' },
  { key: 'weekend', label: 'This Weekend' },
];

export const HOODS = ['Kreuzberg', 'Neukölln', 'Mitte', 'Friedrichshain', 'Prenzlauer Berg', 'Wedding'];

export const SORTS = ['Starting Soonest', 'Fewest Spots Left', 'Top Rated Hosts'] as const;
export type Sort = (typeof SORTS)[number];

export type FeedEvent = {
  id: string;
  title: string;
  blurb: string;
  image: string;
  vibe: VibeKey;
  when: When;
  /** Minutes from now until it starts (negative = already running). */
  startsIn: number;
  time: string;
  place: string;
  hood: string;
  host: string;
  superhost: boolean;
  rating: number;
  reviews: number;
  going: string[];
  goingCount: number;
  spotsLeft: number;
  squad: Squad;
  instant: boolean;
  free: boolean;
};

export const EVENTS: FeedEvent[] = [
  {
    id: 'sunset-vinyl',
    title: 'Golden Hour Sunset Session: Vinyl & Spritz',
    blurb: 'Spinning rare 70s Japanese City Pop and bossa nova on a rooftop with the best view over the Spree.',
    image: 'https://picsum.photos/seed/davai-vinyl/900/600',
    vibe: 'music',
    when: 'now',
    startsIn: 25,
    time: 'Today, 8:00 PM',
    place: 'Holzmarkt 25',
    hood: 'Friedrichshain',
    host: 'Mila Becker',
    superhost: true,
    rating: 4.9,
    reviews: 38,
    going: ['Ada L', 'Jonas T', 'Mira S'],
    goingCount: 8,
    spotsLeft: 3,
    squad: 'medium',
    instant: true,
    free: false,
  },
  {
    id: 'taco-lab',
    title: 'Secret Backyard Taco Lab & Mezcal Sip',
    blurb: 'Pressing fresh blue-corn tortillas from scratch. We make the salsas, you bring the stories.',
    image: 'https://picsum.photos/seed/davai-tacos/900/600',
    vibe: 'food',
    when: 'now',
    startsIn: -20,
    time: 'Live now · till 23:00',
    place: 'Backyard on Reuterstr.',
    hood: 'Neukölln',
    host: 'Ramon Ortiz',
    superhost: false,
    rating: 4.8,
    reviews: 21,
    going: ['Lou B', 'Sena K', 'Tom R'],
    goingCount: 11,
    spotsLeft: 2,
    squad: 'medium',
    instant: true,
    free: false,
  },
  {
    id: 'boulder-beer',
    title: 'Bouldering & Craft Beer Social',
    blurb: 'Climbing grades welcome for the project routes, then a round together at the taproom next door.',
    image: 'https://picsum.photos/seed/davai-boulder/900/600',
    vibe: 'outdoors',
    when: 'tonight',
    startsIn: 75,
    time: 'Today, 8:45 PM',
    place: 'Boulderhalle Ostwerk',
    hood: 'Wedding',
    host: 'Sara Lindqvist',
    superhost: true,
    rating: 4.9,
    reviews: 54,
    going: ['Eli W', 'Nora P'],
    goingCount: 6,
    spotsLeft: 5,
    squad: 'intimate',
    instant: false,
    free: false,
  },
  {
    id: 'chess-ambient',
    title: 'Underground Chess & Ambient Electronica',
    blurb: 'Blitz rounds, modular synth drones, and good tea. Bring a board if you have one — beginners welcome.',
    image: 'https://picsum.photos/seed/davai-chess/900/600',
    vibe: 'nightlife',
    when: 'tonight',
    startsIn: 140,
    time: 'Tonight, 10:00 PM',
    place: 'Keller on Oranienstr.',
    hood: 'Kreuzberg',
    host: 'Ilya Volkov',
    superhost: false,
    rating: 4.7,
    reviews: 17,
    going: ['Kenji M', 'Paula K', 'Ada L'],
    goingCount: 14,
    spotsLeft: 9,
    squad: 'medium',
    instant: true,
    free: true,
  },
  {
    id: 'ceramics',
    title: 'Late Night Ceramic Wheel Throwing',
    blurb: 'Unwind with your hands in clay after dark. Candlelit pottery studio, two tempo trip-hop, and tea.',
    image: 'https://picsum.photos/seed/davai-ceramic/900/600',
    vibe: 'arts',
    when: 'tonight',
    startsIn: 110,
    time: 'Tonight, 9:30 PM',
    place: 'Studio Ton',
    hood: 'Prenzlauer Berg',
    host: 'Hana Ueno',
    superhost: true,
    rating: 5.0,
    reviews: 42,
    going: ['Mira S', 'Lou B'],
    goingCount: 5,
    spotsLeft: 3,
    squad: 'intimate',
    instant: false,
    free: false,
  },
  {
    id: 'film-club',
    title: 'Indie Film Club: Chungking Express Rewatch',
    blurb: 'Projector screening on the warehouse wall, then discussion over canned pineapple and Wong Kar-wai trivia.',
    image: 'https://picsum.photos/seed/davai-film/900/600',
    vibe: 'arts',
    when: 'now',
    startsIn: -5,
    time: 'Live now · started 19:55',
    place: 'Lagerhaus 4',
    hood: 'Kreuzberg',
    host: 'Toby Haddad',
    superhost: false,
    rating: 4.8,
    reviews: 29,
    going: ['Jonas T', 'Eli W', 'Sena K'],
    goingCount: 19,
    spotsLeft: 1,
    squad: 'party',
    instant: true,
    free: true,
  },
  {
    id: 'hack-night',
    title: 'Hack Night: Build a Weird Little Web Toy',
    blurb: 'Two hours, one prompt, zero pressure. Pair up with strangers and demo whatever you make at midnight.',
    image: 'https://picsum.photos/seed/davai-hack/900/600',
    vibe: 'tech',
    when: 'tonight',
    startsIn: 95,
    time: 'Tonight, 9:15 PM',
    place: 'Factory Görlitzer Park',
    hood: 'Kreuzberg',
    host: 'Dev Patel',
    superhost: true,
    rating: 4.9,
    reviews: 63,
    going: ['Tom R', 'Nora P', 'Kenji M'],
    goingCount: 24,
    spotsLeft: 7,
    squad: 'party',
    instant: true,
    free: true,
  },
  {
    id: 'canal-run',
    title: 'Sunday Morning Canal Run & Pastry Stop',
    blurb: 'Easy 6k along the Landwehrkanal at a chatty pace, finishing at the best Franzbrötchen in town.',
    image: 'https://picsum.photos/seed/davai-run/900/600',
    vibe: 'outdoors',
    when: 'weekend',
    startsIn: 2400,
    time: 'Sun, 9:30 AM',
    place: 'Urbanhafen',
    hood: 'Kreuzberg',
    host: 'Lena Fischer',
    superhost: false,
    rating: 4.7,
    reviews: 12,
    going: ['Paula K', 'Ada L'],
    goingCount: 7,
    spotsLeft: 8,
    squad: 'medium',
    instant: true,
    free: true,
  },
  {
    id: 'disco-dumplings',
    title: 'Disco Dumplings: Fold, Steam, Dance',
    blurb: 'A kitchen party with a mirror ball. Learn three folds, eat everything, stay for the Italo set.',
    image: 'https://picsum.photos/seed/davai-dumpling/900/600',
    vibe: 'food',
    when: 'weekend',
    startsIn: 1700,
    time: 'Sat, 7:00 PM',
    place: 'Küche 22',
    hood: 'Mitte',
    host: 'Wen Zhao',
    superhost: true,
    rating: 4.9,
    reviews: 47,
    going: ['Lou B', 'Mira S', 'Jonas T'],
    goingCount: 16,
    spotsLeft: 4,
    squad: 'medium',
    instant: false,
    free: false,
  },
];

export const vibeLabel = (key: VibeKey) => VIBES.find((v) => v.key === key)?.label ?? key;

const plural = (n: number) => `${n} event${n === 1 ? '' : 's'}`;

/** Dropdown options for the neighborhood pickers (null = whole city). */
export const NEIGHBORHOOD_OPTIONS: { value: string | null; label: string; hint: string }[] = [
  { value: null, label: 'All Neighborhoods', hint: plural(EVENTS.length) },
  ...HOODS.map((h) => ({ value: h, label: h, hint: plural(EVENTS.filter((e) => e.hood === h).length) })),
];

/** Map the hero's time chips to Discover's `when` tabs. */
export const WHEN_PARAM: Record<string, When> = {
  Tonight: 'tonight',
  'Next 2 hours': 'now',
  'This weekend': 'weekend',
};
