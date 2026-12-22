import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ME_ID } from '@/components/challenges/mock-data';
import { barShare, fmtScore, type RunnerStanding } from '@/components/challenges/scoring';
import type { Challenge, Metric, Team } from '@/components/challenges/types';
import { Footer } from '@/components/landing/footer';
import { Avatar, Chip, Container, type IconName, PulseDot, Txt, useBreakpoint } from '@/components/landing/ui';
import { E, Font, Glow, Radius } from '@/constants/electric';
import { useTabBarSpace } from '@/hooks/use-tab-bar-space';
import { Pressable } from '@/i18n/ui';

/* ---------- Page frame ---------- */

/** Scrolling page with the site container, space for the tab bar and an optional sticky action bar. */
export function ChallengePage({
  children,
  actions,
  maxWidth,
}: {
  children: ReactNode;
  /** Buttons pinned to the bottom of the screen (above the tab bar on phones). */
  actions?: ReactNode;
  maxWidth?: number;
}) {
  const tabBarSpace = useTabBarSpace();
  const insets = useSafeAreaInsets();
  const { isMobile } = useBreakpoint();
  // Phones: the bar docks to the bottom edge like a native toolbar. Wider screens: a floating card.
  const docked = isMobile || Platform.OS !== 'web';
  const actionSpace = actions ? (docked ? 76 + insets.bottom : 84) : 0;
  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: tabBarSpace + actionSpace + 24 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets>
        <Container style={[styles.page, isMobile && styles.pageMobile, maxWidth ? { maxWidth, alignSelf: 'center' } : null]}>{children}</Container>
        {Platform.OS === 'web' && !actions && <Footer />}
      </ScrollView>
      {actions &&
        (docked ? (
          <View style={[styles.dock, { bottom: tabBarSpace, paddingBottom: tabBarSpace ? 10 : Math.max(insets.bottom, 12) }]}>
            {actions}
          </View>
        ) : (
          <View style={[styles.actions, { bottom: tabBarSpace }]}>
            <View style={[styles.actionsInner, maxWidth ? { maxWidth } : null]}>{actions}</View>
          </View>
        ))}
    </View>
  );
}

export function BackButton({ fallback = '/challenges' }: { fallback?: string }) {
  return (
    <Pressable
      accessibilityLabel="Back"
      accessibilityRole="button"
      onPress={() => (router.canGoBack() ? router.back() : router.replace(fallback as never))}
      style={styles.back}>
      <Ionicons name="arrow-back" size={18} color={E.ink} />
    </Pressable>
  );
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  right,
  back = true,
  backTo,
  rawTitle,
}: {
  eyebrow?: ReactNode;
  title: string;
  subtitle?: string;
  right?: ReactNode;
  back?: boolean;
  backTo?: string;
  /** The title was typed by a person: show it untranslated. */
  rawTitle?: boolean;
}) {
  const { isMobile } = useBreakpoint();
  return (
    <View style={styles.header}>
      <View style={styles.headerTop}>
        {back && <BackButton fallback={backTo} />}
        {eyebrow}
        <View style={{ flex: 1 }} />
        {!isMobile && right}
      </View>
      <Txt variant={isMobile ? 'lg' : 'xl'} raw={rawTitle}>
        {title}
      </Txt>
      {subtitle && (
        <Txt variant={isMobile ? 'bodySm' : 'body'} color={E.inkMuted}>
          {subtitle}
        </Txt>
      )}
      {isMobile && right && <View style={styles.headerRightMobile}>{right}</View>}
    </View>
  );
}

export function SectionTitle({ title, hint, right }: { title: string; hint?: string; right?: ReactNode }) {
  return (
    <View style={styles.sectionTitle}>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="md">{title}</Txt>
        {hint && (
          <Txt variant="caption" color={E.inkMuted}>
            {hint}
          </Txt>
        )}
      </View>
      {right}
    </View>
  );
}

export function Panel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.panel, style]}>{children}</View>;
}

/* ---------- Inputs ---------- */

/** Big selectable tile for a single choice (duration, metric…). */
export function OptionCard({
  label,
  hint,
  icon,
  selected,
  onPress,
  accent = E.coralFill,
}: {
  label: string;
  hint?: string;
  icon?: IconName;
  selected: boolean;
  onPress: () => void;
  accent?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={(s) => [
        styles.option,
        (s as { hovered?: boolean }).hovered && !selected && { backgroundColor: E.hover },
        selected && { borderColor: accent, backgroundColor: E.selected },
      ]}>
      {icon && (
        <View style={[styles.optionIcon, selected && { backgroundColor: accent }]}>
          <Ionicons name={icon} size={18} color={selected ? '#fff' : E.ink} />
        </View>
      )}
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }}>
          {label}
        </Txt>
        {hint && (
          <Txt variant="caption" color={E.inkMuted}>
            {hint}
          </Txt>
        )}
      </View>
      <Ionicons name={selected ? 'radio-button-on' : 'radio-button-off'} size={18} color={selected ? accent : E.inkFaint} />
    </Pressable>
  );
}

/** Responsive grid for OptionCards: 1 column on phones, `columns` from tablet up. */
export function OptionGrid({ children, columns = 2 }: { children: ReactNode[]; columns?: number }) {
  const { isMobile } = useBreakpoint();
  const n = isMobile ? 1 : columns;
  return (
    <View style={styles.grid}>
      {children.map((c, i) => (
        <View key={i} style={{ flexBasis: n === 1 ? '100%' : `${100 / n - 2}%`, flexGrow: 1, minWidth: 0 }}>
          {c}
        </View>
      ))}
    </View>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { key: T; label: string; icon?: IconName }[];
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.segmented} accessibilityRole="tablist">
      {options.map((o) => {
        const on = o.key === value;
        return (
          <Pressable
            key={o.key}
            onPress={() => onChange(o.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={[styles.segment, on && styles.segmentOn]}>
            {o.icon && <Ionicons name={o.icon} size={13} color={on ? E.ink : E.inkMuted} />}
            <Txt variant="caption" color={on ? E.ink : E.inkMuted} style={{ fontFamily: Font.bodyBold }}>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/* ---------- Status ---------- */

const MIN = 60_000;

/** "2d 4h", "3h 12m", "8m". */
export function fmtSpan(ms: number) {
  const m = Math.max(0, Math.round(ms / MIN));
  const d = Math.floor(m / (24 * 60));
  const h = Math.floor((m % (24 * 60)) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m % 60}m`;
  return `${m}m`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "Dec 8" — the date part translates on its own (see i18n/translate.ts). */
export const fmtDay = (iso: string) => {
  const d = new Date(iso);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
};
export const fmtClock = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

/** Status pill: "Live · ends in 2d 4h", "In the lobby", "Finished Dec 8". */
export function StatusChip({ challenge, now }: { challenge: Challenge; now: number | null }) {
  if (challenge.status === 'finished') return <Chip label={`Finished ${fmtDay(challenge.endsAt)}`} tone="soft" icon="flag" />;
  if (challenge.status === 'lobby') return <Chip label="In the lobby" tone="vibe" icon="people" />;
  const left = now === null ? null : new Date(challenge.endsAt).getTime() - now;
  return <Chip label={left === null ? 'Live' : left > 0 ? `Live · ends in ${fmtSpan(left)}` : 'Live · wrapping up'} tone="live" dot />;
}

export function MetricChip({ metric }: { metric: Metric }) {
  const label = { distance: 'Distance', time: 'Time on feet', runs: 'Number of runs', pace: 'Average pace' }[metric];
  const icon: IconName = { distance: 'map-outline', time: 'stopwatch-outline', runs: 'repeat', pace: 'speedometer-outline' }[metric] as IconName;
  return <Chip label={label} tone="coral" icon={icon} />;
}

export function LiveDot() {
  return <PulseDot color={E.limeInk} size={7} />;
}

/* ---------- Leaderboard ---------- */

/** One runner on a leaderboard: rank, avatar, name, optional team swatch, bar and score. */
export function RunnerRow({
  standing,
  metric,
  best,
  team,
  live,
  compact,
}: {
  standing: RunnerStanding;
  metric: Metric;
  /** Best score on this board, for the bar length. */
  best: number;
  team?: Team;
  live?: boolean;
  compact?: boolean;
}) {
  const me = standing.runner.id === ME_ID;
  const color = team?.color ?? E.violet;
  const medal = standing.rank <= 3 && standing.stats.runs > 0 ? ['#F5B800', '#A7B0BE', '#C77B3B'][standing.rank - 1] : null;
  return (
    <View style={[styles.row, me && styles.rowMe, compact && { paddingVertical: 8 }]}>
      <View style={[styles.rank, medal ? { backgroundColor: medal } : null]}>
        <Txt variant="caption" color={medal ? '#fff' : E.inkMuted} style={{ fontFamily: Font.bodyHeavy }}>
          {standing.rank}
        </Txt>
      </View>
      <Avatar name={standing.runner.name} size={compact ? 30 : 36} ring={team?.color} />
      <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
        <View style={styles.inline}>
          <Txt variant="bodySm" raw style={{ fontFamily: Font.bodyBold, flexShrink: 1 }} numberOfLines={1}>
            {standing.runner.name}
          </Txt>
          {me && <Chip label="You" tone="ink" style={{ paddingVertical: 2, paddingHorizontal: 7 }} />}
          {live && (
            <View style={styles.inline}>
              <LiveDot />
              <Txt variant="label" color={E.limeInk}>
                Running
              </Txt>
            </View>
          )}
        </View>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${barShare(metric, standing.score, best) * 100}%`, backgroundColor: color }]} />
        </View>
      </View>
      <View style={{ alignItems: 'flex-end', minWidth: 76 }}>
        <Txt variant="bodySm" style={{ fontFamily: Font.bodyHeavy }}>
          {standing.stats.runs ? fmtScore(metric, standing.score) : '–'}
        </Txt>
        <Txt variant="caption" color={E.inkFaint}>
          {`${standing.stats.runs} run${standing.stats.runs === 1 ? '' : 's'}`}
        </Txt>
      </View>
    </View>
  );
}

export function EmptyState({ icon, title, body, action }: { icon: IconName; title: string; body?: string; action?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={24} color={E.coralFill} />
      </View>
      <Txt variant="md" style={{ textAlign: 'center' }}>
        {title}
      </Txt>
      {body && (
        <Txt variant="bodySm" color={E.inkMuted} style={{ textAlign: 'center', maxWidth: 380 }}>
          {body}
        </Txt>
      )}
      {action}
    </View>
  );
}

export function ChallengeNotFound() {
  return (
    <ChallengePage>
      <EmptyState
        icon="search"
        title="Challenge not found"
        body="It may have been deleted, or the link is from another device. Mock challenges only live while the app is open."
        action={
          <Pressable onPress={() => router.replace('/challenges')} style={styles.linkBtn}>
            <Txt variant="caption" color={E.coralInk} style={{ fontFamily: Font.bodyBold }}>
              Back to Challenges
            </Txt>
          </Pressable>
        }
      />
    </ChallengePage>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: E.canvas },
  page: { paddingTop: 20, gap: 20 },
  pageMobile: { paddingTop: 12, gap: 14 },
  dock: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
    backgroundColor: E.card,
    borderTopWidth: 1,
    borderTopColor: E.line,
    boxShadow: '0px -6px 20px rgba(13, 14, 21, 0.06)',
  },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 6 },

  actions: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: 12, paddingBottom: 10 },
  actionsInner: {
    width: '100%',
    maxWidth: 1100,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 26,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
    boxShadow: Glow.float,
  },

  back: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
  },
  header: { gap: 10 },
  headerTop: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  headerRightMobile: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sectionTitle: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  panel: {
    backgroundColor: E.card,
    borderRadius: Radius.card,
    borderWidth: 1,
    borderColor: E.line,
    boxShadow: Glow.card,
    padding: 18,
    gap: 14,
  },

  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: E.line,
    backgroundColor: E.card,
  },
  optionIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: E.inkTint, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },

  segmented: { flexDirection: 'row', alignSelf: 'flex-start', padding: 3, gap: 2, borderRadius: Radius.full, backgroundColor: E.lavender },
  segment: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 7, borderRadius: Radius.full },
  segmentOn: { backgroundColor: E.card, boxShadow: '0px 1px 4px rgba(13, 14, 21, 0.12)' },

  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 10, borderRadius: 16 },
  rowMe: { backgroundColor: E.selected },
  rank: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: E.inkTint },
  track: { height: 5, borderRadius: 3, backgroundColor: E.inkTint, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },

  empty: { alignItems: 'center', gap: 8, paddingVertical: 48, paddingHorizontal: 20 },
  emptyIcon: { width: 52, height: 52, borderRadius: 26, backgroundColor: E.coralSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  linkBtn: { marginTop: 8, paddingHorizontal: 14, paddingVertical: 9, borderRadius: Radius.full, backgroundColor: E.coralSoft },
});
