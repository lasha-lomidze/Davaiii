import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { type ComponentRef, useMemo, useRef, useState } from 'react';
import { type GestureResponderEvent, Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { cityEvents, type FeedEvent, neighborhoodOptions, VIBES, type VibeKey, vibeLabel } from '@/components/discover/data';
import { eventGeo, hoodCenter } from '@/components/discover/geo';
import { Dropdown } from '@/components/dropdown';
import { Footer } from '@/components/landing/footer';
import { Avatar, Container, type IconName, Txt } from '@/components/landing/ui';
import { StreetMap } from '@/components/street-map';
import { E, Font, Glow, Radius } from '@/constants/electric';
import { useTabBarSpace } from '@/hooks/use-tab-bar-space';
import { setNeighborhood, useLocation } from '@/hooks/use-neighborhood';
import { useJoin } from '@/hooks/use-social';
import { Pressable, TextInput } from '@/i18n/ui';
import { searchable } from '@/i18n/translate';

type TimeFilter = 'now' | 'next2h' | 'tonight';
type SortKey = 'nearest' | 'soonest' | 'spots';

const LAVENDER = E.lavender;
const LAVENDER_BG = E.lavenderBg;
const RADII = [1, 2, 5, null] as const;
type RadiusKm = (typeof RADII)[number];

const TIME_CHIPS: { key: TimeFilter; label: string; icon?: IconName }[] = [
  { key: 'now', label: 'Happening Now', icon: 'radio-button-on' },
  { key: 'next2h', label: 'Next 2 Hours' },
  { key: 'tonight', label: 'Tonight' },
];

const SORTS: { key: SortKey; label: string; icon: IconName }[] = [
  { key: 'nearest', label: 'Nearest', icon: 'navigate' },
  { key: 'soonest', label: 'Starting soon', icon: 'time' },
  { key: 'spots', label: 'Last spots', icon: 'flame' },
];

/** Straight-line distance in metres. */
function distance(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

const fmtDistance = (m: number) => (m < 950 ? `${Math.round(m / 10) * 10}m away` : `${(m / 1000).toFixed(1)} km away`);
/** Rough walking time at 5 km/h. */
const walkMin = (m: number) => Math.max(1, Math.round(m / 83));

function passesTime(e: FeedEvent, t: TimeFilter | null) {
  if (t === 'now') return e.startsIn <= 0 || e.when === 'now';
  if (t === 'next2h') return e.startsIn <= 120;
  if (t === 'tonight') return e.when === 'now' || e.when === 'tonight';
  return true;
}

/** "Live now", "In 25 min", "In 2 h", else the event's own time label. */
function startLabel(e: FeedEvent) {
  if (e.startsIn <= 0) return { text: 'Live now', live: true };
  if (e.startsIn < 60) return { text: `In ${e.startsIn} min`, live: false };
  if (e.startsIn < 240) return { text: `In ${Math.round(e.startsIn / 60)} h`, live: false };
  return { text: e.time, live: false };
}

const pinColor = (e: FeedEvent) => (e.startsIn <= 0 ? E.limeInk : E.coralFill);

/** Live Map: filter bar, a list of nearby Davais and a map that follows the selection. */
export function LiveMap() {
  const tabBarSpace = useTabBarSpace();
  const { width, height } = useWindowDimensions();
  const wide = width >= 900;
  const { city, hood } = useLocation();
  const events = useMemo(() => cityEvents(city), [city]);
  // Distances are measured from the chosen neighborhood, or the city centre.
  const origin = useMemo(() => hoodCenter(city, hood, events), [city, hood, events]);

  const [query, setQuery] = useState('');
  const [time, setTime] = useState<TimeFilter | null>(null);
  const [vibes, setVibes] = useState<VibeKey[]>([]);
  const [radius, setRadius] = useState<RadiusKm>(null);
  const [sort, setSort] = useState<SortKey>('nearest');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [focusSeq, setFocusSeq] = useState(0);

  const listRef = useRef<ComponentRef<typeof ScrollView>>(null);
  // Card offsets inside the list, so a pin click can scroll its card into view.
  const cardY = useRef<Record<string, number>>({});

  const q = query.trim().toLowerCase();
  // Everything except the time filter, so the time chips can show live counts.
  const base = useMemo(
    () =>
      events
        .map((e) => {
          const geo = eventGeo(e.id, e.city);
          return { e, geo, dist: distance(origin, geo) };
        })
        .filter(
          ({ e, dist }) =>
            (!vibes.length || vibes.includes(e.vibe)) &&
            (radius === null || dist <= radius * 1000) &&
            (!q || searchable(e.title, e.hood, e.place, vibeLabel(e.vibe), e.host).includes(q)),
        ),
    [events, origin, q, vibes, radius],
  );

  const results = useMemo(() => {
    const list = base.filter(({ e }) => passesTime(e, time));
    if (sort === 'soonest') return list.sort((a, b) => a.e.startsIn - b.e.startsIn);
    if (sort === 'spots') return list.sort((a, b) => a.e.spotsLeft - b.e.spotsLeft || a.dist - b.dist);
    return list.sort((a, b) => a.dist - b.dist);
  }, [base, time, sort]);

  // Keep a valid selection as filters change: fall back to the first result.
  const selIndex = Math.max(0, results.findIndex((r) => r.e.id === selectedId));
  const selected = results[selIndex];
  const activeFilters = (time ? 1 : 0) + vibes.length + (radius !== null ? 1 : 0) + (q ? 1 : 0);

  const select = (id: string, scrollList = false) => {
    setSelectedId(id);
    setFocusSeq((s) => s + 1);
    const y = cardY.current[id];
    if (scrollList && y !== undefined) listRef.current?.scrollTo({ y: Math.max(0, y - 12), animated: true });
  };
  const step = (dir: 1 | -1) => {
    if (!results.length) return;
    select(results[(selIndex + dir + results.length) % results.length].e.id, true);
  };

  const resetFilters = () => {
    setQuery('');
    setTime(null);
    setVibes([]);
    setRadius(null);
  };
  const toggleVibe = (v: VibeKey) => setVibes((cur) => (cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]));
  const cycleRadius = () => setRadius((r) => RADII[(RADII.indexOf(r) + 1) % RADII.length]);
  const liveCount = results.filter((r) => r.e.startsIn <= 0).length;

  const mapHeight = wide ? Math.max(580, height - 64 - 76 - 40) : 400;

  const radiusChip = (
    <Pressable onPress={cycleRadius} style={[styles.chip, wide && styles.radius]} accessibilityLabel="Change search radius">
      <Ionicons name="navigate" size={12} color={E.coralFill} />
      <Txt variant="caption" style={styles.bold}>
        {radius === null ? 'Any distance' : `Within ${radius} km`}
      </Txt>
      {wide && <Ionicons name="swap-horizontal" size={12} color={E.inkMuted} />}
    </Pressable>
  );

  const filterBar = (
    <View style={[styles.filterBar, !wide && styles.filterBarPlain]}>
      <View style={[styles.search, !wide && styles.searchPhone]}>
        <Ionicons name="search" size={15} color={E.inkFaint} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={`Search ${city} neighborhood or vibe…`}
          placeholderTextColor={E.inkFaint}
          style={styles.searchInput}
        />
        {query.length > 0 && (
          <Pressable onPress={() => setQuery('')} accessibilityLabel="Clear search">
            <Ionicons name="close-circle" size={16} color={E.inkFaint} />
          </Pressable>
        )}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={wide ? { flex: 1 } : styles.chipsRow} contentContainerStyle={styles.chips}>
        {TIME_CHIPS.map((c) => {
          const on = time === c.key;
          const n = base.filter(({ e }) => passesTime(e, c.key)).length;
          return (
            <Pressable key={c.key} onPress={() => setTime(on ? null : c.key)} style={[styles.chip, on && styles.chipDark]}>
              {wide && c.icon && <Ionicons name={c.icon} size={10} color={on ? E.lime : E.coralFill} />}
              <Txt variant="caption" color={on ? '#fff' : E.ink} style={styles.bold}>
                {c.label}
              </Txt>
              {wide && (
                <Txt variant="caption" color={on ? 'rgba(255,255,255,0.6)' : E.inkFaint} style={{ fontSize: 11 }}>
                  {n}
                </Txt>
              )}
            </Pressable>
          );
        })}
        {!wide && radiusChip}
        {wide && <View style={styles.divider} />}
        {VIBES.map((v) => {
          const on = vibes.includes(v.key);
          return (
            <Pressable key={v.key} onPress={() => toggleVibe(v.key)} style={[styles.chip, on && styles.chipCoral]}>
              {wide && <Ionicons name={v.icon} size={12} color={on ? '#fff' : E.inkMuted} />}
              <Txt variant="caption" color={on ? '#fff' : E.ink} style={styles.bold}>
                {v.label}
              </Txt>
            </Pressable>
          );
        })}
      </ScrollView>
      {wide && radiusChip}
      {activeFilters > 0 && (
        <Pressable onPress={resetFilters} style={styles.reset} accessibilityLabel="Reset filters">
          <Ionicons name="refresh" size={12} color={E.coralInk} />
          <Txt variant="caption" color={E.coralInk} style={styles.bold}>
            Reset
          </Txt>
        </Pressable>
      )}
    </View>
  );

  const list = (
    <View style={[styles.listCol, wide ? { width: 410, height: mapHeight } : styles.listPlain]}>
      <View style={[styles.listHead, !wide && styles.listHeadPlain]}>
        <View style={styles.headRow}>
          <View style={{ flex: 1 }}>
            <Txt variant="md" style={{ fontSize: 20, lineHeight: 25 }}>
              Live around you
            </Txt>
            <Txt variant="caption" color={E.inkMuted}>
              {results.length} spontaneous Davai{results.length === 1 ? '' : 's'} on the radar
            </Txt>
          </View>
          {wide && <View style={styles.radar}>
            <View style={styles.radarDot} />
            <Txt variant="caption" color={E.onLime} style={{ fontFamily: Font.bodyHeavy, fontSize: 10 }}>
              {liveCount} LIVE
            </Txt>
          </View>}
        </View>

        <View style={[styles.headRow, { flexWrap: 'wrap' }]}>
          <Dropdown title={`${city} neighborhoods`} options={neighborhoodOptions(city)} value={hood} onSelect={setNeighborhood}>
            {(open) => (
              <View style={[styles.hoodPill, open && { borderColor: E.coral }]}>
                <Ionicons name="location" size={12} color={E.coralFill} />
                <Txt variant="caption" style={styles.bold} numberOfLines={1}>
                  {hood ?? `All of ${city}`}
                </Txt>
                <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={12} color={E.inkMuted} />
              </View>
            )}
          </Dropdown>
          <View style={styles.sortGroup}>
            {SORTS.map((s) => {
              const on = sort === s.key;
              return (
                <Pressable key={s.key} onPress={() => setSort(s.key)} style={[styles.sortBtn, on && styles.sortOn]} accessibilityLabel={`Sort: ${s.label}`}>
                  <Ionicons name={s.icon} size={11} color={on ? E.coralFill : E.inkFaint} />
                  {on && (
                    <Txt variant="caption" style={{ fontFamily: Font.bodyBold, fontSize: 11 }}>
                      {s.label}
                    </Txt>
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      <ScrollView ref={listRef} style={wide ? { flex: 1 } : undefined} contentContainerStyle={wide ? { gap: 12, padding: 14, paddingTop: 4 } : { gap: 12 }}>
        {results.map(({ e, dist }) => (
          <View key={e.id} onLayout={(ev) => (cardY.current[e.id] = ev.nativeEvent.layout.y)}>
            <LiveCard
              e={e}
              distance={dist}
              active={selected?.e.id === e.id}
              simple={!wide}
              onSelect={() => select(e.id)}
              onHover={(on) => setHoverId(on ? e.id : null)}
            />
          </View>
        ))}
        {results.length === 0 && (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <Ionicons name="radio-outline" size={24} color={E.coralFill} />
            </View>
            <Txt variant="bodySm" style={styles.bold}>
              Nothing on the radar
            </Txt>
            <Txt variant="caption" color={E.inkMuted} style={{ textAlign: 'center' }}>
              Widen the distance or loosen a filter — the city moves fast.
            </Txt>
            {activeFilters > 0 && (
              <Pressable onPress={resetFilters} style={[styles.reset, { marginTop: 4 }]}>
                <Txt variant="caption" color={E.coralInk} style={styles.bold}>
                  Reset filters
                </Txt>
              </Pressable>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );

  const map = (
    <View style={[styles.mapWrap, wide && { flex: 1 }]}>
      <StreetMap
        key={city}
        center={origin}
        initialZoom={13}
        height={mapHeight}
        focus={selected ? { at: selected.geo, seq: focusSeq } : undefined}
        focusInsets={{ top: 60, bottom: 190 }}
        markers={[
          // Where distances are measured from.
          { kind: 'area' as const, at: origin, radiusMeters: radius ? radius * 1000 : 400 },
          ...results.map(({ e, geo }) => {
            const on = selected?.e.id === e.id;
            const hover = hoverId === e.id;
            return {
              kind: 'drop' as const,
              at: geo,
              label: on || hover ? e.title : undefined,
              color: on ? E.ink : hover ? E.violet : pinColor(e),
              onPress: () => select(e.id, true),
            };
          }),
        ]}
        overlay={
          <>
            {wide && <View style={styles.legend} pointerEvents="none">
              <LegendDot color={E.limeInk} label="Live now" />
              <LegendDot color={E.coralFill} label="Starting soon" />
              <LegendDot color={E.ink} label="Selected" />
            </View>}
            {selected && (
              <MapPreview
                e={selected.e}
                distance={selected.dist}
                index={selIndex}
                total={results.length}
                onPrev={() => step(-1)}
                onNext={() => step(1)}
              />
            )}
          </>
        }
      />
    </View>
  );

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={{ paddingBottom: tabBarSpace + 20 }}
      showsVerticalScrollIndicator={false}>
      <Container style={{ paddingTop: 16, paddingBottom: 24, gap: 16 }}>
        {filterBar}
        {wide ? (
          <View style={styles.split}>
            {list}
            {map}
          </View>
        ) : (
          <View style={{ gap: 16 }}>
            {map}
            {list}
          </View>
        )}
      </Container>
      {Platform.OS === 'web' && <Footer />}
    </ScrollView>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.inline}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Txt variant="caption" style={{ fontFamily: Font.bodyBold, fontSize: 10 }}>
        {label}
      </Txt>
    </View>
  );
}

function DropInButton({ e, strong, wide }: { e: FeedEvent; strong: boolean; wide?: boolean }) {
  const [join, setJoin] = useJoin(e.id);
  const isMine = e.host === 'You';
  const onPress = (ev: GestureResponderEvent) => {
    ev.stopPropagation();
    if (isMine) return router.push({ pathname: '/event/[id]', params: { id: e.id } });
    setJoin(join === 'idle' ? (e.instant ? 'joined' : 'requested') : 'idle');
  };
  const done = join !== 'idle';
  return (
    <Pressable
      onPress={onPress}
      style={[styles.dropIn, strong && styles.dropInStrong, done && { backgroundColor: E.lime }, wide && { flexGrow: 1, justifyContent: 'center', paddingVertical: 10 }]}>
      <Ionicons
        name={done ? (join === 'joined' ? 'checkmark' : 'hourglass-outline') : e.instant ? 'flash' : 'hand-left-outline'}
        size={12}
        color={strong && !done ? '#fff' : done ? E.onLime : E.ink}
      />
      <Txt variant="caption" color={strong && !done ? '#fff' : done ? E.onLime : E.ink} style={styles.bold}>
        {isMine ? 'Manage' : join === 'joined' ? 'You’re in' : join === 'requested' ? 'Requested' : e.instant ? 'Drop In' : 'Ask to join'}
      </Txt>
    </Pressable>
  );
}

function SpotsBadge({ e }: { e: FeedEvent }) {
  const low = e.spotsLeft <= 2;
  return (
    <View style={[styles.spots, { backgroundColor: low ? E.coralSoft : E.limeSoft }]}>
      <Txt variant="caption" color={low ? E.coralInk : E.limeInk} style={{ fontFamily: Font.bodyHeavy, fontSize: 10 }}>
        {e.spotsLeft} SPOT{e.spotsLeft === 1 ? '' : 'S'} LEFT
      </Txt>
    </View>
  );
}

function LiveCard({
  e,
  distance: dist,
  active,
  simple,
  onSelect,
  onHover,
}: {
  e: FeedEvent;
  distance: number;
  active: boolean;
  /** Phones: only who, what, when and how far. */
  simple: boolean;
  onSelect: () => void;
  onHover: (on: boolean) => void;
}) {
  const start = startLabel(e);
  const [first, last] = e.host.split(' ');
  return (
    <Pressable
      onPress={onSelect}
      onHoverIn={() => onHover(true)}
      onHoverOut={() => onHover(false)}
      style={({ hovered }) => [styles.card, hovered && !active && styles.cardHover, active && styles.cardOn]}
      accessibilityRole="button"
      accessibilityLabel={e.title}>
      <View style={styles.cardTop}>
        <Avatar name={e.host} size={34} />
        <View style={styles.cardHost}>
          <View style={styles.inline}>
            <Txt variant="caption" style={styles.bold} numberOfLines={1}>
              {first} {last ? `${last[0]}.` : ''}
            </Txt>
            {e.superhost && <Ionicons name="checkmark-circle" size={12} color={E.violet} />}
            <Txt variant="caption" color={E.inkFaint} numberOfLines={1} style={{ flexShrink: 1 }}>
              · {e.hood}
            </Txt>
          </View>
          <View style={styles.inline}>
            <Ionicons name="walk" size={11} color={E.coralFill} />
            <Txt variant="caption" color={E.coralInk} style={{ fontFamily: Font.bodyBold, fontSize: 11 }}>
              {fmtDistance(dist)} · {walkMin(dist)} min walk
            </Txt>
          </View>
        </View>
        {(!simple || e.spotsLeft <= 2) && <SpotsBadge e={e} />}
      </View>

      <Txt variant="md" style={styles.cardTitle} numberOfLines={2}>
        {e.title}
      </Txt>
      {!simple && (
        <Txt variant="caption" color={E.inkMuted} numberOfLines={2} style={{ lineHeight: 17 }}>
          {e.blurb}
        </Txt>
      )}

      <View style={styles.cardFoot}>
        {!simple && <View style={styles.vibeTag}>
          <Txt variant="caption" color={E.violetInk} style={{ fontFamily: Font.bodyBold, fontSize: 10 }}>
            {vibeLabel(e.vibe)}
          </Txt>
        </View>}
        <View style={[styles.inline, { flexGrow: 1 }]}>
          {start.live ? <View style={styles.liveDot} /> : <Ionicons name="time-outline" size={11} color={E.inkMuted} />}
          <Txt variant="caption" color={start.live ? E.limeInk : E.inkMuted} numberOfLines={1} style={{ fontFamily: Font.bodyBold, fontSize: 11 }}>
            {start.text}
          </Txt>
        </View>
        <DropInButton e={e} strong={active} />
      </View>
    </Pressable>
  );
}

/** Floating card over the map for the selected Davai, with prev / next stepping. */
function MapPreview({
  e,
  distance: dist,
  index,
  total,
  onPrev,
  onNext,
}: {
  e: FeedEvent;
  distance: number;
  index: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
}) {
  const start = startLabel(e);
  const { width } = useWindowDimensions();
  return (
    <View style={[styles.preview, width < 440 && styles.previewTight]} pointerEvents="box-none">
      <View style={styles.previewCard}>
        <View style={[styles.previewMedia, width < 440 && { width: 104 }]}>
          <Image source={e.image} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
          <View style={[styles.mediaTag, start.live && { backgroundColor: E.lime }]}>
            {start.live && <View style={[styles.liveDot, { backgroundColor: E.onLime }]} />}
            <Txt variant="caption" color={E.onLime} style={{ fontFamily: Font.bodyBold, fontSize: 10 }}>
              {start.text}
            </Txt>
          </View>
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 5 }}>
          <View style={[styles.inline, styles.previewTop]}>
            {width >= 440 && <SpotsBadge e={e} />}
            <Txt variant="caption" color={E.inkFaint} style={{ fontSize: 11, flexGrow: 1 }} numberOfLines={1}>
              {fmtDistance(dist)}
            </Txt>
            {total > 1 && (
              <View style={styles.inline}>
                <Pressable onPress={onPrev} style={styles.stepBtn} accessibilityLabel="Previous Davai">
                  <Ionicons name="chevron-back" size={13} color={E.ink} />
                </Pressable>
                <Txt variant="caption" color={E.inkMuted} style={{ fontSize: 10, minWidth: 30, textAlign: 'center' }}>
                  {index + 1}/{total}
                </Txt>
                <Pressable onPress={onNext} style={styles.stepBtn} accessibilityLabel="Next Davai">
                  <Ionicons name="chevron-forward" size={13} color={E.ink} />
                </Pressable>
              </View>
            )}
          </View>
          <Txt variant="md" style={{ fontSize: 16, lineHeight: 21 }} numberOfLines={1}>
            {e.title}
          </Txt>
          <Txt variant="caption" color={E.inkMuted} numberOfLines={1}>
            Hosted by {e.host} · {e.place}
          </Txt>
          <View style={[styles.inline, { gap: 8, marginTop: 2, flexWrap: 'wrap' }]}>
            <DropInButton e={e} strong wide />
            <Pressable
              onPress={() => router.push({ pathname: '/event/[id]', params: { id: e.id } })}
              style={styles.viewBtn}
              accessibilityRole="link">
              <Txt variant="caption" style={styles.bold}>
                Details
              </Txt>
              <Ionicons name="arrow-forward" size={13} color={E.ink} />
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: E.canvas },
  bold: { fontFamily: Font.bodyBold },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 4 },

  filterBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 24,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
    boxShadow: Glow.card,
  },
  filterBarPlain: { padding: 0, borderWidth: 0, borderRadius: 0, backgroundColor: 'transparent', boxShadow: 'none' },
  searchPhone: { width: '100%', height: 46, backgroundColor: E.card },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    width: 300,
    height: 40,
    paddingHorizontal: 14,
    borderRadius: Radius.full,
    backgroundColor: LAVENDER_BG,
    borderWidth: 1,
    borderColor: E.line,
  },
  searchInput: { flex: 1, height: '100%', fontFamily: Font.body, fontSize: 13, color: E.ink, outlineStyle: 'none' } as object,
  chipsRow: { width: '100%', flexGrow: 0 },
  chips: { gap: 6, alignItems: 'center' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.full,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.lineStrong,
  },
  chipDark: { backgroundColor: E.inkFill, borderColor: E.inkFill },
  chipCoral: { backgroundColor: E.coralFill, borderColor: E.coralFill },
  divider: { width: 1, height: 22, backgroundColor: E.lineStrong, marginHorizontal: 4 },
  radius: { backgroundColor: LAVENDER_BG },
  reset: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 8, borderRadius: Radius.full, backgroundColor: E.coralSoft },

  split: { flexDirection: 'row', gap: 16, alignItems: 'stretch' },
  listCol: { borderRadius: 28, backgroundColor: E.card, borderWidth: 1, borderColor: E.line, boxShadow: Glow.card, overflow: 'hidden' },
  listHead: { gap: 12, padding: 18, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: E.line, marginBottom: 10 },
  listPlain: { width: '100%', borderWidth: 0, borderRadius: 0, backgroundColor: 'transparent', boxShadow: 'none', overflow: 'visible' },
  listHeadPlain: { padding: 0, paddingBottom: 0, borderBottomWidth: 0, marginBottom: 14 },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  radar: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.full, backgroundColor: E.lime },
  radarDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: E.onLime },
  hoodPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    maxWidth: 170,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: LAVENDER_BG,
    borderWidth: 1,
    borderColor: E.line,
  },
  sortGroup: { flexDirection: 'row', marginLeft: 'auto', padding: 3, gap: 2, borderRadius: Radius.full, backgroundColor: LAVENDER },
  sortBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 5, borderRadius: Radius.full },
  sortOn: { backgroundColor: E.card, boxShadow: '0px 1px 4px rgba(13, 14, 21, 0.1)' },

  card: { gap: 8, padding: 14, borderRadius: 22, backgroundColor: E.card, borderWidth: 1.5, borderColor: E.line, cursor: 'pointer' } as object,
  cardHover: { borderColor: 'rgba(123, 77, 255, 0.35)', backgroundColor: E.hover },
  cardOn: { borderColor: E.coral, backgroundColor: E.selected, boxShadow: '0px 10px 24px -8px rgba(255, 77, 46, 0.35)' },
  // The spots badge wraps below the host on small phones.
  cardHost: { flexGrow: 1, flexShrink: 1, flexBasis: 150, minWidth: 0 },
  cardTop: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  cardTitle: { fontSize: 17, lineHeight: 22 },
  cardFoot: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 2 },
  spots: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: Radius.full },
  vibeTag: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: Radius.full, backgroundColor: E.violetSoft },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: E.limeInk },
  dropIn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 14, paddingVertical: 8, borderRadius: Radius.full, backgroundColor: LAVENDER },
  dropInStrong: { backgroundColor: E.coralFill },
  empty: { alignItems: 'center', gap: 6, padding: 28 },
  emptyIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: E.coralSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },

  mapWrap: { borderRadius: 28, overflow: 'hidden', borderWidth: 1, borderColor: E.line, boxShadow: Glow.card },
  legend: {
    position: 'absolute',
    top: 14,
    left: 14,
    // Leaves room for the zoom buttons on the right.
    right: 64,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 12,
    rowGap: 2,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: E.glass,
    boxShadow: '0px 4px 12px rgba(13, 14, 21, 0.1)',
  },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  preview: { position: 'absolute', left: 16, right: 16, bottom: 16, alignItems: 'flex-start' },
  previewTight: { left: 8, right: 8, bottom: 20 },
  previewTop: { flexWrap: 'wrap', rowGap: 6 },
  previewCard: {
    flexDirection: 'row',
    gap: 12,
    width: 460,
    maxWidth: '100%',
    padding: 12,
    borderRadius: 22,
    backgroundColor: E.card,
    boxShadow: '0px 12px 32px rgba(13, 14, 21, 0.22)',
  },
  previewMedia: { width: 110, borderRadius: 16, overflow: 'hidden', backgroundColor: E.media },
  mediaTag: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
  stepBtn: { width: 24, height: 24, borderRadius: 12, backgroundColor: LAVENDER, alignItems: 'center', justifyContent: 'center' },
  viewBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 14, paddingVertical: 10, borderRadius: Radius.full, backgroundColor: LAVENDER },
});
