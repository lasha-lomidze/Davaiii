import { REQUESTS, useInbox } from '@/components/inbox/data';
import { createPersistedStore } from '@/hooks/create-store';

/** "You" is the signed-in user; everyone else is a display name. */
export const ME = 'You';

export type Msg =
  | { kind: 'date'; text: string }
  | { kind: 'system'; text: string }
  | { kind: 'text'; from: string; text: string; time: string; /** Written by the user, so never translated. */ typed?: boolean }
  | { kind: 'image'; from: string; image: string; caption?: string; place?: string; time: string }
  /** A Davai from Discover shared into the chat (id from discover/data EVENTS). */
  | { kind: 'event'; from: string; eventId: string };

export type Room = {
  id: string;
  title: string;
  /** Used in "Message {short}". */
  short: string;
  host: string;
  /** Members before anyone is accepted from the inbox. */
  members: string[];
  when: string;
  countdown: string;
  place: string;
  placeHint: string;
  /** Inbox requests for this Davai land here once accepted. */
  requestEvent?: string;
  /** The Discover event this chat belongs to, when there is one. */
  eventId?: string;
  /** Only listed in Active Chats once someone is accepted. */
  needsMember?: boolean;
  unread: number;
  messages: Msg[];
};

const img = (seed: string) => `https://picsum.photos/seed/${seed}/800/560`;

export const ROOMS: Room[] = [
  {
    id: 'room-spikeball',
    title: 'Sunset Spikeball & Chill Brews',
    short: 'Spikeball Crew',
    host: ME,
    members: [ME, 'Marcus Lee', 'Priya Nair', 'Leo Brandt'],
    when: 'Sat 5:30 PM',
    countdown: 'IN 1 DAY',
    place: 'Görlitzer Park',
    placeHint: 'Lawn next to the big tree by the fountain',
    requestEvent: 'Sunset Spikeball & Chill Brews',
    unread: 3,
    messages: [
      { kind: 'date', text: 'Today' },
      { kind: 'system', text: '🎉 Marcus & Priya joined! 3 spots filled' },
      {
        kind: 'text',
        from: ME,
        text: 'Hey crew! Forecast looks 22° and sunny. I’ll be by the big tree near the fountain with the yellow Spikeball net. 😎',
        time: '10:14 AM',
      },
      { kind: 'text', from: 'Marcus Lee', text: 'Awesome, bringing cold drinks and a JBL speaker! 🍹🔊', time: '10:18 AM' },
      { kind: 'text', from: 'Priya Nair', text: 'Perfect. I’m bringing fruit skewers and snacks! Can someone bring extra balls? 🍓', time: '10:23 AM' },
      { kind: 'event', from: 'Priya Nair', eventId: 'canal-run' },
      {
        kind: 'image',
        from: 'Marcus Lee',
        image: img('davai-park-lawn'),
        place: 'By the fountain tree',
        caption: 'Spot claimed right here! Bring sunnies 🕶️',
        time: '10:25 AM',
      },
    ],
  },
  {
    id: 'room-cupping',
    title: 'Sunday Specialty Pour-Over Cupping',
    short: 'Cupping Club',
    host: ME,
    members: [ME],
    when: 'Sun 10:00 AM',
    countdown: 'IN 2 DAYS',
    place: 'Bonanza Coffee Roasters',
    placeHint: 'Back table by the roaster',
    requestEvent: 'Sunday Specialty Pour-Over Cupping',
    needsMember: true,
    unread: 0,
    messages: [
      { kind: 'date', text: 'Today' },
      { kind: 'text', from: ME, text: 'Welcome! We’ll taste 5 coffees blind, then talk. Bring a notebook ☕', time: '9:02 AM' },
    ],
  },
  {
    id: 'room-rooftop',
    title: 'Golden Hour Sunset Session',
    short: 'Rooftop Vinyl Crew',
    host: 'Mila Becker',
    eventId: 'sunset-vinyl',
    members: ['Mila Becker', ME, 'Ada L', 'Jonas T', 'Mira S'],
    when: 'Today 8:00 PM',
    countdown: 'TONIGHT',
    place: 'Holzmarkt 25',
    placeHint: 'Rooftop, take the stairs past the bar',
    unread: 2,
    messages: [
      { kind: 'date', text: 'Today' },
      { kind: 'text', from: 'Mila Becker', text: 'Records are packed — 70s City Pop all night 🎶', time: '6:40 PM' },
      { kind: 'text', from: ME, text: 'Can’t wait! Bringing Spritz supplies 🍊', time: '6:52 PM' },
      { kind: 'text', from: 'Mila Becker', text: 'Doors open at 7:45, come straight up 🎶', time: '7:10 PM' },
    ],
  },
  {
    id: 'room-lena',
    title: 'Sunday Morning Canal Run',
    short: 'Lena',
    host: 'Lena Fischer',
    eventId: 'canal-run',
    members: ['Lena Fischer', ME],
    when: 'Sun 9:30 AM',
    countdown: 'IN 2 DAYS',
    place: 'Urbanhafen',
    placeHint: 'Meet at the bridge steps',
    unread: 0,
    messages: [
      { kind: 'date', text: 'Yesterday' },
      { kind: 'text', from: ME, text: 'Is the pace really chatty? I haven’t run in a while 😅', time: '8:12 PM' },
      { kind: 'text', from: 'Lena Fischer', text: 'See you at Urbanhafen! Easy pace, promise.', time: '8:30 PM' },
    ],
  },
];

export const findRoom = (id: string) => ROOMS.find((r) => r.id === id);

/* ---------- what you sent ---------- */

type Sent = { text: string; time: string };
const sentStore = createPersistedStore<Record<string, Sent[]>>('davai.rooms', {}, (raw) => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const out: Record<string, Sent[]> = {};
  for (const [k, v] of Object.entries(raw))
    if (Array.isArray(v)) out[k] = v.filter((m): m is Sent => typeof m?.text === 'string' && typeof m?.time === 'string');
  return out;
});

// Named like a hook so the React Compiler treats it as one (a bare `.use()` call can get memoized away).
const useSent = sentStore.use;

export function postToRoom(roomId: string, text: string) {
  const time = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  sentStore.set((cur) => ({ ...cur, [roomId]: [...(cur[roomId] ?? []), { text, time }] }));
}

/* ---------- read state (opening a chat clears its unread count) ---------- */

const readStore = createPersistedStore<string[]>('davai.read', [], (raw) =>
  Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : null,
);
const useReadIds = readStore.use;

export function markRead(roomId: string) {
  if (!readStore.get().includes(roomId)) readStore.set((cur) => [...cur, roomId]);
}

export function markAllRead() {
  readStore.set(ROOMS.map((r) => r.id));
}

/** The group chat a join request lands in once accepted. */
export function roomForRequest(requestId: string) {
  const req = REQUESTS.find((q) => q.id === requestId);
  return ROOMS.find((r) => req && r.requestEvent === req.event)?.id;
}

/** Badge for the Inbox tab: pending join requests + chats with unread messages. */
export function useInboxBadge() {
  const { decisions } = useInbox();
  const rooms = useRooms();
  return REQUESTS.filter((r) => !decisions[r.id]).length + rooms.filter((r) => r.unread > 0).length;
}

/** A room with inbox acceptances, your sent messages and read state folded in. */
export type LiveRoom = Room & { allMembers: string[]; feed: Msg[] };

export function useRooms(): LiveRoom[] {
  const { decisions } = useInbox();
  const sent = useSent();
  const readIds = useReadIds();
  return ROOMS.map((room) => {
    const joined = REQUESTS.filter((q) => q.event === room.requestEvent && decisions[q.id] === 'accepted').map((q) => q.name);
    const fresh = joined.filter((n) => !room.members.includes(n));
    const feed: Msg[] = [...room.messages];
    if (fresh.length) {
      const names = fresh.map((n) => n.split(' ')[0]);
      const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}` : names[0];
      feed.push({ kind: 'system', text: `🎉 ${list} joined from your inbox!` });
    }
    for (const m of sent[room.id] ?? []) feed.push({ kind: 'text', from: ME, text: m.text, time: m.time, typed: true });
    return { ...room, unread: readIds.includes(room.id) ? 0 : room.unread, allMembers: [...room.members, ...fresh], feed };
  }).filter((r) => !r.needsMember || r.allMembers.length > 1);
}

/** One-line preview for the chat list. */
export function preview(room: LiveRoom) {
  for (let i = room.feed.length - 1; i >= 0; i--) {
    const m = room.feed[i];
    const who = 'from' in m ? (m.from === ME ? 'You' : m.from.split(' ')[0]) : '';
    if (m.kind === 'text') return `${who}: ${m.text}`;
    if (m.kind === 'image') return `${who} shared a photo`;
    if (m.kind === 'event') return `${who} shared a Davai`;
    if (m.kind === 'system') return m.text;
  }
  return '';
}

export function lastTime(room: LiveRoom) {
  for (let i = room.feed.length - 1; i >= 0; i--) {
    const m = room.feed[i];
    if ('time' in m) return m.time;
  }
  return '';
}
