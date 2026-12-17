import { Ionicons } from '@expo/vector-icons';
import { Link, router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button, Chip, Container, Txt, useBreakpoint } from '@/components/landing/ui';
import { E, isWeb, Radius } from '@/constants/electric';

const PERKS = ['Free to host', 'You approve every guest', 'Live in under 2 minutes'];

export function HostCta() {
  const { isDesktop, isMobile } = useBreakpoint();
  return (
    <Container style={{ paddingVertical: 48 }}>
      <View style={[styles.panel, { padding: isMobile ? 28 : 48 }]}>
        {isWeb && (
          <>
            <View pointerEvents="none" style={[styles.glow, styles.glowCoral]} />
            <View pointerEvents="none" style={[styles.glow, styles.glowViolet]} />
          </>
        )}

        <View style={[styles.row, !isDesktop && { flexDirection: 'column', alignItems: 'flex-start' }]}>
          <View style={[styles.copy, isDesktop && { flex: 1 }]}>
            <Chip label="Next-hour activation" tone="live" dot style={{ alignSelf: 'flex-start' }} />
            <Txt variant="xl" color="#fff">
              Got an empty table, a sound system, or a craving for{' '}
              <Txt variant="xl" color={E.lime}>
                ping pong?
              </Txt>
            </Txt>
            <Txt variant="body" color="rgba(255,255,255,0.7)" style={{ maxWidth: 560 }}>
              Start a Davai in under a minute. Set your group size, the vibe, and we ping nearby night owls
              who are looking for exactly that — tonight.
            </Txt>
            <View style={styles.perks}>
              {PERKS.map((p) => (
                <View key={p} style={styles.perk}>
                  <View style={styles.check}>
                    <Ionicons name="checkmark" size={12} color={E.onLime} />
                  </View>
                  <Txt variant="caption" color="rgba(255,255,255,0.85)">
                    {p}
                  </Txt>
                </View>
              ))}
            </View>
          </View>

          <View style={[styles.actions, isMobile && { width: '100%' }]}>
            <Link href="/host" asChild>
              <Button label="Create Your Drop-in" icon="add" size="lg" />
            </Link>
            <Button label="Read Host Guidelines" kind="glassDark" icon="book-outline" size="lg" onPress={() => router.push('/about')} />
          </View>
        </View>
      </View>
    </Container>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: E.night,
    borderWidth: 1,
    borderColor: E.line,
    borderRadius: Radius.xl,
    overflow: 'hidden',
    position: 'relative',
  },
  glow: { position: 'absolute', width: 420, height: 420, borderRadius: 420 },
  glowCoral: { top: -220, right: -80, backgroundColor: 'rgba(255, 77, 46, 0.45)', filter: 'blur(90px)' },
  glowViolet: { bottom: -260, left: -60, backgroundColor: 'rgba(123, 77, 255, 0.45)', filter: 'blur(90px)' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 40 },
  copy: { gap: 18 },
  perks: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  perk: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  check: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: E.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: { gap: 12, minWidth: 240 },
});
