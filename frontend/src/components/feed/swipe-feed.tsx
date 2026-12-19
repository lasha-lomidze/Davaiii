import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { memo, useEffect, useMemo, useState } from 'react';
import {
  Animated,
  PanResponder,
  type PanResponderGestureState,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cityEvents, type FeedEvent, neighborhoodOptions, VIBES, type VibeKey, vibeLabel } from '@/components/discover/data';
import { Dropdown } from '@/components/dropdown';
import { eventGeo, fuzzedCenter } from '@/components/discover/geo';
import { getEventDetails } from '@/components/event/details';
import { openInMaps } from '@/components/event/parts';
import { Avatar, Txt } from '@/components/landing/ui';
import { StreetMap } from '@/components/street-map';
import { LanguageToggle } from '@/components/language-toggle';
import { ThemeToggle } from '@/components/theme-toggle';
import { E, Font, Radius } from '@/constants/electric';
import { setNeighborhood, useLocation } from '@/hooks/use-neighborhood';
import { useSaved } from '@/hooks/use-saved';
import { useTabBarSpace } from '@/hooks/use-tab-bar-space';
import { type JoinState, setJoinState, useJoin } from '@/hooks/use-social';
import { useT } from '@/i18n/language';
import { Pressable, Text } from '@/i18n/ui';

type Category = VibeKey | null;

const SWIPE_DISTANCE = 110;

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

  const deck = useMemo(
    () =>
      cityEvents(city)
        .filter((e) => (!hood || e.hood === hood) && (!category || e.vibe === category) && !passed.includes(e.id))
        .sort((a, b) => a.startsIn - b.startsIn),
    [city, hood, category, passed],
  );
  const current = deck[0];
  // Small phones: drop the extras so labels keep their room.
  const compact = width < 400;
  const narrow = width < 350;
  // Short enough that the Save button under the card stays clear of the tab bar's round "+".
  const room = screenHeight - insets.top - tabBarSpace - HEADER_HEIGHT - 38;
  const cardHeight = Math.max(380, Math.min(Math.round(width * 1.35), 560, room));

  // True while a card is being swiped: the page must not scroll under the finger.
  const [dragging, setDragging] = useState(false);

  return (
    <View style={styles.root}>
      <ScrollView
        scrollEnabled={!dragging}
        directionalLockEnabled
        style={styles.root}
        contentContainerStyle={{ paddingTop: 8, paddingBottom: tabBarSpace + 24 }}
        showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logo}>
            <Text style={[styles.logoText, compact && styles.logoCompact, narrow && styles.logoNarrow]} maxFontSizeMultiplier={1}>
              Davaiii
            </Text>
            <Ionicons name="sparkles" size={narrow ? 14 : 18} color={E.coralFill} />
          </View>
          <View style={styles.toggles}>
            <LanguageToggle />
            <ThemeToggle />
          </View>
        </View>

        {/* Filters */}
        <View style={styles.filters}>
          <Dropdown
            title="Categories"
            options={[{ value: null as Category, label: 'All categories' }, ...VIBES.map((v) => ({ value: v.key as Category, label: v.label }))]}
            value={category}
            onSelect={(v) => {
              setCategory(v);
              setPassed([]);
              setLast(null);
            }}
            width={240}>
            {(open) => (
              <View style={styles.pill}>
                {!narrow && (
                  <View style={styles.pillIcon}>
                    <Ionicons name="flash" size={12} color={E.onLime} />
                  </View>
                )}
                <Txt variant="caption" style={[styles.pillText, compact && { maxWidth: 76 }]} numberOfLines={1}>
                  {category ? vibeLabel(category) : 'Category'}
                </Txt>
                <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={13} color={E.inkMuted} />
              </View>
            )}
          </Dropdown>
          <View style={{ flex: 1 }}>
            <Dropdown title="Pick a neighborhood" options={neighborhoodOptions(city)} value={hood} onSelect={setNeighborhood}>
              {(open) => (
                <View style={styles.pill}>
                  <Ionicons name="location-outline" size={15} color={E.coralFill} />
                  <Txt variant="caption" style={[styles.pillText, { flex: 1 }]} numberOfLines={1}>
                    {hood ?? city}
                  </Txt>
                  <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={13} color={E.inkMuted} />
                </View>
              )}
            </Dropdown>
          </View>
          {!compact && (
            <View style={styles.count}>
              <Txt variant="caption" style={{ fontFamily: Font.bodyBold }}>
                {deck.length}
              </Txt>
            </View>
          )}
          <Pressable style={styles.iconBtn} onPress={() => router.push('/discover')} accessibilityLabel="More filters">
            <Ionicons name="options-outline" size={18} color={E.ink} />
          </Pressable>
        </View>

        {current ? (
          <DeckItem key={current.id} e={current} height={cardHeight} width={width} onSwiped={onSwiped} onDrag={setDragging} />
        ) : (
          <View style={[styles.emptyCard, { height: cardHeight }]}>
            <Ionicons name="moon-outline" size={34} color={E.inkFaint} />
            <Txt variant="md" style={{ textAlign: 'center' }}>
              You’ve seen every Davai here
            </Txt>
            <Txt variant="bodySm" color={E.inkMuted} style={{ textAlign: 'center' }}>
              Try another neighborhood or category, or start the stack over.
            </Txt>
            <Pressable
              style={styles.resetBtn}
              onPress={() => {
                setPassed([]);
                setLast(null);
              }}>
              <Ionicons name="refresh" size={16} color="#fff" />
              <Txt variant="bodySm" color="#fff" style={{ fontFamily: Font.bodyBold }}>
                Start over
              </Txt>
            </Pressable>
          </View>
        )}
      </ScrollView>
      {last && (
        <View style={[styles.toast, { bottom: tabBarSpace + 12 }]} accessibilityLiveRegion="polite">
          {/* Tapping the message itself closes the toast too. */}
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
          <Pressable
            onPress={() => setLast(null)}
            hitSlop={{ top: 10, bottom: 10, left: 4, right: 10 }}
            style={({ pressed }) => [styles.toastClose, pressed && { backgroundColor: 'rgba(255,255,255,0.22)' }]}
            accessibilityRole="button"
            accessibilityLabel="Close">
            <Ionicons name="close" size={18} color="#fff" />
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

const DeckItem = memo(function DeckItem({
  e,
  height,
  width,
  onSwiped,
  onDrag,
}: {
  e: FeedEvent;
  height: number;
  width: number;
  onSwiped: (s: Swipe) => void;
  onDrag: (dragging: boolean) => void;
}) {
  const t = useT();
  const [saved, toggleSaved] = useSaved(e.id);
  const [join, setJoin] = useJoin(e.id);
  const details = useMemo(() => getEventDetails(e), [e]);
  const [pan] = useState(() => new Animated.ValueXY());

  const doJoin = () => {
    if (join === 'idle' && e.host !== 'You') setJoin(e.instant ? 'joined' : 'requested');
  };

  const fling = (dir: 1 | -1) => {
    const prev = join;
    const next: JoinState = dir === 1 && join === 'idle' && e.host !== 'You' ? (e.instant ? 'joined' : 'requested') : join;
    if (dir === 1) doJoin();
    Animated.timing(pan, { toValue: { x: dir * width * 1.4, y: 0 }, duration: 220, useNativeDriver: false }).start(() =>
      onSwiped({ id: e.id, title: e.title, dir, prev, next, key: Date.now() }),
    );
  };

  const settle = () => Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false, friction: 6 }).start();

  // A drag only counts as a swipe once it is clearly sideways; then the page stops scrolling until release.
  // DeckItem is memoized with stable props, so locking the page scroll doesn't re-render it mid-gesture.
  const responder = useMemo(() => {
    const sideways = (g: PanResponderGestureState) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy) * 1.2;
    const end = () => onDrag(false);
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => sideways(g),
      onMoveShouldSetPanResponderCapture: (_, g) => sideways(g),
      onPanResponderGrant: () => onDrag(true),
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
      // Card follows the finger sideways; vertical drift is damped so it doesn't wobble up and down.
      onPanResponderMove: (_, g) => pan.setValue({ x: g.dx, y: g.dy * 0.12 }),
      onPanResponderRelease: (_, g) => {
        end();
        const fast = Math.abs(g.vx) > 0.8 && Math.abs(g.dx) > 40;
        if (g.dx > SWIPE_DISTANCE || (fast && g.dx > 0)) fling(1);
        else if (g.dx < -SWIPE_DISTANCE || (fast && g.dx < 0)) fling(-1);
        else settle();
      },
      onPanResponderTerminate: () => {
        end();
        settle();
      },
    });
  }, [pan, fling, onDrag, settle]);

  const rotate = pan.x.interpolate({ inputRange: [-width, 0, width], outputRange: ['-12deg', '0deg', '12deg'] });
  const joinOpacity = pan.x.interpolate({ inputRange: [0, SWIPE_DISTANCE], outputRange: [0, 1], extrapolate: 'clamp' });
  const passOpacity = pan.x.interpolate({ inputRange: [-SWIPE_DISTANCE, 0], outputRange: [1, 0], extrapolate: 'clamp' });

  const urgent = e.spotsLeft <= 3;
  const hostFirst = e.host.split(' ');
  const compact = width < 400;
  const facts = details.quickFacts.slice(0, width < 350 ? 1 : 2);
  const capacity = details.capacity;
  const geo = eventGeo(e.id, e.city);
  const area = fuzzedCenter(e.id, geo);

  return (
    <View>
      <Animated.View
        {...responder.panHandlers}
        style={[
          styles.card,
          { height, transform: [{ translateX: pan.x }, { translateY: pan.y }, { rotate }] },
        ]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => router.push({ pathname: '/event/[id]', params: { id: e.id } })}>
          <Image source={e.image} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
          {/* Bottom fade so the title stays readable on any photo */}
          {/* Smooth fades (no hard band edges): a light one behind the top badges, a deeper one under the title. */}
          <LinearGradient pointerEvents="none" colors={['rgba(13,14,21,0.35)', 'rgba(13,14,21,0)']} style={styles.shadeTop} />
          <LinearGradient
            pointerEvents="none"
            colors={['rgba(13,14,21,0)', 'rgba(13,14,21,0.35)', 'rgba(13,14,21,0.85)']}
            locations={[0, 0.45, 1]}
            style={styles.shadeBottom}
          />

          <View style={styles.cardTop}>
            <View style={[styles.glassPill, { flexShrink: 1 }]}>
              <Ionicons name="time-outline" size={14} color={E.lime} />
              <Txt variant="caption" color="#fff" style={{ fontFamily: Font.bodyBold, flexShrink: 1 }} numberOfLines={1}>
                {startsLabel(e)}
              </Txt>
            </View>
            <View style={[styles.spots, !urgent && { backgroundColor: 'rgba(13,14,21,0.55)' }]}>
              <Ionicons name="flame" size={12} color="#fff" />
              <Text style={styles.spotsText} numberOfLines={1}>
                {compact ? `${e.spotsLeft} left` : `${e.spotsLeft} spot${e.spotsLeft === 1 ? '' : 's'} left`}
              </Text>
            </View>
          </View>

          <View style={styles.cardBottom}>
            <View style={styles.metaRow}>
              <View style={styles.glassPill}>
                <Avatar name={e.host} size={22} />
                <Txt variant="caption" color="#fff" style={{ fontFamily: Font.bodyBold }} numberOfLines={1}>
                  {hostFirst[0]} {hostFirst[1]?.[0] ? `${hostFirst[1][0]}.` : ''}
                </Txt>
                <View style={styles.hostBadge}>
                  <Text style={styles.hostBadgeText}>Host</Text>
                </View>
              </View>
              <View style={[styles.glassPill, { flexShrink: 1, maxWidth: '100%' }]}>
                <Ionicons name="location-outline" size={13} color="#fff" />
                <Txt variant="caption" color="#fff" style={{ fontFamily: Font.bodyBold, flexShrink: 1 }} numberOfLines={1}>
                  {e.hood} · {distance(e)} km
                </Txt>
              </View>
            </View>

            <Text style={styles.title} numberOfLines={3} adjustsFontSizeToFit minimumFontScale={0.75}>
              {e.title}
            </Text>

            <View style={styles.tags}>
              {facts.map((f) => (
                <View key={f.label} style={styles.glassPill}>
                  <Ionicons name={f.icon} size={12} color="#fff" />
                  <Txt variant="caption" color="#fff" style={{ fontFamily: Font.bodyBold }}>
                    {f.label}
                  </Txt>
                </View>
              ))}
              <View style={styles.limeTag}>
                <Txt variant="caption" color={E.onLime} style={{ fontFamily: Font.bodyBold }}>
                  {details.tagline}
                </Txt>
              </View>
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

      {/* Pass / join is done by swiping; only Save remains as a button. */}
      <View style={styles.actions}>
        <Pressable
          style={[styles.actionXs, saved && { backgroundColor: E.lime }]}
          onPress={toggleSaved}
          accessibilityLabel={saved ? 'Remove from saved' : 'Save'}>
          <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={18} color={saved ? E.onLime : E.ink} />
        </Pressable>
      </View>
      <View style={styles.hints}>
        <View style={styles.hintItem}>
          <Ionicons name="arrow-back" size={13} color={E.inkMuted} />
          <Text style={[styles.hint, { color: E.inkMuted }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
            Swipe to pass
          </Text>
        </View>
        <View style={[styles.hintItem, { justifyContent: 'flex-end' }]}>
          <Text style={[styles.hint, { color: E.coralInk }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
            Swipe to join
          </Text>
          <Ionicons name="arrow-forward" size={13} color={E.coralInk} />
        </View>
      </View>
      <View style={styles.scrollHint}>
        <Text style={styles.hint}>Scroll for details</Text>
        <Ionicons name="chevron-down" size={16} color={E.coralFill} />
      </View>

      <View style={styles.divider} />

      {/* Details */}
      <View style={styles.sections}>
        <Section icon="information-circle-outline" title="About the Davai" right={<Badge label={vibeLabel(e.vibe)} tone="lime" />}>
          <Txt variant="bodySm" color={E.inkMuted}>
            {t(e.blurb)} {t(details.about[1])}
          </Txt>
        </Section>

        <Section
          icon="people-outline"
          title="Who’s Going"
          right={<Badge label={`${e.goingCount} RSVP’d · ${e.spotsLeft} left`} tone="coral" />}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {details.attendees.slice(0, 6).map((p) => (
              <View key={p.name} style={styles.person}>
                <Avatar name={p.name} size={30} />
                <View>
                  <Txt variant="caption" style={{ fontFamily: Font.bodyBold }} numberOfLines={1}>
                    {p.name.split(' ')[0]} {p.name.split(' ')[1]?.[0] ?? ''}.
                  </Txt>
                  <Txt variant="label" color={E.inkFaint} numberOfLines={1} style={{ textTransform: 'none', letterSpacing: 0 }}>
                    {p.tag}
                  </Txt>
                </View>
              </View>
            ))}
          </ScrollView>
          {capacity > 0 && (
            <View style={styles.capTrack}>
              <View style={[styles.capFill, { width: `${Math.round((e.goingCount / capacity) * 100)}%` }]} />
            </View>
          )}
        </Section>

        <Section icon="location-outline" title="Spot Preview" right={<Txt variant="caption" color={E.inkMuted}>{e.hood}</Txt>}>
          <StreetMap
            // Re-centre when the exact spot is revealed.
            key={join === 'joined' ? 'exact' : 'area'}
            center={join === 'joined' ? geo : area}
            initialZoom={join === 'joined' ? 16 : 15}
            height={220}
            markers={join === 'joined' ? [{ kind: 'pin', at: geo }] : [{ kind: 'area', at: area, radiusMeters: 220 }]}
            overlay={
              <>
                <View style={styles.spotChip} pointerEvents="none">
                  <Ionicons name={join === 'joined' ? 'home-outline' : 'lock-closed-outline'} size={14} color={E.coralFill} />
                  <Txt variant="caption" style={{ fontFamily: Font.bodyBold, flexShrink: 1 }} numberOfLines={1}>
                    {join === 'joined' ? e.place : `Approximate area · ${e.hood}`}
                  </Txt>
                </View>
                <Pressable onPress={() => openInMaps(e, join === 'joined')} style={styles.mapOpen} accessibilityRole="link">
                  <Ionicons name="navigate" size={12} color="#fff" />
                  <Txt variant="label" color="#fff">
                    Open in Maps
                  </Txt>
                </Pressable>
              </>
            }
          />
          <View style={styles.lockRow}>
            <Ionicons name="lock-closed-outline" size={12} color={E.inkFaint} />
            <Txt variant="caption" color={E.inkFaint} style={{ flex: 1 }}>
              Exact address revealed {e.instant ? 'instantly when you join' : 'once the host approves your RSVP'}
            </Txt>
          </View>
        </Section>

        <Section icon="list-outline" title="What to Bring & Vibe Rules">
          {[...details.perks.slice(0, 1), ...details.rules.map((r) => `${r.title}: ${r.text}`)].map((line) => (
            <View key={line} style={styles.bullet}>
              <View style={styles.dot} />
              <Txt variant="bodySm" color={E.inkMuted} style={{ flex: 1 }}>
                {line}
              </Txt>
            </View>
          ))}
        </Section>

        <Pressable style={styles.joinBar} onPress={doJoin} disabled={join !== 'idle'}>
          <Ionicons name={join === 'joined' ? 'checkmark-circle' : join === 'requested' ? 'hourglass-outline' : 'flash'} size={18} color={join === 'idle' ? '#fff' : E.ink} />
          <Txt variant="bodySm" color={join === 'idle' ? '#fff' : E.ink} style={{ fontFamily: Font.bodyBold }}>
            {join === 'joined' ? 'You’re in! See you there' : join === 'requested' ? 'Requested · awaiting host' : e.instant ? 'Join now' : 'Request to join'}
          </Txt>
        </Pressable>
        {join !== 'idle' && (
          <Pressable onPress={() => setJoin('idle')} style={{ alignSelf: 'center' }}>
            <Txt variant="caption" color={E.inkMuted} style={{ textDecorationLine: 'underline' }}>
              {join === 'joined' ? 'Can’t make it? Leave this Davai' : 'Cancel request'}
            </Txt>
          </Pressable>
        )}
      </View>
    </View>
  );
});

function Section({
  icon,
  title,
  right,
  children,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <Ionicons name={icon} size={18} color={E.coralFill} />
        <Txt variant="md" style={{ flex: 1, fontSize: 17 }} numberOfLines={1}>
          {title}
        </Txt>
        {right}
      </View>
      {children}
    </View>
  );
}

function Badge({ label, tone }: { label: string; tone: 'lime' | 'coral' }) {
  return (
    <View style={[styles.badge, { backgroundColor: tone === 'lime' ? E.limeSoft : E.coralSoft }]}>
      <Txt variant="caption" color={tone === 'lime' ? E.limeInk : E.coralInk} style={{ fontFamily: Font.bodyBold }} numberOfLines={1}>
        {label}
      </Txt>
    </View>
  );
}

const shadow = { shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 3 };

/** Page padding + logo row + filter row above the card. */
const HEADER_HEIGHT = 120;

const styles = StyleSheet.create({
  toggles: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  root: { flex: 1, backgroundColor: E.canvas },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 6, gap: 8 },
  logo: { flexDirection: 'row', alignItems: 'flex-start', gap: 2, flexShrink: 0 },
  // No negative letterSpacing: iOS under-measures the wide display font with it and clips the word.
  logoText: { fontFamily: Font.display, fontSize: 28, lineHeight: 36, color: E.ink, flexShrink: 0, paddingRight: 2 },
  logoCompact: { fontSize: 24 },
  logoNarrow: { fontSize: 19 },

  filters: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 12, zIndex: 5 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 40,
    paddingHorizontal: 12,
    borderRadius: Radius.full,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
    ...shadow,
  },
  pillIcon: { width: 20, height: 20, borderRadius: 10, backgroundColor: E.lime, alignItems: 'center', justifyContent: 'center' },
  pillText: { fontFamily: Font.bodyBold, maxWidth: 110 },
  count: { minWidth: 28, height: 28, borderRadius: 14, backgroundColor: E.inkTint, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: E.card, borderWidth: 1, borderColor: E.line, alignItems: 'center', justifyContent: 'center', ...shadow },

  card: { marginHorizontal: 16, borderRadius: Radius.card, overflow: 'hidden', backgroundColor: E.media, ...shadow, shadowOpacity: 0.18, shadowRadius: 20 },
  shadeTop: { position: 'absolute', top: 0, left: 0, right: 0, height: 140 },
  shadeBottom: { position: 'absolute', bottom: 0, left: 0, right: 0, height: '65%' },
  cardTop: { position: 'absolute', top: 14, left: 14, right: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  glassPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(13,14,21,0.45)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  spots: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: Radius.full, backgroundColor: E.coralFill, flexShrink: 0 },
  spotsText: { fontFamily: Font.bodyHeavy, fontSize: 11, color: '#fff', letterSpacing: 0.8, textTransform: 'uppercase' },
  // Leaves room for the action buttons that overlap the card's bottom edge.
  cardBottom: { position: 'absolute', left: 14, right: 14, bottom: 46, gap: 10 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  hostBadge: { backgroundColor: E.lime, borderRadius: Radius.full, paddingHorizontal: 6, paddingVertical: 1 },
  hostBadgeText: { fontFamily: Font.bodyBold, fontSize: 10, color: E.onLime },
  title: { fontFamily: Font.display, fontSize: 30, lineHeight: 33, color: '#fff', letterSpacing: -0.4 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  limeTag: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: Radius.full, backgroundColor: E.lime },
  stamp: { position: 'absolute', top: 70, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 10, borderWidth: 3, backgroundColor: E.glass },
  stampJoin: { left: 20, borderColor: E.lime, transform: [{ rotate: '-12deg' }] },
  stampPass: { right: 20, borderColor: E.coral, transform: [{ rotate: '12deg' }] },
  stampText: { fontFamily: Font.display, fontSize: 26, letterSpacing: 2 },

  actions: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: -22 },
  actionXs: { width: 44, height: 44, borderRadius: 22, backgroundColor: E.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: E.line, ...shadow },
  hints: { flexDirection: 'row', gap: 12, paddingHorizontal: 24, marginTop: 12 },
  hintItem: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 5, minWidth: 0 },
  hint: { fontFamily: Font.bodyBold, fontSize: 11, letterSpacing: 0.6, textTransform: 'uppercase', color: E.inkMuted, flexShrink: 1 },
  scrollHint: { alignItems: 'center', marginTop: 18 },
  divider: { height: 1, backgroundColor: E.lineStrong, marginHorizontal: 16, marginTop: 16, marginBottom: 20 },

  sections: { paddingHorizontal: 16, gap: 16 },
  section: { backgroundColor: E.card, borderRadius: Radius.lg, borderWidth: 1, borderColor: E.line, padding: 18, gap: 12, ...shadow, shadowOpacity: 0.04 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  badge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.full, maxWidth: 170 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, paddingLeft: 8, paddingRight: 12, borderRadius: Radius.full, backgroundColor: E.inkTint, maxWidth: 150 },
  capTrack: { height: 6, borderRadius: 3, backgroundColor: E.inkTint, overflow: 'hidden' },
  capFill: { height: '100%', borderRadius: 3, backgroundColor: E.coralFill },
  spotChip: { position: 'absolute', left: 12, bottom: 22, maxWidth: '78%', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: E.card, paddingHorizontal: 14, paddingVertical: 9, borderRadius: Radius.full, ...shadow },
  mapOpen: { position: 'absolute', left: 12, top: 12, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: Radius.full, backgroundColor: E.inkFill },
  lockRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bullet: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: E.lime, marginTop: 7 },
  joinBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 52, borderRadius: Radius.full, backgroundColor: E.coralFill, marginTop: 4 },

  emptyCard: { marginHorizontal: 16, borderRadius: Radius.card, backgroundColor: E.card, borderWidth: 1, borderColor: E.line, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 32 },
  toast: {
    position: 'absolute',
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
    ...shadow,
    shadowOpacity: 0.25,
    shadowRadius: 16,
  },
  toastBody: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 2 },
  toastClose: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.1)' },
  toastIcon: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  toastTitle: { fontFamily: Font.bodyBold, fontSize: 14, color: '#fff' },
  toastSub: { fontFamily: Font.body, fontSize: 12, color: 'rgba(255,255,255,0.65)' },
  toastUndo: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 8, borderRadius: Radius.full, backgroundColor: E.lime },
  toastUndoText: { fontFamily: Font.bodyBold, fontSize: 13, color: E.onLime },
  resetBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, paddingHorizontal: 20, paddingVertical: 12, borderRadius: Radius.full, backgroundColor: E.coralFill },
});
