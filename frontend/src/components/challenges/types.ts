/**
 * Domain model for running challenges. Shaped like the API responses we expect, so the mock
 * store in ./store.ts can be swapped for real endpoints without touching the screens.
 */

export type LatLng = { lat: number; lng: number };

export type Metric = 'distance' | 'time' | 'runs' | 'pace';
export type DurationKey = '24h' | '3d' | '1w';
export type ChallengeKind = 'quick' | 'team';
export type ChallengeStatus = 'lobby' | 'active' | 'finished';

export type Runner = {
  id: string;
  name: string;
  handle: string;
  /** Typical pace in seconds per km; only used to fake believable runs. */
  basePace: number;
};

export type Team = { id: string; name: string; color: string };

export type Run = {
  id: string;
  runnerId: string;
  /** ISO timestamp. */
  startedAt: string;
  /** Full distance and duration once the run is complete. */
  distanceM: number;
  durationS: number;
  route: LatLng[];
  /** 0..1 while the run is still being recorded; absent once it's finished. */
  progress?: number;
};

export type Challenge = {
  id: string;
  kind: ChallengeKind;
  title: string;
  metric: Metric;
  status: ChallengeStatus;
  /** Invite code, e.g. "DAV-7K2Q". */
  code: string;
  hostId: string;
  /** ISO timestamps. */
  startsAt: string;
  endsAt: string;
  durationKey?: DurationKey;
  /** Empty for quick challenges. */
  teams: Team[];
  participantIds: string[];
  /** runnerId → teamId (team challenges only). */
  assignments: Record<string, string>;
  runs: Run[];
};

/** Input for creating a team challenge (POST /challenges, kind = team). */
export type TeamChallengeDraft = {
  title: string;
  metric: Metric;
  startsAt: Date;
  endsAt: Date;
  teams: Team[];
  assignments: Record<string, string>;
};
