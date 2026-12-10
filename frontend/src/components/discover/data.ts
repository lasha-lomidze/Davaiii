import type { IconName } from '@/components/landing/ui';

/** Feed time buckets. 'later' = planned for a specific day beyond this weekend. */
export type When = 'now' | 'tonight' | 'weekend' | 'later';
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
  { key: 'later', label: 'Upcoming', icon: 'calendar-outline' },
];

export type City = 'Berlin' | 'Hamburg' | 'Leipzig' | 'Vienna' | 'Prague' | 'Tbilisi';

export const CITIES: { name: City; country: string; outNow: number; hoods: string[] }[] = [
  {
    name: 'Berlin',
    country: 'DE',
    outNow: 1284,
    hoods: ['Kreuzberg', 'Neukölln', 'Mitte', 'Friedrichshain', 'Prenzlauer Berg', 'Wedding'],
  },
  { name: 'Hamburg', country: 'DE', outNow: 642, hoods: ['St. Pauli', 'Sternschanze', 'Altona', 'Ottensen'] },
  { name: 'Leipzig', country: 'DE', outNow: 318, hoods: ['Plagwitz', 'Connewitz', 'Südvorstadt', 'Lindenau'] },
  { name: 'Vienna', country: 'AT', outNow: 705, hoods: ['Neubau', 'Leopoldstadt', 'Mariahilf', 'Wieden'] },
  { name: 'Prague', country: 'CZ', outNow: 533, hoods: ['Žižkov', 'Vinohrady', 'Holešovice', 'Karlín'] },
  { name: 'Tbilisi', country: 'GE', outNow: 401, hoods: ['Sololaki', 'Vera', 'Vake', 'Chugureti'] },
];

export const DEFAULT_CITY: City = 'Berlin';
export const cityInfo = (city: City) => CITIES.find((c) => c.name === city) ?? CITIES[0];
export const isCity = (v: unknown): v is City => CITIES.some((c) => c.name === v);

export const SORTS = ['Starting Soonest', 'Fewest Spots Left', 'Top Rated Hosts'] as const;
export type Sort = (typeof SORTS)[number];

export type FeedEvent = {
  id: string;
  city: City;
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
  /** Ticket price shown when not free. */
  price?: string;
  /** Length in minutes when the host set one (hosted events). */
  durationMin?: number;
};

const BERLIN_EVENTS: FeedEvent[] = [
  {
    id: 'sunset-vinyl',
    city: 'Berlin',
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
    price: '€8',
  },
  {
    id: 'taco-lab',
    city: 'Berlin',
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
    price: '€12',
  },
  {
    id: 'boulder-beer',
    city: 'Berlin',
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
    price: '€9',
  },
  {
    id: 'chess-ambient',
    city: 'Berlin',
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
    city: 'Berlin',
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
    price: '€15',
  },
  {
    id: 'film-club',
    city: 'Berlin',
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
    city: 'Berlin',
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
    city: 'Berlin',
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
    city: 'Berlin',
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
    price: '€10',
  },
];


const OTHER_CITY_EVENTS: FeedEvent[] = [
  // Hamburg
  ev('hh-harbor-jam', 'Hamburg', 'Harbor Steps Acoustic Jam', 'Guitars, a cajón and the ferry horns as percussion. Sing-alongs on the Landungsbrücken steps.', 'music', 'now', -10, 'Live now · till 23:00', 'Landungsbrücken', 'St. Pauli', 'Finn Albers', true, 4.8, 33, 4, 'medium', true, true),
  ev('hh-fischbroetchen', 'Hamburg', 'Late Fischbrötchen Crawl', 'Three stands, three styles, one honest ranking. Ends with a Astra on the Elbe beach.', 'food', 'tonight', 90, 'Tonight, 9:00 PM', 'Schulterblatt', 'Sternschanze', 'Merle Jansen', false, 4.7, 19, 6, 'intimate', false, false, '€9'),
  ev('hh-elbe-run', 'Hamburg', 'Elbstrand Sunrise Run', 'Easy 7k along the river to Övelgönne, then coffee and Franzbrötchen on the sand.', 'outdoors', 'weekend', 2200, 'Sat, 7:30 AM', 'Övelgönne', 'Ottensen', 'Jannik Brandt', true, 4.9, 41, 10, 'medium', true, true),
  // Leipzig
  ev('le-warehouse-print', 'Leipzig', 'Warehouse Risograph Print Night', 'Design a two-color zine page and print it on a real riso. All supplies on the table.', 'arts', 'now', 15, 'Today, 8:15 PM', 'Spinnerei Halle 14', 'Plagwitz', 'Klara Vogt', true, 4.9, 27, 3, 'intimate', true, false, '€10'),
  ev('le-techno-picnic', 'Leipzig', 'Canal-side Techno Picnic', 'A battery speaker, a blanket and a slow-building set by the Karl-Heine-Kanal.', 'nightlife', 'tonight', 120, 'Tonight, 10:00 PM', 'Karl-Heine-Kanal', 'Lindenau', 'Ole Richter', false, 4.6, 14, 12, 'party', true, true),
  ev('le-board-games', 'Leipzig', 'Board Game Café Takeover', 'Twenty games, five tables, zero experience needed. Hosts teach every rule.', 'tech', 'weekend', 1500, 'Sat, 4:00 PM', 'Karli Spielecafé', 'Südvorstadt', 'Mia Krüger', true, 4.8, 22, 7, 'medium', false, false, '€5'),
  // Vienna
  ev('vi-heuriger', 'Vienna', 'Spontaneous Heuriger Evening', 'Young wine, Liptauer bread and a fiddle player in a hidden courtyard.', 'food', 'tonight', 60, 'Tonight, 8:30 PM', 'Hinterhof Zollergasse', 'Neubau', 'Lukas Gruber', true, 4.9, 48, 5, 'medium', false, false, '€12'),
  ev('vi-danube-swim', 'Vienna', 'Alte Donau Night Swim', 'Quick dip under the lanterns, then warm Glühmost by the boathouse.', 'outdoors', 'now', -15, 'Live now · till 22:30', 'Alte Donau Steg 3', 'Leopoldstadt', 'Anna Huber', false, 4.7, 16, 2, 'intimate', true, true),
  ev('vi-jazz-cellar', 'Vienna', 'Jazz Cellar Open Session', 'Bring an instrument or just your ears. House trio kicks off, then the floor is open.', 'music', 'weekend', 1800, 'Sat, 9:00 PM', 'Keller Mariahilfer Str.', 'Mariahilf', 'Jonas Bauer', true, 4.8, 36, 9, 'party', true, false, '€8'),
  // Prague
  ev('pr-zizkov-tower', 'Prague', 'Žižkov Rooftop Film Night', 'Czech new wave classic projected beside the TV tower. Blankets and Kofola provided.', 'arts', 'now', 30, 'Today, 8:30 PM', 'Rooftop Seifertova', 'Žižkov', 'Tereza Nováková', true, 4.9, 31, 3, 'medium', true, false, '€6'),
  ev('pr-beer-garden', 'Prague', 'Letná Beer Garden Strangers Table', 'One long table, the best skyline view in town, and a rule: sit next to someone new.', 'food', 'tonight', 45, 'Tonight, 8:45 PM', 'Letenské sady', 'Holešovice', 'Petr Dvořák', false, 4.7, 25, 8, 'party', true, true),
  ev('pr-hack', 'Prague', 'Karlín Hardware Hack Night', 'Arduinos, LEDs and a soldering station. Build a blinking thing, take it home.', 'tech', 'weekend', 1600, 'Sat, 6:00 PM', 'Fabrika Karlín', 'Karlín', 'Jakub Svoboda', true, 4.8, 18, 6, 'intimate', false, false, '€10'),
  // Tbilisi
  ev('tb-supra', 'Tbilisi', 'Mini Supra with a Real Tamada', 'Khachapuri, toasts, and polyphonic singing on a Sololaki balcony. Come hungry.', 'food', 'tonight', 80, 'Tonight, 9:00 PM', 'Balcony on Lermontovi St.', 'Sololaki', 'Nino Beridze', true, 5.0, 52, 4, 'medium', false, false, '₾25'),
  ev('tb-fabrika', 'Tbilisi', 'Fabrika Courtyard Vinyl Night', 'Georgian disco and Soviet jazz records spun in the old sewing factory courtyard.', 'music', 'now', -30, 'Live now · till 01:00', 'Fabrika', 'Chugureti', 'Giorgi Kapanadze', false, 4.8, 29, 11, 'party', true, true),
  ev('tb-mtatsminda', 'Tbilisi', 'Mtatsminda Sunset Hike', 'Climb from Vera to the ridge for golden hour over the old town, funicular down after.', 'outdoors', 'weekend', 1300, 'Sat, 6:30 PM', 'Vera Park gate', 'Vera', 'Ana Lomidze', true, 4.9, 37, 7, 'medium', true, true),
];

function ev(
  id: string,
  city: City,
  title: string,
  blurb: string,
  vibe: VibeKey,
  when: When,
  startsIn: number,
  time: string,
  place: string,
  hood: string,
  host: string,
  superhost: boolean,
  rating: number,
  reviews: number,
  spotsLeft: number,
  squad: Squad,
  instant: boolean,
  free: boolean,
  price?: string,
): FeedEvent {
  const crowd = ['Ada L', 'Jonas T', 'Mira S', 'Lou B', 'Sena K', 'Tom R'];
  const start = id.length % 3;
  return {
    id,
    city,
    title,
    blurb,
    image: `https://picsum.photos/seed/davai-${id}/900/600`,
    vibe,
    when,
    startsIn,
    time,
    place,
    hood,
    host,
    superhost,
    rating,
    reviews,
    going: crowd.slice(start, start + 3),
    goingCount: 4 + (reviews % 17),
    spotsLeft,
    squad,
    instant,
    free,
    price,
  };
}

export const EVENTS: FeedEvent[] = [...BERLIN_EVENTS, ...OTHER_CITY_EVENTS];
export const cityEvents = (city: City) => EVENTS.filter((e) => e.city === city);

/**
 * Add a user-hosted event so it shows up in Discover, search, maps and its detail page.
 * In-memory until there is a backend: it lasts for this session only.
 */
export function publishEvent(e: FeedEvent) {
  EVENTS.unshift(e);
}

export const vibeLabel = (key: VibeKey) => VIBES.find((v) => v.key === key)?.label ?? key;

const plural = (n: number) => `${n} event${n === 1 ? '' : 's'}`;

/** Dropdown options for a city's neighborhood picker (null = whole city). */
export function neighborhoodOptions(city: City): { value: string | null; label: string; hint: string }[] {
  const events = cityEvents(city);
  return [
    { value: null, label: `All of ${city}`, hint: plural(events.length) },
    ...cityInfo(city).hoods.map((h) => ({
      value: h,
      label: h,
      hint: plural(events.filter((e) => e.hood === h).length),
    })),
  ];
}

/** Map the hero's time chips to Discover's `when` tabs. */
export const WHEN_PARAM: Record<string, When> = {
  Tonight: 'tonight',
  'Next 2 hours': 'now',
  'This weekend': 'weekend',
};
