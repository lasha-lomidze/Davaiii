import type { City, FeedEvent, VibeKey } from '@/components/discover/data';
import type { IconName } from '@/components/landing/ui';

/**
 * Detail-page content derived from a FeedEvent. Deterministic per event so the
 * page is stable across reloads; replace with backend data when it exists.
 */

export type Step = { time: string; title: string; text: string };
export type Rule = { icon: IconName; title: string; text: string };
export type Highlight = { icon: IconName; title: string; text: string };
export type Attendee = { name: string; tag: string; note: string };
export type Comment = { id: string; author: string; text: string; ago: string; isHost?: boolean; replies?: Comment[] };

export type EventDetails = {
  tagline: string;
  about: string[];
  highlights: Highlight[];
  goodToKnow: string;
  vibeMeter: { label: string; value: number }[];
  quickFacts: { icon: IconName; label: string }[];
  perks: string[];
  schedule: Step[];
  rules: Rule[];
  hostQuote: string;
  hostTitle: string;
  capacity: number;
  attendees: Attendee[];
  comments: Comment[];
  arrival: { icon: IconName; title: string; text: string }[];
  durationMin: number;
};

type VibeContent = {
  tagline: string;
  about: (e: FeedEvent) => string[];
  highlights: Highlight[];
  facts: { icon: IconName; label: string }[];
  meter: [number, number, number];
  steps: [string, string][];
  rules: Rule[];
  perks: string[];
  quote: string;
  hostTitle: string;
};

const VIBE: Record<VibeKey, VibeContent> = {
  music: {
    tagline: 'Listening Session',
    about: (e) => [
      `We’re opening up ${e.place} for a small crowd who actually listen. Records go on the deck, phones go in pockets, and the city keeps humming below.`,
      `Expect a slow build: warm, talky tracks while people arrive, deeper cuts once the light drops. Requests are welcome, so bring a record if you have one you love.`,
    ],
    highlights: [
      { icon: 'disc-outline', title: 'Crate-digging corner', text: 'Flip through the host’s crates and queue something.' },
      { icon: 'wine-outline', title: 'Drinks on arrival', text: 'First pour is on the house, the rest is honor-bar.' },
    ],
    facts: [
      { icon: 'leaf-outline', label: 'Chill vibes' },
      { icon: 'musical-notes-outline', label: 'Music forward' },
      { icon: 'beer-outline', label: 'BYOB friendly' },
    ],
    meter: [80, 35, 65],
    steps: [
      ['Doors & first spin', 'Grab a drink, find a spot, meet whoever’s next to you.'],
      ['Main set', 'The host plays the deep cuts. Quiet chatter only.'],
      ['Open decks', 'Bring a record? Now’s your moment.'],
      ['Last song', 'One for the road, then we leave the place tidy.'],
    ],
    rules: [
      { icon: 'volume-low-outline', title: 'Listen first', text: 'Keep it conversational during the main set.' },
      { icon: 'camera-outline', title: 'Ask before posting', text: 'Some guests prefer not to be online.' },
    ],
    perks: ['First drink included', 'Records & speakers provided', 'Rooftop access'],
    quote: 'Bring your ears and one record that changed your life.',
    hostTitle: 'Vinyl collector & neighborhood DJ',
  },
  food: {
    tagline: 'Supper Club',
    about: (e) => [
      `A loose, hands-on dinner at ${e.place}. Everyone cooks a little, eats a lot, and leaves knowing a few more names in the neighborhood.`,
      `No experience needed. The host preps the base, you help finish it, and we all sit down together when it’s ready.`,
    ],
    highlights: [
      { icon: 'restaurant-outline', title: 'Cook together', text: 'Short demo, then everyone gets a station.' },
      { icon: 'people-outline', title: 'One long table', text: 'Seats are mixed so you sit next to someone new.' },
    ],
    facts: [
      { icon: 'flame-outline', label: 'Hands-on' },
      { icon: 'chatbubbles-outline', label: 'Very social' },
      { icon: 'nutrition-outline', label: 'Veggie option' },
    ],
    meter: [55, 70, 80],
    steps: [
      ['Arrive & aprons on', 'Quick intros and a snack while the host explains the plan.'],
      ['Cook-along', 'Rotate stations: prep, sauce, plating.'],
      ['Sit down & eat', 'Family style. Seconds encouraged.'],
      ['Wash-up crew', 'Many hands, five minutes, done.'],
    ],
    rules: [
      { icon: 'alert-circle-outline', title: 'Tell us allergies', text: 'Message the host when you request a spot.' },
      { icon: 'hand-left-outline', title: 'Everyone pitches in', text: 'Cooking and cleaning are shared.' },
    ],
    perks: ['All ingredients included', 'Recipes sent after', 'Take-home leftovers'],
    quote: 'Come hungry. You’ll leave with a recipe and three new friends.',
    hostTitle: 'Home cook & supper club regular',
  },
  arts: {
    tagline: 'Creative Night',
    about: (e) => [
      `A low-pressure making session at ${e.place}. You don’t need to be “an artist”, you just need to be curious and okay with getting your hands messy.`,
      `The host walks everyone through the basics, then it’s open studio. Music on, tea brewing, and plenty of time to try again.`,
    ],
    highlights: [
      { icon: 'color-palette-outline', title: 'All materials included', text: 'Tools, aprons and supplies are ready for you.' },
      { icon: 'school-outline', title: 'Beginner friendly', text: 'Step-by-step intro before open studio time.' },
    ],
    facts: [
      { icon: 'brush-outline', label: 'Hands-on' },
      { icon: 'cafe-outline', label: 'Cozy pace' },
      { icon: 'sparkles-outline', label: 'No skills needed' },
    ],
    meter: [85, 40, 50],
    steps: [
      ['Welcome & warm-up', 'Tea, introductions and a quick demo.'],
      ['Guided make', 'Follow along with the host, one step at a time.'],
      ['Open studio', 'Experiment, remix, help each other.'],
      ['Show & tell', 'Optional: share what you made.'],
    ],
    rules: [
      { icon: 'heart-outline', title: 'Curiosity first', text: 'No judging anyone’s work, including your own.' },
      { icon: 'shirt-outline', title: 'Dress for mess', text: 'Aprons provided, but wear something easy.' },
    ],
    perks: ['Materials included', 'Take your piece home', 'Tea & snacks'],
    quote: 'Messy hands, calm mind. Nobody here is a pro.',
    hostTitle: 'Studio artist & workshop host',
  },
  outdoors: {
    tagline: 'Move Together',
    about: (e) => [
      `Meet at ${e.place} for an easy, social session. The pace is set so everyone can talk, and nobody gets left behind.`,
      `Afterwards we hang around for a drink and a stretch. Come solo; most people do.`,
    ],
    highlights: [
      { icon: 'walk-outline', title: 'Conversational pace', text: 'If you can talk, you’re at the right speed.' },
      { icon: 'beer-outline', title: 'Social finish', text: 'A drink or snack together after.' },
    ],
    facts: [
      { icon: 'fitness-outline', label: 'Light effort' },
      { icon: 'sunny-outline', label: 'Outdoors' },
      { icon: 'people-outline', label: 'Solo friendly' },
    ],
    meter: [45, 60, 85],
    steps: [
      ['Meet & warm-up', 'Find the host at the meeting point, quick stretch.'],
      ['Main session', 'Together at an easy pace, regroups along the way.'],
      ['Cool-down', 'Stretch and catch your breath.'],
      ['Hang out', 'Drinks and snacks nearby.'],
    ],
    rules: [
      { icon: 'time-outline', title: 'Be on time', text: 'We leave 5 minutes after the start.' },
      { icon: 'water-outline', title: 'Bring water', text: 'And shoes you’re comfortable in.' },
    ],
    perks: ['Route planned by host', 'Group photo', 'Post-session snack'],
    quote: 'Nobody gets left behind. Ever.',
    hostTitle: 'Weekend adventurer',
  },
  tech: {
    tagline: 'Build Night',
    about: (e) => [
      `A relaxed build session at ${e.place}. Pair up with strangers, pick a tiny idea, and see how far you get before the demo.`,
      `Every level is welcome; some of the best demos come from first-timers. Snacks and power strips are covered.`,
    ],
    highlights: [
      { icon: 'git-branch-outline', title: 'Pair up', text: 'We match people by interest, not skill level.' },
      { icon: 'trophy-outline', title: 'Demo time', text: 'Two-minute show & tell, applause guaranteed.' },
    ],
    facts: [
      { icon: 'code-slash-outline', label: 'All levels' },
      { icon: 'bulb-outline', label: 'Playful' },
      { icon: 'pizza-outline', label: 'Snacks provided' },
    ],
    meter: [60, 75, 60],
    steps: [
      ['Pitch round', 'Everyone shares one silly idea in a sentence.'],
      ['Build sprint', 'Pair up and make it real (ish).'],
      ['Demo time', 'Two minutes each, no slides.'],
      ['Wind down', 'Hang out, swap contacts, plan the next one.'],
    ],
    rules: [
      { icon: 'happy-outline', title: 'Be kind', text: 'Questions are always welcome.' },
      { icon: 'laptop-outline', title: 'Bring a laptop', text: 'Or join someone else’s team.' },
    ],
    perks: ['Snacks & drinks', 'Wi-Fi & power', 'Starter kits'],
    quote: 'Build something useless and beautiful with people you just met.',
    hostTitle: 'Engineer & meetup organizer',
  },
  nightlife: {
    tagline: 'After Dark',
    about: (e) => [
      `Something a little different at ${e.place}: low lights, good sound and a crowd that came to actually meet people.`,
      `It starts calm and builds as the night goes on. Come for an hour or stay until close; both are fine.`,
    ],
    highlights: [
      { icon: 'moon-outline', title: 'Slow build', text: 'Chill early, louder later.' },
      { icon: 'shield-checkmark-outline', title: 'Safe space', text: 'Hosts on site the whole night.' },
    ],
    facts: [
      { icon: 'moon-outline', label: 'Late night' },
      { icon: 'pulse-outline', label: 'Builds up' },
      { icon: 'shield-outline', label: 'Hosted' },
    ],
    meter: [50, 80, 70],
    steps: [
      ['Doors open', 'Find the entrance, say hi to the host.'],
      ['Warm-up', 'Easy music, easy conversation.'],
      ['Peak time', 'The good stuff.'],
      ['Close', 'Lights up, see you next time.'],
    ],
    rules: [
      { icon: 'shield-checkmark-outline', title: 'Respect space', text: 'Consent and kindness, always.' },
      { icon: 'camera-reverse-outline', title: 'No flash', text: 'Keep the lights low and the vibe intact.' },
    ],
    perks: ['Guest list entry', 'Cloakroom', 'Water station'],
    quote: 'Good sound, good people, no pressure to stay late.',
    hostTitle: 'Night owl & community host',
  },
};

const TRANSIT: Record<City, string> = {
  Berlin: 'U-Bahn',
  Hamburg: 'S-Bahn',
  Leipzig: 'Tram',
  Vienna: 'U-Bahn',
  Prague: 'Metro',
  Tbilisi: 'Metro',
};

const PEOPLE = [
  'Mira Sauer', 'Jonas Thiel', 'Ada Lindgren', 'Lou Bernard', 'Sena Kaya', 'Tom Richter',
  'Nora Peters', 'Eli Weiss', 'Kenji Mori', 'Paula Kraus', 'Ines Duarte', 'Omar Haddad',
];
const TAGS = ['First Davai', 'Regular', 'Brought a friend', 'New in town', 'Night owl', 'Superfan'];
const NOTES = ['Going', 'Going', 'Going', 'Maybe late', 'Going', 'Going'];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

/** Clock time (minutes since midnight) the event starts, from "8:00 PM"-style text or `startsIn`. */
function startMinutes(e: FeedEvent) {
  const m = e.time.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (m) {
    const h = (Number(m[1]) % 12) + (m[3].toUpperCase() === 'PM' ? 12 : 0);
    return h * 60 + Number(m[2]);
  }
  const now = new Date();
  return (now.getHours() * 60 + now.getMinutes() + e.startsIn + 1440) % 1440;
}

export function formatClock(mins: number) {
  const m = ((Math.round(mins) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const ampm = h >= 12 ? 'PM' : 'AM';
  return `${((h + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')} ${ampm}`;
}

export function getEventDetails(e: FeedEvent): EventDetails {
  const v = VIBE[e.vibe];
  const seed = hash(e.id);
  const duration = e.squad === 'party' ? 240 : e.squad === 'medium' ? 180 : 150;
  const start = startMinutes(e);
  const offsets = [0, 0.2, 0.6, 0.92].map((f) => Math.round((f * duration) / 15) * 15);

  // People shown on the card first, then others (rotated per event), no duplicate first names.
  const firstNames = new Set(e.going.map((g) => g.split(' ')[0]));
  const rotated = [...PEOPLE.slice(seed % PEOPLE.length), ...PEOPLE.slice(0, seed % PEOPLE.length)];
  const goingNames = [...e.going, ...rotated.filter((p) => !firstNames.has(p.split(' ')[0]))];
  const attendees = goingNames.slice(0, Math.min(12, e.goingCount)).map((name, i) => ({
    name,
    tag: TAGS[(seed + i) % TAGS.length],
    note: NOTES[(seed + i * 7) % NOTES.length],
  }));

  const first = (name: string) => name.split(' ')[0];
  const comments: Comment[] = [
    {
      id: 'c1',
      author: PEOPLE[seed % PEOPLE.length],
      text: `Is it okay to come solo? First time doing a Davai in ${e.city} 🙈`,
      ago: '42 min',
      replies: [
        {
          id: 'c1r',
          author: e.host,
          isHost: true,
          text: 'Absolutely, most people come alone. I’ll make sure you meet everyone!',
          ago: '38 min',
        },
      ],
    },
    {
      id: 'c2',
      author: PEOPLE[(seed + 3) % PEOPLE.length],
      text: e.free ? 'Free and this good? See you there.' : `Is the ${e.price ?? 'fee'} payable on arrival?`,
      ago: '1 h',
      replies: e.free
        ? []
        : [{ id: 'c2r', author: e.host, isHost: true, text: 'Yes, card or cash at the door. 💳', ago: '55 min' }],
    },
    {
      id: 'c3',
      author: PEOPLE[(seed + 7) % PEOPLE.length],
      text: `Went to ${first(e.host)}’s last one. Can confirm: absolutely worth it.`,
      ago: '3 h',
    },
  ];

  return {
    tagline: v.tagline,
    about: v.about(e),
    highlights: v.highlights,
    goodToKnow: e.instant
      ? 'Instant join: your spot is confirmed the moment you tap join.'
      : `${first(e.host)} approves requests personally, usually within 15 minutes.`,
    vibeMeter: [
      { label: 'Chill → Energetic', value: v.meter[1] },
      { label: 'Intimate → Crowd', value: e.squad === 'intimate' ? 20 : e.squad === 'medium' ? 55 : 90 },
      { label: 'Newcomer friendly', value: v.meter[2] },
    ],
    quickFacts: v.facts,
    perks: v.perks,
    schedule: v.steps.map(([title, text], i) => ({ time: formatClock(start + offsets[i]), title, text })),
    rules: v.rules,
    hostQuote: v.quote,
    hostTitle: v.hostTitle,
    capacity: e.goingCount + e.spotsLeft,
    attendees,
    comments,
    arrival: [
      { icon: 'train-outline', title: `Nearest ${TRANSIT[e.city]}`, text: `${e.hood} · ${4 + (seed % 6)} min walk` },
      { icon: 'bicycle-outline', title: 'Bike parking', text: 'Racks right by the entrance' },
      { icon: 'enter-outline', title: 'Entrance', text: `Look for the Davai sign at ${e.place}` },
    ],
    durationMin: duration,
  };
}
