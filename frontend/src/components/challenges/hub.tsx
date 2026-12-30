import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ME_ID, runnerById } from '@/components/challenges/mock-data';
import { RouteSketch } from '@/components/challenges/route-map';
import { fmtScore, isLive, runnerStandings, teamStandings } from '@/components/challenges/scoring';
import { useChallenges, useNow } from '@/components/challenges/store';
import type { Challenge } from '@/components/challenges/types';
import { ChallengePage, EmptyState, fmtDay, MetricChip, SectionTitle, StatusChip } from '@/components/challenges/ui';
import { ArrowLink, AvatarStack, Chip, type IconName, Txt, useBreakpoint } from '@/components/landing/ui';
import { E, Font, Glow, Radius } from '@/constants/electric';
import { Pressable } from '@/i18n/ui';

/** RN Web passes `dataSet` through as data-* attributes; the card motion lives in global.css. */
const fx = (part: string, extra?: Record<string, string>) => ({ dataSet: { fx: part, ...extra } }) as object;

/** Where a challenge card leads: lobby, live board or results. */
export function challengeHref(c: Challenge) {
  if (c.status === 'lobby') return { pathname: '/challenges/[id]/lobby' as const, params: { id: c.id } };
  if (c.status === 'finished') return { pathname: '/challenges/[id]/results' as const, params: { id: c.id, readonly: '1' } };
  return { pathname: '/challenges/[id]' as const, params: { id: c.id } };
}

/** Challenges home: the two ways to start, what's live, what's waiting, and recent results. */
export function ChallengesHub() {
  const all = useChallenges();
  const now = useNow();
  const { isMobile } = useBreakpoint();
  const live = all.filter((c) => c.status === 'active');
  const lobby = all.filter((c) => c.status === 'lobby');
  const past = all.filter((c) => c.status === 'finished');

  return (
    <ChallengePage>
      <View style={{ gap: 10 }}>
        {!isMobile && <Chip label="Run together, compete together" tone="live" dot style={{ alignSelf: 'flex-start' }} />}
        <Txt variant="hero">
          Challenges
        </Txt>
        <Txt variant={isMobile ? 'body' : 'bodyXl'} color={E.inkMuted} style={{ maxWidth: 640 }}>
          Throw down a quick Davai with friends, or split the crew into teams and paint the city in your colours.
        </Txt>
      </View>

      <View style={[styles.actions, isMobile && { flexDirection: 'column' }]}>
        <ActionCard
          title="Host a Davai"
          body="Quick and casual. Pick a metric and a time window, share the code, go."
          icon="flash"
          tags={['24h · 3 days · 1 week', 'Invite link + QR']}
          colors={[E.lime, '#B8F000']}
          fg={E.onLime}
          onPress={() => router.push('/challenges/quick')}
        />
        <ActionCard
          title="Create Team Challenge"
          body="Red vs Blue (or any colours you like). Every run is drawn on one shared map."
          icon="people"
          tags={['Custom teams', 'Live team map']}
          colors={['#FF5A3C', '#7B4DFF']}
          fg="#fff"
          onPress={() => router.push('/challenges/team')}
        />
      </View>

      <SectionTitle title="Live now" hint={live.length ? `${live.length} challenge${live.length === 1 ? '' : 's'} in progress` : undefined} />
      {live.length ? (
        <View style={styles.list}>
          {live.map((c) => (
            <ChallengeCard key={c.id} challenge={c} now={now} />
          ))}
        </View>
      ) : (
        <EmptyState icon="walk-outline" title="Nothing running yet" body="Start a Davai above and it’ll show up here." />
      )}

      {lobby.length > 0 && (
        <>
          <SectionTitle title="Waiting in the lobby" hint="Share the code, then start when the crew is in." />
          <View style={styles.list}>
            {lobby.map((c) => (
              <ChallengeCard key={c.id} challenge={c} now={now} />
            ))}
          </View>
        </>
      )}

      <SectionTitle
        title="Past challenges"
        right={past.length > 0 ? <ArrowLink label="See all" onPress={() => router.push('/challenges/past')} /> : undefined}
      />
      {past.length ? (
        <View style={styles.list}>
          {past.slice(0, 3).map((c) => (
            <ChallengeCard key={c.id} challenge={c} now={now} />
          ))}
        </View>
      ) : (
        <EmptyState icon="trophy-outline" title="No results yet" body="Finished challenges and their maps are kept here." />
      )}
    </ChallengePage>
  );
}

function ActionCard({
  title,
  body,
  icon,
  tags,
  colors,
  fg,
  onPress,
}: {
  title: string;
  body: string;
  icon: IconName;
  tags: string[];
  colors: [string, string];
  fg: string;
  onPress: () => void;
}) {
  const { isMobile } = useBreakpoint();
  const iconBg = { backgroundColor: fg === '#fff' ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.08)' };
  // Phones: one compact row per action, sized by its text.
  if (isMobile)
    return (
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={title} style={styles.actionRow}>
        <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        <View style={[styles.actionIcon, iconBg]}>
          <Ionicons name={icon} size={20} color={fg} />
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Txt variant="md" color={fg}>
            {title}
          </Txt>
          <Txt variant="caption" color={fg} style={{ opacity: 0.85 }}>
            {body}
          </Txt>
        </View>
        <Ionicons name="chevron-forward" size={18} color={fg} />
      </Pressable>
    );
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      // Web: lift, colour glow, light sweep and icon spring live in global.css ([data-fx]).
      {...fx('card', { fxtone: 'bright' })}
      style={styles.action}>
      <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={StyleSheet.absoluteFill} {...fx('sheen')} />
      <View
        style={[styles.actionIcon, iconBg]}
        {...fx('icon')}>
        <Ionicons name={icon} size={22} color={fg} />
      </View>
      <View style={{ gap: 6, flex: 1 }}>
        <Txt variant="lg" color={fg}>
          {title}
        </Txt>
        <Txt variant="bodySm" color={fg} style={{ opacity: 0.85 }}>
          {body}
        </Txt>
      </View>
      <View style={styles.actionFoot}>
        <View style={styles.tags}>
          {tags.map((t) => (
            <View key={t} style={[styles.tag, { borderColor: fg === '#fff' ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.15)' }]}>
              <Txt variant="label" color={fg}>
                {t}
              </Txt>
            </View>
          ))}
        </View>
        <View style={[styles.go, { backgroundColor: fg }]} {...fx('go')}>
          <Ionicons name="arrow-forward" size={18} color={fg === '#fff' ? E.ink : '#fff'} />
        </View>
      </View>
    </Pressable>
  );
}

/** Summary card used on the hub and the past list. */
export function ChallengeCard({ challenge: c, now }: { challenge: Challenge; now: number | null }) {
  const { isMobile } = useBreakpoint();
  const teams = teamStandings(c);
  const runners = runnerStandings(c);
  const leader = c.kind === 'team' ? teams[0] : null;
  const top = runners[0];
  const running = c.runs.filter(isLive).length;
  const myRank = runners.find((r) => r.runner.id === ME_ID)?.rank;

  return (
    <Pressable
      onPress={() => router.push(challengeHref(c))}
      accessibilityRole="link"
      accessibilityLabel={c.title}
      {...fx('card', { fxtone: 'flat' })}
      style={(s) => [styles.card, (s as { hovered?: boolean }).hovered && { backgroundColor: E.hover }]}>
      <View style={[styles.thumb, isMobile && styles.thumbSmall]}>
        <RouteSketch challenge={c} width={isMobile ? 64 : 92} height={isMobile ? 64 : 92} stroke={1.6} variant="map" />
        {!c.runs.length && (
          <View style={styles.thumbEmpty}>
            <Ionicons name="footsteps-outline" size={18} color={E.inkMuted} />
          </View>
        )}
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
        <View style={styles.chips}>
          <StatusChip challenge={c} now={now} />
          {!isMobile && <MetricChip metric={c.metric} />}
          {!isMobile && c.kind === 'quick' && <Chip label="Quick Davai" tone="soft" icon="flash" />}
        </View>
        <Txt variant="md" raw numberOfLines={1}>
          {c.title}
        </Txt>

        {c.kind === 'team' && teams.length === 2 ? (
          <TeamScoreLine challenge={c} />
        ) : (
          <View style={styles.inline}>
            {!isMobile && <AvatarStack names={c.participantIds.slice(0, 5).map((id) => runnerById(id).name)} size={22} />}
            <Txt variant="caption" color={E.inkMuted}>
              {c.status === 'lobby'
                ? `${c.participantIds.length} joined · code ${c.code}`
                : top && top.stats.runs
                  ? `${top.runner.name.split(' ')[0]} leads · ${fmtScore(c.metric, top.score)}`
                  : `${c.participantIds.length} runners`}
            </Txt>
          </View>
        )}

        <View style={styles.inline}>
          {/* The score bar already shows who won a team challenge. */}
          {c.status === 'finished' ? (
            <Txt variant="caption" color={E.inkMuted}>
              {isMobile ? '' : leader ? `${leader.team.name} won · ` : top ? `${top.runner.name} won · ` : ''}
              {`${fmtDay(c.startsAt)} – ${fmtDay(c.endsAt)}`}
            </Txt>
          ) : (
            <>
              {running > 0 && (
                <Txt variant="caption" color={E.limeInk} style={{ fontFamily: Font.bodyBold }}>
                  {`${running} running now`}
                </Txt>
              )}
              {myRank !== undefined && c.status === 'active' && (
                <Txt variant="caption" color={E.inkMuted}>
                  {`You’re #${myRank}`}
                </Txt>
              )}
            </>
          )}
        </View>
      </View>
      {!isMobile && (
        <View {...fx('go')}>
          <Ionicons name="chevron-forward" size={18} color={E.inkFaint} />
        </View>
      )}
    </Pressable>
  );
}

/** "Red Team 42.1 km ▰▰▰▱▱ 38.0 km Blue Team" */
export function TeamScoreLine({ challenge }: { challenge: Challenge }) {
  const [a, b] = challenge.teams.map((t) => teamStandings(challenge).find((s) => s.team.id === t.id)!);
  const total = Number.isFinite(a.score) && Number.isFinite(b.score) ? a.score + b.score : 0;
  // For pace, the faster (lower) team should get the bigger share.
  const shareA = total <= 0 ? 0.5 : challenge.metric === 'pace' ? b.score / total : a.score / total;
  return (
    <View style={{ gap: 5 }}>
      <View style={styles.between}>
        <Txt variant="caption" raw style={{ fontFamily: Font.bodyBold, color: a.team.color }} numberOfLines={1}>
          {`${a.team.name} · ${fmtScore(challenge.metric, a.score)}`}
        </Txt>
        <Txt variant="caption" raw style={{ fontFamily: Font.bodyBold, color: b.team.color, textAlign: 'right' }} numberOfLines={1}>
          {`${fmtScore(challenge.metric, b.score)} · ${b.team.name}`}
        </Txt>
      </View>
      <View style={styles.tug}>
        <View style={{ flex: Math.max(0.02, shareA), backgroundColor: a.team.color }} />
        <View style={{ flex: Math.max(0.02, 1 - shareA), backgroundColor: b.team.color }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  inline: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  between: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  actions: { flexDirection: 'row', gap: 16 },
  action: {
    flex: 1,
    minHeight: 220,
    padding: 22,
    gap: 16,
    borderRadius: Radius.card,
    overflow: 'hidden',
    boxShadow: Glow.float,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 22,
    overflow: 'hidden',
  },
  actionIcon: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  actionFoot: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, flex: 1 },
  tag: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: Radius.full, borderWidth: 1 },
  go: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },

  list: { gap: 12 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 24,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
    boxShadow: Glow.card,
  },
  thumb: {
    width: 92,
    height: 92,
    borderRadius: 20,
    backgroundColor: E.lavenderBg,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: E.line,
  },
  thumbSmall: { width: 64, height: 64, borderRadius: 16, alignSelf: 'flex-start' },
  thumbEmpty: {
    position: 'absolute',
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: E.card,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: Glow.card,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tug: { flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', gap: 2 },
});
