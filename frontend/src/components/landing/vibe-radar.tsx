import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { type ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { cityEvents, type FeedEvent } from '@/components/discover/data';
import { CITY_CENTER, eventGeo, fuzzedCenter } from '@/components/discover/geo';
import { AvatarStack, Card, Container, Eyebrow, PulseDot, Txt, useBreakpoint } from '@/components/landing/ui';
import { type MapMarker, StreetMap } from '@/components/street-map';
import { E, Font, Glow, Radius } from '@/constants/electric';
import { useCity } from '@/hooks/use-neighborhood';
import { Pressable } from '@/i18n/ui';
import { useT } from '@/i18n/language';

/* ---------- Live heat map ---------- */

/** Busiest neighborhood = most going across its events. */
function hotspot(events: FeedEvent[]) {
  const byHood = new Map<string, { going: number; drops: number }>();
  for (const e of events) {
    const h = byHood.get(e.hood) ?? { going: 0, drops: 0 };
    byHood.set(e.hood, { going: h.going + e.goingCount, drops: h.drops + 1 });
  }
  return [...byHood].sort((a, b) => b[1].going - a[1].going)[0];
}

function useMinutesSince() {
  const [mins, setMins] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setMins((m) => m + 1), 60_000);
    return () => clearInterval(t);
  }, []);
  return mins;
}

function HeatMap({ height }: { height: number }) {
  const [city] = useCity();
  const events = useMemo(() => cityEvents(city), [city]);
  const mins = useMinutesSince();

  const { center, markers, hot, inRadius } = useMemo(() => {
    // Public map: only fuzzed areas, never exact addresses.
    const spots = events.map((e) => ({ e, at: fuzzedCenter(e.id, eventGeo(e.id, e.city)) }));
    const maxGoing = Math.max(1, ...events.map((e) => e.goingCount));
    const heat: MapMarker[] = spots.map(({ e, at }) => ({
      kind: 'heat',
      at,
      radiusMeters: 450 + e.goingCount * 25,
      intensity: e.goingCount / maxGoing,
    }));
    // Label the two events starting soonest so the map reads at a glance.
    const soonest = [...events].sort((a, b) => a.startsIn - b.startsIn).slice(0, 2).map((e) => e.id);
    const drops: MapMarker[] = spots.map(({ e, at }) => ({
      kind: 'drop',
      at,
      label: soonest.includes(e.id) ? e.title.split(/[:&,]/)[0].trim() : undefined,
      color: e.startsIn <= 0 ? E.coralFill : E.violet,
      onPress: () => router.push({ pathname: '/event/[id]', params: { id: e.id } }),
    }));
    const c = spots.length
      ? {
          lat: spots.reduce((s, x) => s + x.at.lat, 0) / spots.length,
          lng: spots.reduce((s, x) => s + x.at.lng, 0) / spots.length,
        }
      : CITY_CENTER[city];
    return {
      center: c,
      markers: [...heat, ...drops],
      hot: hotspot(events),
      inRadius: events.reduce((s, e) => s + e.goingCount, 0),
    };
  }, [events, city]);

  return (
    <View style={{ gap: 12 }}>
      <View style={styles.mapHead}>
        <View style={styles.inline}>
          <PulseDot color={E.limeInk} size={8} />
          <Txt variant="label">Live heat map simulation</Txt>
        </View>
        <Txt variant="caption" color={E.inkFaint}>
          {mins === 0 ? 'Updated just now' : `Updated ${mins} min${mins === 1 ? '' : 's'} ago`}
        </Txt>
      </View>
      <StreetMap
        key={city}
        center={center}
        initialZoom={12}
        height={height}
        markers={markers}
      />
      {/* Under the map, so they never cover a pin. */}
      <View style={styles.mapChips}>
        {hot && (
          <View style={styles.mapChip}>
            <View style={styles.hotDot} />
            <Txt variant="caption" style={{ fontFamily: Font.bodyBold }} numberOfLines={2}>
              Hotspot: {hot[0]} ({hot[1].drops} active drop{hot[1].drops === 1 ? '' : 's'})
            </Txt>
          </View>
        )}
        <View style={styles.mapChip}>
          <Ionicons name="people" size={13} color={E.limeInk} />
          <Txt variant="caption" style={{ fontFamily: Font.bodyBold }}>
            {inRadius} Davaiiers in radius
          </Txt>
        </View>
      </View>
    </View>
  );
}

/* ---------- Peak spontaneity hours (illustrative) ---------- */

const HOURS = [
  { h: '16', v: 18 },
  { h: '17', v: 22 },
  { h: '18', v: 30 },
  { h: '19', v: 52 },
  { h: '20', v: 64 },
  { h: '21', v: 46 },
  { h: '22', v: 78 },
  { h: '23', v: 60 },
];
const MAX = Math.max(...HOURS.map((d) => d.v));
const AXIS = new Set(['16', '19', '21', '23']);

function barColor(v: number) {
  const t = v / MAX;
  if (t > 0.9) return E.coral;
  if (t > 0.7) return E.coralFill;
  if (t > 0.6) return E.coralSoft;
  if (t > 0.45) return E.lime;
  return E.ground;
}

/** RN Web passes `dataSet` through as data-* attributes; the chart's motion lives in global.css. */
const ds = (data: Record<string, string>) => ({ dataSet: data }) as object;

/** True once the element has scrolled into view (web); always true on native. */
function useInView<T>() {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(Platform.OS !== 'web');
  useEffect(() => {
    const node = ref.current as unknown as Element | null;
    if (Platform.OS !== 'web' || !node || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);
  return [ref, inView] as const;
}

function PeakHours() {
  const t = useT();
  const [hover, setHover] = useState<string | null>(null);
  const [city] = useCity();
  const [plotRef, inView] = useInView<ComponentRef<typeof View>>();
  const shown = HOURS.find((d) => d.h === hover);
  const label = shown ? `${shown.v} drops at ${shown.h}:00` : '19:00 – 23:30';

  return (
    <View style={styles.chartCard}>
      <View style={styles.chartHead}>
        <View style={{ flexShrink: 1 }}>
          <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }}>
            Peak Spontaneity Hours
          </Txt>
          <Txt variant="caption" color={E.inkFaint}>
            Typical Friday in {city} · illustrative
          </Txt>
        </View>
        {/* Re-keyed per label, so each change fades in fresh. */}
        <View key={label} {...ds({ peak: 'label' })}>
          <Txt variant="label" color={E.coralInk}>
            {label}
          </Txt>
        </View>
      </View>

      <View
        ref={plotRef}
        style={styles.plot}
        accessibilityLabel={t('Bar chart of spontaneous drops per hour, peaking at 22:00')}
        {...ds({ peak: 'plot', peakin: String(inView), peakhover: String(!!hover) })}>
        {HOURS.map((d) => {
          const active = hover === d.h;
          const color = barColor(d.v);
          const pct = (d.v / MAX) * 100;
          return (
            <Pressable
              key={d.h}
              onHoverIn={() => setHover(d.h)}
              onHoverOut={() => setHover(null)}
              onPressIn={() => setHover(d.h)}
              style={styles.barSlot}>
              <View
                style={[
                  styles.bar,
                  { height: `${pct}%`, backgroundColor: color },
                  color === E.lime && { boxShadow: Glow.lime },
                ]}
                {...ds({ peak: 'bar', active: String(active), top: String(d.v === MAX) })}
              />
              <View
                pointerEvents="none"
                // Web fades it in via CSS; native just shows / hides it.
                style={[styles.bubble, { bottom: `${pct}%` }, Platform.OS !== 'web' && { opacity: active ? 1 : 0 }]}
                {...ds({ peak: 'bubble', active: String(active) })}>
                <Txt variant="label" color="#fff" style={{ fontFamily: Font.bodyHeavy }}>
                  {d.v}
                </Txt>
              </View>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.axis}>
        {HOURS.map((d) => {
          const active = hover === d.h;
          return (
            <Txt key={d.h} variant="label" color={active ? E.coralInk : E.inkFaint} style={styles.tick}>
              {AXIS.has(d.h) || active ? `${d.h}:00` : ''}
            </Txt>
          );
        })}
      </View>
    </View>
  );
}

/* ---------- Section ---------- */

export function VibeRadar() {
  const { isDesktop, isMobile } = useBreakpoint();
  const [city] = useCity();
  const joinedToday = cityEvents(city).reduce((s, e) => s + e.goingCount, 0);

  return (
    <Container style={styles.section}>
      <Card style={[styles.shell, !isDesktop && styles.shellStacked, isMobile && { padding: 14 }]}>
        <View style={isDesktop ? { flex: 1.25, minWidth: 0 } : undefined}>
          <HeatMap height={isMobile ? 300 : 380} />
        </View>
        <View style={[styles.copy, isDesktop && { flex: 1 }]}>
          <Eyebrow label="Speed of connection" tone="coral" />
          <Txt variant="xl">From couch to conversation in under 38 minutes.</Txt>
          <Txt variant="body" color={E.inkMuted}>
            Davaiii removes the social barrier of meeting new people. Our micro-meetups cap out at 10
            participants, creating the exact chemistry where genuine friendships happen.
          </Txt>
          <PeakHours />
          <View style={styles.social}>
            <View style={styles.inline}>
              <AvatarStack names={['Lena M', 'Omar F', 'Kim D']} size={30} />
              <View style={styles.more}>
                <Txt variant="caption" color="#fff" style={{ fontFamily: Font.bodyHeavy }}>
                  +{joinedToday}
                </Txt>
              </View>
            </View>
            <Txt variant="caption" color={E.inkMuted} style={{ flexShrink: 1 }}>
              Joined spontaneous sessions in {city} today
            </Txt>
          </View>
        </View>
      </Card>
    </Container>
  );
}

const styles = StyleSheet.create({
  section: { paddingVertical: 48 },
  shell: { flexDirection: 'row', gap: 36, alignItems: 'center', padding: 24, borderRadius: Radius.xl },
  // Stretch, not center: otherwise the map shrinks to the width of its caption.
  shellStacked: { flexDirection: 'column', alignItems: 'stretch', gap: 28 },
  copy: { gap: 16 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 8 },

  mapHead: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  mapChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  mapChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: E.glass,
    borderWidth: 1,
    borderColor: E.line,
    boxShadow: Glow.card,
    flexShrink: 1,
  },
  hotDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: E.coralFill },

  chartCard: {
    gap: 12,
    padding: 16,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: E.line,
    backgroundColor: E.card,
  },
  chartHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  // Top margin leaves room for the value bubble over the tallest bar.
  plot: { height: 72, marginTop: 14, flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  barSlot: { flex: 1, height: '100%', justifyContent: 'flex-end', cursor: 'pointer' },
  bar: { width: '100%', borderRadius: 6 },
  bubble: {
    position: 'absolute',
    alignSelf: 'center',
    marginBottom: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radius.full,
    backgroundColor: E.coralFill,
  },
  axis: { flexDirection: 'row', gap: 6 },
  tick: { flex: 1 },
  social: { flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  more: {
    height: 30,
    minWidth: 30,
    paddingHorizontal: 6,
    marginLeft: -10,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: E.card,
    backgroundColor: E.coralFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
