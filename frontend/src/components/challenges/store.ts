import { useEffect, useSyncExternalStore } from 'react';

import {
  DEFAULT_TEAMS,
  ME_ID,
  RUNNERS,
  routeLength,
  runnerById,
  sampleRoute,
  seedChallenges,
  seedRuns,
} from '@/components/challenges/mock-data';
import type { Challenge, DurationKey, Metric, Run, TeamChallengeDraft } from '@/components/challenges/types';

/** The run as finished: drops the in-progress marker. */
function completed(r: Run): Run {
  const copy = { ...r };
  delete copy.progress;
  return copy;
}

/*
 * In-memory challenge store with the actions the screens call. This is the backend seam:
 * every exported action names the endpoint it stands in for. To wire the real API, replace
 * the bodies with requests and update `state` from the responses; the hooks stay the same.
 */

let state: Challenge[] = seedChallenges();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const get = () => state;

function update(id: string, fn: (c: Challenge) => Challenge) {
  state = state.map((c) => (c.id === id ? fn(c) : c));
  emit();
}

/* ---------- Reads ---------- */

/** GET /challenges */
export function useChallenges() {
  return useSyncExternalStore(subscribe, get, get);
}

/** GET /challenges/:id */
export function useChallenge(id: string | undefined) {
  const all = useChallenges();
  return all.find((c) => c.id === id);
}

/* ---------- Writes ---------- */

export const DURATIONS: { key: DurationKey; label: string; hint: string; ms: number }[] = [
  { key: '24h', label: '24 hours', hint: 'One wild day', ms: 24 * 3_600_000 },
  { key: '3d', label: '3 days', hint: 'A long weekend', ms: 3 * 24 * 3_600_000 },
  { key: '1w', label: '1 week', hint: 'Bragging rights for a week', ms: 7 * 24 * 3_600_000 },
];

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () =>
  `DAV-${Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('')}`;
const newId = () => `ch-${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`;

/** POST /challenges { kind: 'quick' } → the challenge with its invite code. */
export function createQuickChallenge(input: { title: string; durationKey: DurationKey; metric: Metric }): Challenge {
  const now = Date.now();
  const ms = DURATIONS.find((d) => d.key === input.durationKey)?.ms ?? DURATIONS[0].ms;
  const ch: Challenge = {
    id: newId(),
    kind: 'quick',
    title: input.title.trim() || 'Davai Run',
    metric: input.metric,
    status: 'lobby',
    code: newCode(),
    hostId: ME_ID,
    startsAt: new Date(now).toISOString(),
    endsAt: new Date(now + ms).toISOString(),
    durationKey: input.durationKey,
    teams: [],
    participantIds: [ME_ID],
    assignments: {},
    runs: [],
  };
  state = [ch, ...state];
  emit();
  return ch;
}

/** POST /challenges { kind: 'team' } */
export function createTeamChallenge(draft: TeamChallengeDraft): Challenge {
  const start = draft.startsAt.getTime();
  const now = Date.now();
  const participantIds = Object.keys(draft.assignments);
  const id = newId();
  const ch: Challenge = {
    id,
    kind: 'team',
    title: draft.title.trim() || 'Team Davai',
    metric: draft.metric,
    status: 'active',
    code: newCode(),
    hostId: ME_ID,
    startsAt: draft.startsAt.toISOString(),
    endsAt: draft.endsAt.toISOString(),
    teams: draft.teams,
    participantIds,
    assignments: draft.assignments,
    // Demo: give everyone a first run so the board and map aren't empty.
    runs: seedRuns(Math.floor(Math.random() * 1e9), participantIds, { start: Math.min(start, now - 3_600_000), end: now }, { minRuns: 1, maxRuns: 1, live: 2 }),
  };
  state = [ch, ...state];
  emit();
  return ch;
}

/** POST /challenges/:id/participants — stands in for someone redeeming the invite code. */
export function simulateJoin(id: string) {
  update(id, (c) => {
    const next = RUNNERS.find((r) => !c.participantIds.includes(r.id));
    return next ? { ...c, participantIds: [...c.participantIds, next.id] } : c;
  });
}

/** DELETE /challenges/:id/participants/:runnerId */
export function removeParticipant(id: string, runnerId: string) {
  update(id, (c) => ({ ...c, participantIds: c.participantIds.filter((p) => p !== runnerId) }));
}

/** POST /challenges/:id/start */
export function startChallenge(id: string) {
  const now = Date.now();
  update(id, (c) => ({
    ...c,
    status: 'active',
    startsAt: new Date(now).toISOString(),
    endsAt: new Date(now + (new Date(c.endsAt).getTime() - new Date(c.startsAt).getTime())).toISOString(),
    runs: seedRuns(Math.floor(Math.random() * 1e9), c.participantIds, { start: now - 3_600_000, end: now }, { minRuns: 0, maxRuns: 1, live: 2 }),
  }));
}

/** POST /challenges/:id/finish */
export function finishChallenge(id: string) {
  const now = new Date().toISOString();
  update(id, (c) => ({
    ...c,
    status: 'finished',
    endsAt: now,
    runs: c.runs.map(completed),
  }));
}

/** PATCH /challenges/:id/teams */
export function setAssignments(id: string, assignments: Record<string, string>) {
  update(id, (c) => ({ ...c, assignments, participantIds: Object.keys(assignments) }));
}

/* ---------- Live updates ---------- */

/**
 * Stands in for a live feed (websocket / polling): runs in progress move forward, finish,
 * and now and then someone new heads out. Only ticks on the client, while the screen is open.
 */
function tick(id: string) {
  update(id, (c) => {
    if (c.status !== 'active') return c;
    const runs = c.runs.map((r) => {
      if (r.progress === undefined) return r;
      const progress = r.progress + 0.02 + Math.random() * 0.03;
      if (progress >= 1) return completed(r);
      return { ...r, progress };
    });
    const liveCount = runs.filter((r) => r.progress !== undefined).length;
    if (liveCount < 3 && c.participantIds.length && Math.random() < 0.18) {
      const runnerId = c.participantIds[Math.floor(Math.random() * c.participantIds.length)];
      if (!runs.some((r) => r.runnerId === runnerId && r.progress !== undefined)) {
        const route = sampleRoute(Math.random);
        const distanceM = Math.round(routeLength(route));
        runs.push({
          id: `${runnerId}-${Date.now()}`,
          runnerId,
          startedAt: new Date().toISOString(),
          distanceM,
          durationS: Math.round((distanceM / 1000) * runnerById(runnerId).basePace),
          route,
          progress: 0.02,
        });
      }
    }
    return { ...c, runs };
  });
}

export function useLiveTicker(id: string | undefined, enabled: boolean, everyMs = 1400) {
  useEffect(() => {
    if (!id || !enabled) return;
    const t = setInterval(() => tick(id), everyMs);
    return () => clearInterval(t);
  }, [id, enabled, everyMs]);
}

/** Current time, refreshed every 30 s on the client; null during the static web render. */
const subscribeClock = (cb: () => void) => {
  const t = setInterval(cb, 30_000);
  return () => clearInterval(t);
};
const halfMinute = () => Math.floor(Date.now() / 30_000);
export function useNow(): number | null {
  const tickValue = useSyncExternalStore(subscribeClock, halfMinute, () => -1);
  return tickValue < 0 ? null : tickValue * 30_000;
}

export { DEFAULT_TEAMS, ME_ID };
