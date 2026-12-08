import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  ArrowLink,
  Avatar,
  AvatarStack,
  Button,
  Chip,
  Container,
  Eyebrow,
  Grid,
  Txt,
  useBreakpoint,
} from '@/components/landing/ui';
import { E, Font, Glow, Radius } from '@/constants/electric';

type DropIn = {
  title: string;
  image: string;
  status: { label: string; tone: 'live' | 'coral' | 'ink' };
  time: string;
  host: string;
  hood: string;
  vibes: string[];
  going: string[];
  goingCount: number;
  price: string;
  priceNote: string;
  cta: 'primary' | 'ink';
};

const DROP_INS: DropIn[] = [
  {
    title: 'Lo-Fi Beats & Natural Wine on a Kreuzberg Canal Rooftop',
    image: 'https://picsum.photos/seed/davai-rooftop/800/560',
    status: { label: '4 spots left', tone: 'coral' },
    time: 'Starts 20:30',
    host: 'Paula K.',
    hood: 'Kreuzberg',
    vibes: ['Chill', 'Natural Wine', 'Sunset'],
    going: ['Mira S', 'Jonas T', 'Ada L'],
    goingCount: 14,
    price: 'Free',
    priceNote: 'BYOB welcome',
    cta: 'primary',
  },
  {
    title: 'Secret Analog Synth Jam & Modular Synthesizer Workshop',
    image: 'https://picsum.photos/seed/davai-synth/800/560',
    status: { label: 'Live now', tone: 'live' },
    time: 'Ongoing · till 01:00',
    host: 'Ilya V.',
    hood: 'Neukölln',
    vibes: ['Underground', 'Music', 'Nerdy'],
    going: ['Tom R', 'Sena K', 'Lou B'],
    goingCount: 23,
    price: '€6',
    priceNote: 'Cables provided',
    cta: 'primary',
  },
  {
    title: 'Midnight Ramen & New-Tokyo Cinema Marathon',
    image: 'https://picsum.photos/seed/davai-cinema/800/560',
    status: { label: 'Starts 22:00', tone: 'ink' },
    time: 'Starts 22:00',
    host: 'Kenji M.',
    hood: 'Friedrichshain',
    vibes: ['Cozy', 'Film', 'Late Night'],
    going: ['Nora P', 'Eli W'],
    goingCount: 9,
    price: '€4',
    priceNote: 'Ramen included',
    cta: 'ink',
  },
];

function DropInCard({ item }: { item: DropIn }) {
  return (
    <Pressable
      style={(state) => {
        const hovered = (state as { hovered?: boolean }).hovered;
        return [
          styles.card,
          hovered && {
            transform: [{ translateY: -4 }, { rotate: '-0.4deg' }],
            borderColor: 'rgba(13, 14, 21, 0.15)',
            boxShadow: Glow.cardHover,
          },
        ];
      }}>
      <View style={styles.media}>
        <Image source={item.image} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
        <View style={styles.mediaShade} />
        <View style={styles.mediaTop}>
          <Chip
            label={item.status.label}
            tone={item.status.tone === 'coral' ? 'glass' : item.status.tone}
            dot={item.status.tone === 'live'}
            icon={item.status.tone === 'coral' ? 'flame' : undefined}
          />
          <View style={styles.save}>
            <Ionicons name="heart-outline" size={16} color={E.ink} />
          </View>
        </View>
        <View style={styles.mediaBottom}>
          <Chip label={item.hood} tone="glass" icon="location" />
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.hostRow}>
          <Avatar name={item.host} size={26} />
          <Txt variant="caption" color={E.inkMuted}>
            Hosted by <Txt variant="caption" style={{ fontFamily: Font.bodyBold }}>{item.host}</Txt>
          </Txt>
          <View style={styles.time}>
            <Ionicons name="time-outline" size={12} color={E.inkMuted} />
            <Txt variant="caption" color={E.inkMuted}>
              {item.time}
            </Txt>
          </View>
        </View>

        <Txt variant="md" numberOfLines={2} style={{ minHeight: 52 }}>
          {item.title}
        </Txt>

        <View style={styles.vibes}>
          {item.vibes.map((v) => (
            <Chip key={v} label={v} tone="vibe" />
          ))}
        </View>

        <View style={styles.going}>
          <AvatarStack names={item.going} size={24} />
          <Txt variant="caption" color={E.inkMuted}>
            +{item.goingCount} going
          </Txt>
        </View>

        <View style={styles.footer}>
          <View>
            <Txt variant="label" color={E.inkFaint}>
              {item.priceNote}
            </Txt>
            <Txt variant="lg">{item.price}</Txt>
          </View>
          <Button
            label={item.cta === 'primary' ? 'Request Drop-in' : 'Join Waitlist'}
            kind={item.cta}
            size="sm"
            icon="arrow-forward"
          />
        </View>
      </View>
    </Pressable>
  );
}

export function HappeningTonight() {
  const { isDesktop, isTablet } = useBreakpoint();
  return (
    <Container style={styles.section}>
      <View style={styles.header}>
        <View style={{ gap: 10, flexShrink: 1 }}>
          <Eyebrow label="Live now" tone="live" />
          <Txt variant="xl">Happening Tonight in Berlin</Txt>
        </View>
        <ArrowLink label="Explore all 128 gatherings" />
      </View>
      <Grid columns={isDesktop ? 3 : isTablet ? 2 : 1}>
        {DROP_INS.map((d) => (
          <DropInCard key={d.title} item={d} />
        ))}
      </Grid>
    </Container>
  );
}

const styles = StyleSheet.create({
  section: { paddingVertical: 48 },
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 16,
    marginBottom: 28,
  },
  card: {
    backgroundColor: E.card,
    borderRadius: Radius.card,
    borderWidth: 1,
    borderColor: E.line,
    boxShadow: Glow.card,
    padding: 10,
    gap: 16,
    height: '100%',
  },
  media: { height: 200, borderRadius: 20, overflow: 'hidden', backgroundColor: '#2A1F3D' },
  mediaShade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(13, 14, 21, 0.12)' },
  mediaTop: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  mediaBottom: { position: 'absolute', left: 12, bottom: 12 },
  save: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.88)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { paddingHorizontal: 8, paddingBottom: 8, gap: 14, flexGrow: 1 },
  hostRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  time: { flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: 'auto' },
  vibes: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  going: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  footer: {
    marginTop: 'auto',
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: E.line,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
});
