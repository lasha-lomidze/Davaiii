import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { SOLO_COLOR } from '@/components/challenges/mock-data';
import { ChallengeMap, RouteSketch } from '@/components/challenges/route-map';
import {
  fmtDuration,
  fmtKm,
  fmtScore,
  metricInfo,
  type RunnerStanding,
  runnerStandings,
  type TeamStanding,
  teamStandings,
} from '@/components/challenges/scoring';
import { inviteLink, shareText } from '@/components/challenges/share';
import { useChallenge } from '@/components/challenges/store';
import type { Challenge } from '@/components/challenges/types';
import { ChallengeNotFound, ChallengePage, fmtDay, MetricChip, PageHeader, Panel, SectionTitle } from '@/components/challenges/ui';
import { Avatar, Button, Chip, Txt, useBreakpoint } from '@/components/landing/ui';
import { E, Font, Radius, withAlpha } from '@/constants/electric';

/**
 * Final results. `readOnly` (opened from Past Challenges) drops the rematch / done actions;
 * otherwise it's the screen you land on when a challenge ends.
 */
export function ResultsScreen({ id, readOnly }: { id: string; readOnly?: boolean }) {
  const ch = useChallenge(id);
  const { isDesktop, isMobile } = useBreakpoint();
  const [note, setNote] = useState<string | null>(null);

  if (!ch) return <ChallengeNotFound />;
  if (ch.status !== 'finished') return <Redirect href={{ pathname: '/challenges/[id]', params: { id } }} />;

  const teams = teamStandings(ch);
  const runners = runnerStandings(ch);
  const winner = ch.kind === 'team' ? teams[0] : null;
  const topRunner = runners[0];

  const share = async () => {
    const headline = winner ? `${winner.team.name} won “${ch.title}”` : `${topRunner?.runner.name ?? 'Someone'} won “${ch.title}”`;
    // Stub: a real build would render the card to an image (e.g. react-native-view-shot) first.
    console.log('[challenges] share result card (stub)', { id: ch.id, headline });
    const r = await shareText(`${headline} on Davaiii 🏃`, inviteLink(ch.code));
    setNote(r === 'shared' ? null : r === 'copied' ? 'Link copied' : 'Sharing is a stub for now: logged to the console');
    setTimeout(() => setNote(null), 2200);
  };

  const actions = readOnly ? undefined : (
    <>
      <Button
        label="Rematch"
        kind="ghost"
        icon="refresh"
        onPress={() => router.push(ch.kind === 'team' ? '/challenges/team' : '/challenges/quick')}
        style={{ flex: isMobile ? 1 : undefined }}
      />
      {!isMobile && <View style={{ flex: 1 }} />}
      <Button label="Done" icon="checkmark" onPress={() => router.replace('/challenges')} style={{ flex: isMobile ? 1 : undefined }} />
    </>
  );

  return (
    <ChallengePage actions={actions}>
      <PageHeader
        backTo={readOnly ? '/challenges/past' : '/challenges'}
        eyebrow={
          <View style={styles.chips}>
            <Chip label={readOnly ? 'Recap' : 'Final results'} tone="ink" icon="flag" />
            <MetricChip metric={ch.metric} />
          </View>
        }
        title={ch.title}
        rawTitle
        subtitle={`${fmtDay(ch.startsAt)} – ${fmtDay(ch.endsAt)} · ${ch.participantIds.length} runners · ${ch.runs.length} runs`}
      />

      <WinnerBanner challenge={ch} winner={winner} topRunner={topRunner} />

      <View style={[styles.columns, !isDesktop && { flexDirection: 'column' }]}>
        <View style={{ flex: 1.45, gap: 20, minWidth: 0, width: '100%' }}>
          <Panel style={styles.mapPanel}>
            <View style={{ padding: 16, gap: 2 }}>
              <Txt variant="md">Final map</Txt>
              <Txt variant="caption" color={E.inkMuted}>
                Every route, coloured by {ch.kind === 'team' ? 'team' : 'challenge'}.
              </Txt>
            </View>
            <ChallengeMap challenge={ch} mode="recap" height={isDesktop ? 480 : 340} />
          </Panel>
          {ch.kind === 'team' && <TeamTotals challenge={ch} teams={teams} />}
        </View>
        <View style={{ flex: 1, gap: 20, minWidth: 0, width: '100%' }}>
          <Podium challenge={ch} runners={runners} />
          <Panel>
            <SectionTitle title="Share the result" hint="A card for the group chat." />
            <ResultCard challenge={ch} winner={winner} topRunner={topRunner} />
            <View style={styles.shareRow}>
              <Button label="Share result" icon="share-social-outline" onPress={share} style={{ flex: 1 }} />
              <Button
                label="Save image"
                kind="ghost"
                icon="download-outline"
                onPress={() => {
                  console.log('[challenges] save result image (stub)', ch.id);
                  setNote('Saving images is a stub for now');
                  setTimeout(() => setNote(null), 2200);
                }}
              />
            </View>
            {note && (
              <Txt variant="caption" color={E.inkMuted} style={{ textAlign: 'center' }}>
                {note}
              </Txt>
            )}
          </Panel>
        </View>
      </View>
    </ChallengePage>
  );
}

function WinnerBanner({ challenge, winner, topRunner }: { challenge: Challenge; winner: TeamStanding | null; topRunner?: RunnerStanding }) {
  const teams = teamStandings(challenge);
  const color = winner?.team.color ?? SOLO_COLOR;
  const tie = winner && teams.length > 1 && teams[1].score === winner.score;
  const margin =
    winner && teams[1] && Number.isFinite(teams[1].score)
      ? challenge.metric === 'pace'
        ? `${Math.round(teams[1].score - winner.score)} s/km faster`
        : `by ${fmtScore(challenge.metric, Math.abs(winner.score - teams[1].score))}`
      : null;
  return (
    <View style={styles.banner}>
      <LinearGradient colors={[color, withAlpha(color, 0.75)]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={styles.trophy}>
        <Ionicons name="trophy" size={30} color="#F5B800" />
      </View>
      <View style={{ flex: 1, gap: 4, minWidth: 200 }}>
        <Txt variant="label" color="rgba(255,255,255,0.85)">
          {tie ? 'It’s a tie' : 'Winner'}
        </Txt>
        <Txt variant="xl" color="#fff" raw={!!winner}>
          {winner ? winner.team.name : (topRunner?.runner.name ?? 'No runs logged')}
        </Txt>
        <Txt variant="bodySm" color="rgba(255,255,255,0.9)">
          {winner
            ? `${fmtScore(challenge.metric, winner.score)}${margin && !tie ? ` · won ${margin}` : ''}`
            : topRunner
              ? `${fmtScore(challenge.metric, topRunner.score)} · ${metricInfo(challenge.metric).label}`
              : ''}
        </Txt>
      </View>
    </View>
  );
}

/** Distance / time / runs per team, whatever the scoring metric was. */
function TeamTotals({ challenge, teams }: { challenge: Challenge; teams: TeamStanding[] }) {
  const rows: { key: string; label: string; value: (t: TeamStanding) => number; fmt: (n: number) => string }[] = [
    { key: 'd', label: 'Total distance', value: (t) => t.stats.distanceM, fmt: fmtKm },
    { key: 't', label: 'Time on feet', value: (t) => t.stats.durationS, fmt: fmtDuration },
    { key: 'r', label: 'Runs', value: (t) => t.stats.runs, fmt: (n) => String(n) },
  ];
  return (
    <Panel>
      <SectionTitle title="Team totals" hint={`Scored on ${metricInfo(challenge.metric).label.toLowerCase()}`} />
      {rows.map((row) => {
        const best = Math.max(1, ...teams.map(row.value));
        return (
          <View key={row.key} style={{ gap: 6 }}>
            <Txt variant="label" color={E.inkMuted}>
              {row.label}
            </Txt>
            {teams.map((t) => (
              <View key={t.team.id} style={styles.totalRow}>
                <Txt variant="caption" raw style={{ width: 110, fontFamily: Font.bodyBold }} numberOfLines={1}>
                  {t.team.name}
                </Txt>
                <View style={styles.totalTrack}>
                  <View style={[styles.totalFill, { width: `${(row.value(t) / best) * 100}%`, backgroundColor: t.team.color }]} />
                </View>
                <Txt variant="caption" style={{ width: 72, textAlign: 'right', fontFamily: Font.bodyHeavy }}>
                  {row.fmt(row.value(t))}
                </Txt>
              </View>
            ))}
          </View>
        );
      })}
    </Panel>
  );
}

function Podium({ challenge, runners }: { challenge: Challenge; runners: RunnerStanding[] }) {
  const top = runners.filter((r) => r.stats.runs > 0).slice(0, 3);
  const order = top.length === 3 ? [top[1], top[0], top[2]] : top;
  const heights = { 1: 96, 2: 72, 3: 56 } as Record<number, number>;
  const medals = { 1: '#F5B800', 2: '#A7B0BE', 3: '#C77B3B' } as Record<number, string>;
  return (
    <Panel>
      <SectionTitle title="Top runners" hint={metricInfo(challenge.metric).hint} />
      <View style={styles.podium}>
        {order.map((r) => {
          const color = challenge.teams.find((t) => t.id === r.teamId)?.color ?? SOLO_COLOR;
          return (
            <View key={r.runner.id} style={styles.podiumCol}>
              <Avatar name={r.runner.name} size={r.rank === 1 ? 56 : 44} ring={color} />
              <Txt variant="caption" raw style={{ fontFamily: Font.bodyBold, textAlign: 'center' }} numberOfLines={1}>
                {r.runner.name.split(' ')[0]}
              </Txt>
              <Txt variant="caption" color={E.inkMuted}>
                {fmtScore(challenge.metric, r.score)}
              </Txt>
              <View style={[styles.block, { height: heights[r.rank] ?? 48, backgroundColor: withAlpha(color, 0.18), borderTopColor: medals[r.rank] ?? color }]}>
                <Txt variant="lg" style={{ color: medals[r.rank] ?? E.ink }}>
                  {r.rank}
                </Txt>
              </View>
            </View>
          );
        })}
      </View>
    </Panel>
  );
}

/** The shareable card: dark, branded, with a sketch of all the routes. */
export function ResultCard({ challenge, winner, topRunner }: { challenge: Challenge; winner: TeamStanding | null; topRunner?: RunnerStanding }) {
  const teams = teamStandings(challenge);
  const totalKm = challenge.runs.reduce((s, r) => s + r.distanceM, 0);
  return (
    <View style={styles.card}>
      <LinearGradient colors={['#14121F', '#241B45']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={styles.cardTop}>
        <Txt raw style={styles.brand}>
          Davaiii
        </Txt>
        <Txt variant="label" color="rgba(255,255,255,0.6)">
          {fmtDay(challenge.endsAt)}
        </Txt>
      </View>
      <View style={styles.sketch}>
        <RouteSketch challenge={challenge} width={260} height={130} stroke={2} />
      </View>
      <Txt variant="label" color="rgba(255,255,255,0.6)" raw>
        {challenge.title}
      </Txt>
      <Txt variant="lg" color="#fff" raw={!!winner}>
        {winner ? `${winner.team.name} wins` : topRunner ? `${topRunner.runner.name} wins` : 'Challenge complete'}
      </Txt>
      <View style={styles.cardStats}>
        {teams.length ? (
          teams.map((t) => (
            <View key={t.team.id} style={styles.cardStat}>
              <View style={[styles.cardSwatch, { backgroundColor: t.team.color }]} />
              <Txt variant="caption" color="#fff" style={{ fontFamily: Font.bodyBold }}>
                {fmtScore(challenge.metric, t.score)}
              </Txt>
            </View>
          ))
        ) : (
          <Txt variant="caption" color="#fff" style={{ fontFamily: Font.bodyBold }}>
            {`${fmtKm(totalKm)} together`}
          </Txt>
        )}
        <View style={{ flex: 1 }} />
        <Txt variant="caption" color="rgba(255,255,255,0.6)">
          {`${challenge.runs.length} runs`}
        </Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  columns: { flexDirection: 'row', gap: 20, alignItems: 'flex-start' },
  mapPanel: { padding: 0, gap: 0, overflow: 'hidden' },
  banner: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 18,
    padding: 24,
    borderRadius: Radius.card,
    overflow: 'hidden',
  },
  trophy: { width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(255,255,255,0.95)', alignItems: 'center', justifyContent: 'center' },
  totalRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  totalTrack: { flex: 1, height: 10, borderRadius: 5, backgroundColor: E.inkTint, overflow: 'hidden' },
  totalFill: { height: '100%', borderRadius: 5 },
  podium: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 10 },
  podiumCol: { flex: 1, maxWidth: 130, alignItems: 'center', gap: 4 },
  block: { alignSelf: 'stretch', marginTop: 6, borderTopLeftRadius: 12, borderTopRightRadius: 12, borderTopWidth: 4, alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: 24, overflow: 'hidden', padding: 18, gap: 8 },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { fontFamily: Font.display, fontSize: 18, color: '#D2FF3A' },
  sketch: { alignItems: 'center', paddingVertical: 6, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.05)' },
  cardStats: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 4 },
  cardStat: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cardSwatch: { width: 14, height: 5, borderRadius: 3 },
  shareRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
});
