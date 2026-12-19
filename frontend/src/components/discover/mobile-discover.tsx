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
const LAVENDER = E.lavender;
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
    { key: 'now', label: 'Happening Now', icon: 'flash', on: when === 'now', toggle: () => onWhen(when === 'now' ? 'all' : 'now') },
    { key: 'tonight', label: 'Tonight', icon: 'moon', on: when === 'tonight', toggle: () => onWhen(when === 'tonight' ? 'all' : 'tonight') },
    { key: 'weekend', label: 'This Weekend', icon: 'calendar', on: when === 'weekend', toggle: () => onWhen(when === 'weekend' ? 'all' : 'weekend') },
    { key: 'free', label: 'Free', icon: 'pricetag', on: filters.free, toggle: () => onFilters({ ...filters, free: !filters.free }) },
    { key: 'instant', label: 'Instant join', icon: 'checkmark-done', on: filters.instant, toggle: () => onFilters({ ...filters, instant: !filters.instant }) },
  ];

  const pickVibe = (v: VibeKey) => {
    onFilters({ ...filters, vibes: filters.vibes.length === 1 && filters.vibes[0] === v ? [] : [v] });
    setTab('davais');
  };

  // On small phones the result count gets its own line above sort and filters.
  const { width } = useWindowDimensions();

  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: 'davais', label: 'Davais', count: results.length },
    { key: 'people', label: 'People', count: people.length },
    { key: 'categories', label: 'Categories', count: VIBES.length },
  ];

  const topSection = (
    <View style={styles.top}>
      <BrandHeader />
      <View style={styles.search}>
        <Ionicons name="search" size={22} color={E.ink} />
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
            <Ionicons name="close" size={16} color={E.inkMuted} />
          </Pressable>
        )}
      </View>
      <View style={styles.tabs}>
        {tabs.map((t) => {
          const on = tab === t.key;
          return (
            <Pressable key={t.key} onPress={() => setTab(t.key)} style={[styles.tab, on && styles.tabOn]}>
              <Txt variant="bodySm" color={on ? E.coralInk : E.inkMuted} numberOfLines={1} style={{ fontFamily: Font.bodyBold, flexShrink: 1 }}>
                {t.label}
              </Txt>
              {t.key !== 'categories' && (
                <Txt variant="bodySm" color={E.inkFaint}>
                  ({t.count})
                </Txt>
              )}
            </Pressable>
          );
        })}
      </View>
      {tab === 'davais' && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {chips.map((c) => (
            <Pressable key={c.key} onPress={c.toggle} style={[styles.chip, c.on && styles.chipOn]}>
              {c.icon && <Ionicons name={c.icon} size={16} color={c.on ? '#fff' : E.coralInk} />}
              <Txt variant="bodySm" color={c.on ? '#fff' : E.ink} style={{ fontFamily: Font.bodyBold }}>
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
      <View style={styles.resultsRow}>
        <View style={[styles.resultsLeft, width < 400 && { flexBasis: '100%' }]}>
          <View style={styles.liveDot} />
          <Txt variant="caption" color={E.inkMuted} numberOfLines={2} style={{ flexShrink: 1 }}>
            Showing{' '}
            <Txt variant="caption" style={{ fontFamily: Font.bodyBold }}>
              {results.length} Davai{results.length === 1 ? '' : 's'}
            </Txt>{' '}
            in {city}
          </Txt>
        </View>
        <Pressable onPress={onCycleSort} style={styles.sort} hitSlop={6}>
          <Ionicons name="flame" size={14} color={E.coralFill} />
          <Txt variant="caption" style={{ fontFamily: Font.bodyBold }}>
            {SORT_LABEL[sort]}
          </Txt>
          <Ionicons name="chevron-down" size={14} color={E.ink} />
        </Pressable>
        <Pressable
          onPress={() => setShowFilters((s) => !s)}
          style={[styles.filterBtn, showFilters && styles.filterBtnOn]}
          accessibilityLabel="Filters">
          <Ionicons name="options-outline" size={20} color={showFilters ? '#fff' : E.ink} />
          {filterCount > 0 && !showFilters && <View style={styles.filterDot} />}
        </Pressable>
      </View>
      {showFilters && <Filters value={filters} onChange={onFilters} />}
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

  // One status badge, most pressing first: live, last spots, instant join, starting soon, else the vibe.
  const tag = live
    ? { label: 'ACTIVE NOW', bg: E.lime, fg: E.onLime, icon: 'radio-button-on' as IconName }
    : urgent
      ? { label: `${e.spotsLeft} spot${e.spotsLeft === 1 ? '' : 's'} left!`, bg: E.coralFill, fg: '#fff', icon: 'flame' as IconName }
      : e.instant
        ? { label: 'INSTANT JOIN', bg: E.violet, fg: '#fff', icon: 'flash' as IconName }
        : soon
          ? { label: 'STARTING SOON', bg: E.lime, fg: E.onLime, icon: 'flash' as IconName }
          : { label: vibeLabel(e.vibe), bg: 'rgba(255,255,255,0.92)', fg: E.onLime, icon: undefined };
  const capacity = e.goingCount + e.spotsLeft;

  return (
    <Pressable onPress={open} style={styles.card} accessibilityRole="link" accessibilityLabel={e.title}>
      <View style={styles.media}>
        <Image source={e.image} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
        <View style={styles.mediaTop}>
          <View style={[styles.tag, { backgroundColor: tag.bg }]}>
            {tag.icon && <Ionicons name={tag.icon} size={10} color={tag.fg} />}
            <Txt variant="caption" color={tag.fg} style={styles.tagText}>
              {tag.label}
            </Txt>
          </View>
          <View style={[styles.tag, { backgroundColor: 'rgba(13,14,21,0.6)' }]}>
            <Ionicons name="people" size={11} color="#fff" />
            <Txt variant="caption" color="#fff" style={styles.tagText}>
              {e.goingCount} / {capacity} going
            </Txt>
          </View>
        </View>
        <View style={styles.mediaBottom}>
          <View style={[styles.tag, { backgroundColor: 'rgba(13,14,21,0.7)' }]}>
            <Ionicons name="time-outline" size={11} color="#fff" />
            <Txt variant="caption" color="#fff" style={styles.tagText}>
              {e.time}
            </Txt>
          </View>
          <View style={[styles.tag, { backgroundColor: e.free ? E.lime : '#fff' }]}>
            <Txt variant="caption" color={E.onLime} style={styles.tagText}>
              {e.free ? 'FREE' : `${e.price ?? 'Paid'} contribution`}
            </Txt>
          </View>
        </View>
      </View>

      <View style={styles.cardBody}>
        <View style={styles.titleRow}>
          <Txt variant="bodySm" numberOfLines={2} style={styles.title}>
            {e.title}
          </Txt>
          <Pressable onPress={onSave} hitSlop={8} accessibilityLabel={saved ? 'Remove from saved' : 'Save'} style={[styles.saveBtn, saved && { backgroundColor: E.lime }]}>
            <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={15} color={saved ? E.onLime : E.ink} />
          </Pressable>
        </View>
        <View style={styles.inline}>
          <Ionicons name="location" size={12} color={E.coralFill} />
          <Txt variant="caption" color={E.inkMuted} numberOfLines={1} style={{ flexShrink: 1 }}>
            {e.place} · {e.hood}
          </Txt>
          <Txt variant="caption" color={E.inkFaint} numberOfLines={1} style={{ flexShrink: 2 }}>
            · {vibeLabel(e.vibe)}
          </Txt>
        </View>

        <View style={styles.cardFoot}>
          <Avatar name={e.host} size={26} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <View style={styles.inline}>
              <Txt variant="caption" style={{ fontFamily: Font.bodyBold, flexShrink: 1 }} numberOfLines={1}>
                {e.host}
              </Txt>
              {e.superhost && <Ionicons name="checkmark-circle" size={12} color={E.violet} />}
            </View>
            <View style={styles.inline}>
              <Ionicons name="star" size={11} color="#F5A524" />
              <Txt variant="caption" style={{ fontFamily: Font.bodyBold, fontSize: 11 }}>
                {e.rating.toFixed(1)}
              </Txt>
              <Txt variant="caption" color={E.inkFaint} style={{ fontSize: 11 }}>
                ({e.reviews} reviews)
              </Txt>
            </View>
          </View>
          <Pressable onPress={onJoin} style={[styles.joinBtn, join !== 'idle' && styles.joinBtnDone]} accessibilityRole="button">
            {join !== 'idle' && <Ionicons name={join === 'joined' ? 'checkmark' : 'hourglass-outline'} size={13} color={E.onLime} />}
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
  top: { paddingTop: 12, paddingBottom: 4, gap: 14 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 58,
    marginHorizontal: 16,
    paddingLeft: 20,
    paddingRight: 10,
    borderRadius: Radius.full,
    backgroundColor: E.card,
    boxShadow: '0px 4px 16px rgba(13, 14, 21, 0.06)',
  },
  searchInput: { flex: 1, height: '100%', fontFamily: Font.body, fontSize: 17, color: E.ink, outlineStyle: 'none' } as object,
  clearBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: LAVENDER, alignItems: 'center', justifyContent: 'center' },
  tabs: { flexDirection: 'row', marginHorizontal: 16, padding: 6, borderRadius: 24, backgroundColor: LAVENDER, gap: 4 },
  // Sized by label, so a long one gets more room than a short one.
  tab: { flexGrow: 1, flexShrink: 1, flexBasis: 'auto', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 11, borderRadius: 20 },
  tabOn: { backgroundColor: E.card, boxShadow: '0px 2px 8px rgba(13, 14, 21, 0.08)' },
  chips: { gap: 10, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: Radius.full,
    backgroundColor: E.card,
    boxShadow: '0px 2px 8px rgba(13, 14, 21, 0.05)',
  },
  chipOn: { backgroundColor: E.coralFill, boxShadow: '0px 6px 14px -4px rgba(219, 52, 23, 0.55)' },

  body: { paddingHorizontal: 16, paddingTop: 16, gap: 16 },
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
  filterBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: LAVENDER, alignItems: 'center', justifyContent: 'center' },
  filterBtnOn: { backgroundColor: E.inkFill },
  filterDot: { position: 'absolute', top: 9, right: 9, width: 8, height: 8, borderRadius: 4, backgroundColor: E.coralFill },
  resultsRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  resultsLeft: { flexGrow: 1, flexShrink: 1, flexBasis: 110, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 6 },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: E.coralFill },
  sort: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: E.card,
    boxShadow: '0px 2px 8px rgba(13, 14, 21, 0.05)',
  },

  card: { backgroundColor: E.card, borderRadius: 22, borderWidth: 1, borderColor: E.line, boxShadow: Glow.card, overflow: 'hidden' },
  media: { height: 170, backgroundColor: E.media },
  mediaTop: { position: 'absolute', top: 10, left: 10, right: 10, flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  mediaBottom: { position: 'absolute', bottom: 10, left: 10, right: 10, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 4, borderRadius: Radius.full },
  tagText: { fontFamily: Font.bodyBold, fontSize: 11 },
  cardBody: { padding: 14, gap: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  title: { flex: 1, fontFamily: Font.displayBold, fontSize: 16, lineHeight: 21 },
  saveBtn: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: E.inkTint },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cardFoot: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  joinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 16,
    paddingVertical: 9,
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
