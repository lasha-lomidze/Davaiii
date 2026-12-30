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
  const margin = winMargin(challenge, winner, teams);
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

/** "by 10.0 km" / "12 s/km faster", or null when there's no runner-up to compare with. */
function winMargin(challenge: Challenge, winner: TeamStanding | null, teams: TeamStanding[]) {
  const second = teams[1];
  if (!winner || !second || !Number.isFinite(second.score) || second.score === winner.score) return null;
  return challenge.metric === 'pace'
    ? `${Math.round(second.score - winner.score)} s/km faster`
    : `by ${fmtScore(challenge.metric, Math.abs(winner.score - second.score))}`;
}

/**
 * The shareable card: a night-themed poster tinted with the winner's colour: trophy and winner up
 * top, every route on a dark mini map, the score split and three quick stats.
 */
export function ResultCard({ challenge, winner, topRunner }: { challenge: Challenge; winner: TeamStanding | null; topRunner?: RunnerStanding }) {
  const [width, setWidth] = useState(0);
  const teams = teamStandings(challenge);
  const accent = winner?.team.color ?? SOLO_COLOR;
  const totalM = challenge.runs.reduce((s, r) => s + r.distanceM, 0);
  const margin = winMargin(challenge, winner, teams);
  const name = winner ? winner.team.name : (topRunner?.runner.name ?? null);
  const [a, b] = teams;
  const sum = a && b && Number.isFinite(a.score) && Number.isFinite(b.score) ? a.score + b.score : 0;
  // For pace the lower (faster) score deserves the bigger share.
  const shareA = !sum ? 0.5 : challenge.metric === 'pace' ? b.score / sum : a.score / sum;

  const stats = [
    { icon: 'footsteps' as const, value: fmtKm(totalM), label: 'together' },
    { icon: 'repeat' as const, value: String(challenge.runs.length), label: 'runs' },
    { icon: 'people' as const, value: String(challenge.participantIds.length), label: 'runners' },
  ];

  return (
    <View style={styles.card}>
      <LinearGradient colors={['#0E0D18', '#1B1633']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      {/* The winner's colour glows through the night. */}
      <View pointerEvents="none" style={[styles.cardGlow, { backgroundColor: withAlpha(accent, 0.45) }]} />
      <View pointerEvents="none" style={[styles.cardGlow2, { backgroundColor: 'rgba(210,255,58,0.12)' }]} />

      <View style={styles.cardTop}>
        <Txt raw style={styles.brand}>
          Davaiii
        </Txt>
        <View style={styles.finalPill}>
          <Ionicons name="flag" size={10} color="#fff" />
          <Txt variant="label" color="#fff">
            {`Final · ${fmtDay(challenge.endsAt)}`}
          </Txt>
        </View>
      </View>

      <View style={styles.cardHero}>
        <View style={[styles.cardTrophy, { boxShadow: `0 0 0 6px ${withAlpha('#F5B800', 0.15)}, 0 10px 30px ${withAlpha('#F5B800', 0.35)}` }]}>
          <Ionicons name="trophy" size={24} color="#F5B800" />
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Txt variant="label" color="rgba(255,255,255,0.55)" raw numberOfLines={1}>
            {challenge.title}
          </Txt>
          <Txt variant="lg" color="#fff" raw={!!name} numberOfLines={2} style={{ fontSize: 24, lineHeight: 29 }}>
            {name ? `${name} wins` : 'Challenge complete'}
          </Txt>
          {margin && (
            <Txt variant="caption" color={E.lime} style={{ fontFamily: Font.bodyBold }}>
              {`Won ${margin}`}
            </Txt>
          )}
        </View>
      </View>

      <View style={styles.sketch} onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}>
        {width > 0 && <RouteSketch challenge={challenge} width={width} height={150} stroke={2} variant="map" tone="dark" />}
      </View>

      {a && b && (
        <View style={{ gap: 6 }}>
          <View style={styles.cardScoreHead}>
            <Txt variant="caption" raw color="#fff" style={{ fontFamily: Font.bodyBold, flexShrink: 1 }} numberOfLines={1}>
              {a.team.name}
            </Txt>
            <Txt variant="caption" raw color="#fff" style={{ fontFamily: Font.bodyBold, flexShrink: 1, textAlign: 'right' }} numberOfLines={1}>
              {b.team.name}
            </Txt>
          </View>
          <View style={styles.cardBar}>
            <View style={{ flex: Math.max(0.04, shareA), backgroundColor: a.team.color }} />
            <View style={{ flex: Math.max(0.04, 1 - shareA), backgroundColor: b.team.color }} />
          </View>
          <View style={styles.cardScoreHead}>
            <Txt variant="caption" color={a.team.color} style={{ fontFamily: Font.bodyHeavy }}>
              {fmtScore(challenge.metric, a.score)}
            </Txt>
            <Txt variant="caption" color={b.team.color} style={{ fontFamily: Font.bodyHeavy }}>
              {fmtScore(challenge.metric, b.score)}
            </Txt>
          </View>
        </View>
      )}

      <View style={styles.cardStats}>
        {stats.map((st) => (
          <View key={st.label} style={styles.cardStat}>
            <Ionicons name={st.icon} size={13} color={E.lime} />
            <Txt variant="md" color="#fff" style={{ fontSize: 17, lineHeight: 22 }}>
              {st.value}
            </Txt>
            <Txt variant="label" color="rgba(255,255,255,0.5)">
              {st.label}
            </Txt>
          </View>
        ))}
      </View>

      <View style={styles.cardFoot}>
        <Txt variant="caption" color="rgba(255,255,255,0.45)">
          Run together, compete together
        </Txt>
        <Txt variant="caption" color="rgba(255,255,255,0.45)" raw style={{ fontFamily: Font.bodyBold }}>
          davaiii.app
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
  card: { borderRadius: 26, overflow: 'hidden', padding: 20, gap: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  cardGlow: { position: 'absolute', top: -120, right: -100, width: 280, height: 280, borderRadius: 140, filter: 'blur(70px)' } as object,
  cardGlow2: { position: 'absolute', bottom: -140, left: -110, width: 260, height: 260, borderRadius: 130, filter: 'blur(70px)' } as object,
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { fontFamily: Font.display, fontSize: 18, color: '#D2FF3A' },
  finalPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  cardHero: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  cardTrophy: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  sketch: { height: 150, borderRadius: 18, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  cardScoreHead: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  cardBar: { flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', gap: 3 },
  cardStats: { flexDirection: 'row', gap: 8 },
  cardStat: {
    flex: 1,
    gap: 2,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  cardFoot: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)' },
  shareRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
});
