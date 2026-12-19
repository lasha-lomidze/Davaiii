import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { type ComponentRef, type ReactNode, useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, useWindowDimensions, type TextInputProps, View } from 'react-native';

import { type City, cityInfo, EVENTS, VIBES } from '@/components/discover/data';
import { hoodCenter } from '@/components/discover/geo';
import { Dropdown } from '@/components/dropdown';
import { formatClock } from '@/components/event/details';
import {
  capacityHint,
  type Cost,
  COVERS,
  coverUrl,
  type Draft,
  DURATION_STEP,
  DURATIONS,
  type Errors,
  formatDuration,
  LONG_DURATION,
  MAX_CAPACITY,
  MAX_DURATION,
  MIN_CAPACITY,
  type Mode,
  type Moment,
  RUNDOWN_MAX,
  RUNDOWN_PROMPTS,
  schedule,
  TITLE_MAX,
} from '@/components/host/draft';
import { DatePicker, pickImageWeb } from '@/components/host/sections';
import type { IconName } from '@/components/landing/ui';
import { StreetMap } from '@/components/street-map';
import { E, Font, Radius } from '@/constants/electric';
import { useTabBarSpace } from '@/hooks/use-tab-bar-space';
import { t } from '@/i18n/language';
import { Pressable, Text, TextInput } from '@/i18n/ui';

const LAVENDER = E.lavender;
const FIELD = E.field;
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const canUpload = Platform.OS === 'web';

/** Phone layout of "Create Invite": one scrolling form with a sticky Preview / Launch bar. */
export function MobileHost({
  draft,
  set,
  errors,
  errorCount,
  city,
  now,
  restore,
  note,
  onSaveDraft,
  onPreview,
  onPublish,
  gutter,
}: {
  draft: Draft;
  set: (patch: Partial<Draft>) => void;
  errors: Errors;
  errorCount: number;
  city: City;
  now: Date;
  restore: ReactNode;
  note: string | null;
  onSaveDraft: () => void;
  onPreview: () => void;
  onPublish: () => void;
  gutter: number;
}) {
  const narrow = useWindowDimensions().width < 360;
  const [bannerOpen, setBannerOpen] = useState(true);
  const tabBarSpace = useTabBarSpace();
  // In the app the bar floats just above the tab bar; on the web it is docked to the bottom.
  const barBottom = Platform.OS === 'web' ? 0 : tabBarSpace + 10;
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  // When Launch finds problems, jump to the top so the error banner and first fields are in view.
  const hasErrors = errorCount > 0;
  useEffect(() => {
    if (hasErrors) scroll.current?.scrollTo({ y: 0, animated: true });
  }, [hasErrors]);

  return (
    <View style={styles.root}>
      <ScrollView
        ref={scroll}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        // iOS: scrolls the field you're typing in above the keyboard.
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: gutter, paddingBottom: 120 + barBottom, gap: 26 }}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            hitSlop={10}
            accessibilityLabel="Back">
            <Ionicons name="arrow-back" size={22} color={E.ink} />
          </Pressable>
          <View style={styles.headerIcon}>
            <Ionicons name="people" size={16} color={E.onLime} />
          </View>
          <Text style={styles.headerTitle}>Create Invite</Text>
        </View>

        {bannerOpen && (
          <View style={styles.banner}>
            <View style={styles.bannerIcon}>
              <Ionicons name="flash" size={16} color={E.onLime} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.bannerTitle}>Davai goes live instantly</Text>
              <Text style={styles.bannerText}>
                Spots are sent to your {draft.mode === 'remote' ? 'city' : 'neighborhood'} radar.
              </Text>
            </View>
            <Pressable onPress={() => setBannerOpen(false)} hitSlop={10} accessibilityLabel="Dismiss">
              <Ionicons name="close" size={18} color="#fff" />
            </Pressable>
          </View>
        )}

        {restore}
        {errorCount > 0 && (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={16} color={E.coralInk} />
            <Text style={styles.errorBannerText}>
              {errorCount === 1 ? 'One thing needs' : `${errorCount} things need`} your attention before launching.
            </Text>
          </View>
        )}

        <Media draft={draft} set={set} />

        {/* Title */}
        <Block title="What are we doing?" right={`${draft.title.length}/${TITLE_MAX}`} error={errors.title}>
          <Field
            value={draft.title}
            onChangeText={(t) => set({ title: t.slice(0, TITLE_MAX) })}
            placeholder="Sunset Tennis Rally & Boba Run"
            error={!!errors.title}
          />
        </Block>

        {/* Vibe */}
        <Block title="Pick a Vibe" right="Required" error={errors.vibe}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {VIBES.map((v) => {
              const on = draft.vibe === v.key;
              return (
                <Pressable
                  key={v.key}
                  onPress={() => set({ vibe: v.key })}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  style={[styles.vibe, on && styles.vibeOn]}>
                  <Ionicons name={v.icon} size={15} color={on ? '#fff' : E.coralFill} />
                  <Text style={[styles.vibeText, on && { color: '#fff' }]}>{v.label}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </Block>

        {/* Rundown */}
        <Block title="The Rundown" right="Tap to append" error={errors.rundown}>
          <View style={styles.wrapRow}>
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
                <Text style={styles.promptText}>{p.label}</Text>
              </Pressable>
            ))}
          </View>
          <Field
            value={draft.rundown}
            onChangeText={(t) => set({ rundown: t.slice(0, RUNDOWN_MAX) })}
            placeholder="Hitting the courts for casual doubles rallies, then cooling down with taro boba down the street. Bring your racket or borrow my spare!"
            multiline
            error={!!errors.rundown}
          />
          <Text style={styles.counter}>
            {draft.rundown.length}/{RUNDOWN_MAX}
          </Text>
        </Block>

        <Where draft={draft} set={set} errors={errors} city={city} />

        {/* Spots */}
        <Block title="Available Spots" right="Excluding you">
          <View style={styles.spots}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.spotsValue}>{draft.capacity} people max</Text>
              <Text style={styles.spotsHint}>{capacityHint(draft.capacity)}</Text>
            </View>
            <RoundBtn
              icon="remove"
              label="Fewer spots"
              onPress={() => set({ capacity: Math.max(MIN_CAPACITY, draft.capacity - 1) })}
              disabled={draft.capacity <= MIN_CAPACITY}
            />
            <RoundBtn
              icon="add"
              label="More spots"
              lime
              onPress={() => set({ capacity: Math.min(MAX_CAPACITY, draft.capacity + 1) })}
              disabled={draft.capacity >= MAX_CAPACITY}
            />
          </View>
        </Block>

        <Schedule draft={draft} set={set} errors={errors} now={now} />

        {/* Cost */}
        <Block title="Cost & Split" error={errors.price}>
          <View style={styles.costs}>
            {(
              [
                { value: 'free', label: 'Free / I’m Hosting', icon: 'happy' },
                { value: 'split', label: 'Split Evenly', icon: 'pie-chart' },
                { value: 'fixed', label: 'Fixed (€)', icon: 'pricetag' },
              ] as { value: Cost; label: string; icon: IconName }[]
            ).map((c) => {
              const on = draft.cost === c.value;
              return (
                <Pressable
                  key={c.value}
                  onPress={() => set({ cost: c.value })}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  style={[styles.cost, on && styles.costOn]}>
                  <Ionicons name={c.icon} size={20} color={on ? '#fff' : E.coralFill} />
                  <Text style={[styles.costText, narrow && { fontSize: 10.5 }, on && { color: '#fff' }]}>{c.label}</Text>
                </Pressable>
              );
            })}
          </View>
          {draft.cost !== 'free' && (
            <Field
              value={draft.price}
              onChangeText={(t) => set({ price: t.replace(/[^\d.]/g, '').slice(0, 6) })}
              placeholder={draft.cost === 'split' ? 'Estimated € per person' : '€ per person'}
              keyboardType="decimal-pad"
              error={!!errors.price}
            />
          )}
        </Block>

        {/* Admission */}
        <Block title="Guest Admission">
          <View style={styles.admission}>
            <Pressable
              onPress={() => set({ instant: !draft.instant })}
              accessibilityRole="switch"
              accessibilityState={{ checked: draft.instant }}
              style={styles.admissionRow}>
              <View style={styles.admissionIcon}>
                <Ionicons name="flash" size={16} color={E.onLime} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.admissionTitle}>Auto-Accept First-Come</Text>
                <Text style={styles.admissionText}>Instant confirmation for eager joiners</Text>
              </View>
              <View style={[styles.track, draft.instant && styles.trackOn]}>
                <View style={[styles.thumb, draft.instant && styles.thumbOn]} />
              </View>
            </Pressable>
            <View style={styles.admissionNote}>
              <Ionicons name="information-circle-outline" size={15} color={E.violetInk} />
              <Text style={styles.admissionNoteText}>
                {draft.instant
                  ? 'Turn this OFF if you’d prefer to vet applicant bios and connection compatibility before admitting.'
                  : 'You’ll review each request before they’re in. Ask a question to help you decide.'}
              </Text>
            </View>
            {!draft.instant && (
              <Field
                value={draft.question}
                onChangeText={(question) => set({ question: question.slice(0, 120) })}
                placeholder="Vibe check: what’s the last song you had on repeat?"
              />
            )}
          </View>
        </Block>

        <Pressable onPress={onSaveDraft} style={styles.save}>
          <Ionicons name={note ? 'checkmark-circle' : 'bookmark-outline'} size={15} color={E.inkMuted} />
          <Text style={styles.saveText}>{note ?? 'Save as draft'}</Text>
        </Pressable>
      </ScrollView>

      {/* Sticky actions */}
      <View style={[styles.bar, Platform.OS === 'web' ? { bottom: 0, paddingHorizontal: gutter } : [styles.barFloating, { bottom: barBottom }]]}>
        <Pressable onPress={onPreview} style={styles.previewBtn} accessibilityRole="button">
          <Ionicons name="eye-outline" size={17} color={E.ink} />
          <Text style={styles.previewText}>Preview</Text>
        </Pressable>
        <Pressable
          onPress={onPublish}
          accessibilityRole="button"
          style={({ pressed }) => [styles.launchBtn, pressed && { transform: [{ scale: 0.98 }] }]}>
          <Text style={styles.launchText}>Launch Davai</Text>
        </Pressable>
      </View>
    </View>
  );
}

/* ---------- media ---------- */

function Media({ draft, set }: { draft: Draft; set: (patch: Partial<Draft>) => void }) {
  const presets = COVERS[draft.vibe ?? 'music'].map(coverUrl);
  // No native picker yet: on phones each tile cycles through the vibe's preset covers.
  const nextPreset = (current: string | null) => presets[(presets.indexOf(current ?? '') + 1) % presets.length];
  const pick = (current: string | null, apply: (url: string) => void) =>
    canUpload ? pickImageWeb(apply) : apply(nextPreset(current));
  const setExtra = (i: number, url: string | null) => {
    const gallery = [...draft.gallery];
    gallery[i] = url;
    set({ gallery });
  };

  return (
    <View style={{ gap: 12 }}>
      <View style={styles.blockHead}>
        <View style={styles.inline}>
          <Text style={styles.blockTitle}>Set the Vibe</Text>
          <Ionicons name="sparkles" size={14} color={E.coralFill} />
        </View>
        <Text style={styles.blockRight}>Photos / Clips</Text>
      </View>
      <View style={styles.media}>
        <Pressable
          onPress={() => pick(draft.cover, (cover) => set({ cover }))}
          style={styles.coverTile}
          accessibilityLabel={draft.cover ? 'Change cover photo' : 'Add cover photo'}>
          {draft.cover && <Image source={draft.cover} style={StyleSheet.absoluteFill} contentFit="cover" />}
          <View style={styles.coverTag}>
            <Ionicons name="star" size={9} color="#fff" />
            <Text style={styles.coverTagText}>Cover Card</Text>
          </View>
          {draft.cover ? (
            <View style={styles.changeChip}>
              <Ionicons name="camera" size={12} color="#fff" />
              <Text style={styles.changeText}>Change</Text>
            </View>
          ) : (
            <>
              <View style={styles.cameraIcon}>
                <Ionicons name="camera" size={22} color="#fff" />
              </View>
              <Text style={styles.coverTitle}>Add energetic photo</Text>
              <Text style={styles.coverSub}>{canUpload ? 'High-res poster or teaser video' : 'Tap to try a cover'}</Text>
            </>
          )}
        </Pressable>
        <View style={styles.extras}>
          {['Extra angle', 'Atmosphere'].map((label, i) => {
            const url = draft.gallery[i] ?? null;
            return (
              <Pressable
                key={label}
                onPress={() => pick(url, (u) => setExtra(i, u))}
                onLongPress={() => setExtra(i, null)}
                style={styles.extraTile}
                accessibilityLabel={url ? `Change ${label}` : `Add ${label}`}>
                {url ? (
                  <Image source={url} style={StyleSheet.absoluteFill} contentFit="cover" />
                ) : (
                  <>
                    <View style={styles.plus}>
                      <Ionicons name="add" size={16} color={E.ink} />
                    </View>
                    <Text style={styles.extraText}>{label}</Text>
                  </>
                )}
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

/* ---------- where ---------- */

function Where({
  draft,
  set,
  errors,
  city,
}: {
  draft: Draft;
  set: (patch: Partial<Draft>) => void;
  errors: Errors;
  city: City;
}) {
  const hoods = cityInfo(city).hoods;
  const center = hoodCenter(city, draft.hood, EVENTS);
  return (
    <Block title="Meeting Grounds" error={errors.hood}>
      <View style={styles.segmented}>
        {(
          [
            { value: 'in-person', label: 'In-Person' },
            { value: 'remote', label: 'Remote' },
            { value: 'flexible', label: 'Flexible' },
          ] as { value: Mode; label: string }[]
        ).map((o) => {
          const on = draft.mode === o.value;
          return (
            <Pressable
              key={o.value}
              onPress={() => set({ mode: o.value })}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              style={[styles.segment, on && styles.segmentOn]}>
              <Text style={[styles.segmentText, on && { color: E.ink }]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {draft.mode === 'remote' ? (
        <View style={styles.fieldRow}>
          <Ionicons name="videocam" size={16} color={E.coralFill} />
          <Text style={styles.fieldRowText}>Video link is shared with guests once they’re in</Text>
        </View>
      ) : (
        <>
          <Dropdown
            title={`${city} neighborhoods`}
            options={hoods.map((h) => ({ value: h as string | null, label: h }))}
            value={draft.hood}
            onSelect={(hood) => set({ hood })}
            width={260}>
            {(open) => (
              <View style={[styles.fieldRow, (open || errors.hood) && styles.fieldError]}>
                <Ionicons name="location" size={16} color={E.coralFill} />
                <Text style={[styles.fieldRowText, !draft.hood && { color: E.inkFaint }]} numberOfLines={1}>
                  {draft.hood ? `${draft.hood}, ${city}` : 'Choose a neighborhood'}
                </Text>
                <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={14} color={E.inkMuted} />
              </View>
            )}
          </Dropdown>
          <Field
            value={draft.address}
            onChangeText={(address) => set({ address })}
            placeholder="Exact spot (only approved guests see it)"
          />
          {draft.hood && (
            <StreetMap
              key={`${city}-${draft.hood}`}
              center={center}
              initialZoom={14}
              height={170}
              markers={[{ kind: 'area', at: center, radiusMeters: 350 }]}
              overlay={
                <View pointerEvents="none" style={styles.mapTag}>
                  <Ionicons name="location" size={12} color={E.coralFill} />
                  <Text style={styles.mapTagText} numberOfLines={1}>
                    {draft.address.trim() || draft.hood}
                  </Text>
                </View>
              }
            />
          )}
        </>
      )}
    </Block>
  );
}

/* ---------- schedule ---------- */

const MOMENTS: { value: Moment; label: string; icon?: IconName }[] = [
  { value: 'now', label: 'Right now', icon: 'flash' },
  { value: 'tonight', label: 'Tonight' },
  { value: 'weekend', label: 'This weekend' },
  { value: 'date', label: 'Pick a date', icon: 'calendar-outline' },
];

function Schedule({
  draft,
  set,
  errors,
  now,
}: {
  draft: Draft;
  set: (patch: Partial<Draft>) => void;
  errors: Errors;
  now: Date;
}) {
  const [open, setOpen] = useState<'day' | 'time' | null>(null);
  const toggle = (p: 'day' | 'time') => setOpen((o) => (o === p ? null : p));

  const { startsIn } = schedule(draft, now);
  const noDate = draft.when === 'date' && !draft.date;
  const start = new Date(now.getTime() + startsIn * 60_000);
  const startMin = draft.when === 'now' ? start.getHours() * 60 + start.getMinutes() : draft.startMin;
  const dayLabel =
    draft.when === 'now'
      ? 'Right now'
      : draft.when === 'tonight'
        ? 'Tonight'
        : draft.when === 'weekend'
          ? `This ${WEEKDAY[start.getDay()]}`
          : noDate
            ? 'Pick a day'
            : WEEKDAY[start.getDay()];
  const isLong = draft.durationMin >= LONG_DURATION;

  return (
    <Block title="Schedule" error={errors.date ?? errors.start}>
      <View style={styles.schedRow}>
        <Pressable
          onPress={() => toggle('day')}
          style={[styles.schedCard, open === 'day' && styles.schedCardOn]}
          accessibilityLabel="Change day">
          <View style={styles.schedTop}>
            <Text style={styles.schedLabel} numberOfLines={1}>
              {dayLabel}
            </Text>
            <View style={[styles.schedPill, { backgroundColor: E.coralSoft }]}>
              <Text style={[styles.schedPillText, { color: E.coralFill }]}>Date</Text>
            </View>
          </View>
          <Text style={styles.schedValue}>{noDate ? '—' : `${MONTH[start.getMonth()]} ${start.getDate()}`}</Text>
        </Pressable>
        <Pressable
          onPress={() => toggle('time')}
          style={[styles.schedCard, open === 'time' && styles.schedCardOn]}
          accessibilityLabel="Change time">
          <View style={styles.schedTop}>
            <Text style={styles.schedLabel} numberOfLines={1}>
              Duration: {formatDuration(draft.durationMin)}
            </Text>
            <View style={[styles.schedPill, { backgroundColor: LAVENDER }]}>
              <Text style={[styles.schedPillText, { color: E.violetInk }]}>Window</Text>
            </View>
          </View>
          <Text style={styles.schedValue} numberOfLines={1} adjustsFontSizeToFit>
            {formatClock(startMin)} – {formatClock(startMin + draft.durationMin)}
          </Text>
        </Pressable>
      </View>

      {open === 'day' && (
        <View style={styles.panel}>
          <View style={styles.wrapRow}>
            {MOMENTS.map((m) => {
              const on = draft.when === m.value;
              return (
                <Pressable key={m.value} onPress={() => set({ when: m.value })} style={[styles.chip, on && styles.chipOn]}>
                  {m.icon && <Ionicons name={m.icon} size={13} color={on ? '#fff' : E.ink} />}
                  <Text style={[styles.chipText, on && { color: '#fff' }]}>{m.label}</Text>
                </Pressable>
              );
            })}
          </View>
          {draft.when === 'date' && <DatePicker value={draft.date} onChange={(date) => set({ date })} />}
        </View>
      )}

      {open === 'time' && (
        <View style={styles.panel}>
          {draft.when !== 'now' && (
            <View style={styles.stepRow}>
              <Text style={styles.panelLabel}>Starts</Text>
              <RoundBtn
                icon="remove"
                label="Earlier"
                small
                onPress={() => set({ startMin: Math.max(6 * 60, draft.startMin - 15) })}
                disabled={draft.startMin <= 6 * 60}
              />
              <Text style={styles.stepValue}>{formatClock(draft.startMin)}</Text>
              <RoundBtn
                icon="add"
                label="Later"
                small
                lime
                onPress={() => set({ startMin: Math.min(23 * 60 + 45, draft.startMin + 15) })}
                disabled={draft.startMin >= 23 * 60 + 45}
              />
            </View>
          )}
          <Text style={styles.panelLabel}>Duration</Text>
          <View style={styles.wrapRow}>
            {DURATIONS.map((m) => {
              const on = draft.durationMin === m;
              return (
                <Pressable key={m} onPress={() => set({ durationMin: m })} style={[styles.chip, on && styles.chipOn]}>
                  <Text style={[styles.chipText, on && { color: '#fff' }]}>{formatDuration(m)}</Text>
                </Pressable>
              );
            })}
            <Pressable
              onPress={() => set({ durationMin: Math.max(LONG_DURATION, draft.durationMin) })}
              style={[styles.chip, isLong && styles.chipOn]}>
              <Text style={[styles.chipText, isLong && { color: '#fff' }]}>4h+</Text>
            </Pressable>
          </View>
          {isLong && (
            <View style={styles.stepRow}>
              <Text style={styles.panelLabel}>Length</Text>
              <RoundBtn
                icon="remove"
                label="Shorter"
                small
                onPress={() => set({ durationMin: Math.max(LONG_DURATION, draft.durationMin - DURATION_STEP) })}
                disabled={draft.durationMin <= LONG_DURATION}
              />
              <Text style={styles.stepValue}>{formatDuration(draft.durationMin)}</Text>
              <RoundBtn
                icon="add"
                label="Longer"
                small
                lime
                onPress={() => set({ durationMin: Math.min(MAX_DURATION, draft.durationMin + DURATION_STEP) })}
                disabled={draft.durationMin >= MAX_DURATION}
              />
            </View>
          )}
        </View>
      )}
    </Block>
  );
}

/* ---------- primitives ---------- */

function Block({ title, right, error, children }: { title: string; right?: string; error?: string; children: ReactNode }) {
  return (
    <View style={{ gap: 12 }}>
      <View style={styles.blockHead}>
        <Text style={styles.blockTitle}>{title}</Text>
        {right && <Text style={styles.blockRight}>{right}</Text>}
      </View>
      {children}
      {error && (
        <View style={styles.inline}>
          <Ionicons name="alert-circle" size={13} color={E.coralInk} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}
    </View>
  );
}

function Field({ error, multiline, style, ...props }: TextInputProps & { error?: boolean }) {
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      {...props}
      multiline={multiline}
      placeholderTextColor={E.inkFaint}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={[
        styles.field,
        multiline && styles.textarea,
        focused && styles.fieldFocus,
        error && !focused && styles.fieldError,
        style,
      ]}
    />
  );
}

function RoundBtn({
  icon,
  label,
  onPress,
  disabled,
  lime,
  small,
}: {
  icon: 'add' | 'remove';
  label: string;
  onPress: () => void;
  disabled?: boolean;
  lime?: boolean;
  small?: boolean;
}) {
  const size = small ? 34 : 44;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={label}
      style={[
        styles.round,
        { width: size, height: size, borderRadius: size / 2 },
        lime && !disabled && styles.roundLime,
        disabled && { opacity: 0.4 },
      ]}>
      <Ionicons name={icon} size={small ? 16 : 20} color={lime && !disabled ? E.onLime : E.ink} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: E.canvas },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },

  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 14 },
  headerIcon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: E.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontFamily: Font.display, fontSize: 22, lineHeight: 28, color: E.ink },

  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 20,
    backgroundColor: E.night,
    boxShadow: '0px 10px 24px rgba(13, 14, 21, 0.22)',
  },
  bannerIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: E.lime, alignItems: 'center', justifyContent: 'center' },
  bannerTitle: { fontFamily: Font.bodyHeavy, fontSize: 14, color: E.lime },
  bannerText: { fontFamily: Font.body, fontSize: 12, color: 'rgba(255,255,255,0.8)' },
  errorBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 16, backgroundColor: E.coralSoft },
  errorBannerText: { flex: 1, fontFamily: Font.bodyBold, fontSize: 12, color: E.coralInk },

  blockHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  blockTitle: { fontFamily: Font.display, fontSize: 19, lineHeight: 24, color: E.ink },
  blockRight: { fontFamily: Font.bodyBold, fontSize: 10, letterSpacing: 0.8, textTransform: 'uppercase', color: E.inkFaint },
  errorText: { fontFamily: Font.body, fontSize: 12, color: E.coralInk, flexShrink: 1 },

  media: { flexDirection: 'row', gap: 10, height: 190 },
  coverTile: {
    flex: 1,
    borderRadius: 24,
    backgroundColor: LAVENDER,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    padding: 12,
    overflow: 'hidden',
  },
  coverTag: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.full,
    backgroundColor: E.coralFill,
  },
  coverTagText: { fontFamily: Font.bodyHeavy, fontSize: 9, color: '#fff', letterSpacing: 0.4 },
  cameraIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: E.coralFill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
    boxShadow: '0px 8px 18px -4px rgba(219, 52, 23, 0.55)',
  },
  coverTitle: { fontFamily: Font.bodyHeavy, fontSize: 14, color: E.ink, textAlign: 'center' },
  coverSub: { fontFamily: Font.body, fontSize: 11, color: E.inkMuted, textAlign: 'center' },
  changeChip: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(13,14,21,0.7)',
  },
  changeText: { fontFamily: Font.bodyBold, fontSize: 11, color: '#fff' },
  extras: { width: 104, gap: 10 },
  extraTile: {
    flex: 1,
    borderRadius: 20,
    backgroundColor: LAVENDER,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    overflow: 'hidden',
  },
  plus: { width: 28, height: 28, borderRadius: 14, backgroundColor: E.card, alignItems: 'center', justifyContent: 'center' },
  extraText: { fontFamily: Font.bodyBold, fontSize: 11, color: E.inkMuted },

  field: {
    fontFamily: Font.bodySemi,
    fontSize: 15,
    color: E.ink,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: FIELD,
    outlineStyle: 'none',
  } as object,
  textarea: { minHeight: 110, textAlignVertical: 'top', lineHeight: 22 },
  fieldFocus: { borderColor: E.coral, backgroundColor: E.card },
  fieldError: { borderColor: 'rgba(219, 52, 23, 0.5)' },
  counter: { alignSelf: 'flex-end', fontFamily: Font.bodyBold, fontSize: 10, color: E.inkFaint, marginTop: -4 },

  vibe: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radius.full,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
  },
  vibeOn: { backgroundColor: E.coralFill, borderColor: E.coralFill, boxShadow: '0px 6px 14px -4px rgba(219, 52, 23, 0.55)' },
  vibeText: { fontFamily: Font.bodyBold, fontSize: 13, color: E.ink },

  prompt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: LAVENDER,
  },
  promptText: { fontFamily: Font.bodyBold, fontSize: 12, color: E.violetInk },

  segmented: { flexDirection: 'row', padding: 4, borderRadius: Radius.full, backgroundColor: LAVENDER, gap: 4 },
  segment: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: Radius.full },
  segmentOn: { backgroundColor: E.card, boxShadow: '0px 2px 8px rgba(13, 14, 21, 0.08)' },
  segmentText: { fontFamily: Font.bodyBold, fontSize: 13, color: E.inkMuted },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: FIELD,
  },
  fieldRowText: { flex: 1, fontFamily: Font.bodySemi, fontSize: 15, color: E.ink },
  mapTag: {
    position: 'absolute',
    left: 10,
    bottom: 22,
    maxWidth: '80%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: E.card,
    boxShadow: '0px 4px 12px rgba(13, 14, 21, 0.15)',
  },
  mapTagText: { fontFamily: Font.bodyBold, fontSize: 12, color: E.ink, flexShrink: 1 },

  spots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 16,
    borderRadius: 22,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
  },
  spotsValue: { fontFamily: Font.display, fontSize: 22, lineHeight: 28, color: E.ink },
  spotsHint: { fontFamily: Font.bodySemi, fontSize: 12, color: E.coralFill },
  round: { backgroundColor: E.inkTint, alignItems: 'center', justifyContent: 'center' },
  roundLime: { backgroundColor: E.lime, boxShadow: '0px 6px 14px -4px rgba(150, 190, 0, 0.6)' },

  schedRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  // Sized by content: the time range drops to its own row when it doesn't fit next to the date.
  schedCard: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 'auto',
    maxWidth: '100%',
    gap: 8,
    padding: 14,
    borderRadius: 20,
    backgroundColor: E.card,
    borderWidth: 1.5,
    borderColor: E.line,
  },
  schedCardOn: { borderColor: E.coralFill },
  schedTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  schedLabel: {
    flexShrink: 1,
    fontFamily: Font.bodyHeavy,
    fontSize: 10,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: E.inkMuted,
  },
  schedPill: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: Radius.full },
  schedPillText: { fontFamily: Font.bodyHeavy, fontSize: 9, letterSpacing: 0.4 },
  schedValue: { fontFamily: Font.display, fontSize: 18, lineHeight: 24, color: E.ink },
  panel: { gap: 12, padding: 14, borderRadius: 20, backgroundColor: E.card, borderWidth: 1, borderColor: E.line },
  panelLabel: { fontFamily: Font.bodyBold, fontSize: 10, letterSpacing: 0.8, textTransform: 'uppercase', color: E.inkMuted },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepValue: { flex: 1, textAlign: 'center', fontFamily: Font.display, fontSize: 18, color: E.ink },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: Radius.full,
    backgroundColor: FIELD,
  },
  chipOn: { backgroundColor: E.inkFill },
  chipText: { fontFamily: Font.bodyBold, fontSize: 12, color: E.ink },

  costs: { flexDirection: 'row', gap: 8 },
  cost: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    paddingHorizontal: 2,
    borderRadius: 22,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
  },
  costOn: { backgroundColor: E.coralFill, borderColor: E.coralFill, boxShadow: '0px 8px 18px -4px rgba(219, 52, 23, 0.55)' },
  costText: { fontFamily: Font.bodyBold, fontSize: 12, color: E.ink, textAlign: 'center' },

  admission: { gap: 12, padding: 14, borderRadius: 22, backgroundColor: E.card, borderWidth: 1, borderColor: E.line },
  admissionRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  admissionIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: E.lime, alignItems: 'center', justifyContent: 'center' },
  admissionTitle: { fontFamily: Font.bodyHeavy, fontSize: 14, color: E.ink },
  admissionText: { fontFamily: Font.body, fontSize: 12, color: E.inkMuted },
  admissionNote: { flexDirection: 'row', gap: 8, padding: 12, borderRadius: 16, backgroundColor: LAVENDER },
  admissionNoteText: { flex: 1, fontFamily: Font.body, fontSize: 12, lineHeight: 17, color: E.inkMuted },
  track: { width: 44, height: 26, borderRadius: 13, backgroundColor: E.lineStrong, padding: 3 },
  trackOn: { backgroundColor: E.coralFill },
  thumb: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#fff' },
  thumbOn: { transform: [{ translateX: 18 }] },

  save: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 4 },
  saveText: { fontFamily: Font.bodyBold, fontSize: 13, color: E.inkMuted },

  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    backgroundColor: E.navBg,
    backdropFilter: 'saturate(180%) blur(16px)',
    borderTopWidth: 1,
    borderTopColor: E.line,
  },
  barFloating: {
    left: 12,
    right: 12,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: E.line,
    backgroundColor: E.card,
    boxShadow: '0px 8px 24px rgba(13, 14, 21, 0.12)',
  },
  previewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 15,
    borderRadius: Radius.full,
    backgroundColor: LAVENDER,
  },
  previewText: { fontFamily: Font.bodyBold, fontSize: 14, color: E.ink },
  launchBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: Radius.full,
    backgroundColor: E.coralFill,
    boxShadow: '0px 10px 22px -6px rgba(219, 52, 23, 0.65)',
  },
  launchText: { fontFamily: Font.bodyHeavy, fontSize: 15, letterSpacing: 1, textTransform: 'uppercase', color: '#fff' },
});
