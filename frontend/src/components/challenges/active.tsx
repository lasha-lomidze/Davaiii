import { Ionicons } from '@expo/vector-icons';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { runnerById } from '@/components/challenges/mock-data';
import { ChallengeMap, type MapMode, runColor } from '@/components/challenges/route-map';
import {
  fmtDuration,
  fmtKm,
  fmtScore,
  isLive,
  runFraction,
  runnerStandings,
  type TeamStanding,
  teamStandings,
} from '@/components/challenges/scoring';
import { finishChallenge, useChallenge, useLiveTicker, useNow } from '@/components/challenges/store';
import type { Challenge } from '@/components/challenges/types';
import {
  ChallengeNotFound,
  ChallengePage,
  fmtSpan,
  LiveDot,
  MetricChip,
  PageHeader,
  Panel,
  RunnerRow,
  SectionTitle,
  Segmented,
  StatusChip,
} from '@/components/challenges/ui';
import { TeamScoreLine } from '@/components/challenges/hub';
import { Avatar, Button, Txt, useBreakpoint } from '@/components/landing/ui';
import { E, Font } from '@/constants/electric';

/** A running challenge: scoreboard, shared map and activity. Ticks with fake live data. */
export function ActiveChallenge({ id }: { id: string }) {
  const ch = useChallenge(id);
  const now = useNow();
  const { isDesktop, isMobile } = useBreakpoint();
  const [mode, setMode] = useState<MapMode>('live');
  useLiveTicker(id, ch?.status === 'active');

  if (!ch) return <ChallengeNotFound />;
  if (ch.status === 'lobby') return <Redirect href={{ pathname: '/challenges/[id]/lobby', params: { id } }} />;
  if (ch.status === 'finished') return <Redirect href={{ pathname: '/challenges/[id]/results', params: { id } }} />;

  const end = () => {
    finishChallenge(id);
    router.replace({ pathname: '/challenges/[id]/results', params: { id } });
  };
  const team = ch.kind === 'team';
  const left = now === null ? null : new Date(ch.endsAt).getTime() - now;

  const map = (
    <Panel style={styles.mapPanel}>
      <View style={styles.mapHead}>
        <View style={{ flex: 1, minWidth: 160 }}>
          <Txt variant="md">{team ? 'Team map' : 'Run map'}</Txt>
          <Txt variant="caption" color={E.inkMuted}>
            {mode === 'live' ? 'Runs in progress grow as they’re recorded.' : 'Every route of the challenge so far.'}
          </Txt>
        </View>
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { key: 'live', label: 'Live', icon: 'radio-outline' },
            { key: 'recap', label: 'Recap', icon: 'layers-outline' },
          ]}
        />
      </View>
      <ChallengeMap challenge={ch} mode={mode} height={isDesktop ? 520 : isMobile ? 340 : 420} />
    </Panel>
  );

  const board = team ? <TeamBoards challenge={ch} /> : <SoloBoard challenge={ch} />;

  return (
    <ChallengePage>
      <PageHeader
        eyebrow={
          <View style={styles.chips}>
            <StatusChip challenge={ch} now={now} />
            <MetricChip metric={ch.metric} />
          </View>
        }
        title={ch.title}
        rawTitle
        subtitle={`${ch.participantIds.length} runners${team ? ` in ${ch.teams.length} teams` : ''} · code ${ch.code}`}
        right={<Button label="End challenge" kind="ghost" size="sm" icon="flag-outline" onPress={end} />}
      />

      {team && <TeamHeadline challenge={ch} />}

      {isDesktop ? (
        <View style={styles.columns}>
          <View style={{ flex: 1.45, gap: 20, minWidth: 0 }}>
            {map}
            <Activity challenge={ch} />
          </View>
          <View style={{ flex: 1, gap: 20, minWidth: 0 }}>
            {board}
            {left !== null && <Countdown ms={left} />}
          </View>
        </View>
      ) : (
        <>
          {!team && board}
          {map}
          {team && board}
          <Activity challenge={ch} />
        </>
      )}
    </ChallengePage>
  );
}

function Countdown({ ms }: { ms: number }) {
  return (
    <View style={styles.countdown}>
      <Ionicons name="hourglass-outline" size={18} color={E.violetInk} />
      <Txt variant="bodySm" style={{ flex: 1 }}>
        {ms > 0 ? `${fmtSpan(ms)} left to climb the board` : 'Time’s up: results are being tallied'}
      </Txt>
    </View>
  );
}

/** Two big team scores with the tug-of-war bar. */
function TeamHeadline({ challenge }: { challenge: Challenge }) {
  const standings = teamStandings(challenge);
  const { isMobile } = useBreakpoint();
  return (
    <Panel style={{ gap: 16 }}>
      <View style={[styles.teams, isMobile && { gap: 10 }]}>
        {challenge.teams.map((t) => {
          const s = standings.find((x) => x.team.id === t.id)!;
          const leading = s.rank === 1 && standings.length > 1 && standings[1].score !== s.score;
          const running = s.members.filter((m) => challenge.runs.some((r) => r.runnerId === m.runner.id && isLive(r))).length;
          return (
            <View key={t.id} style={[styles.teamCard, { borderColor: t.color }]}>
              <View style={[styles.teamBand, { backgroundColor: t.color }]} />
              <View style={styles.inline}>
                <Txt variant="caption" raw style={{ fontFamily: Font.bodyHeavy, color: t.color, flexShrink: 1 }} numberOfLines={1}>
                  {t.name}
                </Txt>
                {leading && <Ionicons name="trophy" size={13} color="#F5B800" />}
              </View>
              <Txt variant={isMobile ? 'lg' : 'xl'}>{fmtScore(challenge.metric, s.score)}</Txt>
              <Txt variant="caption" color={E.inkMuted}>
                {`${s.members.length} runners · ${s.stats.runs} runs`}
                {running ? ` · ${running} out now` : ''}
              </Txt>
            </View>
          );
        })}
      </View>
      {challenge.teams.length === 2 && <TeamScoreLine challenge={challenge} />}
    </Panel>
  );
}

/** Each team's members and what they've contributed. */
function TeamBoards({ challenge }: { challenge: Challenge }) {
  const standings = teamStandings(challenge);
  return (
    <View style={{ gap: 16 }}>
      {standings.map((s) => (
        <TeamBoard key={s.team.id} challenge={challenge} standing={s} />
      ))}
    </View>
  );
}

function TeamBoard({ challenge, standing }: { challenge: Challenge; standing: TeamStanding }) {
  const scores = standing.members.map((m) => m.score);
  const best = challenge.metric === 'pace' ? Math.min(...scores) : Math.max(0, ...scores);
  return (
    <Panel style={{ gap: 6, padding: 12 }}>
      <View style={[styles.boardHead, { borderLeftColor: standing.team.color }]}>
        <View style={{ flex: 1 }}>
          <Txt variant="md" raw numberOfLines={1}>
            {standing.team.name}
          </Txt>
          <Txt variant="caption" color={E.inkMuted}>
            Individual contributions
          </Txt>
        </View>
        <Txt variant="md" style={{ color: standing.team.color }}>
          {fmtScore(challenge.metric, standing.score)}
        </Txt>
      </View>
      {standing.members.map((m, i) => (
        <RunnerRow
          key={m.runner.id}
          standing={{ ...m, rank: i + 1 }}
          metric={challenge.metric}
          best={best}
          team={standing.team}
          live={challenge.runs.some((r) => r.runnerId === m.runner.id && isLive(r))}
          compact
        />
      ))}
    </Panel>
  );
}

/** Quick Davai: one live leaderboard for everybody. */
function SoloBoard({ challenge }: { challenge: Challenge }) {
  const list = runnerStandings(challenge);
  const best = challenge.metric === 'pace' ? Math.min(...list.map((m) => m.score)) : Math.max(0, ...list.map((m) => m.score));
  return (
    <Panel style={{ gap: 6, padding: 12 }}>
      <View style={{ paddingHorizontal: 6, paddingTop: 4 }}>
        <SectionTitle
          title="Live leaderboard"
          hint="Updates as runs come in"
          right={
            <View style={styles.inline}>
              <LiveDot />
              <Txt variant="label" color={E.limeInk}>
                Live
              </Txt>
            </View>
          }
        />
      </View>
      {list.map((m) => (
        <RunnerRow
          key={m.runner.id}
          standing={m}
          metric={challenge.metric}
          best={best}
          live={challenge.runs.some((r) => r.runnerId === m.runner.id && isLive(r))}
        />
      ))}
    </Panel>
  );
}

/** Latest runs, newest first. */
function Activity({ challenge }: { challenge: Challenge }) {
  const runs = [...challenge.runs].sort((a, b) => b.startedAt.localeCompare(a.startedAt)).slice(0, 8);
  return (
    <Panel style={{ gap: 4 }}>
      <SectionTitle title="Activity" hint="The latest runs from everyone" />
      {runs.length === 0 && (
        <Txt variant="bodySm" color={E.inkMuted}>
          No runs yet. First one out sets the pace.
        </Txt>
      )}
      {runs.map((r) => {
        const runner = runnerById(r.runnerId);
        const live = isLive(r);
        const color = runColor(challenge, r);
        return (
          <View key={r.id} style={styles.activity}>
            <Avatar name={runner.name} size={32} ring={color} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Txt variant="bodySm" raw style={{ fontFamily: Font.bodyBold }} numberOfLines={1}>
                {runner.name}
              </Txt>
              <Txt variant="caption" color={live ? E.limeInk : E.inkMuted} style={live ? { fontFamily: Font.bodyBold } : undefined}>
                {live
                  ? `Running now · ${fmtKm(r.distanceM * runFraction(r))} so far`
                  : `Finished ${fmtKm(r.distanceM)} in ${fmtDuration(r.durationS)}`}
              </Txt>
            </View>
            <View style={[styles.swatch, { backgroundColor: color }]} />
          </View>
        );
      })}
    </Panel>
  );
}

const styles = StyleSheet.create({
  inline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  columns: { flexDirection: 'row', gap: 20, alignItems: 'flex-start' },
  mapPanel: { padding: 0, gap: 0, overflow: 'hidden' },
  mapHead: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, padding: 16 },
  teams: { flexDirection: 'row', gap: 16 },
  teamCard: {
    flex: 1,
    minWidth: 0,
    gap: 4,
    padding: 14,
    paddingTop: 18,
    borderRadius: 20,
    borderWidth: 1.5,
    backgroundColor: E.card,
    overflow: 'hidden',
  },
  teamBand: { position: 'absolute', left: 0, right: 0, top: 0, height: 5 },
  boardHead: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 10, marginHorizontal: 6, marginVertical: 6, borderLeftWidth: 4 },
  activity: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  swatch: { width: 14, height: 4, borderRadius: 2 },
  countdown: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16, borderRadius: 20, backgroundColor: E.violetSoft },
});
