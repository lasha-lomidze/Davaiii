import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ArrowLink, Card, Chip, Container, Grid, type IconName, Txt, useBreakpoint } from '@/components/landing/ui';
import { E, Glow } from '@/constants/electric';

type Pillar = {
  icon: IconName;
  kicker: string;
  title: string;
  body: string;
  link: string;
  to: '/discover' | '/about' | '/map';
  accent: string;
  iconColor: string;
  glow: string;
  tint: string;
};

const PILLARS: Pillar[] = [
  {
    icon: 'flash',
    kicker: 'Low commitment',
    title: 'Spontaneous Drop-ins',
    body: 'Everything starts within 24 hours. No calendars, no RSVPs three weeks out — just a pulse on what is good right now, a few streets away.',
    link: 'See what is live',
    to: '/map',
    accent: E.coralFill,
    iconColor: '#fff',
    glow: Glow.coral,
    tint: E.coralSoft,
  },
  {
    icon: 'shield-checkmark',
    kicker: 'Peace of mind',
    title: 'Vetted & Safe Circles',
    body: 'Every host is ID-verified and community-rated. Small capacity caps, women-only and queer-friendly circles, and a one-tap safety check-in.',
    link: 'How we keep it safe',
    to: '/about',
    accent: E.lime,
    iconColor: E.onLime,
    glow: Glow.lime,
    tint: E.limeSoft,
  },
  {
    icon: 'hand-left',
    kicker: 'Frictionless',
    title: 'One-Click “I’m In”',
    body: 'Tap once and you are on the list. The host gets your vibe card, you get the exact address and a group thread that disappears after the night.',
    link: 'Try it tonight',
    to: '/discover',
    accent: E.violet,
    iconColor: '#fff',
    glow: Glow.violet,
    tint: E.violetSoft,
  },
];

export function Triad() {
  const { isDesktop } = useBreakpoint();
  return (
    <Container style={styles.section}>
      <View style={styles.head}>
        <Chip label="The life-changer in 3 steps" tone="vibe" style={{ alignSelf: 'center' }} />
        <Txt variant="xl" style={styles.center}>
          The Davai Triad
        </Txt>
        <Txt variant="body" color={E.inkMuted} style={[styles.center, { maxWidth: 560 }]}>
          Real-life magic happens when planning friction drops to zero. We built an engine that turns
          free evenings into unforgettable memories.
        </Txt>
      </View>

      <Grid columns={isDesktop ? 3 : 1}>
        {PILLARS.map((p) => (
          <Card key={p.title} style={styles.card}>
            <View style={[styles.cardTint, { backgroundColor: p.tint }]} />
            <View style={[styles.icon, { backgroundColor: p.accent, boxShadow: p.glow }]}>
              <Ionicons name={p.icon} size={22} color={p.iconColor} />
            </View>
            <View style={{ gap: 6 }}>
              <Txt variant="label" color={E.inkFaint}>
                {p.kicker}
              </Txt>
              <Txt variant="lg">{p.title}</Txt>
            </View>
            <Txt variant="bodySm" color={E.inkMuted}>
              {p.body}
            </Txt>
            <View style={{ marginTop: 'auto' }}>
              <ArrowLink label={p.link} onPress={() => router.push(p.to)} color={p.accent === E.lime ? E.limeInk : p.accent === E.violet ? E.violetInk : E.coralInk} />
            </View>
          </Card>
        ))}
      </Grid>
    </Container>
  );
}

const styles = StyleSheet.create({
  section: { paddingVertical: 64 },
  head: { alignItems: 'center', gap: 14, marginBottom: 40 },
  center: { textAlign: 'center' },
  card: { padding: 28, gap: 18, height: '100%', overflow: 'hidden', minHeight: 280 },
  cardTint: { position: 'absolute', top: -60, right: -60, width: 160, height: 160, borderRadius: 80 },
  icon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
