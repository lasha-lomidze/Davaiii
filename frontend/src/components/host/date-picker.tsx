import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { addDays, dateKey, daysUntil, formatDay, MAX_DAYS_AHEAD, parseKey } from '@/components/host/draft';
import { Txt } from '@/components/landing/ui';
import { E, Font, Glow, Radius } from '@/constants/electric';
import { Pressable } from '@/i18n/ui';

/** Web: open the file picker and return a local preview URL. */
export function pickImageWeb(onPick: (url: string) => void) {
  if (typeof document === 'undefined') return;
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.onchange = () => {
    const file = input.files?.[0];
    if (file) onPick(URL.createObjectURL(file));
  };
  input.click();
}

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function relativeDay(days: number) {
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  if (days < 7) return `in ${days} days`;
  const weeks = Math.round(days / 7);
  return `in about ${weeks} week${weeks === 1 ? '' : 's'}`;
}

/** Month calendar: past days and days beyond MAX_DAYS_AHEAD are disabled. Weeks start Monday. */
export function DatePicker({ value, onChange }: { value: string | null; onChange: (key: string) => void }) {
  const today = new Date();
  const todayKey = dateKey(today);
  const last = addDays(today, MAX_DAYS_AHEAD);
  const initial = value ? parseKey(value) : today;
  const [month, setMonth] = useState({ y: initial.getFullYear(), m: initial.getMonth() });

  const pick = (d: Date) => {
    onChange(dateKey(d));
    setMonth({ y: d.getFullYear(), m: d.getMonth() });
  };

  const first = new Date(month.y, month.m, 1);
  const lead = (first.getDay() + 6) % 7; // blanks before the 1st (Monday-first)
  const count = new Date(month.y, month.m + 1, 0).getDate();
  const cells: (Date | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: count }, (_, i) => new Date(month.y, month.m, i + 1)),
  ];
  while (cells.length % 7) cells.push(null);

  const canPrev = month.y > today.getFullYear() || (month.y === today.getFullYear() && month.m > today.getMonth());
  const canNext = month.y < last.getFullYear() || (month.y === last.getFullYear() && month.m < last.getMonth());
  const shift = (n: number) => {
    const d = new Date(month.y, month.m + n, 1);
    setMonth({ y: d.getFullYear(), m: d.getMonth() });
  };

  const dow = today.getDay();
  const quick = [
    { label: 'Tomorrow', d: addDays(today, 1) },
    { label: 'Next Friday', d: addDays(today, (5 - dow + 7) % 7 || 7) },
    { label: 'In a week', d: addDays(today, 7) },
    { label: 'In 2 weeks', d: addDays(today, 14) },
  ];

  return (
    <View style={styles.calendar}>
      <View style={styles.quick}>
        {quick.map((q) => {
          const on = value === dateKey(q.d);
          return (
            <Pressable key={q.label} onPress={() => pick(q.d)} style={[styles.quickChip, on && styles.quickChipOn]}>
              <Txt variant="caption" color={on ? '#fff' : E.ink} style={{ fontFamily: Font.bodyBold }}>
                {q.label}
              </Txt>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.calHead}>
        <Pressable onPress={() => shift(-1)} disabled={!canPrev} style={styles.calNav} accessibilityLabel="Previous month">
          <Ionicons name="chevron-back" size={16} color={canPrev ? E.ink : E.inkFaint} />
        </Pressable>
        <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }}>
          {MONTHS[month.m]} {month.y}
        </Txt>
        <Pressable onPress={() => shift(1)} disabled={!canNext} style={styles.calNav} accessibilityLabel="Next month">
          <Ionicons name="chevron-forward" size={16} color={canNext ? E.ink : E.inkFaint} />
        </Pressable>
      </View>

      <View style={styles.calGrid}>
        {WEEKDAYS.map((w) => (
          <View key={w} style={styles.calCell}>
            <Txt variant="label" color={w === 'Sa' || w === 'Su' ? E.coralInk : E.inkFaint}>
              {w}
            </Txt>
          </View>
        ))}
        {cells.map((d, i) => {
          if (!d) return <View key={`b${i}`} style={styles.calCell} />;
          const key = dateKey(d);
          const days = daysUntil(key, today);
          const disabled = days < 0 || days > MAX_DAYS_AHEAD;
          const selected = key === value;
          const isToday = key === todayKey;
          return (
            <View key={key} style={styles.calCell}>
              <Pressable
                onPress={() => pick(d)}
                disabled={disabled}
                accessibilityLabel={formatDay(key)}
                accessibilityState={{ selected, disabled }}
                style={(state) => [
                  styles.calDay,
                  isToday && styles.calToday,
                  (state as { hovered?: boolean }).hovered && !disabled && !selected && styles.calHover,
                  selected && styles.calSelected,
                ]}>
                <Txt
                  variant="bodySm"
                  color={selected ? '#fff' : disabled ? E.inkFaint : E.ink}
                  style={{
                    fontFamily: selected || isToday ? Font.bodyHeavy : Font.bodySemi,
                    opacity: disabled ? 0.45 : 1,
                  }}>
                  {d.getDate()}
                </Txt>
              </Pressable>
            </View>
          );
        })}
      </View>

      {value && (
        <View style={styles.calSummary}>
          <Ionicons name="calendar" size={14} color={E.coralInk} />
          <Txt variant="caption" style={{ fontFamily: Font.bodyBold }}>
            {formatDay(value)}
          </Txt>
          <Txt variant="caption" color={E.inkMuted}>
            · {relativeDay(daysUntil(value, today))}
          </Txt>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  calendar: {
    gap: 12,
    padding: 14,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: E.line,
    backgroundColor: E.field,
  },
  quick: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  quickChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
  },
  quickChipOn: { backgroundColor: E.inkFill, borderColor: E.inkFill },
  calHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  calNav: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap', maxWidth: 420, alignSelf: 'center', width: '100%' },
  calCell: { width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 3 },
  calDay: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  calToday: { borderWidth: 1.5, borderColor: E.coral },
  calHover: { backgroundColor: E.inkTint },
  calSelected: { backgroundColor: E.coralFill, borderColor: E.coralFill, boxShadow: Glow.coral },
  calSummary: { flexDirection: 'row', alignItems: 'center', gap: 6, justifyContent: 'center' },
});
