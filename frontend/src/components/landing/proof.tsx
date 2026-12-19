import { Ionicons } from '@expo/vector-icons';
import { type ComponentRef, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { AnimatedStat } from '@/components/landing/animated-stat';
import { Avatar, Card, Chip, Container, Grid, Txt, useBreakpoint } from '@/components/landing/ui';
import { E, Font, Glow, Radius } from '@/constants/electric';
import { MaxContentWidth } from '@/constants/theme';
import { useInView } from '@/hooks/use-in-view';

/* ---------- Stats strip (hero numbers, not a chart) ---------- */

const STATS = [
  { value: 12400, suffix: '+', label: 'Spontaneous drop-ins hosted', accent: E.coralFill },
  { value: 6, label: 'Cities buzzing — and counting', accent: E.violet },
  { value: 96, suffix: '%', label: 'Would drop in again within a week', accent: E.limeInk },
];

export function Stats() {
  const { isMobile, width, gutter } = useBreakpoint();
  // Three columns: size the figures so the longest one ("12,400+", about 6.8em wide) fits its column.
  const column = (Math.min(width, MaxContentWidth) - gutter * 2) / 3 - 24;
  const size = Math.min(56, Math.floor(column / 6.8));
  const figure = !isMobile && { fontSize: size, lineHeight: Math.round(size * 1.1) };
  const ref = useRef<ComponentRef<typeof View>>(null);
  const inView = useInView(ref);
  return (
    <Container style={{ paddingVertical: 32 }}>
      {/* collapsable={false} keeps the wrapper measurable on Android */}
      <View ref={ref} collapsable={false}>
        <Card style={[styles.stats, isMobile && { flexDirection: 'column' }]}>
          {STATS.map((s, i) => (
            <View
              key={s.label}
              style={[
                styles.stat,
                i > 0 && (isMobile ? styles.statDividerTop : styles.statDividerLeft),
              ]}>
              <View style={[styles.statBar, { backgroundColor: s.accent }]} />
              <AnimatedStat value={s.value} suffix={s.suffix} start={inView} style={[styles.statValue, figure]} />
              <Txt variant="bodySm" color={E.inkMuted} style={{ textAlign: 'center' }}>
                {s.label}
              </Txt>
            </View>
          ))}
        </Card>
      </View>
    </Container>
  );
}

/* ---------- Testimonials ---------- */

const QUOTES = [
  {
    quote:
      '“I moved to Berlin knowing nobody. Dropped into an impromptu rooftop jam on a Tuesday and four of those strangers are now my Sunday brunch crew.”',
    name: 'Julian Weber',
    role: 'Architect · Kreuzberg',
    tag: 'Rooftop Jam',
  },
  {
    quote:
      '“Hosting a Davai is a no-brainer. I had a spare table, some vinyl and a pot of ramen. Eight people showed up — the best Thursday I have had all year.”',
    name: 'Lena Lindqvist',
    role: 'Host · Friedrichshain',
    tag: 'Supper Club',
  },
  {
    quote:
      '“The 30-minute window is genius. People who show up are actually present. No flaking, no endless group chats — just real faces and real chemistry.”',
    name: 'Sina Mansour',
    role: 'Photographer · Neukölln',
    tag: 'Photo Walk',
  },
];

export function Testimonials() {
  const { isDesktop } = useBreakpoint();
  return (
    <Container style={styles.section}>
      <View style={styles.head}>
        <Chip label="Real stories" tone="live" dot style={{ alignSelf: 'center' }} />
        <Txt variant="xl" style={{ textAlign: 'center' }}>
          Real Life Beats The Feed
        </Txt>
      </View>
      <Grid columns={isDesktop ? 3 : 1}>
        {QUOTES.map((q, i) => (
          <Card key={q.name} style={[styles.quoteCard, i === 1 && isDesktop && { marginTop: 24 }]}>
            <View style={styles.stars}>
              {Array.from({ length: 5 }).map((_, s) => (
                <Ionicons key={s} name="star" size={14} color={E.coralFill} />
              ))}
            </View>
            <Txt variant="body" style={{ fontFamily: Font.bodySemi }}>
              {q.quote}
            </Txt>
            <View style={styles.author}>
              <Avatar name={q.name} size={40} />
              <View style={styles.authorName}>
                <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }}>
                  {q.name}
                </Txt>
                <Txt variant="caption" color={E.inkMuted}>
                  {q.role}
                </Txt>
              </View>
              <Chip label={q.tag} tone="vibe" />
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

  stats: { flexDirection: 'row', paddingVertical: 12, overflow: 'hidden' },
  stat: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 28, paddingHorizontal: 12 },
  statDividerLeft: { borderLeftWidth: 1, borderLeftColor: E.line },
  statDividerTop: { borderTopWidth: 1, borderTopColor: E.line },
  statBar: { width: 28, height: 4, borderRadius: Radius.full, marginBottom: 6 },
  statValue: { textAlign: 'center' },

  quoteCard: { padding: 28, gap: 20, boxShadow: Glow.card },
  stars: { flexDirection: 'row', gap: 2 },
  // Wide enough for a name; the tag wraps under it when the card is narrow.
  authorName: { flexGrow: 1, flexShrink: 1, flexBasis: 130 },
  author: {
    flexWrap: 'wrap',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 'auto',
    paddingTop: 18,
    borderTopWidth: 1,
    borderTopColor: E.line,
  },
});
