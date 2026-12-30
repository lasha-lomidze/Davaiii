import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { type ComponentRef, type ReactNode, type Ref, useRef, useState } from 'react';
import { Platform, type StyleProp, StyleSheet, type TextInputProps, View, type ViewStyle } from 'react-native';

import { type City, cityInfo, EVENTS, VIBES } from '@/components/discover/data';
import { MobileEventCard } from '@/components/discover/mobile-discover';
import { hoodCenter } from '@/components/discover/geo';
import { formatClock } from '@/components/event/details';
import { DatePicker, pickImageWeb } from '@/components/host/date-picker';
import { useScrollOnMount } from '@/components/host/scroll';
import {
  capacityHint,
  type Cost,
  costLabel,
  COVERS,
  coverUrl,
  type Draft,
  DURATION_STEP,
  DURATIONS,
  endLabel,
  type Errors,
  formatDuration,
  GROUP_SIZES,
  IDEAS,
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
  toEvent,
} from '@/components/host/draft';
import { type IconName, Txt } from '@/components/landing/ui';
import { StreetMap } from '@/components/street-map';
import { E, Font, Glow, Radius } from '@/constants/electric';
import { t } from '@/i18n/language';
import { Pressable, TextInput } from '@/i18n/ui';

/* ---------- steps ---------- */

export const STEPS: { label: string; icon: IconName; title: string; sub: string; keys: (keyof Errors)[] }[] = [
  {
    label: 'Idea',
    icon: 'bulb-outline',
    title: 'Whatâ€™s the plan?',
    sub: 'Pick a vibe and give it a name. Thatâ€™s the only must-do: everything else already has good defaults.',
    keys: ['vibe', 'title'],
  },
  {
    label: 'When',
    icon: 'time-outline',
    title: 'Whenâ€™s it happening?',
    sub: 'Spontaneous works best. You can change it later.',
    keys: ['date', 'start'],
  },
  {
    label: 'Where',
    icon: 'location-outline',
    title: 'Where are you meeting?',
    sub: 'Just the area for now. The exact spot stays private.',
    keys: ['hood'],
  },
  {
    label: 'Who',
    icon: 'people-outline',
    title: 'Whoâ€™s coming?',
    sub: 'Small groups make it easy for everyone to talk.',
    keys: ['price'],
  },
  {
    label: 'Launch',
    icon: 'rocket-outline',
    title: 'Looking good!',
    sub: 'Have a quick look, then send it out. You can still edit or cancel it anytime.',
    keys: [],
  },
];

export const LAST_STEP = STEPS.length - 1;

/** The first step that still has a problem, or -1. */
export function firstStepWithError(errors: Errors) {
  return STEPS.findIndex((s) => s.keys.some((k) => errors[k]));
}

export type StepProps = {
  draft: Draft;
  set: (patch: Partial<Draft>) => void;
  errors: Errors;
  compact: boolean;
  city: City;
  now: Date;
};

/** RN Web passes `dataSet` through as data-* attributes; hover / entrance motion lives in global.css. */
const ds = (host: string) => ({ dataSet: { host } }) as object;

/* ---------- primitives ---------- */

export function StepHead({ step }: { step: number }) {
  const s = STEPS[step];
  return (
    <View style={{ gap: 6 }}>
      <Txt variant="lg">{s.title}</Txt>
      <Txt variant="body" color={E.inkMuted}>
        {s.sub}
      </Txt>
    </View>
  );
}

function Label({ text, hint }: { text: string; hint?: string }) {
  return (
    <View style={styles.label}>
      <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }}>
        {text}
      </Txt>
      {hint && (
        <Txt variant="caption" color={E.inkFaint}>
          {hint}
        </Txt>
      )}
    </View>
  );
}

/** Fields that appear after a choice: they ease in and scroll into view if they land off-screen. */
function Reveal({ style, children }: { style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const ref = useScrollOnMount<ComponentRef<typeof View>>('reveal');
  return (
    <View ref={ref} style={style} {...ds('reveal')}>
      {children}
    </View>
  );
}

function ErrorLine({ text }: { text?: string }) {
  return text ? <ErrorText text={text} /> : null;
}

/** A problem found on "Next": shakes once and is brought to the middle of the screen. */
function ErrorText({ text }: { text: string }) {
  const ref = useScrollOnMount<ComponentRef<typeof View>>('error');
  return (
    <View ref={ref} style={styles.inline} {...ds('error')}>
      <Ionicons name="alert-circle" size={14} color={E.coralInk} />
      <Txt variant="caption" color={E.coralInk} style={{ flexShrink: 1, fontFamily: Font.bodyBold }}>
        {text}
      </Txt>
    </View>
  );
}

/** A big, friendly selectable card. */
function Option({
  on,
  onPress,
  icon,
  label,
  sub,
  style,
  role = 'radio',
}: {
  on: boolean;
  onPress: () => void;
  icon?: IconName;
  label: string;
  sub?: string;
  style?: StyleProp<ViewStyle>;
  role?: 'radio' | 'button';
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={role}
      accessibilityState={{ checked: on }}
      {...ds('opt')}
      style={(state) => [
        styles.option,
        (state as { hovered?: boolean }).hovered && !on && styles.optionHover,
        on && styles.optionOn,
        style,
      ]}>
      {icon && (
        <View style={[styles.optionIcon, on && styles.optionIconOn]}>
          <Ionicons name={icon} size={18} color={on ? '#fff' : E.coralFill} />
        </View>
      )}
      <View style={{ flexShrink: 1, gap: 2 }}>
        <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }}>
          {label}
        </Txt>
        {sub && (
          <Txt variant="caption" color={E.inkMuted}>
            {sub}
          </Txt>
        )}
      </View>
      {on && (
        <View style={styles.optionCheck}>
          <Ionicons name="checkmark" size={12} color={E.onLime} />
        </View>
      )}
    </Pressable>
  );
}

function Pill({ on, onPress, label, icon }: { on: boolean; onPress: () => void; label: string; icon?: IconName }) {
  return (
    <Pressable onPress={onPress} {...ds('opt')} style={[styles.pill, on && styles.pillOn]} accessibilityState={{ selected: on }}>
      {icon && <Ionicons name={icon} size={13} color={on ? '#fff' : E.inkMuted} />}
      <Txt variant="caption" color={on ? '#fff' : E.ink} style={{ fontFamily: Font.bodyBold }}>
        {label}
      </Txt>
    </Pressable>
  );
}

type InputRef = ComponentRef<typeof TextInput>;

function Input({
  error,
  multiline,
  style,
  inputRef,
  ...props
}: TextInputProps & { error?: boolean; inputRef?: Ref<InputRef> }) {
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      {...props}
      ref={inputRef}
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
      style={[styles.input, multiline && styles.textarea, focused && styles.inputFocus, error && !focused && styles.inputError, style]}
    />
  );
}

function Stepper({
  value,
  hint,
  onMinus,
  onPlus,
  minusDisabled,
  plusDisabled,
}: {
  value: string;
  hint?: string;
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
        {hint && (
          <Txt variant="caption" color={E.inkMuted} style={{ textAlign: 'center' }}>
            {hint}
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

function Toggle({ value, onChange, title, text }: { value: boolean; onChange: (v: boolean) => void; title: string; text: string }) {
  return (
    <Pressable
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      style={styles.toggleRow}>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }}>
          {title}
        </Txt>
        <Txt variant="caption" color={E.inkMuted}>
          {text}
        </Txt>
      </View>
      <View style={[styles.track, value && styles.trackOn]} {...ds('track')}>
        <View style={[styles.thumb, value && styles.thumbOn]} {...ds('thumb')} />
      </View>
    </Pressable>
  );
}

/** "Pick 2 of 4" style grid: `cols` per row, wrapping. */
function Tiles({ children }: { cols?: number; children: ReactNode }) {
  return <View style={styles.tiles}>{children}</View>;
}
const tile = (cols: number): ViewStyle => ({ flexBasis: `${100 / cols - 3}%`, flexGrow: 1 });

/* ---------- 1. Idea ---------- */

export function StepIdea({ draft, set, errors, compact, onNext }: StepProps & { onNext: () => void }) {
  const [details, setDetails] = useState(!!draft.rundown);
  const titleRef = useRef<InputRef>(null);
  // Desktop: after picking a vibe, the cursor jumps to the name, so they can just start typing.
  // (Phones skip this: a keyboard popping up on its own is jarring.)
  const pickVibe = (vibe: Draft['vibe']) => {
    set({ vibe });
    if (!compact && !draft.title.trim()) titleRef.current?.focus();
  };
  const ideas = draft.vibe ? IDEAS[draft.vibe] : [IDEAS.food[0], IDEAS.outdoors[0], IDEAS.music[1]];
  const cols = compact ? 2 : 3;

  const applyIdea = (idea: { title: string; rundown: string }) => {
    set({ title: t(idea.title), rundown: draft.rundown.trim() ? draft.rundown : t(idea.rundown) });
    setDetails(true);
  };

  return (
    <View style={styles.step}>
      <View style={styles.group}>
        <Label text="1. Pick a vibe" />
        <Tiles cols={cols}>
          {VIBES.map((v) => (
            <Option
              key={v.key}
              on={draft.vibe === v.key}
              onPress={() => pickVibe(v.key)}
              icon={v.icon}
              label={v.label}
              style={tile(cols)}
            />
          ))}
        </Tiles>
        <ErrorLine text={errors.vibe} />
      </View>

      <View style={styles.group}>
        <Label text="2. Give it a name" hint={`${draft.title.length}/${TITLE_MAX}`} />
        <Input
          value={draft.title}
          onChangeText={(v) => set({ title: v.slice(0, TITLE_MAX) })}
          inputRef={titleRef}
          placeholder={t(ideas[0].title)}
          error={!!errors.title}
          returnKeyType="next"
          onSubmitEditing={onNext}
        />
        <ErrorLine text={errors.title} />
        <View style={styles.ideas}>
          <View style={styles.inline}>
            <Ionicons name="bulb" size={14} color={E.violetInk} />
            <Txt variant="caption" color={E.inkMuted}>
              No idea yet? Tap one:
            </Txt>
          </View>
          <View style={styles.wrap}>
            {ideas.map((idea) => (
              <Pressable key={idea.title} onPress={() => applyIdea(idea)} {...ds('opt')} style={styles.idea}>
                <Ionicons name="add" size={12} color={E.violetInk} />
                <Txt variant="caption" color={E.violetInk} style={{ fontFamily: Font.bodyBold }}>
                  {idea.title}
                </Txt>
              </Pressable>
            ))}
          </View>
        </View>
      </View>

      {details ? (
        <Reveal style={styles.group}>
          <Label text="A few words about it" hint="Optional" />
          <View style={styles.wrap}>
            {RUNDOWN_PROMPTS.map((p) => (
              <Pill
                key={p.label}
                on={false}
                icon="add"
                label={p.label}
                onPress={() =>
                  set({
                    rundown: `${draft.rundown}${draft.rundown && !draft.rundown.endsWith(' ') ? ' ' : ''}${t(p.text)}`.slice(0, RUNDOWN_MAX),
                  })
                }
              />
            ))}
          </View>
          <Input
            value={draft.rundown}
            onChangeText={(v) => set({ rundown: v.slice(0, RUNDOWN_MAX) })}
            placeholder="What will you do? What should people bring?"
            multiline
          />
        </Reveal>
      ) : (
        <Pressable onPress={() => setDetails(true)} style={styles.addMore} {...ds('opt')}>
          <Ionicons name="add-circle-outline" size={18} color={E.inkMuted} />
          <Txt variant="bodySm" color={E.inkMuted} style={{ fontFamily: Font.bodyBold }}>
            Add a short description (optional)
          </Txt>
        </Pressable>
      )}
    </View>
  );
}

/* ---------- 2. When ---------- */

const QUICK_TIMES = [18 * 60, 19 * 60, 20 * 60, 21 * 60];
const WEEKDAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function StepWhen({ draft, set, errors, compact, now }: StepProps) {
  const { startsIn, time } = schedule(draft, now);
  const start = new Date(now.getTime() + startsIn * 60_000);
  const isLong = draft.durationMin >= LONG_DURATION;
  const startMin = draft.when === 'now' ? start.getHours() * 60 + start.getMinutes() : draft.startMin;
  const cols = compact ? 2 : 4;

  const moments: { value: Moment; label: string; sub: string; icon: IconName }[] = [
    { value: 'now', label: 'Right now', sub: 'Starts in 15 min', icon: 'flash' },
    { value: 'tonight', label: 'Tonight', sub: 'Later today', icon: 'moon' },
    { value: 'weekend', label: 'This weekend', sub: draft.when === 'weekend' ? WEEKDAY[start.getDay()] : 'Sat or Sun', icon: 'sunny' },
    { value: 'date', label: 'Another day', sub: 'Pick on a calendar', icon: 'calendar' },
  ];

  return (
    <View style={styles.step}>
      <View style={styles.group}>
        <Tiles cols={cols}>
          {moments.map((m) => (
            <Option
              key={m.value}
              on={draft.when === m.value}
              onPress={() => set({ when: m.value })}
              icon={m.icon}
              label={m.label}
              sub={m.sub}
              style={tile(cols)}
            />
          ))}
        </Tiles>
      </View>

      {draft.when === 'date' && (
        <Reveal style={styles.group}>
          <DatePicker value={draft.date} onChange={(date) => set({ date })} />
          <ErrorLine text={errors.date} />
        </Reveal>
      )}

      {draft.when !== 'now' && (
        <View style={styles.group}>
          <Label text="Start time" />
          <View style={styles.wrap}>
            {QUICK_TIMES.map((m) => (
              <Pill key={m} on={draft.startMin === m} label={formatClock(m)} onPress={() => set({ startMin: m })} />
            ))}
          </View>
          <Stepper
            value={formatClock(draft.startMin)}
            hint="Or fine-tune in 15 min steps"
            onMinus={() => set({ startMin: Math.max(6 * 60, draft.startMin - 15) })}
            onPlus={() => set({ startMin: Math.min(23 * 60 + 45, draft.startMin + 15) })}
            minusDisabled={draft.startMin <= 6 * 60}
            plusDisabled={draft.startMin >= 23 * 60 + 45}
          />
          <ErrorLine text={errors.start} />
        </View>
      )}

      <View style={styles.group}>
        <Label text="How long, roughly?" />
        <View style={styles.wrap}>
          {DURATIONS.map((m) => (
            <Pill key={m} on={draft.durationMin === m} label={formatDuration(m)} onPress={() => set({ durationMin: m })} />
          ))}
          <Pill on={isLong} label="4h+" onPress={() => set({ durationMin: Math.max(LONG_DURATION, draft.durationMin) })} />
        </View>
        {isLong && (
          <Stepper
            value={formatDuration(draft.durationMin)}
            onMinus={() => set({ durationMin: Math.max(LONG_DURATION, draft.durationMin - DURATION_STEP) })}
            onPlus={() => set({ durationMin: Math.min(MAX_DURATION, draft.durationMin + DURATION_STEP) })}
            minusDisabled={draft.durationMin <= LONG_DURATION}
            plusDisabled={draft.durationMin >= MAX_DURATION}
          />
        )}
      </View>

      <View style={styles.summary}>
        <Ionicons name="time" size={16} color={E.limeInk} />
        <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold, flexShrink: 1 }}>
          {time}
        </Txt>
        <Txt variant="caption" color={E.inkMuted}>
          Â· until {endLabel(startMin, draft.durationMin)}
        </Txt>
      </View>
    </View>
  );
}

/* ---------- 3. Where ---------- */

export function StepWhere({ draft, set, errors, compact, city, myHood }: StepProps & { myHood: string | null }) {
  const hoods = cityInfo(city).hoods;
  // The visitor's own area first: the most likely pick.
  const ordered = myHood && hoods.includes(myHood) ? [myHood, ...hoods.filter((h) => h !== myHood)] : hoods;
  const center = hoodCenter(city, draft.hood, EVENTS);
  const cols = compact ? 1 : 3;

  const modes: { value: Mode; label: string; sub: string; icon: IconName }[] = [
    { value: 'in-person', label: 'In person', sub: 'Meet up somewhere', icon: 'walk' },
    { value: 'remote', label: 'Online', sub: 'On a video call', icon: 'videocam' },
    { value: 'flexible', label: 'Flexible', sub: 'Decide together', icon: 'shuffle' },
  ];

  return (
    <View style={styles.step}>
      <Tiles cols={cols}>
        {modes.map((m) => (
          <Option
            key={m.value}
            on={draft.mode === m.value}
            onPress={() => set({ mode: m.value })}
            icon={m.icon}
            label={m.label}
            sub={m.sub}
            style={tile(cols)}
          />
        ))}
      </Tiles>

      {draft.mode === 'remote' ? (
        <Reveal style={styles.note}>
          <Ionicons name="videocam" size={16} color={E.violetInk} />
          <Txt variant="caption" color={E.inkMuted} style={{ flex: 1 }}>
            Video link is shared with guests once theyâ€™re in
          </Txt>
        </Reveal>
      ) : (
        <>
          <View style={styles.group}>
            <Label text={`Which area of ${city}?`} />
            <View style={styles.wrap}>
              {ordered.map((h) => (
                <Pill
                  key={h}
                  on={draft.hood === h}
                  icon={h === myHood ? 'navigate' : undefined}
                  label={h}
                  onPress={() => set({ hood: h })}
                />
              ))}
            </View>
            <ErrorLine text={errors.hood} />
          </View>

          {draft.hood && (
            <Reveal style={styles.group}>
              <StreetMap
                key={`${city}-${draft.hood}`}
                center={center}
                initialZoom={14}
                height={compact ? 160 : 200}
                markers={[{ kind: 'area', at: center, radiusMeters: 350 }]}
              />
              <Label text="Exact spot" hint="Optional Â· only guests see it" />
              <Input
                value={draft.address}
                onChangeText={(address) => set({ address })}
                placeholder="e.g. the cafÃ© on the corner, or a street address"
              />
              <Toggle
                value={draft.doorCode}
                onChange={(doorCode) => set({ doorCode })}
                title="Keep it private until people join"
                text="Strangers only see the area. Guests get the exact spot."
              />
            </Reveal>
          )}
        </>
      )}
    </View>
  );
}

/* ---------- 4. Who ---------- */

export function StepWho({ draft, set, errors, compact }: StepProps) {
  const cols = compact ? 2 : 4;
  const costs: { value: Cost; label: string; sub: string; icon: IconName }[] = [
    { value: 'free', label: 'Free', sub: 'Nothing to pay', icon: 'happy' },
    { value: 'split', label: 'Split the bill', sub: 'Everyone pays their share', icon: 'pie-chart' },
    { value: 'fixed', label: 'Fixed price', sub: 'Same for everyone', icon: 'pricetag' },
  ];

  return (
    <View style={styles.step}>
      <View style={styles.group}>
        <Label text="How many people?" hint="Not counting you" />
        <Tiles cols={cols}>
          {GROUP_SIZES.map((g) => (
            <Option
              key={g.n}
              on={draft.capacity === g.n}
              onPress={() => set({ capacity: g.n })}
              icon={g.icon}
              label={g.label}
              sub={`${g.n} people`}
              style={tile(cols)}
            />
          ))}
        </Tiles>
        <Stepper
          value={`${draft.capacity} people`}
          hint={capacityHint(draft.capacity)}
          onMinus={() => set({ capacity: Math.max(MIN_CAPACITY, draft.capacity - 1) })}
          onPlus={() => set({ capacity: Math.min(MAX_CAPACITY, draft.capacity + 1) })}
          minusDisabled={draft.capacity <= MIN_CAPACITY}
          plusDisabled={draft.capacity >= MAX_CAPACITY}
        />
      </View>

      <View style={styles.group}>
        <Label text="Does it cost anything?" />
        <Tiles cols={compact ? 1 : 3}>
          {costs.map((c) => (
            <Option
              key={c.value}
              on={draft.cost === c.value}
              onPress={() => set({ cost: c.value })}
              icon={c.icon}
              label={c.label}
              sub={c.sub}
              style={tile(compact ? 1 : 3)}
            />
          ))}
        </Tiles>
        {draft.cost !== 'free' && (
          <Reveal>
            <Input
              value={draft.price}
              onChangeText={(v) => set({ price: v.replace(/[^\d.]/g, '').slice(0, 6) })}
              placeholder={draft.cost === 'split' ? 'Rough â‚¬ per person' : 'â‚¬ per person'}
              keyboardType="decimal-pad"
              error={!!errors.price}
              autoFocus={Platform.OS === 'web'}
            />
          </Reveal>
        )}
        <ErrorLine text={errors.price} />
      </View>

      <View style={styles.group}>
        <Label text="Who can join?" />
        <Tiles cols={compact ? 1 : 2}>
          <Option
            on={draft.instant}
            onPress={() => set({ instant: true })}
            icon="flash"
            label="Anyone, instantly"
            sub="First come, first in. Easiest for last-minute plans."
            style={tile(compact ? 1 : 2)}
          />
          <Option
            on={!draft.instant}
            onPress={() => set({ instant: false })}
            icon="shield-checkmark"
            label="Iâ€™ll approve people"
            sub="You check each request before theyâ€™re in."
            style={tile(compact ? 1 : 2)}
          />
        </Tiles>
        {!draft.instant && (
          <Reveal style={styles.group}>
            <Label text="Ask joiners a question" hint="Optional" />
            <Input
              value={draft.question}
              onChangeText={(question) => set({ question: question.slice(0, 120) })}
              placeholder="Whatâ€™s the last song you had on repeat?"
            />
          </Reveal>
        )}
      </View>
    </View>
  );
}

/* ---------- 5. Review ---------- */

export function StepReview({ draft, set, compact, city, now, goTo }: StepProps & { goTo: (step: number) => void }) {
  const presets = COVERS[draft.vibe ?? 'music'].map(coverUrl);
  const cover = draft.cover ?? presets[0];
  const canUpload = Platform.OS === 'web';
  const uploaded = !!draft.cover && !presets.includes(draft.cover);
  const vibe = VIBES.find((v) => v.key === draft.vibe);

  const rows: { icon: IconName; label: string; value: string; step: number }[] = [
    { icon: vibe?.icon ?? 'bulb-outline', label: 'The plan', value: draft.title.trim() || 'â€”', step: 0 },
    { icon: 'time-outline', label: 'When', value: schedule(draft, now).time, step: 1 },
    {
      icon: 'location-outline',
      label: 'Where',
      value: draft.mode === 'remote' ? 'Online' : draft.hood ? `${draft.hood}, ${city}` : 'â€”',
      step: 2,
    },
    {
      icon: 'people-outline',
      label: 'Group',
      value: `${draft.capacity} people Â· ${draft.instant ? 'instant join' : 'you approve'}`,
      step: 3,
    },
    { icon: 'wallet-outline', label: 'Cost', value: costLabel(draft), step: 3 },
  ];

  return (
    <View style={styles.step}>
      <View style={styles.group}>
        <Label text="Cover photo" hint="We picked one for you" />
        <View style={styles.covers}>
          {presets.map((url) => {
            const on = cover === url;
            return (
              <Pressable
                key={url}
                onPress={() => set({ cover: url })}
                {...ds('opt')}
                style={[styles.cover, on && styles.coverOn]}
                accessibilityLabel="Use this cover">
                <Image source={url} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
                {on && (
                  <View style={styles.coverCheck}>
                    <Ionicons name="checkmark" size={12} color={E.onLime} />
                  </View>
                )}
              </Pressable>
            );
          })}
          {canUpload && (
            <Pressable
              onPress={() => pickImageWeb((url) => set({ cover: url }))}
              {...ds('opt')}
              style={[styles.cover, styles.upload, uploaded && styles.coverOn]}
              accessibilityLabel="Upload cover photo">
              {uploaded && draft.cover ? (
                <Image source={draft.cover} style={StyleSheet.absoluteFill} contentFit="cover" />
              ) : (
                <>
                  <Ionicons name="cloud-upload-outline" size={18} color={E.coralFill} />
                  <Txt variant="caption" color={E.inkMuted} style={{ fontFamily: Font.bodyBold }}>
                    Your own
                  </Txt>
                </>
              )}
            </Pressable>
          )}
        </View>
      </View>

      <View style={styles.reviewList}>
        {rows.map((r, i) => (
          <View key={r.label} style={[styles.reviewRow, i > 0 && styles.reviewDivider]}>
            <View style={styles.reviewIcon}>
              <Ionicons name={r.icon} size={16} color={E.coralFill} />
            </View>
            <View style={{ flex: 1, gap: 1 }}>
              <Txt variant="label" color={E.inkFaint}>
                {r.label}
              </Txt>
              <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }} numberOfLines={2}>
                {r.value}
              </Txt>
            </View>
            <Pressable onPress={() => goTo(r.step)} hitSlop={8} style={styles.edit} accessibilityLabel={`Edit ${r.label}`}>
              <Txt variant="caption" color={E.coralInk} style={{ fontFamily: Font.bodyBold }}>
                Edit
              </Txt>
            </Pressable>
          </View>
        ))}
      </View>

      {compact && (
        <View style={styles.group}>
          <Label text="How people will see it" />
          <MobileEventCard e={toEvent(draft, city, now)} preview />
        </View>
      )}

      <View style={styles.note}>
        <Ionicons name="heart" size={16} color={E.violetInk} />
        <Txt variant="caption" color={E.inkMuted} style={{ flex: 1 }}>
          No pressure: you can edit or cancel anytime, and the invite expires by itself after 48 hours. By launching
          you agree to the Davai Safety Guidelines.
        </Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  inline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  step: { gap: 26 },
  group: { gap: 12 },
  label: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },

  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    minHeight: 64,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: E.line,
    backgroundColor: E.field,
  },
  optionHover: { borderColor: E.lineStrong, backgroundColor: E.card },
  optionOn: { borderColor: E.coralFill, backgroundColor: E.coralSoft },
  optionIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: E.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionIconOn: { backgroundColor: E.coralFill, boxShadow: Glow.coral },
  optionCheck: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: E.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },

  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radius.full,
    backgroundColor: E.inkTint,
  },
  pillOn: { backgroundColor: E.inkFill },

  ideas: { gap: 8 },
  idea: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: E.violetSoft,
  },
  addMore: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: E.lineStrong,
  },

  input: {
    fontFamily: Font.bodySemi,
    fontSize: 16,
    color: E.ink,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: E.line,
    backgroundColor: E.field,
    outlineStyle: 'none',
  } as object,
  textarea: { minHeight: 100, textAlignVertical: 'top', lineHeight: 22 },
  inputFocus: { borderColor: E.coral, backgroundColor: E.card, boxShadow: '0 0 0 3px rgba(255, 77, 46, 0.15)' },
  inputError: { borderColor: 'rgba(219, 52, 23, 0.5)' },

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
  stepBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: E.inkTint },
  stepPlus: { backgroundColor: E.lime },

  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: E.line,
  },
  track: { width: 42, height: 24, borderRadius: 12, backgroundColor: E.lineStrong, padding: 3 },
  trackOn: { backgroundColor: E.coralFill },
  thumb: { width: 18, height: 18, borderRadius: 9, backgroundColor: '#fff' },
  thumbOn: { transform: [{ translateX: 18 }] },

  summary: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    padding: 14,
    borderRadius: Radius.md,
    backgroundColor: E.limeSoft,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 14,
    borderRadius: Radius.md,
    backgroundColor: E.violetSoft,
  },

  covers: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cover: {
    width: 96,
    height: 68,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: E.inkTint,
  },
  coverOn: { borderColor: E.coralFill },
  coverCheck: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: E.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  upload: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    borderStyle: 'dashed',
    borderColor: E.lineStrong,
    backgroundColor: 'transparent',
  },

  reviewList: { borderRadius: Radius.lg, borderWidth: 1.5, borderColor: E.line, backgroundColor: E.field },
  reviewRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  reviewDivider: { borderTopWidth: 1, borderTopColor: E.line },
  reviewIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: E.coralSoft, alignItems: 'center', justifyContent: 'center' },
  edit: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: Radius.full, backgroundColor: E.coralSoft },
});
