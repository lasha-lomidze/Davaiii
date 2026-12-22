import { runnerById } from '@/components/challenges/mock-data';
import type { Challenge, Metric, Run, Runner, Team } from '@/components/challenges/types';

/*
 * Pure scoring helpers. The backend may return standings directly later; until then the UI
 * derives them from the runs, so the rules live in one place.
 */

export type Stats = { distanceM: number; durationS: number; runs: number };

export type RunnerStanding = {
  runner: Runner;
  teamId?: string;
  stats: Stats;
  score: number;
  rank: number;
};

export type TeamStanding = {
  team: Team;
  stats: Stats;
  score: number;
  rank: number;
  members: RunnerStanding[];
};

export const METRICS: { key: Metric; label: string; short: string; hint: string; icon: string }[] = [
  { key: 'distance', label: 'Distance', short: 'km', hint: 'Most kilometres wins', icon: 'map-outline' },
  { key: 'time', label: 'Time on feet', short: 'time', hint: 'Most minutes running wins', icon: 'stopwatch-outline' },
  { key: 'runs', label: 'Number of runs', short: 'runs', hint: 'Show up the most times', icon: 'repeat' },
  { key: 'pace', label: 'Average pace', short: 'pace', hint: 'Fastest average pace wins', icon: 'speedometer-outline' },
];
export const metricInfo = (m: Metric) => METRICS.find((x) => x.key === m) ?? METRICS[0];

/** Share of the run recorded so far (1 once it's finished). */
export const runFraction = (r: Run) => r.progress ?? 1;
export const isLive = (r: Run) => r.progress !== undefined;

const empty = (): Stats => ({ distanceM: 0, durationS: 0, runs: 0 });

function add(s: Stats, r: Run) {
  const f = runFraction(r);
  s.distanceM += r.distanceM * f;
  s.durationS += r.durationS * f;
  s.runs += 1;
}

/** Score for a metric. Pace is seconds per km, where lower is better. */
export function score(metric: Metric, s: Stats): number {
  if (metric === 'distance') return s.distanceM / 1000;
  if (metric === 'time') return s.durationS / 60;
  if (metric === 'runs') return s.runs;
  return s.distanceM > 0 ? s.durationS / (s.distanceM / 1000) : Infinity;
}

export const lowerIsBetter = (metric: Metric) => metric === 'pace';

/** Sorts best first. Equal scores are split by distance; only a full tie shares a rank. */
function rankBy<T extends { score: number; rank: number; stats: Stats }>(list: T[], metric: Metric) {
  const cmp = (a: T, b: T) =>
    (lowerIsBetter(metric) ? a.score - b.score : b.score - a.score) || b.stats.distanceM - a.stats.distanceM;
  list.sort(cmp);
  list.forEach((x, i) => (x.rank = i > 0 && cmp(x, list[i - 1]) === 0 ? list[i - 1].rank : i + 1));
  return list;
}

export function runnerStandings(ch: Challenge): RunnerStanding[] {
  const stats = new Map(ch.participantIds.map((id) => [id, empty()]));
  for (const r of ch.runs) {
    const s = stats.get(r.runnerId);
    if (s) add(s, r);
  }
  const list = ch.participantIds.map((id) => {
    const s = stats.get(id) ?? empty();
    return { runner: runnerById(id), teamId: ch.assignments[id], stats: s, score: score(ch.metric, s), rank: 0 };
  });
  return rankBy(list, ch.metric);
}

export function teamStandings(ch: Challenge): TeamStanding[] {
  const runners = runnerStandings(ch);
  const list = ch.teams.map((team) => {
    const members = runners.filter((r) => r.teamId === team.id);
    const stats = members.reduce((s, m) => {
      s.distanceM += m.stats.distanceM;
      s.durationS += m.stats.durationS;
      s.runs += m.stats.runs;
      return s;
    }, empty());
    return { team, stats, members, score: score(ch.metric, stats), rank: 0 };
  });
  return rankBy(list, ch.metric);
}

export const teamOf = (ch: Challenge, runnerId: string) => ch.teams.find((t) => t.id === ch.assignments[runnerId]);

/* ---------- Formatting ---------- */

export const fmtKm = (m: number) => `${(m / 1000).toFixed(m >= 100_000 ? 0 : 1)} km`;

export function fmtDuration(seconds: number) {
  const s = Math.round(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
  return `${m}m ${String(s % 60).padStart(2, '0')}s`;
}

export function fmtPace(secPerKm: number) {
  if (!Number.isFinite(secPerKm)) return '–';
  const s = Math.round(secPerKm);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} /km`;
}

/** A score as people read it: "42.3 km", "3h 05m", "7 runs", "5:12 /km". */
export function fmtScore(metric: Metric, value: number) {
  if (metric === 'distance') return `${value.toFixed(1)} km`;
  if (metric === 'time') return fmtDuration(value * 60);
  if (metric === 'runs') return `${value} run${value === 1 ? '' : 's'}`;
  return fmtPace(value);
}

/** Share of the best score, 0..1, for bars. Pace is inverted so faster = longer bar. */
export function barShare(metric: Metric, value: number, best: number) {
  if (!Number.isFinite(value) || best <= 0) return 0;
  if (lowerIsBetter(metric)) return Math.max(0.05, Math.min(1, best / value));
  return Math.max(0, Math.min(1, value / best));
}
