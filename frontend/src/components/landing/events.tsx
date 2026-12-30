import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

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
import { cityEvents, type FeedEvent, vibeLabel } from '@/components/discover/data';
import { E, Font, Glow, Radius } from '@/constants/electric';
import { useCity } from '@/hooks/use-neighborhood';
import { useSaved } from '@/hooks/use-saved';
import { Pressable } from '@/i18n/ui';

type DropIn = {
  id: string;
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

const SQUAD_LABEL = { intimate: 'Intimate', medium: 'Medium group', party: 'Party' } as const;

function toDropIn(e: FeedEvent): DropIn {
  const live = e.startsIn <= 0;
  return {
    id: e.id,
    title: e.title,
    image: e.image,
    status: live
      ? { label: 'Live now', tone: 'live' }
      : e.spotsLeft <= 4
        ? { label: `${e.spotsLeft} spot${e.spotsLeft === 1 ? '' : 's'} left`, tone: 'coral' }
        : { label: e.time, tone: 'ink' },
    time: e.time,
    host: e.host,
    hood: e.hood,
    vibes: [vibeLabel(e.vibe), SQUAD_LABEL[e.squad]],
    going: e.going,
    goingCount: e.goingCount,
    price: e.free ? 'Free' : (e.price ?? ''),
    priceNote: e.instant ? 'Instant join' : 'Host approves',
    cta: e.instant ? 'primary' : 'ink',
  };
}

function DropInCard({ item, index }: { item: DropIn; index: number }) {
  const [saved, toggleSaved] = useSaved(item.id);
  const open = () => router.push({ pathname: '/event/[id]', params: { id: item.id } });
  return (
    <Pressable
      onPress={open}
      accessibilityRole="link"
      accessibilityLabel={item.title}
      // Web: the hover lift, glow and photo zoom are eased in global.css ([data-dropcard]).
      {...({ dataSet: { dropcard: 'card', dropindex: String(index) } } as object)}
      style={styles.card}>
      <View style={styles.media}>
        <View style={StyleSheet.absoluteFill} {...({ dataSet: { dropcard: 'photo' } } as object)}>
          <Image source={item.image} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} />
        </View>
        <View style={styles.mediaShade} {...({ dataSet: { dropcard: 'shade' } } as object)} />
        <View style={styles.mediaTop}>
          <Chip
            label={item.status.label}
            tone={item.status.tone === 'coral' ? 'glass' : item.status.tone}
            dot={item.status.tone === 'live'}
            icon={item.status.tone === 'coral' ? 'flame' : undefined}
          />
          <Pressable
            onPress={(e) => {
              e.stopPropagation(); // like only; don't also open the card
              toggleSaved();
            }}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={saved ? 'Remove from saved' : 'Save'}
            accessibilityState={{ selected: saved }}
            {...({ dataSet: { dropcard: 'save' } } as object)}
            style={styles.save}>
            <Ionicons name={saved ? 'heart' : 'heart-outline'} size={16} color={saved ? E.coralFill : E.ink} />
          </Pressable>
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
          <View style={styles.price}>
            <Txt variant="label" color={E.inkFaint}>
              {item.priceNote}
            </Txt>
            <Txt variant="lg">{item.price}</Txt>
          </View>
          <Button
            label={item.cta === 'primary' ? 'Drop in' : 'Request Spot'}
            kind={item.cta}
            size="sm"
            icon="arrow-forward"
            onPress={open}
            style={styles.cta}
          />
        </View>
      </View>
    </Pressable>
  );
}

export function HappeningTonight() {
  const { isDesktop, isTablet } = useBreakpoint();
  const [city] = useCity();
  const events = cityEvents(city);
  const picks = [...events].sort((a, b) => a.startsIn - b.startsIn).slice(0, 3).map(toDropIn);
  return (
    <Container style={styles.section}>
      <View style={styles.header}>
        <View style={{ gap: 10, flexShrink: 1 }}>
          <Eyebrow label="Live now" tone="live" />
          <Txt variant="xl">Happening Tonight in {city}</Txt>
        </View>
        <ArrowLink
          label={`Explore all ${events.length} gatherings`}
          onPress={() => router.push('/discover')}
        />
      </View>
      <Grid columns={isDesktop ? 3 : isTablet ? 2 : 1}>
        {picks.map((d, i) => (
          <DropInCard key={d.title} item={d} index={i} />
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
  media: { height: 200, borderRadius: 20, overflow: 'hidden', backgroundColor: E.media },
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
    backgroundColor: E.glass,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { paddingHorizontal: 8, paddingBottom: 8, gap: 14, flexGrow: 1 },
  hostRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  time: { flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: 'auto' },
  vibes: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  going: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  // Side by side when both fit; otherwise the button drops below and fills the row.
  price: { flexGrow: 999 },
  cta: { flexGrow: 1 },
  footer: {
    flexWrap: 'wrap',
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
