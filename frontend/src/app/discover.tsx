import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { type ComponentRef, useMemo, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';

import { cityEvents, cityInfo, type FeedEvent, SORTS, type Sort, vibeLabel, type When } from '@/components/discover/data';
import { FeedCard } from '@/components/discover/feed-card';
import { activeFilterCount, EMPTY_FILTERS, Filters, type FilterState } from '@/components/discover/filters';
import { MobileDiscover } from '@/components/discover/mobile-discover';
import { CategoryRow, RadarStrip, SearchRow, type ViewMode } from '@/components/discover/toolbar';
import { Footer } from '@/components/landing/footer';
import { Button, Card, Container, Grid, Txt, useBreakpoint } from '@/components/landing/ui';
import { E, Font, Radius } from '@/constants/electric';
import { useTabBarSpace } from '@/hooks/use-tab-bar-space';
import { setNeighborhood, useLocation } from '@/hooks/use-neighborhood';
import { PageTitle } from '@/components/page-title';
import { Pressable } from '@/i18n/ui';
import { searchable } from '@/i18n/translate';

const PAGE_SIZE = 6;

function matches(e: FeedEvent, q: string) {
  if (!q) return true;
  const hay = searchable(e.title, e.blurb, e.host, e.place, e.hood, vibeLabel(e.vibe));
  return q
    .toLowerCase()
    .split(/\s+/)
    .every((w) => hay.includes(w));
}

function passesFilters(e: FeedEvent, f: FilterState) {
  if (f.vibes.length && !f.vibes.includes(e.vibe)) return false;
  if (f.squad && e.squad !== f.squad) return false;
  if (f.instant && !e.instant) return false;
  if (f.openNow && e.startsIn > 0) return false;
  if (f.free && !e.free) return false;
  if (f.superhost && !e.superhost) return false;
  return true;
}

const sorters: Record<Sort, (a: FeedEvent, b: FeedEvent) => number> = {
  'Starting Soonest': (a, b) => a.startsIn - b.startsIn,
  'Fewest Spots Left': (a, b) => a.spotsLeft - b.spotsLeft,
  'Top Rated Hosts': (a, b) => b.rating - a.rating || b.reviews - a.reviews,
};

function DiscoverScreenPage() {
  const tabBarSpace = useTabBarSpace();
  const { isDesktop, isMobile } = useBreakpoint();
  const [query, setQuery] = useState('');
  const [view, setView] = useState<ViewMode>('grid');
  const [when, setWhen] = useState<When | 'all'>('all');
  const { city, hood } = useLocation();
  const setHood = setNeighborhood;
  const events = useMemo(() => cityEvents(city), [city]);
  const params = useLocalSearchParams<{ q?: string; when?: string }>();

  // A search typed for the previous city rarely makes sense in the new one: start fresh.
  const [seenCity, setSeenCity] = useState(city);
  if (seenCity !== city) {
    setSeenCity(city);
    setQuery('');
  }

  // Navbar search / hero CTA hand their input over via URL params; apply them when they change.
  const [seenParams, setSeenParams] = useState<{ q?: string; when?: string }>({});
  if (params.q !== seenParams.q || params.when !== seenParams.when) {
    setSeenParams({ q: params.q, when: params.when });
    if (params.q !== undefined && params.q !== seenParams.q) setQuery(params.q);
    const w = params.when;
    if (w !== seenParams.when && (w === 'now' || w === 'tonight' || w === 'weekend' || w === 'later')) setWhen(w);
  }
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [sort, setSort] = useState<Sort>('Starting Soonest');
  const [page, setPage] = useState({ key: '', count: PAGE_SIZE });
  const [showFilters, setShowFilters] = useState(false);

  // Everything except the "when" tab, so tab counts reflect the other filters.
  const base = useMemo(
    () => events.filter((e) => matches(e, query) && passesFilters(e, filters) && (!hood || e.hood === hood)),
    [events, query, filters, hood],
  );

  const counts = useMemo(
    () => ({
      all: base.length,
      now: base.filter((e) => e.when === 'now').length,
      tonight: base.filter((e) => e.when === 'tonight').length,
      weekend: base.filter((e) => e.when === 'weekend').length,
      later: base.filter((e) => e.when === 'later').length,
    }),
    [base],
  );

  const results = useMemo(
    () => base.filter((e) => when === 'all' || e.when === when).sort(sorters[sort]),
    [base, when, sort],
  );

  const pageKey = JSON.stringify([city, query, when, hood, filters, sort]);
  const visible = page.key === pageKey ? page.count : PAGE_SIZE;
  const shown = results.slice(0, visible);
  const remaining = results.length - shown.length;
  const filterCount = activeFilterCount(filters);
  const columns = view === 'split' || isMobile ? 1 : 2;

  const resetAll = () => {
    setQuery('');
    setWhen('all');
    setHood(null);
    setFilters(EMPTY_FILTERS);
  };

  const cycleSort = () => setSort((s) => SORTS[(SORTS.indexOf(s) + 1) % SORTS.length]);

  /*
   * Changing a filter can make the feed much shorter. Left alone, the browser snaps the scroll
   * position up in one jump. Instead: keep the old height for a moment, glide up to the top of
   * the results if they're out of view, then let the page shrink smoothly (CSS eases min-height).
   */
  const feedRef = useRef<ComponentRef<typeof View>>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [hold, setHold] = useState(0);
  /** Call from an event handler right before the change that reshapes the feed. */
  const softenFeedChange = () => {
    const el = feedRef.current as unknown as HTMLElement | null;
    if (Platform.OS === 'web' && el?.getBoundingClientRect) {
      const box = el.getBoundingClientRect();
      setHold(box.height);
      clearTimeout(holdTimer.current);
      holdTimer.current = setTimeout(() => setHold(0), 700);
      if (box.top < 0) {
        const reduce = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      }
    }
  };
  const changeFilters = (next: FilterState) => {
    softenFeedChange();
    setFilters(next);
  };

  if (isMobile) {
    return (
      <MobileDiscover
        city={city}
        events={events}
        results={results}
        query={query}
        onQuery={setQuery}
        when={when}
        onWhen={setWhen}
        filters={filters}
        onFilters={setFilters}
        sort={sort}
        onCycleSort={cycleSort}
      />
    );
  }

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={{ paddingBottom: tabBarSpace }}>
      <RadarStrip
        city={city}
        liveCount={events.filter((e) => e.startsIn <= 45).length}
        tonightCount={events.filter((e) => e.when === 'now' || e.when === 'tonight').length}
      />

      <Container style={styles.top}>
        <SearchRow query={query} onQuery={setQuery} view={view} onView={setView} />
        <CategoryRow
          when={when}
          onWhen={(w) => {
            softenFeedChange();
            setWhen(w);
          }}
          hood={hood}
          onHood={(h) => {
            softenFeedChange();
            setHood(h);
          }}
          hoods={cityInfo(city).hoods}
          counts={counts}
        />
      </Container>

      <Container style={[styles.main, !isDesktop && { flexDirection: 'column' }]}>
        {isDesktop ? (
          <View style={styles.sidebar}>
            <Filters value={filters} onChange={changeFilters} />
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            <Pressable onPress={() => setShowFilters((s) => !s)} style={styles.filterToggle}>
              <Ionicons name="options-outline" size={16} color={E.ink} />
              <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }}>
                Filters{filterCount ? ` (${filterCount})` : ''}
              </Txt>
              <Ionicons name={showFilters ? 'chevron-up' : 'chevron-down'} size={14} color={E.inkMuted} />
            </Pressable>
            {showFilters && <Filters value={filters} onChange={changeFilters} />}
          </View>
        )}

        <View ref={feedRef} style={[styles.feed, { minHeight: hold }]} {...({ dataSet: { feed: 'list' } } as object)}>
          <View style={styles.feedHead}>
            <View style={styles.feedTitle}>
              <Txt variant="xl">Spontaneous Feed</Txt>
              <Txt variant="caption" color={E.inkFaint}>
                {results.length} result{results.length === 1 ? '' : 's'}
              </Txt>
            </View>
            <Pressable onPress={() => {
                softenFeedChange();
                cycleSort();
              }} style={styles.sort}>
              <Txt variant="caption" color={E.inkFaint}>
                Sorted by:
              </Txt>
              <Txt variant="caption" style={{ fontFamily: Font.bodyBold }}>
                {sort}
              </Txt>
              <Ionicons name="swap-vertical" size={13} color={E.inkMuted} />
            </Pressable>
          </View>

          {shown.length > 0 ? (
            <Grid columns={columns} gap={20}>
              {shown.map((e) => (
                <FeedCard key={e.id} item={e} horizontal={view === 'split' && !isMobile} />
              ))}
            </Grid>
          ) : (
            <Card style={styles.empty}>
              <Ionicons name="moon-outline" size={28} color={E.inkFaint} />
              <Txt variant="md">Nothing on this frequency</Txt>
              <Txt variant="bodySm" color={E.inkMuted} style={{ textAlign: 'center' }}>
                No Davais match these filters right now. Loosen things up — the city moves fast.
              </Txt>
              <Button label="Reset filters" kind="ghost" size="sm" onPress={() => {
                  softenFeedChange();
                  resetAll();
                }} />
            </Card>
          )}

          <Card style={styles.tuned}>
            <View style={styles.tunedIcon}>
              <Ionicons name="radio-outline" size={22} color={E.ink} />
            </View>
            <Txt variant="md" style={{ textAlign: 'center' }}>
              You’re tuned to {city}’s immediate frequency
            </Txt>
            <Txt variant="bodySm" color={E.inkMuted} style={{ textAlign: 'center', maxWidth: 440 }}>
              New spontaneous drops typically spawn between 6:00 PM and midnight on weekdays. Keep the radar on.
            </Txt>
            {remaining > 0 ? (
              <Button
                label={`Load ${remaining} More Pulse${remaining === 1 ? '' : 's'}`}
                kind="ink"
                size="sm"
                icon="chevron-down"
                onPress={() => setPage({ key: pageKey, count: visible + PAGE_SIZE })}
              />
            ) : (
              <Txt variant="label" color={E.inkFaint}>
                You’ve seen every live pulse
              </Txt>
            )}
          </Card>
        </View>
      </Container>

      <Footer />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: E.canvas },
  top: { gap: 16, paddingTop: 24, paddingBottom: 8 },
  main: { flexDirection: 'row', alignItems: 'flex-start', gap: 28, paddingTop: 16, paddingBottom: 40 },
  sidebar: {
    width: 290,
    ...(Platform.OS === 'web' ? { position: 'sticky' as 'relative', top: 16 } : null),
  },
  filterToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radius.full,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
  },
  feed: { flex: 1, minWidth: 0, gap: 20, width: '100%' },
  feedHead: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
  },
  feedTitle: { flexDirection: 'row', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' },
  sort: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
  },
  empty: { alignItems: 'center', gap: 10, padding: 40 },
  tuned: { alignItems: 'center', gap: 10, paddingVertical: 36, paddingHorizontal: 24, marginTop: 8 },
  tunedIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: E.lime,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
});

export default function DiscoverScreen() {
  return (
    <>
      <PageTitle title="Discover" />
      <DiscoverScreenPage />
    </>
  );
}
