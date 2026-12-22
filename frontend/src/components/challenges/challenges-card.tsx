import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { challengeHref, TeamScoreLine } from '@/components/challenges/hub';
import { ME_ID } from '@/components/challenges/mock-data';
import { isLive, runnerStandings } from '@/components/challenges/scoring';
import { useChallenges } from '@/components/challenges/store';
import { PulseDot, Txt } from '@/components/landing/ui';
import { E, Font, Radius } from '@/constants/electric';
import { Pressable } from '@/i18n/ui';

/**
 * Compact entry to Challenges for the phone profile: the challenge you're in right now,
 * or a nudge to start one. Challenges have no tab of their own on phones.
 */
export function ChallengesCard() {
  const all = useChallenges();
  const mine = all.filter((c) => c.status !== 'finished' && c.participantIds.includes(ME_ID));
  const current = mine.find((c) => c.status === 'active') ?? mine[0];
  const running = current ? current.runs.filter(isLive).length : 0;
  const rank = current ? runnerStandings(current).find((r) => r.runner.id === ME_ID)?.rank : undefined;

  return (
    <View style={styles.card}>
      <Pressable onPress={() => router.push('/challenges')} style={styles.head} accessibilityRole="link">
        <View style={styles.icon}>
          <Ionicons name="trophy" size={16} color={E.onLime} />
        </View>
        <View style={{ flex: 1 }}>
          <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }}>
            Your challenges
          </Txt>
          <Txt variant="caption" color={E.inkMuted}>
            {mine.length ? `${mine.length} in progress` : 'Race your friends this week'}
          </Txt>
        </View>
        <Txt variant="caption" color={E.coralInk} style={{ fontFamily: Font.bodyBold }}>
          See all
        </Txt>
        <Ionicons name="chevron-forward" size={14} color={E.coralInk} />
      </Pressable>

      {current ? (
        <Pressable onPress={() => router.push(challengeHref(current))} style={styles.current} accessibilityRole="link">
          <View style={styles.row}>
            <Txt variant="bodySm" raw style={{ fontFamily: Font.bodyBold, flex: 1 }} numberOfLines={1}>
              {current.title}
            </Txt>
            {running > 0 && (
              <View style={styles.live}>
                <PulseDot color={E.onLime} size={6} />
                <Txt variant="label" color={E.onLime}>
                  {`${running} running`}
                </Txt>
              </View>
            )}
          </View>
          {current.kind === 'team' && current.teams.length === 2 ? (
            <TeamScoreLine challenge={current} />
          ) : (
            <Txt variant="caption" color={E.inkMuted}>
              {current.status === 'lobby' ? `In the lobby · code ${current.code}` : rank ? `You’re #${rank}` : ''}
            </Txt>
          )}
        </Pressable>
      ) : (
        <View style={styles.row}>
          <Pressable onPress={() => router.push('/challenges/quick')} style={[styles.start, { backgroundColor: E.lime }]}>
            <Ionicons name="flash" size={14} color={E.onLime} />
            <Txt variant="caption" color={E.onLime} style={{ fontFamily: Font.bodyBold }}>
              Host a Davai run
            </Txt>
          </Pressable>
          <Pressable onPress={() => router.push('/challenges/team')} style={[styles.start, { backgroundColor: E.violetSoft }]}>
            <Ionicons name="people" size={14} color={E.violetInk} />
            <Txt variant="caption" color={E.violetInk} style={{ fontFamily: Font.bodyBold }}>
              Team challenge
            </Txt>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12, padding: 14, borderRadius: 22, backgroundColor: E.card, borderWidth: 1, borderColor: E.line },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  icon: { width: 32, height: 32, borderRadius: 16, backgroundColor: E.lime, alignItems: 'center', justifyContent: 'center' },
  current: { gap: 8, padding: 12, borderRadius: 16, backgroundColor: E.lavenderBg },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  live: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, paddingVertical: 4, borderRadius: Radius.full, backgroundColor: E.lime },
  start: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: Radius.full },
});
