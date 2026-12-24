import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { memo, useEffect, useMemo, useState } from 'react';
import { Animated, PanResponder, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { cityEvents, type FeedEvent, neighborhoodOptions, VIBES, type VibeKey, vibeLabel } from '@/components/discover/data';
import { Dropdown } from '@/components/dropdown';
import { getEventDetails } from '@/components/event/details';
import { COVERS, coverUrl } from '@/components/host/draft';
import { Avatar, type IconName, PulseDot, Txt } from '@/components/landing/ui';
import { E, Font, Radius } from '@/constants/electric';
import { setNeighborhood, useLocation } from '@/hooks/use-neighborhood';
import { toggleSaved, useSaved } from '@/hooks/use-saved';
import { useTabBarSpace } from '@/hooks/use-tab-bar-space';
import { type JoinState, setJoinState, useJoin } from '@/hooks/use-social';
import { Pressable, Text } from '@/i18n/ui';

/*
 * Phone home: a swipe deck.
 * - One big rounded card laid out as a column: the photo fills whatever height is left, and the
 *   event info sits on a fixed-height panel below it (always readable, never covering the photo,
 *   and the photo never jumps when you flip between photos).
 * - The panel shows the same photo blurred, so the card reads as one piece.
 * - The next card peeks out underneath and comes forward as the top one leaves.
 * - Right = join, left = pass, up = save. The buttons do the same and grow as you drag.
 * - Tap the left / right side of the photo to flip photos; the middle opens the event.
 */

type Category = VibeKey | null;
type Dir = 'join' | 'pass' | 'save';

const SWIPE = 110;
/** Height of the button row under the card. */
const ACTIONS_H = 88;
/** How far the next card shows below the top one. */
const PEEK = 10;
/** Scale of the waiting card. */
const BEHIND_SCALE = 0.94;

/** What one swipe did, so the feed can offer Undo. */
type Swipe = { id: string; title: string; dir: Dir; prev: JoinState; next: JoinState; newlySaved: boolean };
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

/** Where the card sits inside the deck area. */
function cardRect(area: Area) {
  // A tall photo card, like Tinder; never wider than a 3:4.4 portrait on big screens.
  // A little room is left at the bottom so the card underneath can peek out.
  const h = Math.max(320, area.h - ACTIONS_H - PEEK);
  const w = Math.min(area.w - 20, 520, Math.round(h * 0.78));
  return { position: 'absolute' as const, width: w, height: h, left: (area.w - w) / 2, top: 0 };
}

export function SwipeFeed() {
  const tabBarSpace = useTabBarSpace();
  const { city, hood } = useLocation();
  const [category, setCategory] = useState<Category>(null);
  const [passed, setPassed] = useState<string[]>([]);
  const [last, setLast] = useState<Swipe | null>(null);
  const [area, setArea] = useState<Area>({ w: 0, h: 0 });

  useEffect(() => {
    if (!last) return;
    const t = setTimeout(() => setLast(null), 4000);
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
            <Ionicons name="sparkles" size={15} color={E.lime} />
          </View>
          <View style={styles.locationWrap}>
            <Dropdown title="Pick a neighborhood" options={neighborhoodOptions(city)} value={hood} onSelect={setNeighborhood} width={260}>
              {(open) => (
                <View style={[styles.glass, open && { borderColor: E.lime }]}>
                  <Ionicons name="location" size={14} color={E.lime} />
                  <Txt variant="caption" color="#fff" style={styles.locationText} numberOfLines={1}>
                    {hood ?? city}
                  </Txt>
                  <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={13} color="rgba(255,255,255,0.75)" />
                </View>
              )}
            </Dropdown>
          </View>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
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
                <Ionicons name="moon-outline" size={28} color="#fff" />
              </View>
              <Txt variant="md" color="#fff" style={{ textAlign: 'center' }}>
                You’ve seen every Davai here
              </Txt>
              <Txt variant="bodySm" color="rgba(255,255,255,0.7)" style={{ textAlign: 'center' }}>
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

      {last && <UndoToast swipe={last} onUndo={undo} onClose={() => setLast(null)} />}
    </View>
  );
}

function UndoToast({ swipe, onUndo, onClose }: { swipe: Swipe; onUndo: () => void; onClose: () => void }) {
  const label =
    swipe.dir === 'pass'
      ? 'Passed'
      : swipe.dir === 'save'
        ? 'Saved for later'
        : swipe.prev === swipe.next
          ? swipe.next === 'joined'
            ? 'Already going'
            : swipe.next === 'requested'
              ? 'Already requested'
              : 'Skipped'
          : swipe.next === 'joined'
            ? 'You’re in!'
            : 'Request sent';
  const icon: IconName = swipe.dir === 'pass' ? 'close' : swipe.dir === 'save' ? 'bookmark' : swipe.next === 'requested' ? 'hourglass-outline' : 'checkmark';
  const good = swipe.dir !== 'pass';
  return (
    <View style={styles.toast} accessibilityLiveRegion="polite">
      <Pressable onPress={onClose} style={styles.toastBody} accessibilityLabel="Dismiss">
        <View style={[styles.toastIcon, { backgroundColor: good ? E.lime : 'rgba(255,255,255,0.14)' }]}>
          <Ionicons name={icon} size={15} color={good ? E.onLime : '#fff'} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.toastTitle} numberOfLines={1}>
            {label}
          </Text>
          <Text style={styles.toastSub} numberOfLines={1}>
            {swipe.title}
          </Text>
        </View>
      </Pressable>
      <Pressable onPress={onUndo} hitSlop={8} style={styles.toastUndo} accessibilityRole="button" accessibilityLabel="Undo last swipe">
        <Ionicons name="arrow-undo" size={14} color={E.onLime} />
        <Text style={styles.toastUndoText}>Undo</Text>
      </Pressable>
    </View>
  );
}

function CategoryChip({ label, icon, on, onPress }: { label: string; icon: IconName; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }} style={[styles.glass, on && styles.chipOn]}>
      <Ionicons name={icon} size={13} color={on ? E.coralFill : 'rgba(255,255,255,0.85)'} />
      <Txt variant="caption" color={on ? '#14151C' : '#fff'} style={{ fontFamily: Font.bodyBold }} numberOfLines={1}>
        {label}
      </Txt>
    </Pressable>
  );
}

/** Event info on the panel under the photo. Below the title it tells a different part per photo. */
function CardInfo({
  e,
  photo = 0,
  people = [],
  compact = false,
  onOpen,
}: {
  e: FeedEvent;
  photo?: number;
  people?: string[];
  compact?: boolean;
  onOpen?: () => void;
}) {
  const live = e.startsIn <= 0;
  const urgent = e.spotsLeft <= 3;
  const [first, lastName] = e.host.split(' ');
  const hostShort = `${first}${lastName?.[0] ? ` ${lastName[0]}.` : ''}`;
  return (
    <View pointerEvents="box-none" style={[styles.info, compact && styles.infoCompact]}>
      <View style={styles.badges} pointerEvents="none">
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

      <Text style={[styles.title, compact && styles.titleCompact]} numberOfLines={2} pointerEvents="none">
        {e.title}
      </Text>

      {/* Fixed height, so flipping photos never resizes the panel (and the photo above it). */}
      <View pointerEvents="none" style={styles.detail}>
        {photo === 1 ? (
          <Txt variant="bodySm" color="rgba(255,255,255,0.92)" numberOfLines={2}>
            {e.blurb}
          </Txt>
        ) : photo === 2 ? (
          <View style={styles.facts}>
            {people.slice(0, 4).map((name) => (
              <View key={name} style={styles.person}>
                <Avatar name={name} size={20} />
                <Txt variant="caption" raw color="#fff" style={{ fontFamily: Font.bodyBold }} numberOfLines={1}>
                  {name.split(' ')[0]}
                </Txt>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.facts}>
            <Fact icon="navigate" text={`${distance(e)} km · ${e.hood}`} />
            <Fact icon="people" text={`${e.goingCount} going`} />
            {e.instant && <Fact icon="flash" text="Instant join" />}
          </View>
        )}
      </View>

      <View style={styles.hostRow}>
        <View style={styles.host} pointerEvents="none">
          <Avatar name={e.host} size={26} ring="rgba(255,255,255,0.9)" />
          <Txt variant="caption" color="rgba(255,255,255,0.9)" numberOfLines={1} style={{ flexShrink: 1 }}>
            {`Hosted by ${hostShort}`}
          </Txt>
          {e.superhost && <Ionicons name="checkmark-circle" size={15} color={E.lime} />}
        </View>
        <Pressable onPress={onOpen} style={styles.more} accessibilityRole="link" accessibilityLabel="Open event details" hitSlop={8}>
          <Ionicons name="information" size={18} color="#fff" />
        </Pressable>
      </View>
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
  const details = useMemo(() => getEventDetails(e), [e]);
  const photos = useMemo(() => photosFor(e), [e]);
  const [photo, setPhoto] = useState(0);
  const [pan] = useState(() => new Animated.ValueXY());
  const mine = e.host === 'You';
  const rect = cardRect(area);
  const compact = rect.width < 350;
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
      onSwiped({ id: e.id, title: e.title, dir, prev, next: nextJoin, newlySaved }),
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
  // The next card waits underneath, a little smaller, and comes forward as this one leaves.
  const behind = Animated.add(
    pan.x.interpolate({ inputRange: [-width, 0, width], outputRange: [1, 0, 1], extrapolate: 'clamp' }),
    pan.y.interpolate({ inputRange: [-height, 0], outputRange: [1, 0], extrapolate: 'clamp' }),
  );
  const behindScale = behind.interpolate({ inputRange: [0, 1], outputRange: [BEHIND_SCALE, 1], extrapolate: 'clamp' });
  // Shift it down so its bottom edge shows PEEK px below the top card.
  const restY = (rect.height * (1 - BEHIND_SCALE)) / 2 + PEEK;
  const behindY = behind.interpolate({ inputRange: [0, 1], outputRange: [restY, 0], extrapolate: 'clamp' });
  const behindDim = behind.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0], extrapolate: 'clamp' });
  const grow = (amt: Animated.AnimatedInterpolation<number>) => amt.interpolate({ inputRange: [0, 1], outputRange: [1, 1.18] });
  const pop = (amt: Animated.AnimatedInterpolation<number>) => amt.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] });

  const vibe = VIBES.find((v) => v.key === e.vibe);
  const flip = (step: 1 | -1) => setPhoto((i) => Math.max(0, Math.min(photos.length - 1, i + step)));
  const joinIcon: IconName = mine ? 'create-outline' : join === 'joined' ? 'checkmark' : join === 'requested' ? 'hourglass-outline' : e.instant ? 'flash' : 'hand-left';
  const joined = join !== 'idle' && !mine;

  return (
    <>
      {next && (
        <Animated.View pointerEvents="none" style={[rect, styles.card, { transform: [{ translateY: behindY }, { scale: behindScale }] }]}>
          <Blur src={next.image} />
          <View style={styles.photo}>
            <Image source={next.image} style={StyleSheet.absoluteFill} contentFit="cover" />
            <LinearGradient colors={EDGE} style={styles.photoEdge} />
          </View>
          <CardInfo e={next} compact={compact} />
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#000', opacity: behindDim }]} />
        </Animated.View>
      )}

      <Animated.View {...handlers} style={[rect, styles.card, { transform: [{ translateX: pan.x }, { translateY: pan.y }, { rotate }] }]}>
        {/* Behind the info panel: the same photo, blurred, so the panel takes on its colours. */}
        <Blur src={photos[photo]} />

        <View style={styles.photo}>
          {photos.map((src, i) => (
            <Image key={src} source={src} style={[StyleSheet.absoluteFill, { opacity: i === photo ? 1 : 0 }]} contentFit="cover" transition={150} />
          ))}

          {/* Tap zones: left / right third flips photos, the middle opens the event. */}
          <View style={styles.tapZones}>
            <Pressable style={{ flex: 1 }} onPress={() => (photo > 0 ? flip(-1) : openEvent())} accessibilityLabel="Previous photo" />
            <Pressable style={{ flex: 1.2 }} onPress={openEvent} accessibilityLabel={e.title} />
            <Pressable style={{ flex: 1 }} onPress={() => (photo < photos.length - 1 ? flip(1) : openEvent())} accessibilityLabel="Next photo" />
          </View>

          {/* Soft bottom edge so the photo melts into the blurred part. */}
          <LinearGradient pointerEvents="none" colors={EDGE} style={styles.photoEdge} />
          <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0.45)', 'rgba(0,0,0,0)']} style={styles.photoShade} />

          {/* Story-style progress bars, one per photo. */}
          {photos.length > 1 && (
            <View style={styles.bars} pointerEvents="none">
              {photos.map((src, i) => (
                <View key={src} style={[styles.bar, i === photo && styles.barOn]} />
              ))}
            </View>
          )}

          <View style={styles.photoTop} pointerEvents="none">
            <View style={styles.vibe}>
              {vibe && <Ionicons name={vibe.icon} size={12} color="#fff" />}
              <Txt variant="caption" color="#fff" style={{ fontFamily: Font.bodyBold }} numberOfLines={1}>
                {vibeLabel(e.vibe)}
              </Txt>
            </View>
            {saved && (
              <View style={[styles.vibe, { backgroundColor: SAVE }]}>
                <Ionicons name="bookmark" size={12} color="#fff" />
              </View>
            )}
          </View>

          <Animated.View pointerEvents="none" style={[styles.stamp, styles.stampJoin, { opacity: joinAmt, transform: [{ rotate: '-14deg' }, { scale: pop(joinAmt) }] }]}>
            <Text style={[styles.stampText, { color: E.lime }]}>{mine ? 'MINE' : 'JOIN'}</Text>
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

        <CardInfo e={e} photo={photo} people={details.attendees.map((p) => p.name)} compact={compact} onOpen={openEvent} />

        {/* A light colour wash over the whole card while dragging. */}
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(150, 230, 40, 0.16)', opacity: joinAmt }]} />
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255, 77, 46, 0.16)', opacity: passAmt }]} />
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(59, 169, 245, 0.16)', opacity: saveAmt }]} />
      </Animated.View>

      {/* Buttons stay put under the card. */}
      <View style={[styles.actions, { top: rect.top + rect.height + PEEK }]} pointerEvents="box-none">
        <Pressable
          onPress={onRewind}
          disabled={!canRewind}
          style={[styles.round, styles.small, !canRewind && { opacity: 0.45 }]}
          accessibilityRole="button"
          accessibilityLabel="Undo last swipe">
          <Ionicons name="arrow-undo" size={20} color={REWIND} />
        </Pressable>
        <Animated.View style={{ transform: [{ scale: grow(passAmt) }] }}>
          <Pressable onPress={() => fling('pass')} style={[styles.round, styles.big]} accessibilityRole="button" accessibilityLabel="Pass">
            <Ionicons name="close" size={32} color={PASS} />
          </Pressable>
        </Animated.View>
        <Animated.View style={{ transform: [{ scale: grow(saveAmt) }] }}>
          <Pressable
            onPress={() => fling('save')}
            style={[styles.round, styles.small, saved && { backgroundColor: SAVE }]}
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
              <Ionicons name={joinIcon} size={30} color={joined ? E.onLime : '#fff'} />
            </LinearGradient>
          </Pressable>
        </Animated.View>
      </View>
    </>
  );
});

function Blur({ src }: { src: string }) {
  return (
    <>
      <Image source={src} style={StyleSheet.absoluteFill} contentFit="cover" blurRadius={36} transition={200} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: PANEL }]} />
    </>
  );
}

function Fact({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={styles.fact}>
      <Ionicons name={icon} size={12} color="#fff" />
      <Txt variant="caption" color="#fff" style={{ fontFamily: Font.bodyBold, flexShrink: 1 }} numberOfLines={1}>
        {text}
      </Txt>
    </View>
  );
}

const PASS = '#FF4D4D';
const SAVE = '#3BA9F5';
const REWIND = '#F5A623';
const GLASS = 'rgba(255, 255, 255, 0.14)';
const GLASS_LINE = 'rgba(255, 255, 255, 0.22)';
/** Tint over the blurred photo behind the info panel. */
const PANEL = 'rgba(12,12,18,0.55)';
/** Photo bottom fades into the panel. */
const EDGE = ['rgba(12,12,18,0)', 'rgba(12,12,18,0.55)'] as const;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0D0E15' },

  /* Top: brand, place, categories */
  top: { paddingTop: 8, paddingBottom: 12, gap: 10, zIndex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, gap: 12 },
  logo: { flexDirection: 'row', alignItems: 'flex-start', gap: 2, flexShrink: 0 },
  // No negative letterSpacing: iOS under-measures the wide display font with it and clips the word.
  logoText: { fontFamily: Font.display, fontSize: 24, lineHeight: 32, paddingRight: 2, color: '#fff' },
  locationWrap: { flexShrink: 1, minWidth: 0 },
  locationText: { fontFamily: Font.bodyBold, flexShrink: 1, maxWidth: 150 },
  chips: { gap: 8, paddingHorizontal: 16 },
  glass: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 34,
    paddingHorizontal: 13,
    borderRadius: Radius.full,
    backgroundColor: GLASS,
    borderWidth: 1,
    borderColor: GLASS_LINE,
  },
  chipOn: { backgroundColor: '#fff', borderColor: '#fff' },

  /* Deck */
  area: { flex: 1, zIndex: 2 },
  card: {
    borderRadius: 26,
    overflow: 'hidden',
    backgroundColor: '#1B1C26',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  photo: { flex: 1, minHeight: 180, overflow: 'hidden' },
  photoEdge: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 90 },
  photoShade: { position: 'absolute', left: 0, right: 0, top: 0, height: 90 },
  tapZones: { ...StyleSheet.absoluteFill, flexDirection: 'row' },
  bars: { position: 'absolute', top: 8, left: 10, right: 10, flexDirection: 'row', gap: 4 },
  bar: { flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.35)' },
  barOn: { backgroundColor: '#fff' },
  photoTop: { position: 'absolute', top: 20, left: 12, right: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  vibe: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexShrink: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(0,0,0,0.38)',
  },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 3,
    paddingRight: 10,
    paddingVertical: 3,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },

  /* Info panel under the photo */
  info: { paddingTop: 12, paddingHorizontal: 16, paddingBottom: 14, gap: 8 },
  infoCompact: { paddingHorizontal: 14, paddingTop: 10, paddingBottom: 12, gap: 6 },
  detail: { height: 44, justifyContent: 'center', overflow: 'hidden' },
  badges: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  when: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.full, backgroundColor: 'rgba(255,255,255,0.2)' },
  spots: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.full, backgroundColor: E.coralFill },
  spotsText: { fontFamily: Font.bodyHeavy, fontSize: 11, color: '#fff', letterSpacing: 0.8, textTransform: 'uppercase' },
  title: {
    fontFamily: Font.display,
    fontSize: 26,
    lineHeight: 31,
    color: '#fff',
    textShadowColor: 'rgba(0,0,0,0.4)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 8,
  },
  titleCompact: { fontSize: 22, lineHeight: 27 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, maxHeight: 44, overflow: 'hidden' },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 5, flexShrink: 1, paddingHorizontal: 9, paddingVertical: 4, borderRadius: Radius.full, backgroundColor: 'rgba(255,255,255,0.18)' },
  hostRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  host: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8 },
  more: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
  },

  stamp: { position: 'absolute', top: 56, paddingHorizontal: 14, paddingVertical: 4, borderRadius: 12, borderWidth: 4, backgroundColor: 'rgba(0,0,0,0.15)' },
  stampJoin: { left: 20, borderColor: E.lime },
  stampPass: { right: 20, borderColor: PASS },
  stampSaveWrap: { position: 'absolute', left: 0, right: 0, top: '38%', alignItems: 'center' },
  stampSave: { position: 'relative', top: 0, borderColor: SAVE },
  stampText: { fontFamily: Font.display, fontSize: 34, letterSpacing: 3 },

  /* Buttons */
  actions: { position: 'absolute', left: 0, right: 0, height: ACTIONS_H, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 18 },
  round: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  small: { width: 48, height: 48 },
  big: { width: 62, height: 62 },
  joinWrap: {
    borderRadius: 999,
    shadowColor: '#E5322D',
    shadowOpacity: 0.5,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  join: { width: 68, height: 68, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },

  /* Empty */
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 32 },
  emptyIcon: { width: 60, height: 60, borderRadius: 30, backgroundColor: GLASS, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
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
    backgroundColor: 'rgba(13,14,21,0.94)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    zIndex: 20,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  toastBody: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 2 },
  toastIcon: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  toastTitle: { fontFamily: Font.bodyBold, fontSize: 14, color: '#fff' },
  toastSub: { fontFamily: Font.body, fontSize: 12, color: 'rgba(255,255,255,0.65)' },
  toastUndo: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 8, borderRadius: Radius.full, backgroundColor: E.lime },
  toastUndoText: { fontFamily: Font.bodyBold, fontSize: 13, color: E.onLime },
});
