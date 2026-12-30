import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { type ComponentRef, useMemo, useRef, useState } from 'react';
import { type GestureResponderEvent, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { BrandHeader } from '@/components/brand-header';
import { type FeedEvent, type Sort, VIBES, type VibeKey, vibeLabel, type When } from '@/components/discover/data';
import { eventGeo } from '@/components/discover/geo';
import { activeFilterCount, Filters, type FilterState } from '@/components/discover/filters';
import { Avatar, type IconName, Txt } from '@/components/landing/ui';
import { profileSlug } from '@/components/profile/data';
import { StreetMap } from '@/components/street-map';
import { E, Font, Glow, isWeb, Radius, Raw, withAlpha } from '@/constants/electric';

import { useSaved } from '@/hooks/use-saved';
import { useTabBarSpace } from '@/hooks/use-tab-bar-space';
import { useJoin } from '@/hooks/use-social';
import { Pressable, TextInput } from '@/i18n/ui';
import { searchable } from '@/i18n/translate';

type Tab = 'davais' | 'people' | 'categories';

/** Soft lavender tones of the mobile Discover design. */
const LAVENDER_BG = E.lavenderBg;

const SORT_LABEL: Record<Sort, string> = {
  'Starting Soonest': 'Soonest first',
  'Fewest Spots Left': 'Hottest first',
  'Top Rated Hosts': 'Top rated',
};

/** Phone layout of Discover: compact header, tabs, quick chips and a list / map toggle. */
export function MobileDiscover({
  city,
  events,
  results,
  query,
  onQuery,
  when,
  onWhen,
  filters,
  onFilters,
  sort,
  onCycleSort,
}: {
  city: string;
  /** Every event in the city (people / category tabs). */
  events: FeedEvent[];
  /** Events after search, filters and sort. */
  results: FeedEvent[];
  query: string;
  onQuery: (q: string) => void;
  when: When | 'all';
  onWhen: (w: When | 'all') => void;
  filters: FilterState;
  onFilters: (f: FilterState) => void;
  sort: Sort;
  onCycleSort: () => void;
}) {
  const [tab, setTab] = useState<Tab>('davais');
  const tabBarSpace = useTabBarSpace();
  const [mapView, setMapView] = useState(false);
  const showMap = tab === 'davais' && mapView;
  const [showFilters, setShowFilters] = useState(false);
  const filterCount = activeFilterCount(filters);

  const people = useMemo(() => {
    const byHost = new Map<string, { name: string; rating: number; superhost: boolean; count: number; vibe: VibeKey }>();
    for (const e of events) {
      if (e.host === 'You') continue;
      const cur = byHost.get(e.host);
      if (cur) cur.count++;
      else byHost.set(e.host, { name: e.host, rating: e.rating, superhost: e.superhost, count: 1, vibe: e.vibe });
    }
    const q = query.toLowerCase();
    return [...byHost.values()].filter((p) => !q || searchable(p.name).includes(q)).sort((a, b) => b.rating - a.rating);
  }, [events, query]);

  const vibeCounts = useMemo(() => {
    const c = {} as Record<VibeKey, number>;
    for (const v of VIBES) c[v.key] = events.filter((e) => e.vibe === v.key).length;
    return c;
  }, [events]);

  const chips: { key: string; label: string; icon?: IconName; on: boolean; toggle: () => void }[] = [
    { key: 'now', label: 'Live now', on: when === 'now', toggle: () => onWhen(when === 'now' ? 'all' : 'now') },
    { key: 'tonight', label: 'Tonight', on: when === 'tonight', toggle: () => onWhen(when === 'tonight' ? 'all' : 'tonight') },
    { key: 'weekend', label: 'This Weekend', on: when === 'weekend', toggle: () => onWhen(when === 'weekend' ? 'all' : 'weekend') },
    { key: 'free', label: 'Free', on: filters.free, toggle: () => onFilters({ ...filters, free: !filters.free }) },
    { key: 'instant', label: 'Instant join', on: filters.instant, toggle: () => onFilters({ ...filters, instant: !filters.instant }) },
  ];

  const pickVibe = (v: VibeKey) => {
    onFilters({ ...filters, vibes: filters.vibes.length === 1 && filters.vibes[0] === v ? [] : [v] });
    setTab('davais');
  };

  const tabs: { key: Tab; label: string }[] = [
    { key: 'davais', label: 'Davais' },
    { key: 'people', label: 'People' },
    { key: 'categories', label: 'Categories' },
  ];

  const topSection = (
    <View style={styles.top}>
      <BrandHeader />
      <View style={styles.searchRow}>
        <View style={styles.search}>
          <Ionicons name="search" size={18} color={E.inkMuted} />
          <TextInput
            value={query}
            onChangeText={onQuery}
            placeholder={`Search ${city}…`}
            placeholderTextColor={E.inkFaint}
            style={styles.searchInput}
            returnKeyType="search"
          />
          {query.length > 0 && (
            <Pressable onPress={() => onQuery('')} accessibilityLabel="Clear search" hitSlop={8} style={styles.clearBtn}>
              <Ionicons name="close" size={14} color={E.inkMuted} />
            </Pressable>
          )}
        </View>
        {tab === 'davais' && (
          <Pressable
            onPress={() => setShowFilters((v) => !v)}
            style={[styles.filterBtn, showFilters && styles.filterBtnOn]}
            accessibilityLabel="Filters"
            accessibilityState={{ expanded: showFilters }}>
            <Ionicons name="options-outline" size={18} color={showFilters ? '#fff' : E.ink} />
            {filterCount > 0 && (
              <View style={styles.filterBadge}>
                <Txt variant="caption" color="#fff" style={{ fontFamily: Font.bodyBold, fontSize: 10, lineHeight: 12 }}>
                  {filterCount}
                </Txt>
              </View>
            )}
          </Pressable>
        )}
      </View>

      <View style={styles.tabs}>
        {tabs.map((t) => {
          const on = tab === t.key;
          return (
            <Pressable key={t.key} onPress={() => setTab(t.key)} style={styles.tab} accessibilityRole="tab" accessibilityState={{ selected: on }}>
              <Txt variant="bodySm" color={on ? E.ink : E.inkFaint} numberOfLines={1} style={{ fontFamily: on ? Font.bodyBold : Font.bodySemi }}>
                {t.label}
              </Txt>
              <View style={[styles.tabLine, on && styles.tabLineOn]} />
            </Pressable>
          );
        })}
      </View>

      {tab === 'davais' && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {chips.map((c) => (
            <Pressable key={c.key} onPress={c.toggle} style={[styles.chip, c.on && styles.chipOn]} accessibilityState={{ selected: c.on }}>
              <Txt variant="caption" color={c.on ? '#fff' : E.ink} style={{ fontFamily: Font.bodyBold }}>
                {c.label}
              </Txt>
            </Pressable>
          ))}
        </ScrollView>
      )}
    </View>
  );

  const resultsBar = (
    <>
      {showFilters && <Filters value={filters} onChange={onFilters} />}
      <View style={styles.resultsRow}>
        <Txt variant="caption" color={E.inkMuted}>
          {results.length} Davai{results.length === 1 ? '' : 's'}
        </Txt>
        <Pressable onPress={onCycleSort} style={styles.sort} hitSlop={8} accessibilityLabel="Change sort">
          <Txt variant="caption" color={E.ink} style={{ fontFamily: Font.bodyBold }}>
            {SORT_LABEL[sort]}
          </Txt>
          <Ionicons name="swap-vertical" size={13} color={E.inkMuted} />
        </Pressable>
      </View>
    </>
  );

  return (
    <View style={styles.root}>
      {showMap ? (
        <MapMode
          results={results}
          fallbackCity={events[0]?.city ?? 'Berlin'}
          chips={chips}
          onList={() => setMapView(false)}
        />
      ) : (
      <ScrollView
        contentContainerStyle={{ paddingBottom: tabBarSpace + 90 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        {topSection}

        {tab === 'davais' && (
          <View style={styles.body}>
            {resultsBar}
            {results.length > 0 ? (
              results.map((e) => <MobileEventCard key={e.id} e={e} />)
            ) : (
              <View style={styles.empty}>
                <Ionicons name="moon-outline" size={28} color={E.inkFaint} />
                <Txt variant="md">Nothing on this frequency</Txt>
                <Txt variant="bodySm" color={E.inkMuted} style={{ textAlign: 'center' }}>
                  No Davais match right now. Try fewer filters.
                </Txt>
              </View>
            )}
          </View>
        )}
        {tab === 'people' && (
          <View style={styles.body}>
            {people.map((p) => (
              <Pressable
                key={p.name}
                style={styles.person}
                onPress={() => router.push({ pathname: '/profile/[id]', params: { id: profileSlug(p.name) } })}>
                <Avatar name={p.name} size={44} />
                <View style={{ flex: 1, gap: 2 }}>
                  <View style={styles.inline}>
                    <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }}>
                      {p.name}
                    </Txt>
                    {p.superhost && <Ionicons name="checkmark-circle" size={14} color={E.violet} />}
                  </View>
                  <Txt variant="caption" color={E.inkMuted}>
                    {vibeLabel(p.vibe)} · {p.count} Davai{p.count === 1 ? '' : 's'}
                  </Txt>
                </View>
                <View style={styles.inline}>
                  <Ionicons name="star" size={12} color="#F5A524" />
                  <Txt variant="caption" style={{ fontFamily: Font.bodyBold }}>
                    {p.rating.toFixed(1)}
                  </Txt>
                </View>
                <Ionicons name="chevron-forward" size={16} color={E.inkFaint} />
              </Pressable>
            ))}
            {people.length === 0 && (
              <Txt variant="bodySm" color={E.inkMuted} style={{ textAlign: 'center', padding: 24 }}>
                No hosts match “{query}”.
              </Txt>
            )}
          </View>
        )}

        {tab === 'categories' && (
          <View style={[styles.body, styles.catGrid]}>
            {VIBES.map((v) => {
              const on = filters.vibes.includes(v.key);
              return (
                <Pressable key={v.key} onPress={() => pickVibe(v.key)} style={[styles.cat, on && styles.catOn]}>
                  <View style={styles.catIcon}>
                    <Ionicons name={v.icon} size={20} color={E.coralFill} />
                  </View>
                  <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }} numberOfLines={1}>
                    {v.label}
                  </Txt>
                  <Txt variant="caption" color={E.inkMuted}>
                    {vibeCounts[v.key]} Davai{vibeCounts[v.key] === 1 ? '' : 's'}
                  </Txt>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
      )}

      {tab === 'davais' && !showMap && (
        <Pressable onPress={() => setMapView(true)} style={[styles.mapBtn, { bottom: tabBarSpace + 16 }]} accessibilityRole="button">
          <Ionicons name="map" size={16} color={E.lime} />
          <Txt variant="bodySm" color="#fff" style={{ fontFamily: Font.bodyBold }}>
            Map View
          </Txt>
          <View style={styles.mapCount}>
            <Txt variant="caption" color="#fff" style={{ fontFamily: Font.bodyBold, fontSize: 11 }}>
              {results.length}
            </Txt>
          </View>
        </Pressable>
      )}
    </View>
  );
}

type QuickChip = { key: string; label: string; icon?: IconName; on: boolean; toggle: () => void };

/**
 * Full-screen map: chips float on top, a swipeable card row sits at the bottom.
 * Tapping a pin jumps to its card; swiping the cards highlights the matching pin.
 */
function MapMode({
  results,
  fallbackCity,
  chips,
  onList,
}: {
  results: FeedEvent[];
  fallbackCity: FeedEvent['city'];
  chips: QuickChip[];
  onList: () => void;
}) {
  const { width: winW } = useWindowDimensions();
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Bumped on every pick (pin tap or card swipe) so the map pans, even back to the same event.
  const [focusSeq, setFocusSeq] = useState(0);
  const rail = useRef<ComponentRef<typeof ScrollView>>(null);

  const cardW = Math.min(340, winW - 64);
  const step = cardW + CARD_GAP;
  // Keep the selection valid when filters change the results.
  const selIndex = Math.max(0, results.findIndex((e) => e.id === selectedId));
  const selected = results[selIndex];
  // The floating tab bar covers the bottom of the screen; keep the cards above it.
  const barTop = useTabBarSpace();

  const select = (i: number) => {
    setSelectedId(results[i].id);
    setFocusSeq((s) => s + 1);
  };
  const focus = (i: number) => {
    select(i);
    rail.current?.scrollTo({ x: i * step, animated: true });
  };
  // Chips sit at the top and the List button + card rail at the bottom; center pins between them.
  const focusInsets = { top: 64, bottom: barTop + 10 + 104 + 10 + 40 };

  return (
    <View style={{ flex: 1 }} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: Math.floor(e.nativeEvent.layout.height) })}>
      {size.h > 0 && (
        <StreetMap
          key={fallbackCity}
          center={results.length ? eventGeo(results[0].id, results[0].city) : eventGeo('', fallbackCity)}
          initialZoom={13}
          height={size.h}
          rounded={false}
          controlsTop={72}
          focus={selected ? { at: eventGeo(selected.id, selected.city), seq: focusSeq } : undefined}
          focusInsets={focusInsets}
          markers={results.map((e, i) => {
            const on = selected?.id === e.id;
            return {
              kind: 'drop' as const,
              at: eventGeo(e.id, e.city),
              // Only the selected pin carries a label, so names never pile up on each other.
              label: on ? e.title : undefined,
              color: on ? E.inkFill : e.startsIn <= 0 ? E.limeInk : E.coralFill,
              onPress: () => focus(i),
            };
          })}
        />
      )}

      {/* Soft fade from the page colour into the map, behind the chips. */}
      {isWeb ? (
        // CSS gradient so the fade follows the light / dark theme variables.
        <View
          pointerEvents="none"
          style={[styles.mapFade, { backgroundImage: `linear-gradient(180deg, ${LAVENDER_BG} 0%, color-mix(in srgb, ${LAVENDER_BG} 85%, transparent) 45%, transparent 100%)` } as object]}
        />
      ) : (
        <LinearGradient
          pointerEvents="none"
          colors={[Raw.lavenderBg, withAlpha(Raw.lavenderBg, 0.85), withAlpha(Raw.lavenderBg, 0)]}
          locations={[0, 0.45, 1]}
          style={styles.mapFade}
        />
      )}
      {/* Floating filter chips, full width; the zoom buttons sit below them. */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.mapChips}
        contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
        {chips.map((c) => (
          <Pressable key={c.key} onPress={c.toggle} style={[styles.chip, styles.mapChip, c.on && styles.chipOn]}>
            {c.icon && <Ionicons name={c.icon} size={14} color={c.on ? '#fff' : E.coralInk} />}
            <Txt variant="caption" color={c.on ? '#fff' : E.ink} style={{ fontFamily: Font.bodyBold }}>
              {c.label}
            </Txt>
          </Pressable>
        ))}
      </ScrollView>

      <View style={[styles.mapBottom, { bottom: barTop + 10 }]} pointerEvents="box-none">
        <Pressable onPress={onList} style={styles.listBtn} accessibilityRole="button">
          <Ionicons name="list" size={16} color={E.lime} />
          <Txt variant="bodySm" color="#fff" style={{ fontFamily: Font.bodyBold }}>
            List View
          </Txt>
        </Pressable>

        {results.length > 0 ? (
          <ScrollView
            ref={rail}
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={step}
            decelerationRate="fast"
            contentContainerStyle={{ paddingHorizontal: (size.w - cardW) / 2, gap: CARD_GAP }}
            onMomentumScrollEnd={(e) => {
              const i = Math.round(e.nativeEvent.contentOffset.x / step);
              if (results[i] && results[i].id !== selected?.id) select(i);
            }}>
            {results.map((e, i) => (
              <MapCard key={e.id} e={e} width={cardW} active={selected?.id === e.id} onSelect={() => focus(i)} />
            ))}
          </ScrollView>
        ) : (
          <View style={[styles.mapCard, { width: cardW, alignSelf: 'center', justifyContent: 'center' }]}>
            <Txt variant="bodySm" color={E.inkMuted}>
              No Davais match these filters.
            </Txt>
          </View>
        )}
      </View>
    </View>
  );
}

const CARD_GAP = 10;

/** First tap on a card selects it (and pans the map to it); a tap on the selected card opens it. */
function MapCard({ e, width, active, onSelect }: { e: FeedEvent; width: number; active: boolean; onSelect: () => void }) {
  const [join, setJoin] = useJoin(e.id);
  const live = e.startsIn <= 0;
  const isMine = e.host === 'You';
  const open = () => router.push({ pathname: '/event/[id]', params: { id: e.id } });
  const onJoin = (ev: GestureResponderEvent) => {
    ev.stopPropagation();
    if (isMine) return open();
    setJoin(join === 'idle' ? (e.instant ? 'joined' : 'requested') : 'idle');
  };

  return (
    <Pressable onPress={active ? open : onSelect} style={[styles.mapCard, { width }, active && styles.mapCardOn]} accessibilityRole="link" accessibilityLabel={e.title}>
      <Image source={e.image} style={styles.mapCardImg} contentFit="cover" transition={150} />
      <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
        <View style={styles.inline}>
          <Ionicons name="time-outline" size={12} color={live ? E.limeInk : E.coralInk} />
          <Txt variant="caption" color={live ? E.limeInk : E.coralInk} style={{ fontFamily: Font.bodyBold, fontSize: 11 }} numberOfLines={1}>
            {e.time}
          </Txt>
        </View>
        <Txt variant="bodySm" numberOfLines={2} style={{ fontFamily: Font.bodyBold, lineHeight: 18 }}>
          {e.title}
        </Txt>
        <View style={[styles.inline, { justifyContent: 'space-between', marginTop: 'auto' }]}>
          <Txt variant="caption" color={E.inkMuted} numberOfLines={1} style={{ flexShrink: 1, fontSize: 11 }}>
            {e.free ? 'Free' : (e.price ?? 'Paid')} · {e.spotsLeft} left
          </Txt>
          <Pressable onPress={onJoin} style={[styles.miniJoin, join !== 'idle' && styles.joinBtnDone]} hitSlop={6}>
            <Txt variant="caption" color={join === 'idle' ? '#fff' : E.onLime} style={{ fontFamily: Font.bodyBold, fontSize: 11 }}>
              {isMine ? 'Manage' : join === 'joined' ? 'You’re in' : join === 'requested' ? 'Requested' : 'I’m in'}
            </Txt>
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

/** Phone event card. preview (Host screen) shows it exactly, but tapping, joining and saving stay local. */
export function MobileEventCard({ e, preview }: { e: FeedEvent; preview?: boolean }) {
  const [storedSaved, toggleStoredSaved] = useSaved(e.id);
  const [storedJoin, setStoredJoin] = useJoin(e.id);
  const [localSaved, setLocalSaved] = useState(false);
  const [localJoin, setLocalJoin] = useState<'idle' | 'requested' | 'joined'>('idle');
  const saved = preview ? localSaved : storedSaved;
  const toggleSaved = preview ? () => setLocalSaved((v) => !v) : toggleStoredSaved;
  const join = preview ? localJoin : storedJoin;
  const setJoin = preview ? setLocalJoin : setStoredJoin;
  const live = e.startsIn <= 0;
  const soon = !live && e.startsIn <= 60;
  const urgent = e.spotsLeft <= 3;
  const open = () => {
    if (!preview) router.push({ pathname: '/event/[id]', params: { id: e.id } });
  };
  const isMine = e.host === 'You' && !preview;

  const onJoin = (ev: GestureResponderEvent) => {
    ev.stopPropagation();
    if (isMine) return open();
    setJoin(join === 'idle' ? (e.instant ? 'joined' : 'requested') : 'idle');
  };
  const onSave = (ev: GestureResponderEvent) => {
    ev.stopPropagation();
    toggleSaved();
  };

  // At most one badge on the photo, and only when it matters: live, last spots or starting soon.
  const tag = live
    ? { label: 'Live now', bg: E.lime, fg: E.onLime }
    : urgent
      ? { label: `${e.spotsLeft} spot${e.spotsLeft === 1 ? '' : 's'} left`, bg: E.coralFill, fg: '#fff' }
      : soon
        ? { label: 'Starting soon', bg: '#fff', fg: E.onLime }
        : null;
  const price = e.free ? 'Free' : (e.price ?? 'Paid');

  return (
    <Pressable onPress={open} style={styles.card} accessibilityRole="link" accessibilityLabel={e.title}>
      <View style={styles.media}>
        <Image source={e.image} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
        {tag && (
          <View style={[styles.tag, { backgroundColor: tag.bg }]}>
            {live && <View style={[styles.tagDot, { backgroundColor: tag.fg }]} />}
            <Txt variant="caption" color={tag.fg} style={styles.tagText}>
              {tag.label}
            </Txt>
          </View>
        )}
        <Pressable
          onPress={onSave}
          hitSlop={8}
          accessibilityLabel={saved ? 'Remove from saved' : 'Save'}
          style={[styles.saveBtn, saved && { backgroundColor: E.lime }]}>
          <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={15} color={E.onLime} />
        </Pressable>
      </View>

      <View style={styles.cardBody}>
        <Txt variant="bodySm" numberOfLines={2} style={styles.title}>
          {e.title}
        </Txt>
        <Txt variant="caption" color={E.inkMuted} numberOfLines={1}>
          {e.time} · {e.hood} · {price}
        </Txt>

        <View style={styles.cardFoot}>
          <Avatar name={e.host} size={24} />
          <Txt variant="caption" color={E.inkMuted} numberOfLines={1} style={{ flex: 1, minWidth: 0 }}>
            <Txt variant="caption" style={{ fontFamily: Font.bodyBold }}>
              {e.host}
            </Txt>
            {'  '}★ {e.rating.toFixed(1)}
          </Txt>
          <Txt variant="caption" color={E.inkFaint}>
            {e.goingCount} going
          </Txt>
          <Pressable onPress={onJoin} style={[styles.joinBtn, join !== 'idle' && styles.joinBtnDone]} accessibilityRole="button">
            {join !== 'idle' && <Ionicons name={join === 'joined' ? 'checkmark' : 'hourglass-outline'} size={12} color={E.onLime} />}
            <Txt variant="caption" color={join === 'idle' ? '#fff' : E.onLime} style={{ fontFamily: Font.bodyBold }}>
              {isMine ? 'Manage' : join === 'joined' ? 'You’re in' : join === 'requested' ? 'Requested' : 'I’m in'}
            </Txt>
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: LAVENDER_BG },
  top: { paddingTop: 12, gap: 14 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 16 },
  search: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 46,
    paddingLeft: 16,
    paddingRight: 8,
    borderRadius: Radius.full,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
  },
  searchInput: { flex: 1, height: '100%', fontFamily: Font.body, fontSize: 15, color: E.ink, outlineStyle: 'none' } as object,
  clearBtn: { width: 28, height: 28, borderRadius: 14, backgroundColor: E.inkTint, alignItems: 'center', justifyContent: 'center' },
  tabs: { flexDirection: 'row', gap: 22, marginHorizontal: 16, borderBottomWidth: 1, borderBottomColor: E.line },
  tab: { alignItems: 'center', gap: 8, paddingTop: 2 },
  tabLine: { height: 2, alignSelf: 'stretch', borderRadius: 1, backgroundColor: 'transparent', marginBottom: -1 },
  tabLineOn: { backgroundColor: E.ink },
  chips: { gap: 6, paddingHorizontal: 16 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: E.line,
    backgroundColor: E.card,
  },
  chipOn: { backgroundColor: E.inkFill, borderColor: E.inkFill },

  body: { paddingHorizontal: 16, paddingTop: 14, gap: 14 },
  mapFade: { position: 'absolute', top: 0, left: 0, right: 0, height: 96 },
  mapChips: { position: 'absolute', top: 12, left: 0, right: 0, flexGrow: 0 },
  mapChip: { paddingHorizontal: 14, paddingVertical: 9, boxShadow: '0px 3px 10px rgba(13, 14, 21, 0.1)' },
  mapBottom: { position: 'absolute', left: 0, right: 0, gap: 10 },
  listBtn: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: Radius.full,
    backgroundColor: E.inkFill,
    boxShadow: '0px 6px 16px rgba(13, 14, 21, 0.25)',
  },
  mapCard: {
    height: 104,
    flexDirection: 'row',
    gap: 12,
    padding: 10,
    borderRadius: 20,
    backgroundColor: E.card,
    borderWidth: 2,
    borderColor: 'transparent',
    boxShadow: '0px 8px 24px rgba(13, 14, 21, 0.18)',
  },
  mapCardOn: { borderColor: E.inkFill },
  mapCardImg: { width: 84, height: '100%', borderRadius: 14, backgroundColor: E.media },
  miniJoin: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: Radius.full, backgroundColor: E.coralFill },
  filterBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBtnOn: { backgroundColor: E.inkFill, borderColor: E.inkFill },
  filterBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: E.coralFill,
    borderWidth: 2,
    borderColor: LAVENDER_BG,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  sort: { flexDirection: 'row', alignItems: 'center', gap: 4 },

  card: { backgroundColor: E.card, borderRadius: 22, borderWidth: 1, borderColor: E.line, overflow: 'hidden' },
  media: { height: 168, backgroundColor: E.media },
  tag: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  tagDot: { width: 6, height: 6, borderRadius: 3 },
  tagText: { fontFamily: Font.bodyBold, fontSize: 11 },
  cardBody: { paddingHorizontal: 14, paddingTop: 12, paddingBottom: 14, gap: 4 },
  title: { fontFamily: Font.displayBold, fontSize: 16, lineHeight: 21 },
  saveBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cardFoot: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  joinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: E.coralFill,
  },
  joinBtnDone: { backgroundColor: E.lime },
  empty: { alignItems: 'center', gap: 8, padding: 32, backgroundColor: E.card, borderRadius: 22 },

  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 18,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
  },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  cat: {
    flexBasis: '47%',
    flexGrow: 1,
    gap: 6,
    padding: 14,
    borderRadius: 18,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
  },
  catOn: { borderColor: E.coralFill, borderWidth: 2 },
  catIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: E.coralSoft, alignItems: 'center', justifyContent: 'center' },

  mapBtn: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: Radius.full,
    backgroundColor: E.inkFill,
    boxShadow: Glow.card,
  },
  mapCount: { minWidth: 20, paddingHorizontal: 6, height: 20, borderRadius: 10, backgroundColor: E.coralFill, alignItems: 'center', justifyContent: 'center' },
});
