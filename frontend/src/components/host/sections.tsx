import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { type ReactNode, useState } from 'react';
import { Platform, StyleSheet, type TextInputProps, View } from 'react-native';

import { type City, cityInfo, EVENTS, VIBES } from '@/components/discover/data';
import { hoodCenter } from '@/components/discover/geo';
import { Dropdown } from '@/components/dropdown';
import { formatClock } from '@/components/event/details';
import {
  addDays,
  capacityHint,
  type Cost,
  COVERS,
  coverUrl,
  dateKey,
  daysUntil,
  type Draft,
  DURATION_STEP,
  DURATIONS,
  endLabel,
  formatDay,
  formatDuration,
  LONG_DURATION,
  MAX_DURATION,
  type Errors,
  MAX_CAPACITY,
  MAX_DAYS_AHEAD,
  MIN_CAPACITY,
  type Mode,
  type Moment,
  parseKey,
  RUNDOWN_MAX,
  RUNDOWN_PROMPTS,
  TITLE_MAX,
} from '@/components/host/draft';
import { Card, Chip, type IconName, Txt } from '@/components/landing/ui';
import { StreetMap } from '@/components/street-map';
import { E, Font, Glow, Radius } from '@/constants/electric';
import { t } from '@/i18n/language';
import { Pressable, TextInput } from '@/i18n/ui';

type SectionProps = {
  draft: Draft;
  set: (patch: Partial<Draft>) => void;
  errors: Errors;
  compact?: boolean;
};

/* ---------- primitives ---------- */

export function Section({
  n,
  title,
  right,
  compact,
  children,
}: {
  n: number;
  title: string;
  right?: ReactNode;
  compact?: boolean;
  children: ReactNode;
}) {
  const head = (
    <View style={styles.sectionHead}>
      <View style={styles.inline}>
        {!compact && (
          <View style={styles.num}>
            <Txt variant="caption" color="#fff" style={{ fontFamily: Font.bodyHeavy }}>
              {n}
            </Txt>
          </View>
        )}
        <Txt variant={compact ? 'md' : 'lg'}>{title}</Txt>
      </View>
      {right}
    </View>
  );
  if (compact) {
    return (
      <View style={{ gap: 18 }}>
        {head}
        {children}
      </View>
    );
  }
  return (
    <Card style={styles.section}>
      {head}
      {children}
    </Card>
  );
}

function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <View style={{ gap: 8 }}>
      <View style={styles.between}>
        <Txt variant="label" color={E.inkMuted}>
          {label}
        </Txt>
        {hint && (
          <Txt variant="label" color={E.inkFaint}>
            {hint}
          </Txt>
        )}
      </View>
      {children}
      {error && (
        <View style={styles.inline}>
          <Ionicons name="alert-circle" size={13} color={E.coralInk} />
          <Txt variant="caption" color={E.coralInk}>
            {error}
          </Txt>
        </View>
      )}
    </View>
  );
}

function Input({ error, multiline, style, ...props }: TextInputProps & { error?: boolean }) {
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      {...props}
      multiline={multiline}
      placeholderTextColor={E.inkFaint}
      onFocus={(e) => {
        setFocused(true);
        props.onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        props.onBlur?.(e);
      }}
      style={[
        styles.input,
        multiline && styles.textarea,
        focused && styles.inputFocus,
        error && !focused && styles.inputError,
        style,
      ]}
    />
  );
}

function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string; sub?: string; icon?: IconName }[];
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.segmented}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            style={[styles.segment, on && styles.segmentOn]}>
            <View style={styles.inline}>
              {o.icon && <Ionicons name={o.icon} size={14} color={on ? E.ink : E.inkMuted} />}
              <Txt variant="bodySm" color={on ? E.ink : E.inkMuted} style={{ fontFamily: Font.bodyBold }}>
                {o.label}
              </Txt>
            </View>
            {o.sub && (
              <Txt variant="caption" color={on ? E.limeInk : E.inkFaint}>
                {o.sub}
              </Txt>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

function Stepper({
  value,
  label,
  onMinus,
  onPlus,
  minusDisabled,
  plusDisabled,
}: {
  value: string;
  label?: string;
  onMinus: () => void;
  onPlus: () => void;
  minusDisabled?: boolean;
  plusDisabled?: boolean;
}) {
  return (
    <View style={styles.stepper}>
      <Pressable onPress={onMinus} disabled={minusDisabled} style={styles.stepBtn} accessibilityLabel="Decrease">
        <Ionicons name="remove" size={18} color={minusDisabled ? E.inkFaint : E.ink} />
      </Pressable>
      <View style={{ alignItems: 'center', flex: 1 }}>
        <Txt variant="md">{value}</Txt>
        {label && (
          <Txt variant="caption" color={E.inkMuted}>
            {label}
          </Txt>
        )}
      </View>
      <Pressable
        onPress={onPlus}
        disabled={plusDisabled}
        style={[styles.stepBtn, !plusDisabled && styles.stepPlus]}
        accessibilityLabel="Increase">
        <Ionicons name="add" size={18} color={plusDisabled ? E.inkFaint : E.onLime} />
      </Pressable>
    </View>
  );
}

function ToggleRow({
  icon,
  title,
  text,
  value,
  onChange,
}: {
  icon: IconName;
  title: string;
  text: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <Pressable
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      style={[styles.toggleRow, value && styles.toggleRowOn]}>
      <View style={[styles.toggleIcon, value && { backgroundColor: E.lime }]}>
        <Ionicons name={icon} size={16} color={value ? E.onLime : E.ink} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }}>
          {title}
        </Txt>
        <Txt variant="caption" color={E.inkMuted}>
          {text}
        </Txt>
      </View>
      <View style={[styles.track, value && styles.trackOn]}>
        <View style={[styles.thumb, value && styles.thumbOn]} />
      </View>
    </Pressable>
  );
}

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

/* ---------- date picker ---------- */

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
        <Pressable
          onPress={() => shift(-1)}
          disabled={!canPrev}
          style={styles.calNav}
          accessibilityLabel="Previous month">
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

/* ---------- 1. The Basics ---------- */

export function Basics({ draft, set, errors, compact }: SectionProps) {
  const presets = COVERS[draft.vibe ?? 'music'];
  const canUpload = Platform.OS === 'web';
  return (
    <Section n={1} title="The Basics" compact={compact} right={<Chip label="Required" tone="soft" />}>
      <Field label="What are we doing?" hint={`${draft.title.length}/${TITLE_MAX}`} error={errors.title}>
        <Input
          value={draft.title}
          onChangeText={(t) => set({ title: t.slice(0, TITLE_MAX) })}
          placeholder="Rooftop Sunset Synth Jam & Natural Wine"
          error={!!errors.title}
        />
      </Field>

      <Field label="Pick a vibe" error={errors.vibe}>
        <View style={styles.vibes}>
          {VIBES.map((v) => {
            const on = draft.vibe === v.key;
            return (
              <Pressable
                key={v.key}
                onPress={() => set({ vibe: v.key })}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                style={[styles.vibe, on && styles.vibeOn]}>
                <Ionicons name={v.icon} size={14} color={on ? '#fff' : E.inkMuted} />
                <Txt variant="caption" color={on ? '#fff' : E.ink} style={{ fontFamily: Font.bodyBold }}>
                  {v.label}
                </Txt>
              </Pressable>
            );
          })}
        </View>
      </Field>

      <Field label="Cover visual" hint={canUpload ? 'Upload or pick one' : 'Pick one'}>
        <View style={[styles.coverRow, compact && { flexDirection: 'column' }]}>
          <Pressable
            onPress={() => (canUpload ? pickImageWeb((url) => set({ cover: url })) : undefined)}
            style={[styles.drop, compact && { height: 170 }]}
            accessibilityLabel="Upload cover photo">
            {draft.cover ? (
              <>
                <Image source={draft.cover} style={StyleSheet.absoluteFill} contentFit="cover" />
                <View style={styles.dropChange}>
                  <Ionicons name="camera" size={14} color="#fff" />
                  <Txt variant="label" color="#fff">
                    {canUpload ? 'Change photo' : 'Cover set'}
                  </Txt>
                </View>
              </>
            ) : (
              <>
                <View style={styles.dropIcon}>
                  <Ionicons name="camera" size={20} color={E.coralFill} />
                </View>
                <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }}>
                  {canUpload ? 'Add an energetic photo' : 'Pick a cover below'}
                </Txt>
                <Txt variant="caption" color={E.inkFaint}>
                  {canUpload ? 'Click to upload · JPG or PNG' : 'Photo upload coming soon'}
                </Txt>
              </>
            )}
          </Pressable>
          <View style={[styles.presets, compact && { flexDirection: 'row' }]}>
            {presets.map((seed) => {
              const url = coverUrl(seed);
              const on = draft.cover === url;
              return (
                <Pressable
                  key={seed}
                  onPress={() => set({ cover: on ? null : url })}
                  style={[styles.preset, on && styles.presetOn]}
                  accessibilityLabel="Use this cover">
                  <Image source={url} style={StyleSheet.absoluteFill} contentFit="cover" />
                  {on && (
                    <View style={styles.presetCheck}>
                      <Ionicons name="checkmark" size={12} color={E.onLime} />
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>
      </Field>

      <Field label="The rundown" hint={`${draft.rundown.length}/${RUNDOWN_MAX}`} error={errors.rundown}>
        <View style={styles.prompts}>
          {RUNDOWN_PROMPTS.map((p) => (
            <Pressable
              key={p.label}
              onPress={() =>
                set({
                  rundown: `${draft.rundown}${draft.rundown && !draft.rundown.endsWith(' ') ? ' ' : ''}${t(p.text)}`.slice(
                    0,
                    RUNDOWN_MAX,
                  ),
                })
              }
              style={styles.prompt}>
              <Ionicons name="add" size={12} color={E.violetInk} />
              <Txt variant="caption" color={E.violetInk} style={{ fontFamily: Font.bodyBold }}>
                {p.label}
              </Txt>
            </Pressable>
          ))}
        </View>
        <Input
          value={draft.rundown}
          onChangeText={(t) => set({ rundown: t.slice(0, RUNDOWN_MAX) })}
          placeholder="Hitting the courts for casual doubles, then cooling down with boba down the street…"
          multiline
          error={!!errors.rundown}
        />
      </Field>
    </Section>
  );
}

/* ---------- 2. When & Where ---------- */

export function WhenWhere({ draft, set, errors, compact, city }: SectionProps & { city: City }) {
  const hoods = cityInfo(city).hoods;
  const center = hoodCenter(city, draft.hood, EVENTS);
  const isLong = draft.durationMin >= LONG_DURATION;
  return (
    <Section n={2} title="When & Where" compact={compact} right={<Chip label="Spontaneous" tone="live" dot />}>
      <Field label="Temporal moment">
        <Segmented<Moment>
          value={draft.when}
          onChange={(when) => set({ when })}
          options={[
            { value: 'now', label: 'Right now', sub: 'Starts in 15 min', icon: 'flash' },
            { value: 'tonight', label: 'Tonight', sub: 'Today' },
            { value: 'weekend', label: 'Weekend', sub: 'Next Sat' },
            {
              value: 'date',
              label: 'Pick a date',
              sub: draft.date ? formatDay(draft.date) : 'Any day',
              icon: 'calendar-outline',
            },
          ]}
        />
      </Field>

      {draft.when === 'date' && (
        <Field label="Date" error={errors.date}>
          <DatePicker value={draft.date} onChange={(date) => set({ date })} />
        </Field>
      )}

      {draft.when !== 'now' && (
        <View style={[styles.row2, compact && { flexDirection: 'column' }]}>
          <View style={{ flex: 1 }}>
            <Field label="Start time" error={errors.start}>
              <Stepper
                value={formatClock(draft.startMin)}
                label="15 min steps"
                onMinus={() => set({ startMin: Math.max(6 * 60, draft.startMin - 15) })}
                onPlus={() => set({ startMin: Math.min(23 * 60 + 45, draft.startMin + 15) })}
                minusDisabled={draft.startMin <= 6 * 60}
                plusDisabled={draft.startMin >= 23 * 60 + 45}
              />
            </Field>
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Duration" hint={`Ends ${endLabel(draft.startMin, draft.durationMin)}`}>
              <View style={styles.durations}>
                {DURATIONS.map((m) => {
                  const on = draft.durationMin === m;
                  return (
                    <Pressable key={m} onPress={() => set({ durationMin: m })} style={[styles.dur, on && styles.durOn]}>
                      <Txt variant="caption" color={on ? '#fff' : E.ink} style={{ fontFamily: Font.bodyBold }}>
                        {formatDuration(m)}
                      </Txt>
                    </Pressable>
                  );
                })}
                <Pressable
                  onPress={() => set({ durationMin: Math.max(LONG_DURATION, draft.durationMin) })}
                  accessibilityLabel="4 hours or longer"
                  style={[styles.dur, isLong && styles.durOn]}>
                  <Txt variant="caption" color={isLong ? '#fff' : E.ink} style={{ fontFamily: Font.bodyBold }}>
                    4h+
                  </Txt>
                </Pressable>
              </View>
              {isLong && (
                <Stepper
                  value={formatDuration(draft.durationMin)}
                  label={`Ends ${endLabel(draft.startMin, draft.durationMin)}`}
                  onMinus={() => set({ durationMin: Math.max(LONG_DURATION, draft.durationMin - DURATION_STEP) })}
                  onPlus={() => set({ durationMin: Math.min(MAX_DURATION, draft.durationMin + DURATION_STEP) })}
                  minusDisabled={draft.durationMin <= LONG_DURATION}
                  plusDisabled={draft.durationMin >= MAX_DURATION}
                />
              )}
            </Field>
          </View>
        </View>
      )}

      <Field label="Meeting grounds">
        <Segmented<Mode>
          value={draft.mode}
          onChange={(mode) => set({ mode })}
          options={[
            { value: 'in-person', label: 'In-person', icon: 'location-outline' },
            { value: 'remote', label: 'Remote', icon: 'videocam-outline' },
            { value: 'flexible', label: 'Flexible', icon: 'shuffle-outline' },
          ]}
        />
      </Field>

      {draft.mode !== 'remote' && (
        <>
          <View style={[styles.row2, compact && { flexDirection: 'column' }]}>
            <View style={{ flex: 1 }}>
              <Field label={`Neighborhood in ${city}`} error={errors.hood}>
                <Dropdown
                  title={`${city} neighborhoods`}
                  options={hoods.map((h) => ({ value: h as string | null, label: h }))}
                  value={draft.hood}
                  onSelect={(hood) => set({ hood })}
                  width={260}>
                  {(open) => (
                    <View
                      style={[
                        styles.input,
                        styles.select,
                        (open || errors.hood) && styles.inputError,
                        open && styles.inputFocus,
                      ]}>
                      <Ionicons name="location" size={16} color={E.coralFill} />
                      <Txt
                        variant="bodySm"
                        color={draft.hood ? E.ink : E.inkFaint}
                        style={{ flex: 1, fontFamily: Font.bodySemi }}>
                        {draft.hood ?? 'Choose a neighborhood'}
                      </Txt>
                      <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={14} color={E.inkMuted} />
                    </View>
                  )}
                </Dropdown>
              </Field>
            </View>
            <View style={{ flex: 1 }}>
              <Field label="Exact address" hint="Private">
                <Input
                  value={draft.address}
                  onChangeText={(address) => set({ address })}
                  placeholder="Oranienstraße 42, Hinterhof"
                />
              </Field>
            </View>
          </View>

          {draft.hood && (
            <StreetMap
              key={`${city}-${draft.hood}`}
              center={center}
              initialZoom={14}
              height={compact ? 180 : 220}
              markers={[{ kind: 'area', at: center, radiusMeters: 350 }]}
              overlay={
                <View pointerEvents="none" style={styles.mapNote}>
                  <Ionicons name="eye-off-outline" size={13} color={E.ink} />
                  <Txt variant="caption" style={{ fontFamily: Font.bodyBold }}>
                    Guests see this area until you approve them
                  </Txt>
                </View>
              }
            />
          )}

          <ToggleRow
            icon="key-outline"
            title="Door-code privacy shield"
            text="Address and entry details are only revealed to approved guests."
            value={draft.doorCode}
            onChange={(doorCode) => set({ doorCode })}
          />
        </>
      )}
    </Section>
  );
}

/* ---------- 3. Guestlist & Curation ---------- */

export function Guestlist({ draft, set, errors, compact }: SectionProps) {
  return (
    <Section n={3} title="Guestlist & Curation" compact={compact}>
      <View style={[styles.row2, compact && { flexDirection: 'column' }]}>
        <View style={{ flex: 1 }}>
          <Field label="Available spots" hint="Excluding you">
            <Stepper
              value={`${draft.capacity} people max`}
              label={capacityHint(draft.capacity)}
              onMinus={() => set({ capacity: Math.max(MIN_CAPACITY, draft.capacity - 1) })}
              onPlus={() => set({ capacity: Math.min(MAX_CAPACITY, draft.capacity + 1) })}
              minusDisabled={draft.capacity <= MIN_CAPACITY}
              plusDisabled={draft.capacity >= MAX_CAPACITY}
            />
          </Field>
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Cost & split" error={errors.price}>
            <View style={styles.costs}>
              {(
                [
                  { value: 'free', label: 'Free', icon: 'happy-outline' },
                  { value: 'split', label: 'Split evenly', icon: 'pie-chart-outline' },
                  { value: 'fixed', label: 'Fixed (€)', icon: 'pricetag-outline' },
                ] as { value: Cost; label: string; icon: IconName }[]
              ).map((c) => {
                const on = draft.cost === c.value;
                return (
                  <Pressable
                    key={c.value}
                    onPress={() => set({ cost: c.value })}
                    style={[styles.cost, on && styles.costOn]}>
                    <Ionicons name={c.icon} size={18} color={on ? '#fff' : E.inkMuted} />
                    <Txt variant="caption" color={on ? '#fff' : E.ink} style={{ fontFamily: Font.bodyBold, textAlign: 'center' }}>
                      {c.label}
                    </Txt>
                  </Pressable>
                );
              })}
            </View>
            {draft.cost !== 'free' && (
              <Input
                value={draft.price}
                onChangeText={(t) => set({ price: t.replace(/[^\d.]/g, '').slice(0, 6) })}
                placeholder={draft.cost === 'split' ? 'Estimated € per person' : '€ per person'}
                keyboardType="decimal-pad"
                error={!!errors.price}
              />
            )}
          </Field>
        </View>
      </View>

      <Field label="Guest admission">
        <ToggleRow
          icon="flash-outline"
          title="Auto-accept, first come"
          text={
            draft.instant
              ? 'Guests are confirmed instantly. Great for last-minute plans.'
              : 'You review each request before they’re in.'
          }
          value={draft.instant}
          onChange={(instant) => set({ instant })}
        />
      </Field>

      <Field label="Guest question / vibe check" hint="Optional">
        <Input
          value={draft.question}
          onChangeText={(question) => set({ question: question.slice(0, 120) })}
          placeholder="What’s the last song you had on repeat?"
        />
      </Field>
    </Section>
  );
}

const styles = StyleSheet.create({
  section: { padding: 24, gap: 20 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  num: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: E.coralFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  row2: { flexDirection: 'row', gap: 16 },

  input: {
    fontFamily: Font.bodySemi,
    fontSize: 15,
    color: E.ink,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: E.line,
    backgroundColor: E.field,
    outlineStyle: 'none',
  } as object,
  textarea: { minHeight: 110, textAlignVertical: 'top', lineHeight: 22 },
  inputFocus: { borderColor: E.coral, backgroundColor: E.card, boxShadow: '0 0 0 3px rgba(255, 77, 46, 0.15)' },
  inputError: { borderColor: 'rgba(219, 52, 23, 0.5)' },
  select: { flexDirection: 'row', alignItems: 'center', gap: 10 },

  vibes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  vibe: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radius.full,
    backgroundColor: E.inkTint,
  },
  vibeOn: { backgroundColor: E.coralFill, boxShadow: Glow.coral },

  coverRow: { flexDirection: 'row', gap: 10 },
  drop: {
    flex: 1,
    height: 180,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(219, 52, 23, 0.35)',
    backgroundColor: E.coralSoft,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    overflow: 'hidden',
  },
  dropIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: E.card,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: Glow.card,
    marginBottom: 4,
  },
  dropChange: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(13,14,21,0.7)',
  },
  presets: { gap: 8 },
  preset: { width: 74, height: 54, borderRadius: 12, overflow: 'hidden', borderWidth: 2, borderColor: 'transparent' },
  presetOn: { borderColor: E.coralFill },
  presetCheck: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: E.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },

  prompts: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  prompt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    backgroundColor: E.violetSoft,
  },

  segmented: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  segment: {
    flexGrow: 1,
    flexBasis: 120,
    alignItems: 'center',
    gap: 2,
    paddingVertical: 11,
    paddingHorizontal: 6,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: E.line,
    backgroundColor: E.field,
  },
  segmentOn: { borderColor: E.limeInk, backgroundColor: E.limeSoft },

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
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 6,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: E.line,
    backgroundColor: E.field,
  },
  stepBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: E.inkTint,
  },
  stepPlus: { backgroundColor: E.lime },

  durations: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  dur: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: Radius.full,
    backgroundColor: E.inkTint,
    minWidth: 48,
    alignItems: 'center',
  },
  durOn: { backgroundColor: E.inkFill },

  mapNote: {
    position: 'absolute',
    left: 12,
    bottom: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: E.glass,
    boxShadow: Glow.card,
  },

  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: E.line,
  },
  toggleRowOn: { borderColor: 'rgba(81, 102, 0, 0.35)', backgroundColor: 'rgba(210, 255, 58, 0.12)' },
  toggleIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: E.inkTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  track: { width: 40, height: 22, borderRadius: 11, backgroundColor: E.lineStrong, padding: 2 },
  trackOn: { backgroundColor: E.coralFill },
  thumb: { width: 18, height: 18, borderRadius: 9, backgroundColor: '#fff' },
  thumbOn: { transform: [{ translateX: 18 }] },

  costs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cost: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 'auto',
    minWidth: 76,
    paddingHorizontal: 10,
    alignItems: 'center',
    gap: 4,
    paddingVertical: 12,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: E.line,
    backgroundColor: E.field,
  },
  costOn: { backgroundColor: E.coralFill, borderColor: E.coralFill, boxShadow: Glow.coral },
});
