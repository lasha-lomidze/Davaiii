import type { Challenge, LatLng, Run, Runner, Team } from '@/components/challenges/types';

/*
 * Sample data for the Challenges UI. Nothing here talks to a server: the runners, the GPS
 * routes (hand-placed loops through real Berlin parks) and the run history are all fake.
 * Replace with API data when the backend exists; screens only see the types in ./types.ts.
 */

export const ME_ID = 'me';

export const RUNNERS: Runner[] = [
  { id: ME_ID, name: 'You', handle: 'you', basePace: 330 },
  { id: 'r-lena', name: 'Lena Brandt', handle: 'lenaruns', basePace: 290 },
  { id: 'r-giorgi', name: 'Giorgi Beridze', handle: 'giorgi.b', basePace: 305 },
  { id: 'r-amara', name: 'Amara Okafor', handle: 'amara_o', basePace: 315 },
  { id: 'r-jonas', name: 'Jonas Weber', handle: 'jweber', basePace: 345 },
  { id: 'r-nino', name: 'Nino Kapanadze', handle: 'ninok', basePace: 300 },
  { id: 'r-mateo', name: 'Mateo Rossi', handle: 'mateo.r', basePace: 360 },
  { id: 'r-sofia', name: 'Sofia Lindqvist', handle: 'sofial', basePace: 280 },
  { id: 'r-kai', name: 'Kai Tanaka', handle: 'kaitanaka', basePace: 325 },
  { id: 'r-yasmin', name: 'Yasmin Haddad', handle: 'yasmin.h', basePace: 340 },
  { id: 'r-luka', name: 'Luka Novak', handle: 'lukan', basePace: 310 },
  { id: 'r-ella', name: 'Ella Fischer', handle: 'ellaf', basePace: 355 },
  { id: 'r-david', name: 'David Mensah', handle: 'dmensah', basePace: 295 },
  { id: 'r-mira', name: 'Mira Schulz', handle: 'miras', basePace: 335 },
];

const byId = new Map(RUNNERS.map((r) => [r.id, r]));
export const runnerById = (id: string): Runner => byId.get(id) ?? { id, name: 'Runner', handle: id, basePace: 330 };

/** Swatches offered by the team colour picker. The first two are the defaults. */
export const TEAM_COLORS = ['#E5322D', '#2F6BFF', '#18A957', '#F59E0B', '#8B5CF6', '#EC4899', '#0EA5E9', '#111827'];

export const DEFAULT_TEAMS: Team[] = [
  { id: 'red', name: 'Red Team', color: TEAM_COLORS[0] },
  { id: 'blue', name: 'Blue Team', color: TEAM_COLORS[1] },
];

/** Colour for a runner's lines in a quick (no teams) challenge. */
export const SOLO_COLOR = '#7B4DFF';

/* ---------- Sample GPS routes ---------- */

/** Rough waypoints of real loops in Berlin; smoothed into a GPS-like track below. */
const LOOPS: Record<string, LatLng[]> = {
  tiergarten: [
    { lat: 52.5145, lng: 13.3501 },
    { lat: 52.5166, lng: 13.3612 },
    { lat: 52.5158, lng: 13.3742 },
    { lat: 52.5107, lng: 13.3731 },
    { lat: 52.5096, lng: 13.3582 },
    { lat: 52.5112, lng: 13.3441 },
  ],
  tempelhof: [
    { lat: 52.4772, lng: 13.3925 },
    { lat: 52.4792, lng: 13.4062 },
    { lat: 52.4747, lng: 13.4163 },
    { lat: 52.4681, lng: 13.4142 },
    { lat: 52.4664, lng: 13.4008 },
    { lat: 52.4711, lng: 13.3908 },
  ],
  treptow: [
    { lat: 52.4932, lng: 13.4628 },
    { lat: 52.4891, lng: 13.4721 },
    { lat: 52.4851, lng: 13.4793 },
    { lat: 52.4883, lng: 13.4845 },
    { lat: 52.4937, lng: 13.4723 },
  ],
  friedrichshain: [
    { lat: 52.5291, lng: 13.4281 },
    { lat: 52.5302, lng: 13.4372 },
    { lat: 52.5261, lng: 13.4421 },
    { lat: 52.5239, lng: 13.4331 },
    { lat: 52.5262, lng: 13.4249 },
  ],
  mauerpark: [
    { lat: 52.5442, lng: 13.4021 },
    { lat: 52.5411, lng: 13.4112 },
    { lat: 52.5362, lng: 13.4168 },
    { lat: 52.5331, lng: 13.4082 },
    { lat: 52.5391, lng: 13.3991 },
  ],
  hasenheide: [
    { lat: 52.4842, lng: 13.4121 },
    { lat: 52.4853, lng: 13.4223 },
    { lat: 52.4806, lng: 13.4256 },
    { lat: 52.4789, lng: 13.4151 },
  ],
};

/** Point-to-point runs along the water. */
const PATHS: Record<string, LatLng[]> = {
  spree: [
    { lat: 52.5131, lng: 13.4179 },
    { lat: 52.5101, lng: 13.4262 },
    { lat: 52.5071, lng: 13.4331 },
    { lat: 52.5021, lng: 13.4449 },
    { lat: 52.4976, lng: 13.4531 },
    { lat: 52.4928, lng: 13.4627 },
  ],
  kanal: [
    { lat: 52.5006, lng: 13.3701 },
    { lat: 52.4992, lng: 13.3898 },
    { lat: 52.4962, lng: 13.4101 },
    { lat: 52.4931, lng: 13.4249 },
    { lat: 52.4962, lng: 13.4331 },
  ],
};

const ROUTE_KEYS = [...Object.keys(LOOPS), ...Object.keys(PATHS)];

/** Catmull-Rom spline through the waypoints, so the line bends like a real path. */
function smooth(points: LatLng[], closed: boolean, steps = 7): LatLng[] {
  const n = points.length;
  const at = (i: number) => (closed ? points[(i + n) % n] : points[Math.max(0, Math.min(n - 1, i))]);
  const out: LatLng[] = [];
  const segments = closed ? n : n - 1;
  for (let i = 0; i < segments; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push({ lat: f(p0.lat, p1.lat, p2.lat, p3.lat), lng: f(p0.lng, p1.lng, p2.lng, p3.lng) });
    }
  }
  out.push(closed ? points[0] : points[n - 1]);
  return out;
}

/** Straight-line distance in metres. */
export function haversine(a: LatLng, b: LatLng) {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const routeLength = (route: LatLng[]) =>
  route.reduce((sum, p, i) => (i === 0 ? 0 : sum + haversine(route[i - 1], p)), 0);

/** Small deterministic PRNG (mulberry32), so sample data is identical on server and client. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const hashString = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};

/** A GPS-looking track: one of the sample routes, nudged a little so repeats don't overlap exactly. */
export function sampleRoute(rand: () => number): LatLng[] {
  const key = ROUTE_KEYS[Math.floor(rand() * ROUTE_KEYS.length)];
  const loop = LOOPS[key];
  const base = loop ? smooth(loop, true) : smooth(PATHS[key], false);
  const reverse = rand() < 0.5;
  const dLat = (rand() - 0.5) * 0.0012;
  const dLng = (rand() - 0.5) * 0.0018;
  const track = base.map((p) => ({
    lat: p.lat + dLat + (rand() - 0.5) * 0.00012,
    lng: p.lng + dLng + (rand() - 0.5) * 0.00018,
  }));
  return reverse ? track.reverse() : track;
}

/** Fake runs for everyone in a challenge, spread over its time window. */
export function seedRuns(
  seed: number,
  participantIds: string[],
  window: { start: number; end: number },
  opts: { minRuns?: number; maxRuns?: number; live?: number } = {},
): Run[] {
  const rand = rng(seed);
  const { minRuns = 1, maxRuns = 3, live = 0 } = opts;
  const runs: Run[] = [];
  for (const id of participantIds) {
    const runner = runnerById(id);
    const count = minRuns + Math.floor(rand() * (maxRuns - minRuns + 1));
    for (let i = 0; i < count; i++) {
      const route = sampleRoute(rand);
      const distanceM = Math.round(routeLength(route));
      const pace = runner.basePace * (0.92 + rand() * 0.16);
      const startedAt = window.start + rand() * Math.max(0, window.end - window.start - 3_600_000);
      runs.push({
        id: `${id}-${seed}-${i}`,
        runnerId: id,
        startedAt: new Date(startedAt).toISOString(),
        distanceM,
        durationS: Math.round((distanceM / 1000) * pace),
        route,
      });
    }
  }
  runs.sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  // The last few are still on the road.
  for (let i = 0; i < live && i < runs.length; i++) {
    const r = runs[runs.length - 1 - i];
    r.progress = 0.25 + rand() * 0.45;
  }
  return runs;
}

/* ---------- Seed challenges ---------- */

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

function teamChallenge(
  id: string,
  title: string,
  metric: Challenge['metric'],
  teams: Team[],
  members: [string[], string[]],
  window: { start: number; end: number },
  status: Challenge['status'],
  live = 0,
): Challenge {
  const participantIds = [...members[0], ...members[1]];
  const assignments: Record<string, string> = {};
  members[0].forEach((m) => (assignments[m] = teams[0].id));
  members[1].forEach((m) => (assignments[m] = teams[1].id));
  const now = status === 'active' ? Math.min(window.end, Date.now()) : window.end;
  return {
    id,
    kind: 'team',
    title,
    metric,
    status,
    code: `DAV-${id.slice(-4).toUpperCase()}`,
    hostId: ME_ID,
    startsAt: new Date(window.start).toISOString(),
    endsAt: new Date(window.end).toISOString(),
    teams,
    participantIds,
    assignments,
    runs: seedRuns(hashString(id), participantIds, { start: window.start, end: now }, { live }),
  };
}

/** Challenges the app opens with: two running now, three finished. */
export function seedChallenges(): Challenge[] {
  const now = Date.now();
  const quickIds = [ME_ID, 'r-lena', 'r-giorgi', 'r-amara', 'r-kai', 'r-ella'];
  const quickStart = now - 20 * HOUR;
  return [
    teamChallenge(
      'ch-kreuzberg',
      'Kreuzberg vs Mitte Week',
      'distance',
      DEFAULT_TEAMS,
      [
        [ME_ID, 'r-lena', 'r-jonas', 'r-mateo', 'r-yasmin', 'r-luka'],
        ['r-giorgi', 'r-amara', 'r-nino', 'r-sofia', 'r-kai', 'r-david'],
      ],
      { start: now - 3 * DAY, end: now + 4 * DAY },
      'active',
      3,
    ),
    {
      id: 'ch-sunrise',
      kind: 'quick',
      title: 'Sunrise 24h Davai',
      metric: 'distance',
      status: 'active',
      code: 'DAV-SUN4',
      hostId: 'r-lena',
      startsAt: new Date(quickStart).toISOString(),
      endsAt: new Date(quickStart + DAY).toISOString(),
      durationKey: '24h',
      teams: [],
      participantIds: quickIds,
      assignments: {},
      runs: seedRuns(hashString('ch-sunrise'), quickIds, { start: quickStart, end: now }, { maxRuns: 2, live: 1 }),
    },
    teamChallenge(
      'past-advent',
      'Advent Streak Showdown',
      'runs',
      [
        { id: 'red', name: 'Glühwein Gang', color: TEAM_COLORS[0] },
        { id: 'green', name: 'Tannenbaum Trotters', color: TEAM_COLORS[2] },
      ],
      [
        [ME_ID, 'r-amara', 'r-kai', 'r-ella', 'r-mira'],
        ['r-lena', 'r-nino', 'r-mateo', 'r-david', 'r-jonas'],
      ],
      { start: Date.UTC(2026, 11, 1, 6), end: Date.UTC(2026, 11, 8, 20) },
      'finished',
    ),
    teamChallenge(
      'past-tbilisi',
      'Berlin ↔ Tbilisi Friendly',
      'distance',
      [
        { id: 'blue', name: 'Spree Sprinters', color: TEAM_COLORS[1] },
        { id: 'orange', name: 'Mtkvari Movers', color: TEAM_COLORS[3] },
      ],
      [
        [ME_ID, 'r-sofia', 'r-jonas', 'r-luka'],
        ['r-giorgi', 'r-nino', 'r-yasmin', 'r-david'],
      ],
      { start: Date.UTC(2026, 10, 20, 6), end: Date.UTC(2026, 10, 27, 20) },
      'finished',
    ),
    teamChallenge(
      'past-pace',
      'Tempo Tuesday Pace-Off',
      'pace',
      DEFAULT_TEAMS,
      [
        ['r-lena', 'r-amara', 'r-mateo'],
        [ME_ID, 'r-sofia', 'r-kai'],
      ],
      { start: Date.UTC(2026, 10, 10, 6), end: Date.UTC(2026, 10, 13, 20) },
      'finished',
    ),
  ];
}

/** Ids of the seed challenges, for pre-rendering their pages on the static web build. */
export const SEED_CHALLENGE_IDS = ['ch-kreuzberg', 'ch-sunrise', 'past-advent', 'past-tbilisi', 'past-pace'];
