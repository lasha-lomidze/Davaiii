import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AvatarStack, Card, Chip, Container, Eyebrow, PulseDot, Txt, useBreakpoint } from '@/components/landing/ui';
import { E, Font, Glow, Radius } from '@/constants/electric';
import { useCity } from '@/hooks/use-neighborhood';

/* ---------- Mock city map ---------- */

const PINS = [
  { top: '22%', left: '18%', color: E.coralFill, label: 'Rooftop Jam' },
  { top: '38%', left: '58%', color: E.violet, label: 'Synth Lab' },
  { top: '62%', left: '30%', color: E.coralFill },
  { top: '55%', left: '78%', color: E.violet },
  { top: '30%', left: '84%', color: E.coralFill },
  { top: '72%', left: '64%', color: E.coralFill },
] as const;

function CityMap() {
  return (
    <Card style={styles.mapCard}>
      <View style={styles.map}>
        {/* streets */}
        {[18, 41, 67, 86].map((t) => (
          <View key={`h${t}`} style={[styles.streetH, { top: `${t}%` }]} />
        ))}
        {[12, 36, 52, 74].map((l) => (
          <View key={`v${l}`} style={[styles.streetV, { left: `${l}%` }]} />
        ))}
        <View style={styles.river} />
        <View style={[styles.park, { top: '8%', left: '62%' }]} />
        <View style={[styles.park, { top: '74%', left: '8%', width: 90 }]} />

        {/* radar sweep around the user */}
        <View style={styles.radarOuter} />
        <View style={styles.radarInner} />
        <View style={styles.me}>
          <PulseDot color={E.ink} size={12} />
        </View>

        {PINS.map((p, i) => (
          <View key={i} style={[styles.pinWrap, { top: p.top, left: p.left }]}>
            {'label' in p && p.label ? (
              <View style={styles.pinLabelWrap}>
                <View style={styles.pinLabel}>
                  <Txt variant="caption" numberOfLines={1} style={{ fontFamily: Font.bodyBold }}>
                    {p.label}
                  </Txt>
                </View>
              </View>
            ) : null}
            <View style={[styles.pin, { backgroundColor: p.color }]}>
              <Ionicons name="flash" size={11} color="#fff" />
            </View>
          </View>
        ))}

        <View style={styles.mapTop}>
          <Chip label="Live heat map" tone="live" dot />
        </View>
        <View style={styles.mapBottom}>
          <Ionicons name="navigate" size={14} color={E.coralFill} />
          <Txt variant="caption" style={{ fontFamily: Font.bodySemi, flexShrink: 1 }}>
            Tonight: Kreuzberg social hit — 21:00 · 6 drop-ins within 800 m
          </Txt>
        </View>
      </View>
    </Card>
  );
}

/* ---------- Peak hours chart (single series, illustrative) ---------- */

const HOURS = [
  { h: '17', v: 42 },
  { h: '18', v: 68 },
  { h: '19', v: 110 },
  { h: '20', v: 176 },
  { h: '21', v: 248 },
  { h: '22', v: 312 },
  { h: '23', v: 264 },
  { h: '00', v: 190 },
  { h: '01', v: 96 },
];
const NOW = '21';
const MAX = Math.max(...HOURS.map((d) => d.v));

function PeakHours() {
  const [hover, setHover] = useState<string | null>(null);
  const [city] = useCity();
  const shown = HOURS.find((d) => d.h === (hover ?? NOW))!;

  return (
    <Card style={styles.chartCard}>
      <View style={styles.chartHead}>
        <View style={{ flexShrink: 1 }}>
          <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }}>
            Drop-ins starting per hour
          </Txt>
          <Txt variant="caption" color={E.inkFaint}>
            {city}, typical Friday · illustrative
          </Txt>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Txt variant="md">{shown.v}</Txt>
          <Txt variant="caption" color={E.inkMuted}>
            at {shown.h}:00
          </Txt>
        </View>
      </View>

      <View style={styles.plot} accessibilityLabel="Bar chart of drop-ins starting per hour, peaking at 22:00">
        <View style={styles.baseline} />
        {HOURS.map((d) => {
          const isNow = d.h === NOW;
          const active = hover === d.h;
          return (
            <Pressable
              key={d.h}
              onHoverIn={() => setHover(d.h)}
              onHoverOut={() => setHover(null)}
              onPressIn={() => setHover(d.h)}
              style={styles.barSlot}>
              {isNow && (
                <Txt variant="label" color={E.ink} style={styles.nowLabel}>
                  Now
                </Txt>
              )}
              <View
                style={[
                  styles.bar,
                  {
                    height: `${(d.v / MAX) * 100}%`,
                    backgroundColor: isNow ? E.coralFill : E.violet,
                    opacity: hover && !active ? 0.45 : 1,
                  },
                ]}
              />
            </Pressable>
          );
        })}
      </View>
      <View style={styles.axis}>
        {HOURS.map((d) => (
          <Txt key={d.h} variant="caption" color={E.inkFaint} style={styles.tick}>
            {d.h}
          </Txt>
        ))}
      </View>
    </Card>
  );
}

export function VibeRadar() {
  const { isDesktop } = useBreakpoint();
  return (
    <Container style={styles.section}>
      <View style={[styles.row, !isDesktop && { flexDirection: 'column' }]}>
        <View style={isDesktop ? { flex: 1.1 } : undefined}>
          <CityMap />
        </View>
        <View style={[styles.copy, isDesktop && { flex: 1 }]}>
          <Eyebrow label="Vibe radar" tone="coral" />
          <Txt variant="xl">From couch to conversation in under 20 minutes.</Txt>
          <Txt variant="body" color={E.inkMuted}>
            The radar surfaces what is warming up around you right now — sorted by walking distance, crowd
            energy and how many spots are left. Peak drop-in time is 22:00, so you have still got time.
          </Txt>
          <PeakHours />
          <View style={styles.social}>
            <AvatarStack names={['Lena M', 'Omar F', 'Kim D', 'Rui S', 'Bea H']} size={30} />
            <Txt variant="bodySm" color={E.inkMuted} style={{ flexShrink: 1 }}>
              <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }}>
                842 people
              </Txt>{' '}
              dropped in near Görlitzer Park this week
            </Txt>
          </View>
        </View>
      </View>
    </Container>
  );
}

const styles = StyleSheet.create({
  section: { paddingVertical: 48 },
  row: { flexDirection: 'row', gap: 48, alignItems: 'center' },
  copy: { gap: 18 },

  mapCard: { padding: 10 },
  map: {
    height: 420,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#ECEAF3',
  },
  streetH: { position: 'absolute', left: 0, right: 0, height: 6, backgroundColor: '#fff' },
  streetV: { position: 'absolute', top: 0, bottom: 0, width: 6, backgroundColor: '#fff' },
  river: {
    position: 'absolute',
    top: '48%',
    left: -40,
    right: -40,
    height: 26,
    backgroundColor: '#CFE3F7',
    transform: [{ rotate: '-8deg' }],
  },
  park: {
    position: 'absolute',
    width: 120,
    height: 70,
    borderRadius: 18,
    backgroundColor: 'rgba(172, 214, 0, 0.35)',
  },
  radarOuter: {
    position: 'absolute',
    top: '50%',
    left: '45%',
    width: 260,
    height: 260,
    marginTop: -130,
    marginLeft: -130,
    borderRadius: 130,
    backgroundColor: 'rgba(210, 255, 58, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(81, 102, 0, 0.25)',
  },
  radarInner: {
    position: 'absolute',
    top: '50%',
    left: '45%',
    width: 120,
    height: 120,
    marginTop: -60,
    marginLeft: -60,
    borderRadius: 60,
    backgroundColor: 'rgba(210, 255, 58, 0.35)',
  },
  me: { position: 'absolute', top: '50%', left: '45%', marginTop: -6, marginLeft: -6 },
  pinWrap: { position: 'absolute', alignItems: 'center', marginLeft: -13, marginTop: -13 },
  pin: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
    boxShadow: Glow.coral,
  },
  pinLabelWrap: { position: 'absolute', bottom: 32, left: -67, width: 160, alignItems: 'center' },
  pinLabel: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
    backgroundColor: '#fff',
    boxShadow: Glow.card,
  },
  mapTop: { position: 'absolute', top: 14, left: 14 },
  mapBottom: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderWidth: 1,
    borderColor: E.line,
  },

  chartCard: { padding: 20, borderRadius: Radius.lg, gap: 14 },
  chartHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  plot: { height: 120, flexDirection: 'row', alignItems: 'flex-end', gap: 2, paddingTop: 16 },
  baseline: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 1, backgroundColor: E.lineStrong },
  barSlot: { flex: 1, height: '100%', justifyContent: 'flex-end', alignItems: 'center' },
  bar: { width: '70%', maxWidth: 28, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  nowLabel: { marginBottom: 4 },
  axis: { flexDirection: 'row', gap: 2, marginTop: -6 },
  tick: { flex: 1, textAlign: 'center' },
  social: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
