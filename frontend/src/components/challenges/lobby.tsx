import { Ionicons } from '@expo/vector-icons';
import { Redirect, router } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { ME_ID, runnerById } from '@/components/challenges/mock-data';
import { metricInfo } from '@/components/challenges/scoring';
import { DURATIONS, removeParticipant, simulateJoin, startChallenge, useChallenge } from '@/components/challenges/store';
import { ChallengeNotFound, ChallengePage, LiveDot, PageHeader, Panel, SectionTitle } from '@/components/challenges/ui';
import { Avatar, Button, Chip, Txt, useBreakpoint } from '@/components/landing/ui';
import { E, Font, Radius } from '@/constants/electric';
import { Pressable } from '@/i18n/ui';

/** Fake joins stop at this many people. */
const DEMO_CAP = 8;

/** Host a Davai, step 3: who's in. Joins are simulated until the backend sends real ones. */
export function LobbyScreen({ id }: { id: string }) {
  const ch = useChallenge(id);
  const { isMobile } = useBreakpoint();
  const count = ch?.participantIds.length ?? 0;
  const waiting = ch?.status === 'lobby' && count < DEMO_CAP;

  useEffect(() => {
    if (!waiting) return;
    const t = setTimeout(() => simulateJoin(id), 1600 + Math.random() * 1800);
    return () => clearTimeout(t);
  }, [id, waiting, count]);

  if (!ch) return <ChallengeNotFound />;
  if (ch.status !== 'lobby') return <Redirect href={{ pathname: '/challenges/[id]', params: { id } }} />;

  const start = () => {
    startChallenge(id);
    router.replace({ pathname: '/challenges/[id]', params: { id } });
  };
  const duration = DURATIONS.find((d) => d.key === ch.durationKey)?.label ?? 'Custom';

  return (
    <ChallengePage
      maxWidth={860}
      actions={
        <>
          <Button
            label="Invite more"
            kind="ghost"
            icon="qr-code-outline"
            onPress={() => router.push({ pathname: '/challenges/[id]/invite', params: { id } })}
            style={{ flex: isMobile ? 1 : undefined }}
          />
          {!isMobile && <View style={{ flex: 1 }} />}
          <Button
            label={count < 2 ? 'Waiting for runners…' : 'Start challenge'}
            icon="flag"
            disabled={count < 2}
            onPress={start}
            style={[{ flex: isMobile ? 1 : undefined }, count < 2 && { opacity: 0.5 }]}
          />
        </>
      }>
      <PageHeader
        eyebrow={<Chip label="Lobby" tone="vibe" icon="people" />}
        title={ch.title}
        rawTitle
        subtitle="Share the code, wait for the crew, then start the clock."
      />

      <View style={[styles.facts, isMobile && { flexDirection: 'column' }]}>
        <Fact icon="key-outline" label="Code" value={ch.code} raw />
        <Fact icon="time-outline" label="Duration" value={duration} />
        <Fact icon="podium-outline" label="Scoring" value={metricInfo(ch.metric).label} />
      </View>

      <Panel>
        <SectionTitle
          title={`${count} in the lobby`}
          hint="People appear here as they redeem your code."
          right={
            waiting ? (
              <View style={styles.inline}>
                <LiveDot />
                <Txt variant="label" color={E.limeInk}>
                  Listening
                </Txt>
              </View>
            ) : undefined
          }
        />
        <View style={styles.people}>
          {ch.participantIds.map((pid) => {
            const r = runnerById(pid);
            const host = pid === ch.hostId;
            return (
              <View key={pid} style={[styles.person, isMobile && { flexBasis: '100%' }]}>
                <Avatar name={r.name} size={40} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Txt variant="bodySm" raw style={{ fontFamily: Font.bodyBold }} numberOfLines={1}>
                    {r.name}
                  </Txt>
                  <Txt variant="caption" raw color={E.inkMuted} numberOfLines={1}>
                    {`@${r.handle}`}
                  </Txt>
                </View>
                {host ? (
                  <Chip label="Host" tone="ink" />
                ) : pid === ME_ID ? (
                  <Chip label="You" tone="ink" />
                ) : (
                  <Pressable accessibilityLabel={`Remove ${r.name}`} onPress={() => removeParticipant(id, pid)} style={styles.remove}>
                    <Ionicons name="close" size={16} color={E.inkMuted} />
                  </Pressable>
                )}
              </View>
            );
          })}
          {waiting && (
            <View style={[styles.person, styles.ghost, isMobile && { flexBasis: '100%' }]}>
              <View style={styles.ghostAvatar}>
                <Ionicons name="hourglass-outline" size={16} color={E.inkFaint} />
              </View>
              <Txt variant="caption" color={E.inkFaint}>
                Waiting for the next runner…
              </Txt>
            </View>
          )}
        </View>
      </Panel>
    </ChallengePage>
  );
}

function Fact({ icon, label, value, raw }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; value: string; raw?: boolean }) {
  return (
    <View style={styles.fact}>
      <View style={styles.factIcon}>
        <Ionicons name={icon} size={16} color={E.violetInk} />
      </View>
      <View>
        <Txt variant="label" color={E.inkMuted}>
          {label}
        </Txt>
        <Txt variant="bodySm" raw={raw} style={{ fontFamily: Font.bodyBold }}>
          {value}
        </Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  inline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  facts: { flexDirection: 'row', gap: 12 },
  fact: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 20,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
  },
  factIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: E.violetSoft, alignItems: 'center', justifyContent: 'center' },
  people: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  person: {
    flexBasis: '48%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderRadius: 18,
    backgroundColor: E.lavenderBg,
  },
  ghost: { backgroundColor: 'transparent', borderWidth: 1.5, borderStyle: 'dashed', borderColor: E.lineStrong },
  ghostAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: E.inkTint, alignItems: 'center', justifyContent: 'center' },
  remove: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: E.card },
  radius: { borderRadius: Radius.full },
});
