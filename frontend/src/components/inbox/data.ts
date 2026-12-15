import type { IconName } from '@/components/landing/ui';
import { createPersistedStore } from '@/hooks/create-store';

/** Someone asking to join one of your hosted Davais. */
export type JoinRequest = {
  id: string;
  name: string;
  /** The Davai they want to join. */
  event: string;
  spotsOpen: number;
  rating: number;
  attended: number;
  mutual?: number;
  frequentHost?: boolean;
  ago: string;
  message: string;
  tags: { label: string; icon: IconName; tone: 'lime' | 'violet' | 'plain' }[];
};

export const REQUESTS: JoinRequest[] = [
  {
    id: 'req-julian',
    name: 'Julian Rivera',
    event: 'Sunset Spikeball & Chill Brews',
    spotsOpen: 3,
    rating: 4.9,
    attended: 12,
    mutual: 3,
    ago: '12m ago',
    message:
      'Hey! Played D3 volleyball in college so I’m down for competitive or casual 2v2. Bringing cold brew cans!',
    tags: [
      { label: 'Verified Profile', icon: 'shield-checkmark', tone: 'lime' },
      { label: 'Spikeball intermediate', icon: 'trophy', tone: 'plain' },
      { label: 'Bringing gear/drinks', icon: 'beer', tone: 'plain' },
    ],
  },
  {
    id: 'req-aisha',
    name: 'Aisha Patel',
    event: 'Sunday Specialty Pour-Over Cupping',
    spotsOpen: 2,
    rating: 5.0,
    attended: 28,
    frequentHost: true,
    ago: '45m ago',
    message: 'Huge Geisha coffee fan, got a bag from Onyx to share! Also happy to bring my Comandante grinder if needed.',
    tags: [
      { label: 'Super Attender', icon: 'star', tone: 'lime' },
      { label: 'Coffee Geek', icon: 'cafe', tone: 'plain' },
    ],
  },
  {
    id: 'req-marco',
    name: 'Marco Lehmann',
    event: 'Sunset Spikeball & Chill Brews',
    spotsOpen: 3,
    rating: 4.7,
    attended: 6,
    mutual: 1,
    ago: '1h ago',
    message: 'Never played Spikeball but I learn fast and I’ll bring a speaker with a good playlist.',
    tags: [
      { label: 'Verified Profile', icon: 'shield-checkmark', tone: 'lime' },
      { label: 'First-timer', icon: 'sparkles', tone: 'violet' },
    ],
  },
  {
    id: 'req-sophie',
    name: 'Sophie Kim',
    event: 'Sunday Specialty Pour-Over Cupping',
    spotsOpen: 2,
    rating: 4.8,
    attended: 15,
    mutual: 2,
    ago: '2h ago',
    message: 'I’m a barista on weekdays and would love to taste through some naturals with people who care. Can bring a V60.',
    tags: [
      { label: 'Super Attender', icon: 'star', tone: 'lime' },
      { label: 'Barista', icon: 'cafe', tone: 'plain' },
    ],
  },
];

/** Chats that exist before any request is accepted. */
export const SEED_CHATS: { id: string; name: string; event: string; last: string; ago: string; unread: number }[] = [
  {
    id: 'chat-rooftop',
    name: 'Rooftop Vinyl Crew',
    event: 'Golden Hour Sunset Session',
    last: 'Mila: Doors open at 7:45, come straight up 🎶',
    ago: '5m',
    unread: 2,
  },
  {
    id: 'chat-lena',
    name: 'Lena Fischer',
    event: 'Sunday Morning Canal Run',
    last: 'See you at Urbanhafen! Easy pace, promise.',
    ago: '3h',
    unread: 0,
  },
];

/* ---------- what you decided, and what you wrote ---------- */

export type Decision = 'accepted' | 'passed';
type InboxState = {
  decisions: Partial<Record<string, Decision>>;
  /** Messages you sent to a requester, newest last. */
  messages: Partial<Record<string, string[]>>;
};

const EMPTY: InboxState = { decisions: {}, messages: {} };

const store = createPersistedStore<InboxState>('davai.inbox', EMPTY, (raw) => {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<InboxState>;
  const decisions: InboxState['decisions'] = {};
  for (const [k, v] of Object.entries(r.decisions ?? {})) if (v === 'accepted' || v === 'passed') decisions[k] = v;
  const messages: InboxState['messages'] = {};
  for (const [k, v] of Object.entries(r.messages ?? {}))
    if (Array.isArray(v)) messages[k] = v.filter((m): m is string => typeof m === 'string');
  return { decisions, messages };
});

export const useInbox = store.use;

export function decide(id: string, d: Decision | null) {
  store.set((cur) => {
    const decisions = { ...cur.decisions };
    if (d) decisions[id] = d;
    else delete decisions[id];
    return { ...cur, decisions };
  });
}

export function sendMessage(id: string, text: string) {
  store.set((cur) => ({ ...cur, messages: { ...cur.messages, [id]: [...(cur.messages[id] ?? []), text] } }));
}
