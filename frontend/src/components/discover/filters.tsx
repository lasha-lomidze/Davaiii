import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { SQUADS, type Squad, VIBES, type VibeKey } from '@/components/discover/data';
import { Button, Card, Txt } from '@/components/landing/ui';
import { E, Font, Glow, Radius } from '@/constants/electric';
import { Pressable } from '@/i18n/ui';

export type FilterState = {
  vibes: VibeKey[];
  squad: Squad | null;
  instant: boolean;
  openNow: boolean;
  free: boolean;
  superhost: boolean;
};

export const EMPTY_FILTERS: FilterState = {
  vibes: [],
  squad: null,
  instant: false,
  openNow: false,
  free: false,
  superhost: false,
};

export function activeFilterCount(f: FilterState) {
  return f.vibes.length + (f.squad ? 1 : 0) + [f.instant, f.openNow, f.free, f.superhost].filter(Boolean).length;
}

function SectionLabel({ label, right }: { label: string; right?: string }) {
  return (
    <View style={styles.sectionLabel}>
      <Txt variant="label" color={E.inkFaint}>
        {label}
      </Txt>
      {right && (
        <Txt variant="label" color={E.violetInk}>
          {right}
        </Txt>
      )}
    </View>
  );
}

function Check({
  label,
  hint,
  value,
  onToggle,
}: {
  label: string;
  hint: string;
  value: boolean;
  onToggle: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: value }}
      onPress={onToggle}
      style={styles.check}>
      <View style={[styles.box, value && styles.boxOn]}>
        {value && <Ionicons name="checkmark" size={12} color="#fff" />}
      </View>
      <View style={{ flex: 1 }}>
        <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }}>
          {label}
        </Txt>
        <Txt variant="caption" color={E.inkFaint}>
          {hint}
        </Txt>
      </View>
    </Pressable>
  );
}

export function Filters({
  value,
  onChange,
}: {
  value: FilterState;
  onChange: (next: FilterState) => void;
}) {
  const set = (patch: Partial<FilterState>) => onChange({ ...value, ...patch });
  const toggleVibe = (k: VibeKey) =>
    set({ vibes: value.vibes.includes(k) ? value.vibes.filter((v) => v !== k) : [...value.vibes, k] });
  const count = activeFilterCount(value);

  return (
    <View style={{ gap: 16 }}>
      <Card style={styles.panel}>
        <View style={styles.head}>
          <View style={styles.headLeft}>
            <Ionicons name="options-outline" size={18} color={E.ink} />
            <Txt variant="md">Filters</Txt>
            {count > 0 && (
              <View style={styles.count}>
                <Txt variant="label" color="#fff">
                  {count}
                </Txt>
              </View>
            )}
          </View>
          <Pressable onPress={() => onChange(EMPTY_FILTERS)} disabled={count === 0}>
            <Txt variant="label" color={count ? E.coralInk : E.inkFaint}>
              Clear all
            </Txt>
          </Pressable>
        </View>

        <View style={styles.section}>
          <SectionLabel label="Experience vibes" />
          <View style={styles.vibes}>
            {VIBES.map((v) => {
              const on = value.vibes.includes(v.key);
              return (
                <Pressable
                  key={v.key}
                  onPress={() => toggleVibe(v.key)}
                  style={[styles.vibe, on && styles.vibeOn]}>
                  <Ionicons name={v.icon} size={12} color={on ? '#fff' : E.inkMuted} />
                  <Txt variant="caption" color={on ? '#fff' : E.ink} style={{ fontFamily: Font.bodyBold }}>
                    {v.label}
                  </Txt>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <SectionLabel label="Squad capacity" right={value.squad ? SQUADS.find((s) => s.key === value.squad)?.label : 'Any size'} />
          <View style={styles.squads}>
            {SQUADS.map((s) => {
              const on = value.squad === s.key;
              return (
                <Pressable
                  key={s.key}
                  onPress={() => set({ squad: on ? null : s.key })}
                  style={[styles.squad, on && styles.squadOn]}>
                  <Txt variant="md" color={on ? E.violetInk : E.ink}>
                    {s.range}
                  </Txt>
                  <Txt variant="label" color={on ? E.violetInk : E.inkFaint}>
                    {s.label}
                  </Txt>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <SectionLabel label="Spontaneous confirmation" />
          <Check
            label="Instant Join Only"
            hint="No host approval needed"
            value={value.instant}
            onToggle={() => set({ instant: !value.instant })}
          />
          <Check
            label="Spots Open Right Now"
            hint="Already happening, drop in"
            value={value.openNow}
            onToggle={() => set({ openNow: !value.openNow })}
          />
          <Check
            label="Free Community Event"
            hint="No ticket, just show up"
            value={value.free}
            onToggle={() => set({ free: !value.free })}
          />
        </View>

        <View style={[styles.section, styles.lastSection]}>
          <SectionLabel label="Host credentials" />
          <Pressable
            accessibilityRole="switch"
            accessibilityState={{ checked: value.superhost }}
            onPress={() => set({ superhost: !value.superhost })}
            style={styles.switchRow}>
            <Ionicons name="checkmark-circle" size={16} color={E.violet} />
            <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold, flex: 1 }}>
              Superhosts only
            </Txt>
            <View style={[styles.track, value.superhost && styles.trackOn]}>
              <View style={[styles.thumb, value.superhost && styles.thumbOn]} />
            </View>
          </Pressable>
        </View>
      </Card>

      <View style={styles.promo}>
        <View style={styles.promoIcon}>
          <Ionicons name="flash" size={16} color={E.onLime} />
        </View>
        <Txt variant="label" color={E.coralInk}>
          Got an empty evening?
        </Txt>
        <Txt variant="bodySm" color={E.inkMuted}>
          Start a Davai in 60 seconds and let the neighborhood fill the seats.
        </Txt>
        <Button label="Launch Spontaneous" kind="ink" size="sm" icon="add" onPress={() => router.push('/host')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { padding: 20, gap: 0 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 16 },
  headLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  count: {
    minWidth: 18,
    height: 18,
    paddingHorizontal: 5,
    borderRadius: 9,
    backgroundColor: E.coralFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: { gap: 10, paddingVertical: 16, borderTopWidth: 1, borderTopColor: E.line },
  lastSection: { paddingBottom: 0 },
  sectionLabel: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  vibes: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  vibe: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: E.inkTint,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  vibeOn: { backgroundColor: E.coralFill, boxShadow: Glow.coral },
  squads: { flexDirection: 'row', gap: 8 },
  squad: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: E.line,
    backgroundColor: E.card,
  },
  squadOn: { borderColor: E.violet, backgroundColor: E.violetSoft },
  check: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  box: {
    width: 18,
    height: 18,
    marginTop: 1,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: E.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: E.coralFill, borderColor: E.coralFill },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  track: { width: 36, height: 20, borderRadius: 10, backgroundColor: E.lineStrong, padding: 2 },
  trackOn: { backgroundColor: E.violet },
  thumb: { width: 16, height: 16, borderRadius: 8, backgroundColor: '#fff' },
  thumbOn: { transform: [{ translateX: 16 }] },
  promo: {
    gap: 8,
    padding: 20,
    borderRadius: Radius.lg,
    backgroundColor: E.coralSoft,
    borderWidth: 1,
    borderColor: 'rgba(255, 77, 46, 0.18)',
    alignItems: 'flex-start',
  },
  promoIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: E.lime,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
});
