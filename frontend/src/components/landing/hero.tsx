import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { cityInfo, neighborhoodOptions, WHEN_PARAM } from '@/components/discover/data';
import { Dropdown } from '@/components/dropdown';
import { TypedTitle } from '@/components/landing/typed-title';
import { Button, Container, Chip, Txt, useBreakpoint } from '@/components/landing/ui';
import { E, Font, Glow, isWeb, Radius } from '@/constants/electric';
import { setNeighborhood, useLocation } from '@/hooks/use-neighborhood';
import { Pressable, Text } from '@/i18n/ui';

const WHEN = ['Tonight', 'Next 2 hours', 'This weekend'] as const;

export function Hero() {
  const { isMobile, isDesktop, width } = useBreakpoint();
  // One row needs about 860px (the Georgian labels are long); below that the search bar stacks.
  const stacked = width < 940;
  const [when, setWhen] = useState<(typeof WHEN)[number]>('Next 2 hours');
  const { city, hood } = useLocation();

  return (
    <View style={styles.wrap}>
      {/* chromatic light spills (CSS blur is web-only; native gets the flat canvas) */}
      {isWeb && (
        <View pointerEvents="none" style={styles.spills}>
          <View style={[styles.spill, styles.spillCoral]} />
          <View style={[styles.spill, styles.spillViolet]} />
          <View style={[styles.spill, styles.spillLime]} />
        </View>
      )}

      <Container style={[styles.inner, { paddingTop: isMobile ? 40 : 72 }]}>
        <Chip
          label={`${cityInfo(city).outNow.toLocaleString('en-US')} people out right now in ${city}`}
          tone="ink"
          dot
          style={styles.center}
        />

        <TypedTitle
          lines={[{ text: 'Spontaneity fuels connection.' }, { text: 'Drop in now.', slips: ['Drop in tomorrow', 'Drop in tonight'], color: E.coralFill }]}
          style={[styles.title, { maxWidth: isDesktop ? 820 : 640 }]}
        />

        <Txt variant={isMobile ? 'body' : 'bodyXl'} color={E.inkMuted} style={styles.lede}>
          Ditch the group-chat paralysis. Discover spontaneous rooftop jams, secret supper takeovers, park
          volleyball, and underground cinema happening across your city in the next 24 hours.
        </Txt>

        <View style={[styles.search, stacked && styles.searchMobile]}>
          <View style={[{ zIndex: 5 }, stacked && { width: '100%' }]}>
            <Dropdown
              title="Pick a neighborhood"
              options={neighborhoodOptions(city)}
              value={hood}
              onSelect={setNeighborhood}
              width={stacked ? 280 : 260}>
              {(open) => (
                <View style={styles.where}>
                  <View style={styles.whereIcon}>
                    <Ionicons name="location" size={16} color={E.coralFill} />
                  </View>
                  <View style={{ flexShrink: 1, flexGrow: stacked ? 1 : 0 }}>
                    <Txt variant="label" color={E.inkFaint}>
                      Neighborhood
                    </Txt>
                    <Txt
                      variant="bodySm"
                      style={[{ fontFamily: Font.bodyBold }, !stacked && { maxWidth: 170 }]}
                      numberOfLines={1}>
                      {hood ?? `All of ${city}`}
                    </Txt>
                  </View>
                  <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={14} color={E.inkMuted} />
                </View>
              )}
            </Dropdown>
          </View>

          {!stacked && <View style={styles.divider} />}

          <View style={[styles.whenRow, stacked && { width: '100%' }]}>
            {WHEN.map((w) => {
              const active = w === when;
              return (
                <Pressable
                  key={w}
                  onPress={() => setWhen(w)}
                  style={[styles.when, active && styles.whenActive]}>
                  {active && <Ionicons name="flash" size={12} color={E.onLime} />}
                  <Text style={[styles.whenText, { color: active ? E.onLime : E.inkMuted }]}>{w}</Text>
                </Pressable>
              );
            })}
          </View>

          <Button
            label="Find a Drop-in"
            icon="arrow-forward"
            onPress={() => router.push({ pathname: '/discover', params: { when: WHEN_PARAM[when] } })}
            style={stacked ? { width: '100%' } : { marginLeft: 'auto' }}
          />
        </View>
      </Container>
    </View>
  );
}

const styles = StyleSheet.create({
  // No overflow clipping here (only on the spills) so the neighborhood menu can hang below the hero.
  wrap: { position: 'relative', zIndex: 2 },
  spills: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  spill: { position: 'absolute', width: 520, height: 520, borderRadius: 520, opacity: 0.55 },
  spillCoral: { top: -260, left: -160, backgroundColor: 'rgba(255, 77, 46, 0.18)', filter: 'blur(80px)' },
  spillViolet: { top: -200, right: -180, backgroundColor: 'rgba(123, 77, 255, 0.18)', filter: 'blur(80px)' },
  spillLime: { bottom: -320, left: '35%', backgroundColor: 'rgba(210, 255, 58, 0.35)', filter: 'blur(90px)' },
  inner: { alignItems: 'center', paddingBottom: 56 },
  center: { alignSelf: 'center' },
  title: { textAlign: 'center', marginTop: 24 },
  lede: { textAlign: 'center', maxWidth: 620, marginTop: 20 },
  search: {
    marginTop: 36,
    width: '100%',
    maxWidth: 860,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 8,
    paddingLeft: 12,
    borderRadius: Radius.full,
    backgroundColor: E.glass,
    borderWidth: 1.5,
    borderColor: E.lineStrong,
    boxShadow: Glow.card,
  },
  searchMobile: { flexDirection: 'column', maxWidth: 560, borderRadius: Radius.lg, padding: 12, alignItems: 'stretch' },
  where: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  whereIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: E.coralSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: { width: 1, height: 28, backgroundColor: E.lineStrong },
  whenRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  when: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.full,
    backgroundColor: E.inkTint,
  },
  whenActive: { backgroundColor: E.lime, boxShadow: Glow.lime },
  whenText: { fontFamily: Font.bodyBold, fontSize: 12, lineHeight: 16 },
});
