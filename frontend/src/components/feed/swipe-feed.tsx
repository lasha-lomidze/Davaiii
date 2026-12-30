import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { memo, useMemo, useState } from 'react';
import { Animated, PanResponder, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { cityEvents, type FeedEvent, neighborhoodOptions, VIBES, type VibeKey, vibeLabel } from '@/components/discover/data';
import { Dropdown } from '@/components/dropdown';
import { COVERS, coverUrl } from '@/components/host/draft';
import { Avatar, type IconName, PulseDot, Txt } from '@/components/landing/ui';
import { E, Font, Radius } from '@/constants/electric';
import { setNeighborhood, useLocation } from '@/hooks/use-neighborhood';
import { toggleSaved, useSaved } from '@/hooks/use-saved';
import { useTabBarSpace } from '@/hooks/use-tab-bar-space';
import { type JoinState, setJoinState, useJoin } from '@/hooks/use-social';
import { Pressable, Text } from '@/i18n/ui';
import { useSession } from '@/lib/auth-client';

/*
 * Phone home: a swipe deck.
 * - Follows the app theme (light / dark) through the E tokens.
 * - One big rounded card: the photo on top, shown whole (zoomed out, never cropped) on a blurred
 *   copy of itself, and the event info on the card's own surface below it.
 * - Every info row is a single line (long text shrinks with …), so nothing wraps or gets cut,
 *   even with large system text.
 * - The next card waits underneath and comes forward as the top one leaves.
 * - Right = join, left = pass, up = save. The buttons do the same and grow as you drag.
 * - Tap the left / right side of the photo to flip photos; the middle opens the event.
 */

type Category = VibeKey | null;
type Dir = 'join' | 'pass' | 'save';

const SWIPE = 110;
/** Height of the button row under the card. */
const ACTIONS_H = 92;
/** Scale of the waiting card. */
const BEHIND_SCALE = 0.95;

/** What one swipe did, so the Undo button can put it back. */
type Swipe = { id: string; dir: Dir; prev: JoinState; next: JoinState; newlySaved: boolean };
type Area = { w: number; h: number };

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

/** The event's cover plus two more shots of its kind (sample photos until hosts upload galleries). */
function photosFor(e: FeedEvent) {
  const extra = COVERS[e.vibe].map(coverUrl).filter((u) => u !== e.image);
  return [e.image, ...extra].slice(0, 3);
}

/** Where the card sits inside the deck area: nearly the whole area, above the buttons. */
function cardRect(area: Area) {
  const w = Math.min(area.w - 24, 560);
  const h = Math.max(320, area.h - ACTIONS_H);
  return { position: 'absolute' as const, width: w, height: h, left: (area.w - w) / 2, top: 0 };
}

export function SwipeFeed() {
  const tabBarSpace = useTabBarSpace();
  const { data: session, isPending } = useSession();
  const { city, hood } = useLocation();
  const [category, setCategory] = useState<Category>(null);
  const [passed, setPassed] = useState<string[]>([]);
  const [last, setLast] = useState<Swipe | null>(null);
  const [area, setArea] = useState<Area>({ w: 0, h: 0 });

  const onSwiped = (s: Swipe) => {
    setPassed((p) => [...p, s.id]);
    setLast(s);
  };

  const undo = () => {
    if (!last) return;
    setPassed((p) => p.filter((x) => x !== last.id));
    if (last.prev !== last.next) setJoinState(last.id, last.prev);
    if (last.newlySaved) toggleSaved(last.id);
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

  return (
    <View style={[styles.root, { paddingBottom: tabBarSpace }]}>
      <View style={styles.top}>
        <View style={styles.header}>
          <View style={styles.logo} pointerEvents="none">
            <Text style={styles.logoText} maxFontSizeMultiplier={1}>
              Davaiii
            </Text>
            <Ionicons name="sparkles" size={15} color={E.coral} />
          </View>
          {!session?.user && !isPending && (
            <Pressable onPress={() => router.push('/sign-in')} accessibilityRole="link" style={styles.signIn}>
              <Txt variant="caption" color="#fff" style={{ fontFamily: Font.bodyBold }}>
                Sign in
              </Txt>
            </Pressable>
          )}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {/* The place leads the scrolling row, so its name always shows in full. */}
          <Dropdown title="Pick a neighborhood" options={neighborhoodOptions(city)} value={hood} onSelect={setNeighborhood} width={260}>
            {(open) => (
              <View style={[styles.pill, open && { borderColor: E.coral }]}>
                <Ionicons name="location" size={14} color={E.coral} />
                <Txt variant="caption" color={E.ink} style={{ fontFamily: Font.bodyBold }} numberOfLines={1}>
                  {hood ?? city}
                </Txt>
                <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={13} color={E.inkMuted} />
              </View>
            )}
          </Dropdown>
          <CategoryChip label="All" icon="flame" on={!category} onPress={() => pickCategory(null)} />
          {VIBES.map((v) => (
            <CategoryChip
              key={v.key}
              label={v.label}
              icon={v.icon}
              on={category === v.key}
              onPress={() => pickCategory(category === v.key ? null : v.key)}
            />
          ))}
        </ScrollView>
      </View>

      <View
        style={styles.area}
        onLayout={(ev) => {
          const { width: w, height: h } = ev.nativeEvent.layout;
          setArea((a) => (a.w === w && a.h === h ? a : { w, h }));
        }}>
        {area.h > 0 &&
          (current ? (
            <DeckItem key={current.id} e={current} next={next} area={area} onSwiped={onSwiped} canRewind={!!last} onRewind={undo} />
          ) : (
            <View style={styles.empty}>
              <View style={styles.emptyIcon}>
                <Ionicons name="moon-outline" size={28} color={E.ink} />
              </View>
              <Txt variant="md" color={E.ink} style={{ textAlign: 'center' }}>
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
          ))}
      </View>
    </View>
  );
}

function CategoryChip({ label, icon, on, onPress }: { label: string; icon: IconName; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }} style={[styles.pill, on && styles.chipOn]}>
      <Ionicons name={icon} size={13} color={on ? '#fff' : E.inkMuted} />
      <Txt variant="caption" color={on ? '#fff' : E.ink} style={{ fontFamily: Font.bodyBold }} numberOfLines={1}>
        {label}
      </Txt>
    </Pressable>
  );
}

/** Event info on the card surface under the photo. Every row is one line, so nothing gets cut. */
function CardInfo({ e, compact = false, onOpen }: { e: FeedEvent; compact?: boolean; onOpen?: () => void }) {
  const live = e.startsIn <= 0;
  const urgent = e.spotsLeft <= 3;
  const [first, lastName] = e.host.split(' ');
  const hostShort = `${first}${lastName?.[0] ? ` ${lastName[0]}.` : ''}`;
  return (
    <View style={[styles.info, compact && styles.infoCompact]} pointerEvents="box-none">
      <View style={styles.meta} pointerEvents="none">
        {live ? <PulseDot color={E.limeInk} size={6} /> : <Ionicons name="time" size={13} color={E.coralInk} />}
        <Text style={[styles.metaText, { color: live ? E.limeInk : E.coralInk }]} numberOfLines={1}>
          {startsLabel(e)}
        </Text>
        {e.instant && (
          <>
            <View style={styles.metaDot} />
            <Ionicons name="flash" size={12} color={E.inkMuted} />
            <Text style={[styles.metaText, { color: E.inkMuted }]} numberOfLines={1}>
              Instant join
            </Text>
          </>
        )}
      </View>

      <View style={styles.titleRow} pointerEvents="box-none">
        <Text style={[styles.title, compact && styles.titleCompact]} numberOfLines={2} pointerEvents="none">
          {e.title}
        </Text>
        <Pressable onPress={onOpen} style={styles.more} accessibilityRole="link" accessibilityLabel="Open event details" hitSlop={8}>
          <Ionicons name="arrow-forward" size={18} color={E.ink} />
        </Pressable>
      </View>

      {/* One line: the place shrinks (with …) before anything wraps. */}
      <View pointerEvents="none" style={styles.facts}>
        <Fact icon="navigate" text={`${distance(e)} km · ${e.hood}`} shrink />
        <Fact icon="people" text={`${e.goingCount} going`} />
      </View>

      <View style={styles.hostRow} pointerEvents="none">
        <Avatar name={e.host} size={24} />
        <Txt variant="caption" color={E.inkMuted} numberOfLines={1} style={{ flexShrink: 1 }}>
          {`Hosted by ${hostShort}`}
        </Txt>
        {e.superhost && <Ionicons name="checkmark-circle" size={15} color={E.violet} />}
        <View style={{ flex: 1 }} />
        {urgent && (
          <View style={styles.spots}>
            <Ionicons name="flame" size={12} color={E.coralInk} />
            <Text style={styles.spotsText} numberOfLines={1}>
              {`${e.spotsLeft} left`}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

/** The photo shown whole on a blurred copy of itself. */
function Photo({ src, visible = true }: { src: string; visible?: boolean }) {
  return (
    <View style={[StyleSheet.absoluteFill, { opacity: visible ? 1 : 0 }]}>
      <Image source={src} style={StyleSheet.absoluteFill} contentFit="cover" blurRadius={30} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.12)' }]} />
      <Image source={src} style={StyleSheet.absoluteFill} contentFit="contain" transition={150} />
    </View>
  );
}

const DeckItem = memo(function DeckItem({
  e,
  next,
  area,
  onSwiped,
  canRewind,
  onRewind,
}: {
  e: FeedEvent;
  next?: FeedEvent;
  area: Area;
  onSwiped: (s: Swipe) => void;
  canRewind: boolean;
  onRewind: () => void;
}) {
  const { width, height } = useWindowDimensions();
  const [saved] = useSaved(e.id);
  const [join, setJoin] = useJoin(e.id);
  const photos = useMemo(() => photosFor(e), [e]);
  const [photo, setPhoto] = useState(0);
  const [pan] = useState(() => new Animated.ValueXY());
  const mine = e.host === 'You';
  const rect = cardRect(area);
  const compact = rect.width < 340;
  const openEvent = () => router.push({ pathname: '/event/[id]', params: { id: e.id } });

  /** `speed` is the release velocity: a hard flick leaves faster than a slow drag. */
  const fling = (dir: Dir, speed = 0) => {
    const prev = join;
    const nextJoin: JoinState = dir === 'join' && join === 'idle' && !mine ? (e.instant ? 'joined' : 'requested') : join;
    if (nextJoin !== prev) setJoin(nextJoin);
    const newlySaved = dir === 'save' && !saved;
    if (newlySaved) toggleSaved(e.id);
    const to = dir === 'save' ? { x: 0, y: -height * 1.2 } : { x: (dir === 'join' ? 1 : -1) * width * 1.5, y: 40 };
    const duration = Math.round(Math.max(170, 280 - Math.abs(speed) * 60));
    Animated.timing(pan, { toValue: to, duration, useNativeDriver: false }).start(() =>
      onSwiped({ id: e.id, dir, prev, next: nextJoin, newlySaved }),
    );
  };
  const settle = () => Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false, friction: 6 }).start();

  const handlers = PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) + Math.abs(g.dy) > 8,
    onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) + Math.abs(g.dy) > 8,
    onPanResponderTerminationRequest: () => false,
    onShouldBlockNativeResponder: () => true,
    onPanResponderMove: (_, g) => pan.setValue({ x: g.dx, y: Math.min(g.dy, 40) }),
    onPanResponderRelease: (_, g) => {
      const fast = Math.abs(g.vx) > 0.8 && Math.abs(g.dx) > 40;
      const upward = -g.dy > Math.abs(g.dx);
      if (upward && (g.dy < -SWIPE || (g.vy < -0.8 && g.dy < -40))) fling('save', g.vy);
      else if (g.dx > SWIPE || (fast && g.dx > 0)) fling('join', g.vx);
      else if (g.dx < -SWIPE || (fast && g.dx < 0)) fling('pass', g.vx);
      else settle();
    },
    onPanResponderTerminate: settle,
  }).panHandlers;

  // Drag feedback.
  const rotate = pan.x.interpolate({ inputRange: [-width, 0, width], outputRange: ['-10deg', '0deg', '10deg'] });
  const joinAmt = pan.x.interpolate({ inputRange: [0, SWIPE], outputRange: [0, 1], extrapolate: 'clamp' });
  const passAmt = pan.x.interpolate({ inputRange: [-SWIPE, 0], outputRange: [1, 0], extrapolate: 'clamp' });
  const saveAmt = pan.y.interpolate({ inputRange: [-SWIPE, -20], outputRange: [1, 0], extrapolate: 'clamp' });
  // The next card waits underneath, a little smaller and faded, and comes forward as this one leaves.
  const behind = Animated.add(
    pan.x.interpolate({ inputRange: [-width, 0, width], outputRange: [1, 0, 1], extrapolate: 'clamp' }),
    pan.y.interpolate({ inputRange: [-height, 0], outputRange: [1, 0], extrapolate: 'clamp' }),
  );
  const behindScale = behind.interpolate({ inputRange: [0, 1], outputRange: [BEHIND_SCALE, 1], extrapolate: 'clamp' });
  const behindOpacity = behind.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1], extrapolate: 'clamp' });
  const grow = (amt: Animated.AnimatedInterpolation<number>) => amt.interpolate({ inputRange: [0, 1], outputRange: [1, 1.15] });
  const pop = (amt: Animated.AnimatedInterpolation<number>) => amt.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] });

  const vibe = VIBES.find((v) => v.key === e.vibe);
  const flip = (step: 1 | -1) => setPhoto((i) => Math.max(0, Math.min(photos.length - 1, i + step)));
  const joinIcon: IconName = mine ? 'create-outline' : join === 'joined' ? 'checkmark' : join === 'requested' ? 'hourglass-outline' : e.instant ? 'flash' : 'heart';
  const joined = join !== 'idle' && !mine;

  return (
    <>
      {next && (
        <Animated.View pointerEvents="none" style={[rect, styles.shadow, { opacity: behindOpacity, transform: [{ scale: behindScale }] }]}>
          <View style={styles.card}>
            <View style={styles.photo}>
              <Photo src={next.image} />
            </View>
            <CardInfo e={next} compact={compact} />
          </View>
        </Animated.View>
      )}

      <Animated.View {...handlers} style={[rect, styles.shadow, { transform: [{ translateX: pan.x }, { translateY: pan.y }, { rotate }] }]}>
        <View style={styles.card}>
          <View style={styles.photo}>
            {photos.map((src, i) => (
              <Photo key={src} src={src} visible={i === photo} />
            ))}

            {/* Tap zones: left / right third flips photos, the middle opens the event. */}
            <View style={styles.tapZones}>
              <Pressable style={{ flex: 1 }} onPress={() => (photo > 0 ? flip(-1) : openEvent())} accessibilityLabel="Previous photo" />
              <Pressable style={{ flex: 1.2 }} onPress={openEvent} accessibilityLabel={e.title} />
              <Pressable style={{ flex: 1 }} onPress={() => (photo < photos.length - 1 ? flip(1) : openEvent())} accessibilityLabel="Next photo" />
            </View>

            {/* Story-style progress bars, one per photo. */}
            {photos.length > 1 && (
              <View style={styles.bars} pointerEvents="none">
                {photos.map((src, i) => (
                  <View key={src} style={[styles.bar, i === photo && styles.barOn]} />
                ))}
              </View>
            )}

            <View style={styles.photoTop} pointerEvents="none">
              <View style={styles.glassPill}>
                {vibe && <Ionicons name={vibe.icon} size={12} color={E.ink} />}
                <Txt variant="caption" color={E.ink} style={{ fontFamily: Font.bodyBold }} numberOfLines={1}>
                  {vibeLabel(e.vibe)}
                </Txt>
              </View>
              {saved && (
                <View style={[styles.glassPill, { backgroundColor: SAVE }]}>
                  <Ionicons name="bookmark" size={12} color="#fff" />
                </View>
              )}
            </View>

            <Animated.View pointerEvents="none" style={[styles.stamp, styles.stampJoin, { opacity: joinAmt, transform: [{ rotate: '-14deg' }, { scale: pop(joinAmt) }] }]}>
              <Text style={[styles.stampText, { color: JOIN }]}>{mine ? 'MINE' : 'JOIN'}</Text>
            </Animated.View>
            <Animated.View pointerEvents="none" style={[styles.stamp, styles.stampPass, { opacity: passAmt, transform: [{ rotate: '14deg' }, { scale: pop(passAmt) }] }]}>
              <Text style={[styles.stampText, { color: PASS }]}>PASS</Text>
            </Animated.View>
            <Animated.View pointerEvents="none" style={[styles.stampSaveWrap, { opacity: saveAmt, transform: [{ scale: pop(saveAmt) }] }]}>
              <View style={[styles.stamp, styles.stampSave]}>
                <Text style={[styles.stampText, { color: SAVE }]}>SAVE</Text>
              </View>
            </Animated.View>
          </View>

          <CardInfo e={e} compact={compact} onOpen={openEvent} />
        </View>
      </Animated.View>

      {/* Buttons stay put under the card. */}
      <View style={[styles.actions, { top: rect.height }]} pointerEvents="box-none">
        <Pressable
          onPress={onRewind}
          disabled={!canRewind}
          style={[styles.round, styles.small, !canRewind && { opacity: 0.4 }]}
          accessibilityRole="button"
          accessibilityLabel="Undo last swipe">
          <Ionicons name="arrow-undo" size={20} color={REWIND} />
        </Pressable>
        <Animated.View style={{ transform: [{ scale: grow(passAmt) }] }}>
          <Pressable onPress={() => fling('pass')} style={[styles.round, styles.big]} accessibilityRole="button" accessibilityLabel="Pass">
            <Ionicons name="close" size={30} color={PASS} />
          </Pressable>
        </Animated.View>
        <Animated.View style={{ transform: [{ scale: grow(saveAmt) }] }}>
          <Pressable
            onPress={() => fling('save')}
            style={[styles.round, styles.small, saved && { backgroundColor: SAVE, borderColor: SAVE }]}
            accessibilityRole="button"
            accessibilityLabel={saved ? 'Saved' : 'Save for later'}>
            <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={20} color={saved ? '#fff' : SAVE} />
          </Pressable>
        </Animated.View>
        <Animated.View style={{ transform: [{ scale: grow(joinAmt) }] }}>
          <Pressable
            onPress={() => (mine ? openEvent() : fling('join'))}
            accessibilityRole="button"
            accessibilityLabel={mine ? 'Manage' : e.instant ? 'Join' : 'Ask to join'}
            style={styles.joinWrap}>
            <LinearGradient
              colors={joined ? [E.lime, E.lime] : ['#FF7A45', '#E5322D']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.join}>
              <Ionicons name={joinIcon} size={28} color={joined ? E.onLime : '#fff'} />
            </LinearGradient>
          </Pressable>
        </Animated.View>
      </View>
    </>
  );
});

function Fact({ icon, text, shrink = false }: { icon: IconName; text: string; shrink?: boolean }) {
  return (
    <View style={[styles.fact, { flexShrink: shrink ? 1 : 0 }]}>
      <Ionicons name={icon} size={12} color={E.inkMuted} />
      <Txt variant="caption" color={E.ink} style={{ fontFamily: Font.bodyBold, flexShrink: 1 }} numberOfLines={1}>
        {text}
      </Txt>
    </View>
  );
}

const JOIN = '#3DBE5A';
const PASS = '#FF4D4D';
const SAVE = '#3BA9F5';
const REWIND = '#F5A623';

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: E.lavenderBg },

  /* Top: brand, place, categories */
  top: { paddingTop: 8, paddingBottom: 12, gap: 10 },
  header: { minHeight: 34, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, gap: 12 },
  logo: { flexDirection: 'row', alignItems: 'flex-start', gap: 2, flexShrink: 0 },
  // No negative letterSpacing: iOS under-measures the wide display font with it and clips the word.
  logoText: { fontFamily: Font.display, fontSize: 24, lineHeight: 32, paddingRight: 2, color: E.ink },
  signIn: { height: 34, paddingHorizontal: 14, borderRadius: Radius.full, backgroundColor: E.coralFill, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  chips: { gap: 8, paddingHorizontal: 16 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 34,
    paddingHorizontal: 13,
    borderRadius: Radius.full,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.lineStrong,
  },
  chipOn: { backgroundColor: E.inkFill, borderColor: E.inkFill },

  /* Deck */
  area: { flex: 1 },
  shadow: {
    borderRadius: Radius.card,
    shadowColor: '#0D0E15',
    shadowOpacity: 0.14,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  card: { flex: 1, borderRadius: Radius.card, overflow: 'hidden', backgroundColor: E.card, borderWidth: 1, borderColor: E.line },
  photo: { flex: 1, margin: 8, marginBottom: 0, borderRadius: 22, overflow: 'hidden', backgroundColor: E.media },
  tapZones: { ...StyleSheet.absoluteFill, flexDirection: 'row' },
  bars: { position: 'absolute', top: 8, left: 12, right: 12, flexDirection: 'row', gap: 4 },
  bar: { flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.45)' },
  barOn: { backgroundColor: '#fff' },
  photoTop: { position: 'absolute', top: 20, left: 12, right: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  glassPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexShrink: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    backgroundColor: E.glass,
  },

  /* Info under the photo */
  info: { paddingTop: 12, paddingHorizontal: 16, paddingBottom: 14, gap: 8 },
  infoCompact: { paddingHorizontal: 14, paddingTop: 10, paddingBottom: 12, gap: 6 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  title: { flex: 1, fontFamily: Font.display, fontSize: 22, lineHeight: 27, color: E.ink },
  titleCompact: { fontSize: 19, lineHeight: 24 },
  more: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: E.inkTint, borderWidth: 1, borderColor: E.line },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6, minWidth: 0 },
  metaText: { fontFamily: Font.bodyBold, fontSize: 13, flexShrink: 1 },
  metaDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: E.inkFaint },
  facts: { flexDirection: 'row', flexWrap: 'nowrap', gap: 6, minWidth: 0 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 4, borderRadius: Radius.full, backgroundColor: E.inkTint },
  hostRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  spots: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 4, borderRadius: Radius.full, backgroundColor: E.coralSoft },
  spotsText: { fontFamily: Font.bodyHeavy, fontSize: 11, color: E.coralInk, letterSpacing: 0.6, textTransform: 'uppercase' },

  stamp: { position: 'absolute', top: 56, paddingHorizontal: 14, paddingVertical: 4, borderRadius: 12, borderWidth: 4, backgroundColor: 'rgba(255,255,255,0.85)' },
  stampJoin: { left: 20, borderColor: JOIN },
  stampPass: { right: 20, borderColor: PASS },
  stampSaveWrap: { position: 'absolute', left: 0, right: 0, top: '38%', alignItems: 'center' },
  stampSave: { position: 'relative', top: 0, borderColor: SAVE },
  stampText: { fontFamily: Font.display, fontSize: 32, letterSpacing: 3 },

  /* Buttons */
  actions: { position: 'absolute', left: 0, right: 0, height: ACTIONS_H, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 18 },
  round: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
    shadowColor: '#0D0E15',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  small: { width: 48, height: 48 },
  big: { width: 60, height: 60 },
  joinWrap: {
    borderRadius: 999,
    shadowColor: '#E5322D',
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 7,
  },
  join: { width: 66, height: 66, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },

  /* Empty */
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 32 },
  emptyIcon: { width: 60, height: 60, borderRadius: 30, backgroundColor: E.inkTint, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  resetBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, paddingHorizontal: 20, paddingVertical: 12, borderRadius: Radius.full, backgroundColor: E.coralFill },
});
