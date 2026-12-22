import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { memo, useEffect, useMemo, useState } from 'react';
import { Animated, PanResponder, type PanResponderGestureState, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cityEvents, type FeedEvent, neighborhoodOptions, VIBES, type VibeKey, vibeLabel } from '@/components/discover/data';
import { Dropdown } from '@/components/dropdown';
import { getEventDetails } from '@/components/event/details';
import { Avatar, PulseDot, Txt } from '@/components/landing/ui';
import { E, Font, Radius } from '@/constants/electric';
import { setNeighborhood, useLocation } from '@/hooks/use-neighborhood';
import { useSaved } from '@/hooks/use-saved';
import { useTabBarSpace } from '@/hooks/use-tab-bar-space';
import { type JoinState, setJoinState, useJoin } from '@/hooks/use-social';
import { Pressable, Text } from '@/i18n/ui';

/*
 * Phone home: one card deck that fits the screen. Swipe (or tap the buttons) to pass or join,
 * tap the card for the full event page. Details live on that page, not under the deck.
 */

type Category = VibeKey | null;

const SWIPE_DISTANCE = 110;

/** Heights of the fixed rows around the card, used to size the card to the screen. */
const HEADER_H = 56;
const CHIPS_H = 50;
const ACTIONS_H = 96;
/** How far the next card peeks out under the current one. */
const PEEK = 10;

/** Only a clearly sideways drag counts as a swipe. */
const sideways = (g: PanResponderGestureState) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy) * 1.2;

/** What one swipe did, so the feed can offer Undo. */
type Swipe = { id: string; title: string; dir: 1 | -1; prev: JoinState; next: JoinState; key: number };

function startsLabel(e: FeedEvent) {
  if (e.startsIn <= 0) return 'Live now';
  const h = Math.floor(e.startsIn / 60);
  const m = e.startsIn % 60;
  if (h >= 24) return e.time;
  return `Starts in ${h ? `${h}h ` : ''}${m}m`;
}

/** Stable pseudo distance (km) per event until real geolocation exists. */
function distance(e: FeedEvent) {
  let h = 0;
  for (const c of e.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return (0.4 + (h % 30) / 10).toFixed(1);
}

export function SwipeFeed() {
  const tabBarSpace = useTabBarSpace();
  const { width, height: screenHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { city, hood } = useLocation();
  const [category, setCategory] = useState<Category>(null);
  const [passed, setPassed] = useState<string[]>([]);
  const [last, setLast] = useState<Swipe | null>(null);

  // The Undo toast hides itself after a few seconds.
  useEffect(() => {
    if (!last) return;
    const t = setTimeout(() => setLast(null), 4500);
    return () => clearTimeout(t);
  }, [last]);

  const onSwiped = (s: Swipe) => {
    setPassed((p) => [...p, s.id]);
    setLast(s);
  };

  const undo = () => {
    if (!last) return;
    setPassed((p) => p.filter((x) => x !== last.id));
    if (last.prev !== last.next) setJoinState(last.id, last.prev);
    setLast(null);
  };

  const pickCategory = (c: Category) => {
    setCategory(c);
    setPassed([]);
    setLast(null);
  };

  const deck = useMemo(
    () =>
      cityEvents(city)
        .filter((e) => (!hood || e.hood === hood) && (!category || e.vibe === category) && !passed.includes(e.id))
        .sort((a, b) => a.startsIn - b.startsIn),
    [city, hood, category, passed],
  );
  const [current, next] = deck;

  // The card takes whatever height is left between the chips and the buttons.
  const room = screenHeight - insets.top - tabBarSpace - HEADER_H - CHIPS_H - ACTIONS_H - PEEK - 8;
  const cardHeight = Math.round(Math.max(340, Math.min(room, width * 1.55)));
  const narrow = width < 360;

  return (
    <View style={styles.root}>
      {/* Header: brand + where */}
      <View style={styles.header}>
        <View style={styles.logo}>
          <Text style={[styles.logoText, narrow && { fontSize: 22 }]} maxFontSizeMultiplier={1}>
            Davaiii
          </Text>
          <Ionicons name="sparkles" size={narrow ? 13 : 16} color={E.coralFill} />
        </View>
        <View style={styles.locationWrap}>
          <Dropdown title="Pick a neighborhood" options={neighborhoodOptions(city)} value={hood} onSelect={setNeighborhood} width={260}>
            {(open) => (
              <View style={[styles.location, open && { borderColor: E.coral }]}>
                <Ionicons name="location" size={14} color={E.coralFill} />
                <Txt variant="caption" style={styles.locationText} numberOfLines={1}>
                  {hood ?? city}
                </Txt>
                <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={13} color={E.inkMuted} />
              </View>
            )}
          </Dropdown>
        </View>
      </View>

      {/* Categories: one tap, no dropdown */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsRow} contentContainerStyle={styles.chips}>
        <CategoryChip label="All" icon="flame" on={!category} onPress={() => pickCategory(null)} />
        {VIBES.map((v) => (
          <CategoryChip key={v.key} label={v.label} icon={v.icon} on={category === v.key} onPress={() => pickCategory(category === v.key ? null : v.key)} />
        ))}
      </ScrollView>

      {/* Deck */}
      {/* Card + buttons share one box: on Android, taps outside a view's bounds never arrive. */}
      <View style={{ height: cardHeight + PEEK + ACTIONS_H, marginTop: 4 }}>
        {next && <PeekCard e={next} height={cardHeight} />}
        {current ? (
          <DeckItem key={current.id} e={current} height={cardHeight} width={width} onSwiped={onSwiped} />
        ) : (
          <View style={[styles.emptyCard, { height: cardHeight }]}>
            <View style={styles.emptyIcon}>
              <Ionicons name="moon-outline" size={28} color={E.violetInk} />
            </View>
            <Txt variant="md" style={{ textAlign: 'center' }}>
              You’ve seen every Davai here
            </Txt>
            <Txt variant="bodySm" color={E.inkMuted} style={{ textAlign: 'center' }}>
              Try another neighborhood or category, or start the stack over.
            </Txt>
            <Pressable style={styles.resetBtn} onPress={() => pickCategory(category)}>
              <Ionicons name="refresh" size={16} color="#fff" />
              <Txt variant="bodySm" color="#fff" style={{ fontFamily: Font.bodyBold }}>
                Start over
              </Txt>
            </Pressable>
          </View>
        )}
      </View>

      {last && (
        <View style={styles.toast} accessibilityLiveRegion="polite">
          <Pressable onPress={() => setLast(null)} style={styles.toastBody} accessibilityLabel="Dismiss">
            <View style={[styles.toastIcon, { backgroundColor: last.dir === 1 ? E.lime : 'rgba(255,255,255,0.14)' }]}>
              <Ionicons
                name={last.dir === -1 ? 'arrow-back' : last.next === 'requested' ? 'hourglass-outline' : 'checkmark'}
                size={15}
                color={last.dir === 1 ? E.onLime : '#fff'}
              />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.toastTitle} numberOfLines={1}>
                {toastLabel(last)}
              </Text>
              <Text style={styles.toastSub} numberOfLines={1}>
                {last.title}
              </Text>
            </View>
          </Pressable>
          <Pressable onPress={undo} hitSlop={8} style={styles.toastUndo} accessibilityRole="button" accessibilityLabel="Undo last swipe">
            <Ionicons name="arrow-undo" size={14} color={E.onLime} />
            <Text style={styles.toastUndoText}>Undo</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

function toastLabel(s: Swipe) {
  if (s.dir === -1) return 'Passed';
  if (s.prev === s.next) return s.next === 'joined' ? 'Already going' : s.next === 'requested' ? 'Already requested' : 'Skipped';
  return s.next === 'joined' ? 'You’re in!' : 'Request sent';
}

function CategoryChip({
  label,
  icon,
  on,
  onPress,
}: {
  label: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  on: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }} style={[styles.chip, on && styles.chipOn]}>
      <Ionicons name={icon} size={13} color={on ? E.lime : E.inkMuted} />
      <Txt variant="caption" color={on ? '#fff' : E.ink} style={{ fontFamily: Font.bodyBold }} numberOfLines={1}>
        {label}
      </Txt>
    </Pressable>
  );
}

/** The next card, peeking out behind the current one so the deck reads as a stack. */
function PeekCard({ e, height }: { e: FeedEvent; height: number }) {
  return (
    <View pointerEvents="none" style={[styles.card, styles.peek, { height }]}>
      <Image source={e.image} style={StyleSheet.absoluteFill} contentFit="cover" />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(13,14,21,0.35)' }]} />
    </View>
  );
}

const DeckItem = memo(function DeckItem({
  e,
  height,
  width,
  onSwiped,
}: {
  e: FeedEvent;
  height: number;
  width: number;
  onSwiped: (s: Swipe) => void;
}) {
  const [saved, toggleSaved] = useSaved(e.id);
  const [join, setJoin] = useJoin(e.id);
  const details = useMemo(() => getEventDetails(e), [e]);
  const [pan] = useState(() => new Animated.ValueXY());
  const mine = e.host === 'You';

  const fling = (dir: 1 | -1) => {
    const prev = join;
    const nextState: JoinState = dir === 1 && join === 'idle' && !mine ? (e.instant ? 'joined' : 'requested') : join;
    if (nextState !== prev) setJoin(nextState);
    Animated.timing(pan, { toValue: { x: dir * width * 1.4, y: 0 }, duration: 220, useNativeDriver: false }).start(() =>
      onSwiped({ id: e.id, title: e.title, dir, prev, next: nextState, key: Date.now() }),
    );
  };

  const settle = () => Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false, friction: 6 }).start();

  const handlers = PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => sideways(g),
    onMoveShouldSetPanResponderCapture: (_, g) => sideways(g),
    onPanResponderTerminationRequest: () => false,
    onShouldBlockNativeResponder: () => true,
    // Card follows the finger sideways; vertical drift is damped so it doesn't wobble.
    onPanResponderMove: (_, g) => pan.setValue({ x: g.dx, y: g.dy * 0.12 }),
    onPanResponderRelease: (_, g) => {
      const fast = Math.abs(g.vx) > 0.8 && Math.abs(g.dx) > 40;
      if (g.dx > SWIPE_DISTANCE || (fast && g.dx > 0)) fling(1);
      else if (g.dx < -SWIPE_DISTANCE || (fast && g.dx < 0)) fling(-1);
      else settle();
    },
    onPanResponderTerminate: settle,
  }).panHandlers;

  const rotate = pan.x.interpolate({ inputRange: [-width, 0, width], outputRange: ['-10deg', '0deg', '10deg'] });
  const joinOpacity = pan.x.interpolate({ inputRange: [0, SWIPE_DISTANCE], outputRange: [0, 1], extrapolate: 'clamp' });
  const passOpacity = pan.x.interpolate({ inputRange: [-SWIPE_DISTANCE, 0], outputRange: [1, 0], extrapolate: 'clamp' });

  const live = e.startsIn <= 0;
  const urgent = e.spotsLeft <= 3;
  const [first, lastName] = e.host.split(' ');
  const vibe = VIBES.find((v) => v.key === e.vibe);
  const openEvent = () => router.push({ pathname: '/event/[id]', params: { id: e.id } });

  const joinIcon = mine ? 'create-outline' : join === 'joined' ? 'checkmark' : join === 'requested' ? 'hourglass-outline' : e.instant ? 'flash' : 'hand-left';
  const joinLabel = mine ? 'Manage' : join === 'joined' ? 'You’re in' : join === 'requested' ? 'Requested' : e.instant ? 'Join' : 'Ask to join';

  return (
    <>
      <Animated.View {...handlers} style={[styles.card, { height, transform: [{ translateX: pan.x }, { translateY: pan.y }, { rotate }] }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={openEvent} accessibilityRole="link" accessibilityLabel={e.title}>
          <Image source={e.image} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
          <LinearGradient pointerEvents="none" colors={['rgba(13,14,21,0.35)', 'rgba(13,14,21,0)']} style={styles.shadeTop} />
          <LinearGradient
            pointerEvents="none"
            colors={['rgba(13,14,21,0)', 'rgba(13,14,21,0.55)', 'rgba(13,14,21,0.92)']}
            locations={[0, 0.45, 1]}
            style={styles.shadeBottom}
          />

          <View style={styles.cardTop}>
            <View style={[styles.when, live && { backgroundColor: E.lime }]}>
              {live ? <PulseDot color={E.onLime} size={6} /> : <Ionicons name="time-outline" size={13} color="#fff" />}
              <Txt variant="caption" color={live ? E.onLime : '#fff'} style={{ fontFamily: Font.bodyBold }} numberOfLines={1}>
                {startsLabel(e)}
              </Txt>
            </View>
            {urgent && (
              <View style={styles.spots}>
                <Ionicons name="flame" size={12} color="#fff" />
                <Text style={styles.spotsText} numberOfLines={1}>
                  {`${e.spotsLeft} left`}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.cardBottom}>
            <View style={styles.vibe}>
              {vibe && <Ionicons name={vibe.icon} size={12} color={E.lime} />}
              <Txt variant="label" color={E.lime}>
                {vibeLabel(e.vibe)}
              </Txt>
            </View>
            <Text style={styles.title} numberOfLines={2}>
              {e.title}
            </Text>
            <View style={styles.meta}>
              <Avatar name={e.host} size={24} />
              <Txt variant="caption" color="rgba(255,255,255,0.9)" style={{ flexShrink: 1 }} numberOfLines={1}>
                {`${first} ${lastName?.[0] ? `${lastName[0]}.` : ''} · ${e.hood} · ${distance(e)} km`}
              </Txt>
            </View>
            <View style={styles.meta}>
              <View style={{ flexDirection: 'row' }}>
                {details.attendees.slice(0, 3).map((p, i) => (
                  <View key={p.name} style={{ marginLeft: i ? -8 : 0 }}>
                    <Avatar name={p.name} size={22} ring="rgba(13,14,21,0.9)" />
                  </View>
                ))}
              </View>
              <Txt variant="caption" color="rgba(255,255,255,0.75)" numberOfLines={1}>
                {`${e.goingCount} going`}
              </Txt>
            </View>
          </View>
        </Pressable>

        <Animated.View pointerEvents="none" style={[styles.stamp, styles.stampJoin, { opacity: joinOpacity }]}>
          <Text style={[styles.stampText, { color: E.limeInk }]}>JOIN</Text>
        </Animated.View>
        <Animated.View pointerEvents="none" style={[styles.stamp, styles.stampPass, { opacity: passOpacity }]}>
          <Text style={[styles.stampText, { color: E.coralInk }]}>PASS</Text>
        </Animated.View>
      </Animated.View>

      {/* Same as swiping, for people who'd rather tap. */}
      <View style={[styles.actions, { top: height + PEEK }]}>
        <Pressable onPress={() => fling(-1)} style={[styles.round, styles.pass]} accessibilityRole="button" accessibilityLabel="Pass">
          <Ionicons name="close" size={28} color={E.coralInk} />
        </Pressable>
        <Pressable
          onPress={toggleSaved}
          style={[styles.round, styles.save, saved && { backgroundColor: E.lime, borderColor: E.lime }]}
          accessibilityRole="button"
          accessibilityLabel={saved ? 'Remove from saved' : 'Save'}>
          <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={20} color={saved ? E.onLime : E.ink} />
        </Pressable>
        <Pressable
          onPress={() => (mine ? openEvent() : fling(1))}
          style={[styles.round, styles.join, join !== 'idle' && !mine && { backgroundColor: E.lime }]}
          accessibilityRole="button"
          accessibilityLabel={joinLabel}>
          <Ionicons name={joinIcon} size={28} color={join !== 'idle' && !mine ? E.onLime : '#fff'} />
        </Pressable>
      </View>
    </>
  );
});

const shadow = { shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 3 };

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: E.canvas },

  header: { height: HEADER_H, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, gap: 12 },
  logo: { flexDirection: 'row', alignItems: 'flex-start', gap: 2, flexShrink: 0 },
  // No negative letterSpacing: iOS under-measures the wide display font with it and clips the word.
  logoText: { fontFamily: Font.display, fontSize: 26, lineHeight: 34, color: E.ink, paddingRight: 2 },
  locationWrap: { flexShrink: 1, minWidth: 0 },
  location: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: Radius.full,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
  },
  locationText: { fontFamily: Font.bodyBold, flexShrink: 1, maxWidth: 150 },

  chipsRow: { height: CHIPS_H, flexGrow: 0 },
  chips: { gap: 8, paddingHorizontal: 16, alignItems: 'center' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: Radius.full,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
  },
  chipOn: { backgroundColor: E.inkFill, borderColor: E.inkFill },

  card: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    borderRadius: Radius.card,
    overflow: 'hidden',
    backgroundColor: E.media,
    ...shadow,
    shadowOpacity: 0.18,
    shadowRadius: 20,
  },
  peek: { top: PEEK, left: 28, right: 28, opacity: 0.9, ...shadow },
  shadeTop: { position: 'absolute', top: 0, left: 0, right: 0, height: 120 },
  shadeBottom: { position: 'absolute', bottom: 0, left: 0, right: 0, height: '60%' },
  cardTop: { position: 'absolute', top: 14, left: 14, right: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  when: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(13,14,21,0.5)',
  },
  spots: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: Radius.full, backgroundColor: E.coralFill },
  spotsText: { fontFamily: Font.bodyHeavy, fontSize: 11, color: '#fff', letterSpacing: 0.8, textTransform: 'uppercase' },
  cardBottom: { position: 'absolute', left: 18, right: 18, bottom: 18, gap: 8 },
  vibe: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { fontFamily: Font.display, fontSize: 28, lineHeight: 32, color: '#fff' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stamp: { position: 'absolute', top: 64, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 10, borderWidth: 3, backgroundColor: E.glass },
  stampJoin: { left: 20, borderColor: E.lime, transform: [{ rotate: '-12deg' }] },
  stampPass: { right: 20, borderColor: E.coral, transform: [{ rotate: '12deg' }] },
  stampText: { fontFamily: Font.display, fontSize: 26, letterSpacing: 2 },

  actions: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: ACTIONS_H,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 22,
  },
  round: { alignItems: 'center', justifyContent: 'center', borderRadius: 999, ...shadow },
  pass: { width: 60, height: 60, backgroundColor: E.card, borderWidth: 1, borderColor: E.line },
  save: { width: 46, height: 46, backgroundColor: E.card, borderWidth: 1, borderColor: E.line },
  join: { width: 64, height: 64, backgroundColor: E.coralFill, shadowColor: '#DB3417', shadowOpacity: 0.35, shadowRadius: 14 },

  emptyCard: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    borderRadius: Radius.card,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 32,
  },
  emptyIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: E.violetSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  resetBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, paddingHorizontal: 20, paddingVertical: 12, borderRadius: Radius.full, backgroundColor: E.coralFill },

  toast: {
    position: 'absolute',
    top: 6,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingLeft: 12,
    paddingRight: 8,
    borderRadius: 20,
    backgroundColor: E.night,
    zIndex: 20,
    ...shadow,
    shadowOpacity: 0.25,
    shadowRadius: 16,
  },
  toastBody: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 2 },
  toastIcon: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  toastTitle: { fontFamily: Font.bodyBold, fontSize: 14, color: '#fff' },
  toastSub: { fontFamily: Font.body, fontSize: 12, color: 'rgba(255,255,255,0.65)' },
  toastUndo: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 8, borderRadius: Radius.full, backgroundColor: E.lime },
  toastUndoText: { fontFamily: Font.bodyBold, fontSize: 13, color: E.onLime },
});
