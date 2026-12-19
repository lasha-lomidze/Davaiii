import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  type TextInputKeyPressEvent,
  useWindowDimensions,
  View,
} from 'react-native';

import { CITIES, type City, cityInfo, EVENTS, vibeLabel, VIBES } from '@/components/discover/data';
import type { IconName } from '@/components/landing/ui';
import { E, Font, Glow, Radius } from '@/constants/electric';
import { setCity, setNeighborhood, useCity } from '@/hooks/use-neighborhood';
import { Pressable, Text, TextInput } from '@/i18n/ui';
import { searchable } from '@/i18n/translate';

type Result =
  | { kind: 'event'; id: string; title: string; sub: string; image: string; city: City }
  | { kind: 'host'; id: string; title: string; sub: string; city: City }
  | { kind: 'hood'; id: string; title: string; sub: string; city: City }
  | { kind: 'city'; id: string; title: string; sub: string; city: City }
  | { kind: 'all'; id: string; title: string; sub: string; city: City };

function includesAll(fields: string[], q: string) {
  const hay = searchable(...fields);
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w));
}

/** Results from the current city come first; matches elsewhere are labelled with their city. */
function search(q: string, current: City): Result[] {
  const term = q.trim();
  if (!term) return [];
  const here = (c: City) => (c === current ? 0 : 1);
  const where = (c: City, text: string) => (c === current ? text : `${text} · ${c}`);

  const events: Result[] = EVENTS.filter((e) =>
    includesAll(
      [e.title, e.blurb, e.host, e.place, e.hood, e.city, vibeLabel(e.vibe), e.free ? 'free' : ''],
      term,
    ),
  )
    .sort((a, b) => here(a.city) - here(b.city) || a.startsIn - b.startsIn)
    .slice(0, 5)
    .map((e) => ({
      kind: 'event',
      id: e.id,
      title: e.title,
      sub: where(e.city, `${e.time} · ${e.hood}`),
      image: e.image,
      city: e.city,
    }));

  const hostMap = new Map<string, { city: City; count: number }>();
  for (const e of EVENTS) {
    const prev = hostMap.get(e.host);
    hostMap.set(e.host, { city: e.city, count: (prev?.count ?? 0) + 1 });
  }
  const hosts: Result[] = [...hostMap]
    .filter(([h]) => includesAll([h], term))
    .sort((a, b) => here(a[1].city) - here(b[1].city))
    .slice(0, 3)
    .map(([h, info]) => ({
      kind: 'host',
      id: `host-${h}`,
      title: h,
      sub: where(info.city, `${info.count} hosted Davai${info.count === 1 ? '' : 's'}`),
      city: info.city,
    }));

  const hoods: Result[] = CITIES.flatMap((c) =>
    c.hoods
      .filter((h) => includesAll([h, c.name], term))
      .map((h) => ({
        kind: 'hood' as const,
        id: `hood-${c.name}-${h}`,
        title: h,
        sub: where(c.name, `${EVENTS.filter((e) => e.city === c.name && e.hood === h).length} events nearby`),
        city: c.name,
      })),
  )
    .sort((a, b) => here(a.city) - here(b.city))
    .slice(0, 4);

  const cities: Result[] = CITIES.filter((c) => c.name !== current && includesAll([c.name], term)).map((c) => ({
    kind: 'city',
    id: `city-${c.name}`,
    title: `Switch to ${c.name}`,
    sub: `${EVENTS.filter((e) => e.city === c.name).length} events · ${c.outNow.toLocaleString('en-US')} out now`,
    city: c.name,
  }));

  return [
    ...cities,
    ...events,
    ...hosts,
    ...hoods,
    { kind: 'all', id: 'all', title: `Search ${current} for “${term}”`, sub: 'Open in Discover', city: current },
  ];
}

const ICONS: Record<Exclude<Result['kind'], 'event'>, IconName> = {
  host: 'person-outline',
  hood: 'location-outline',
  city: 'globe-outline',
  all: 'search',
};

const SECTION: Record<Result['kind'], string> = {
  event: 'Events',
  host: 'Hosts',
  hood: 'Neighborhoods',
  city: 'Cities',
  all: '',
};

export function QuickSearch({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      {/* Mounted only while open, so every open starts with a fresh, empty query. */}
      {visible && <SearchPanel onClose={onClose} />}
    </Modal>
  );
}

function SearchPanel({ onClose }: { onClose: () => void }) {
  const { width } = useWindowDimensions();
  const [city] = useCity();
  const [query, setQueryRaw] = useState('');
  const [active, setActive] = useState(0);
  const results = useMemo(() => search(query, city), [query, city]);
  const suggestions = ['Vinyl', 'Food', 'Film', 'Free', ...cityInfo(city).hoods.slice(0, 2)];
  const setQuery = (q: string) => {
    setQueryRaw(q);
    setActive(0);
  };

  const choose = (r: Result) => {
    onClose();
    // Switching city resets the neighborhood, so do it before anything else.
    setCity(r.city);
    switch (r.kind) {
      case 'event':
        router.push({ pathname: '/event/[id]', params: { id: r.id } });
        break;
      case 'host':
        router.push({ pathname: '/discover', params: { q: r.title } });
        break;
      case 'hood':
        setNeighborhood(r.title);
        router.push({ pathname: '/discover', params: { q: '' } });
        break;
      case 'city':
        router.push({ pathname: '/discover', params: { q: '' } });
        break;
      case 'all':
        router.push({ pathname: '/discover', params: { q: query.trim() } });
        break;
    }
  };

  const onKeyPress = (e: TextInputKeyPressEvent) => {
    const key = e.nativeEvent.key;
    if (key === 'ArrowDown' || key === 'ArrowUp') {
      (e as unknown as { preventDefault?: () => void }).preventDefault?.();
      if (!results.length) return;
      const delta = key === 'ArrowDown' ? 1 : -1;
      setActive((i) => (i + delta + results.length) % results.length);
    } else if (key === 'Escape') {
      onClose();
    }
  };

  const onSubmit = () => {
    const r = results[active];
    if (r) choose(r);
  };

  return (
    <>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close search" />
      <View pointerEvents="box-none" style={styles.center}>
        <View style={[styles.panel, { width: Math.min(620, width - 24) }]}>
          <View style={styles.inputRow}>
            <Ionicons name="search" size={18} color={E.inkFaint} />
            <TextInput
              autoFocus
              value={query}
              onChangeText={setQuery}
              onKeyPress={onKeyPress}
              onSubmitEditing={onSubmit}
              returnKeyType="search"
              placeholder={`Search ${city} events, hosts, neighborhoods…`}
              placeholderTextColor={E.inkFaint}
              style={styles.input}
            />
            {Platform.OS === 'web' ? (
              <Pressable onPress={onClose} style={styles.kbd}>
                <Text style={styles.kbdText}>ESC</Text>
              </Pressable>
            ) : (
              <Pressable onPress={onClose} accessibilityLabel="Close">
                <Ionicons name="close" size={20} color={E.inkMuted} />
              </Pressable>
            )}
          </View>

          <ScrollView style={styles.results} keyboardShouldPersistTaps="handled">
            {query.trim() === '' ? (
              <View style={styles.idle}>
                <Text style={styles.section}>Try searching</Text>
                <View style={styles.chips}>
                  {suggestions.map((s) => (
                    <Pressable key={s} onPress={() => setQuery(s)} style={styles.chip}>
                      <Text style={styles.chipText}>{s}</Text>
                    </Pressable>
                  ))}
                </View>
                <Text style={[styles.section, { marginTop: 12 }]}>Browse by vibe</Text>
                <View style={styles.chips}>
                  {VIBES.map((v) => (
                    <Pressable key={v.key} onPress={() => setQuery(v.label.split(' ')[0])} style={styles.chip}>
                      <Ionicons name={v.icon} size={12} color={E.inkMuted} />
                      <Text style={styles.chipText}>{v.label}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : (
              results.map((r, i) => {
                const header = SECTION[r.kind] && (i === 0 || results[i - 1].kind !== r.kind);
                const on = i === active;
                return (
                  <View key={r.id}>
                    {!!header && <Text style={styles.section}>{SECTION[r.kind]}</Text>}
                    <Pressable
                      onPress={() => choose(r)}
                      onHoverIn={() => setActive(i)}
                      style={[styles.row, on && styles.rowOn, r.kind === 'all' && styles.rowAll]}>
                      {r.kind === 'event' ? (
                        <Image source={r.image} style={styles.thumb} contentFit="cover" />
                      ) : (
                        <View style={[styles.iconBox, r.kind === 'all' && { backgroundColor: E.lime }]}>
                          <Ionicons name={ICONS[r.kind]} size={16} color={r.kind === 'all' ? E.onLime : E.ink} />
                        </View>
                      )}
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={styles.rowTitle} numberOfLines={1}>
                          {r.title}
                        </Text>
                        <Text style={styles.rowSub} numberOfLines={1}>
                          {r.sub}
                        </Text>
                      </View>
                      {on && <Ionicons name="return-down-back" size={16} color={E.inkFaint} />}
                    </Pressable>
                  </View>
                );
              })
            )}
            {query.trim() !== '' && results.length === 1 && (
              <Text style={styles.empty}>No direct matches — search Discover anyway.</Text>
            )}
          </ScrollView>
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(13, 14, 21, 0.35)' },
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', paddingTop: '10%' },
  panel: {
    maxHeight: '75%',
    backgroundColor: E.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: E.line,
    boxShadow: Glow.cardHover,
    overflow: 'hidden',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 18,
    height: 58,
    borderBottomWidth: 1,
    borderBottomColor: E.line,
  },
  input: {
    flex: 1,
    height: '100%',
    fontFamily: Font.bodySemi,
    fontSize: 16,
    color: E.ink,
    outlineStyle: 'none',
  } as object,
  kbd: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: E.lineStrong,
  },
  kbdText: { fontFamily: Font.bodyBold, fontSize: 10, color: E.inkMuted },
  results: { padding: 8 },
  idle: { padding: 8, gap: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: E.inkTint,
  },
  chipText: { fontFamily: Font.bodySemi, fontSize: 13, color: E.ink },
  section: {
    fontFamily: Font.bodyBold,
    fontSize: 10,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: E.inkFaint,
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 6,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8, borderRadius: 12 },
  rowOn: { backgroundColor: E.coralSoft },
  rowAll: { marginTop: 6 },
  thumb: { width: 40, height: 40, borderRadius: 10, backgroundColor: E.inkTint },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: E.inkTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: { fontFamily: Font.bodyBold, fontSize: 14, color: E.ink },
  rowSub: { fontFamily: Font.body, fontSize: 12, color: E.inkMuted, marginTop: 1 },
  empty: { fontFamily: Font.body, fontSize: 13, color: E.inkFaint, textAlign: 'center', padding: 12 },
});
