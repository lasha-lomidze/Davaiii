import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { WHEN_TABS, type When } from '@/components/discover/data';
import { Chip, Container, type IconName, Txt, useBreakpoint } from '@/components/landing/ui';
import { E, Font, Glow, Radius } from '@/constants/electric';
import { Pressable, TextInput } from '@/i18n/ui';

export type ViewMode = 'grid' | 'split';

/** Thin live strip under the navbar. */
export function RadarStrip({
  city,
  liveCount,
  tonightCount,
}: {
  city: string;
  liveCount: number;
  tonightCount: number;
}) {
  const { isMobile, isDesktop } = useBreakpoint();
  return (
    <View style={styles.strip}>
      <Container style={styles.stripInner}>
        <View style={styles.stripLeft}>
          <Chip label="Live radar" tone="live" dot />
          <Txt variant="caption" color={E.inkMuted} numberOfLines={1} style={{ flexShrink: 1 }}>
            <Txt variant="caption" style={{ fontFamily: Font.bodyBold }}>
              {liveCount} Davai{liveCount === 1 ? '' : 's'}
            </Txt>{' '}
            kicking off within 45 min in {city}
            {isDesktop && (
              <>
                {'  ·  '}
                <Txt variant="caption" color={E.coralInk} style={{ fontFamily: Font.bodyBold }}>
                  {tonightCount} spontaneous drops tonight
                </Txt>
              </>
            )}
          </Txt>
        </View>
        {!isMobile && (
          <View style={styles.stripRight}>
            <StripLink icon="trending-up" label="Spontaneous Surge" />
            <StripLink icon="download-outline" label="Download Beta" />
          </View>
        )}
      </Container>
    </View>
  );
}

function StripLink({ icon, label }: { icon: IconName; label: string }) {
  return (
    <Pressable style={styles.stripLink}>
      <Ionicons name={icon} size={13} color={E.inkMuted} />
      <Txt variant="caption" color={E.inkMuted} style={{ fontFamily: Font.bodySemi }}>
        {label}
      </Txt>
    </Pressable>
  );
}

export function SearchRow({
  query,
  onQuery,
  view,
  onView,
}: {
  query: string;
  onQuery: (q: string) => void;
  view: ViewMode;
  onView: (v: ViewMode) => void;
}) {
  const [focused, setFocused] = useState(false);
  const { isMobile } = useBreakpoint();
  return (
    <View style={styles.searchRow}>
      <View style={[styles.search, focused && styles.searchFocus]}>
        <Ionicons name="search" size={18} color={E.inkFaint} />
        <TextInput
          value={query}
          onChangeText={onQuery}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="Search vibes, hosts, venues, neighborhoods…"
          placeholderTextColor={E.inkFaint}
          style={styles.searchInput}
        />
        {query.length > 0 && (
          <Pressable accessibilityLabel="Clear search" onPress={() => onQuery('')}>
            <Ionicons name="close-circle" size={18} color={E.inkFaint} />
          </Pressable>
        )}
      </View>
      {!isMobile && (
        <View style={styles.toggle}>
          {(
            [
              { key: 'grid', label: 'Grid Feed', icon: 'grid-outline' },
              { key: 'split', label: 'List View', icon: 'list-outline' },
            ] as const
          ).map((o) => {
            const on = view === o.key;
            return (
              <Pressable key={o.key} onPress={() => onView(o.key)} style={[styles.toggleBtn, on && styles.toggleOn]}>
                <Ionicons name={o.icon} size={14} color={on ? '#fff' : E.inkMuted} />
                <Txt variant="caption" color={on ? '#fff' : E.inkMuted} style={{ fontFamily: Font.bodyBold }}>
                  {o.label}
                </Txt>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

function Pill({
  label,
  count,
  icon,
  active,
  activeTone = 'ink',
  onPress,
}: {
  label: string;
  count?: number;
  icon?: IconName;
  active: boolean;
  activeTone?: 'ink' | 'coral';
  onPress: () => void;
}) {
  const bg = active ? (activeTone === 'coral' ? E.coralFill : E.inkFill) : E.card;
  const fg = active ? '#fff' : E.ink;
  return (
    <Pressable onPress={onPress} style={[styles.pill, { backgroundColor: bg }, !active && styles.pillIdle]}>
      {icon && <Ionicons name={icon} size={12} color={active ? E.lime : E.coral} />}
      <Txt variant="caption" color={fg} style={{ fontFamily: Font.bodyBold }}>
        {label}
      </Txt>
      {count !== undefined && (
        <Txt variant="caption" color={active ? 'rgba(255,255,255,0.6)' : E.inkFaint}>
          {count}
        </Txt>
      )}
    </Pressable>
  );
}

export function CategoryRow({
  when,
  onWhen,
  hood,
  onHood,
  hoods,
  counts,
}: {
  hoods: string[];
  when: When | 'all';
  onWhen: (w: When | 'all') => void;
  hood: string | null;
  onHood: (h: string | null) => void;
  counts: Record<When | 'all', number>;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cats}>
      {WHEN_TABS.map((t) => (
        <Pill
          key={t.key}
          label={t.label}
          icon={t.icon}
          count={counts[t.key]}
          active={when === t.key}
          onPress={() => onWhen(t.key)}
        />
      ))}
      <View style={styles.divider} />
      {hoods.map((h) => (
        <Pill
          key={h}
          label={h}
          active={hood === h}
          activeTone="coral"
          onPress={() => onHood(hood === h ? null : h)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  strip: { backgroundColor: E.card, borderBottomWidth: 1, borderBottomColor: E.line },
  stripInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    paddingVertical: 8,
  },
  stripLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1, minWidth: 0 },
  stripRight: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  stripLink: { flexDirection: 'row', alignItems: 'center', gap: 5 },

  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  search: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 18,
    height: 50,
    borderRadius: Radius.full,
    backgroundColor: E.card,
    borderWidth: 1.5,
    borderColor: E.line,
    boxShadow: Glow.card,
  },
  searchFocus: { borderColor: E.coral, boxShadow: '0 0 0 3px rgba(255, 77, 46, 0.15)' },
  searchInput: {
    flex: 1,
    fontFamily: Font.body,
    fontSize: 15,
    color: E.ink,
    height: '100%',
    outlineStyle: 'none',
  } as object,
  toggle: {
    flexDirection: 'row',
    padding: 4,
    gap: 2,
    borderRadius: Radius.full,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radius.full,
  },
  toggleOn: { backgroundColor: E.inkFill },

  cats: { gap: 8, alignItems: 'center', paddingVertical: 2 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
  },
  pillIdle: { borderWidth: 1, borderColor: E.line },
  divider: { width: 1, height: 22, backgroundColor: E.lineStrong, marginHorizontal: 6 },
});
