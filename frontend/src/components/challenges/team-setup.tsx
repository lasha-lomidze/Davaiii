import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { DEFAULT_TEAMS, ME_ID, RUNNERS, TEAM_COLORS } from '@/components/challenges/mock-data';
import { METRICS } from '@/components/challenges/scoring';
import { createTeamChallenge, useNow } from '@/components/challenges/store';
import type { Metric, Runner, Team, TeamChallengeDraft } from '@/components/challenges/types';
import { ChallengePage, fmtClock, OptionCard, OptionGrid, PageHeader, Panel, SectionTitle } from '@/components/challenges/ui';
import { Avatar, Button, Chip, type IconName, Txt, useBreakpoint } from '@/components/landing/ui';
import { E, Font, Radius } from '@/constants/electric';
import { Pressable, TextInput } from '@/i18n/ui';

const STEPS = ['Setup', 'Teams', 'Roster'] as const;
const MIN = 60_000;

function roundUp15(d: Date) {
  const t = Math.ceil(d.getTime() / (15 * MIN)) * 15 * MIN;
  return new Date(t);
}

function initialDraft(): TeamChallengeDraft {
  const start = roundUp15(new Date());
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  end.setHours(20, 0, 0, 0);
  return { title: '', metric: 'distance', startsAt: start, endsAt: end, teams: DEFAULT_TEAMS, assignments: {} };
}

type Errors = Partial<Record<'title' | 'window' | 'teams' | 'roster', string>>;

function validate(d: TeamChallengeDraft, step: number): Errors {
  const e: Errors = {};
  if (step >= 0) {
    if (!d.title.trim()) e.title = 'Give your challenge a name.';
    if (d.endsAt.getTime() <= d.startsAt.getTime() + 60 * MIN) e.window = 'The end needs to be at least an hour after the start.';
    else if (d.endsAt.getTime() <= Date.now()) e.window = 'Pick an end time in the future.';
  }
  if (step >= 1) {
    if (d.teams.some((t) => !t.name.trim())) e.teams = 'Every team needs a name.';
    else if (d.teams[0].color === d.teams[1].color) e.teams = 'Pick a different colour for each team.';
  }
  if (step >= 2) {
    const counts = d.teams.map((t) => Object.values(d.assignments).filter((a) => a === t.id).length);
    if (counts.some((c) => c === 0)) e.roster = 'Each team needs at least one runner.';
  }
  return e;
}

/** Create Team Challenge: a three-step wizard. Everything stays local until "Launch". */
export function TeamSetup() {
  const [draft, setDraft] = useState<TeamChallengeDraft>(initialDraft);
  const [step, setStep] = useState(0);
  const [tried, setTried] = useState(false);
  const { isMobile } = useBreakpoint();
  const set = (patch: Partial<TeamChallengeDraft>) => setDraft((d) => ({ ...d, ...patch }));

  const stepErrors = validate(draft, step);
  const errors = tried ? stepErrors : {};
  const blocked = Object.keys(stepErrors).length > 0;

  const next = () => {
    if (blocked) return setTried(true);
    setTried(false);
    if (step < STEPS.length - 1) return setStep(step + 1);
    const ch = createTeamChallenge(draft);
    router.replace({ pathname: '/challenges/[id]', params: { id: ch.id } });
  };
  const back = () => (step === 0 ? router.back() : setStep(step - 1));

  return (
    <ChallengePage
      maxWidth={960}
      actions={
        <>
          <Button
            label={step === 0 ? 'Cancel' : 'Back'}
            kind="ghost"
            onPress={back}
            style={isMobile ? { flex: 1 } : undefined}
          />
          {!isMobile && (
            <Txt variant="caption" color={E.inkMuted} style={{ flex: 1, textAlign: 'center' }}>
              {`Step ${step + 1} of ${STEPS.length}`}
            </Txt>
          )}
          <Button
            label={step === STEPS.length - 1 ? 'Launch challenge' : 'Next'}
            icon={step === STEPS.length - 1 ? 'flag' : 'arrow-forward'}
            onPress={next}
            style={[isMobile && { flex: 1.6 }, tried && blocked && { opacity: 0.6 }]}
          />
        </>
      }>
      <PageHeader
        eyebrow={<Chip label="Team mode" tone="coral" icon="people" />}
        title="Create Team Challenge"
        subtitle={isMobile ? undefined : 'Split the crew, pick what counts, and watch the map fill with your colours.'}
      />
      {isMobile ? (
        <CompactStepper step={step} />
      ) : (
        <Stepper step={step} onJump={(i) => i < step && setStep(i)} />
      )}

      {step === 0 && <DetailsStep draft={draft} set={set} errors={errors} />}
      {step === 1 && <TeamsStep draft={draft} set={set} errors={errors} />}
      {step === 2 && <RosterStep draft={draft} set={set} errors={errors} />}
    </ChallengePage>
  );
}

function Stepper({ step, onJump }: { step: number; onJump: (i: number) => void }) {
  return (
    <View style={styles.stepper}>
      {STEPS.map((label, i) => {
        const done = i < step;
        const on = i === step;
        return (
          <Pressable
            key={label}
            onPress={() => onJump(i)}
            disabled={!done}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={styles.step}>
            <View style={[styles.stepDot, on && { backgroundColor: E.coralFill }, done && { backgroundColor: E.lime }]}>
              {done ? (
                <Ionicons name="checkmark" size={14} color={E.onLime} />
              ) : (
                <Txt variant="caption" color={on ? '#fff' : E.inkMuted} style={{ fontFamily: Font.bodyHeavy }}>
                  {i + 1}
                </Txt>
              )}
            </View>
            <Txt variant="caption" color={on ? E.ink : E.inkMuted} style={{ fontFamily: Font.bodyBold, flexShrink: 1 }} numberOfLines={1}>
              {label}
            </Txt>
            {i < STEPS.length - 1 && <View style={[styles.stepLine, done && { backgroundColor: E.limeInk }]} />}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Phones: a progress bar and one label, so nothing has to squeeze side by side. */
function CompactStepper({ step }: { step: number }) {
  return (
    <View style={{ gap: 8 }}>
      <View style={styles.compactTrack}>
        {STEPS.map((label, i) => (
          <View key={label} style={[styles.compactSeg, i <= step && { backgroundColor: i < step ? E.limeInk : E.coralFill }]} />
        ))}
      </View>
      <Txt variant="caption" color={E.inkMuted} numberOfLines={1}>
        {`Step ${step + 1} of ${STEPS.length}`}
        {' · '}
        <Txt variant="caption" style={{ fontFamily: Font.bodyBold }}>
          {STEPS[step]}
        </Txt>
      </Txt>
    </View>
  );
}

type StepProps = { draft: TeamChallengeDraft; set: (p: Partial<TeamChallengeDraft>) => void; errors: Errors };

function FieldError({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <View style={styles.error}>
      <Ionicons name="alert-circle" size={14} color={E.coralInk} />
      <Txt variant="caption" color={E.coralInk} style={{ fontFamily: Font.bodyBold, flex: 1 }}>
        {text}
      </Txt>
    </View>
  );
}

/* ---------- Step 1: details ---------- */

function DetailsStep({ draft, set, errors }: StepProps) {
  const { isMobile } = useBreakpoint();
  // Dates depend on the visitor's clock: skip them in the static web render.
  const hydrated = useNow() !== null;
  return (
    <>
      <Panel>
        <SectionTitle title="Challenge name" />
        <TextInput
          value={draft.title}
          onChangeText={(v) => set({ title: v.slice(0, 48) })}
          placeholder="e.g. Kreuzberg vs Mitte Week"
          placeholderTextColor={E.inkFaint}
          style={[styles.input, errors.title && { borderColor: E.coral }]}
          maxLength={48}
        />
        <FieldError text={errors.title} />
      </Panel>

      <Panel>
        <SectionTitle title="When" hint="Runs between start and end count toward the score." />
        {hydrated && (
          <View style={[styles.split, isMobile && { flexDirection: 'column' }]}>
            <DateTimeField label="Starts" value={draft.startsAt} onChange={(d) => set({ startsAt: d })} />
            <DateTimeField label="Ends" value={draft.endsAt} onChange={(d) => set({ endsAt: d })} />
          </View>
        )}
        <FieldError text={errors.window} />
      </Panel>

      <Panel>
        <SectionTitle title="Scoring metric" hint="Team totals are added up from every member’s runs." />
        <OptionGrid columns={2}>
          {METRICS.map((m) => (
            <OptionCard
              key={m.key}
              label={m.label}
              hint={m.key === 'pace' ? 'Fastest team average wins' : m.hint}
              icon={m.icon as IconName}
              selected={draft.metric === m.key}
              onPress={() => set({ metric: m.key as Metric })}
              accent={E.violet}
            />
          ))}
        </OptionGrid>
      </Panel>
    </>
  );
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const TIME_PRESETS = [
  [6, 0],
  [7, 0],
  [12, 0],
  [18, 0],
  [20, 0],
  [22, 0],
] as const;

/** Day strip for the next two weeks + time presets and a ±15 min stepper. No native picker needed. */
export function DateTimeField({ label, value, onChange }: { label: string; value: Date; onChange: (d: Date) => void }) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Array.from({ length: 15 }, (_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    return d;
  });
  const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  const withDay = (d: Date) => {
    const next = new Date(d);
    next.setHours(value.getHours(), value.getMinutes(), 0, 0);
    onChange(next);
  };
  const withTime = (h: number, m: number) => {
    const next = new Date(value);
    next.setHours(h, m, 0, 0);
    onChange(next);
  };
  const shift = (mins: number) => onChange(new Date(value.getTime() + mins * MIN));

  return (
    <View style={styles.dt}>
      <View style={styles.dtHead}>
        <Txt variant="label" color={E.inkMuted}>
          {label}
        </Txt>
        <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }}>
          {`${WEEKDAYS[value.getDay()]} ${value.getDate()}.${value.getMonth() + 1} · ${fmtClock(value)}`}
        </Txt>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
        {days.map((d, i) => {
          const on = sameDay(d, value);
          return (
            <Pressable key={i} onPress={() => withDay(d)} style={[styles.day, on && styles.dayOn]} accessibilityState={{ selected: on }}>
              <Txt variant="label" color={on ? '#fff' : E.inkMuted}>
                {i === 0 ? 'Today' : WEEKDAYS[d.getDay()]}
              </Txt>
              <Txt variant="bodySm" color={on ? '#fff' : E.ink} style={{ fontFamily: Font.bodyHeavy }}>
                {d.getDate()}
              </Txt>
            </Pressable>
          );
        })}
      </ScrollView>
      <View style={styles.timeRow}>
        <View style={styles.stepperBox}>
          <Pressable onPress={() => shift(-15)} style={styles.timeBtn} accessibilityLabel="15 minutes earlier">
            <Ionicons name="remove" size={16} color={E.ink} />
          </Pressable>
          <Txt variant="bodySm" style={{ fontFamily: Font.bodyHeavy, minWidth: 48, textAlign: 'center' }}>
            {fmtClock(value)}
          </Txt>
          <Pressable onPress={() => shift(15)} style={styles.timeBtn} accessibilityLabel="15 minutes later">
            <Ionicons name="add" size={16} color={E.ink} />
          </Pressable>
        </View>
        {TIME_PRESETS.map(([h, m]) => {
          const on = value.getHours() === h && value.getMinutes() === m;
          return (
            <Pressable key={h} onPress={() => withTime(h, m)} style={[styles.preset, on && styles.presetOn]}>
              <Txt variant="caption" color={on ? E.onLime : E.ink} style={{ fontFamily: Font.bodyBold }}>
                {`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`}
              </Txt>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/* ---------- Step 2: teams ---------- */

function TeamsStep({ draft, set, errors }: StepProps) {
  const { isMobile } = useBreakpoint();
  const update = (i: number, patch: Partial<Team>) => set({ teams: draft.teams.map((t, j) => (j === i ? { ...t, ...patch } : t)) });
  return (
    <>
      <View style={[styles.split, isMobile && { flexDirection: 'column' }]}>
        {draft.teams.map((t, i) => (
          <TeamEditor key={t.id} team={t} taken={draft.teams[1 - i].color} onChange={(p) => update(i, p)} />
        ))}
      </View>
      <FieldError text={errors.teams} />
      <Panel style={{ gap: 10 }}>
        <SectionTitle title="On the map" hint="This is how each team’s runs will be drawn." />
        <View style={styles.mapPreview}>
          {draft.teams.map((t, i) => (
            <View key={t.id} style={[styles.previewLine, { top: 26 + i * 34 }]}>
              <View style={[styles.previewStroke, { backgroundColor: t.color }]} />
              <Txt variant="caption" raw style={{ fontFamily: Font.bodyBold }}>
                {t.name || 'Unnamed team'}
              </Txt>
            </View>
          ))}
        </View>
      </Panel>
    </>
  );
}

function TeamEditor({ team, taken, onChange }: { team: Team; taken: string; onChange: (p: Partial<Team>) => void }) {
  return (
    <Panel style={[{ flex: 1, borderTopWidth: 6, borderTopColor: team.color }]}>
      <Txt variant="label" color={E.inkMuted}>
        Team name
      </Txt>
      <TextInput
        value={team.name}
        onChangeText={(v) => onChange({ name: v.slice(0, 24) })}
        placeholder="Team name"
        placeholderTextColor={E.inkFaint}
        style={[styles.input, { color: team.color, fontFamily: Font.bodyBold }]}
        maxLength={24}
      />
      <Txt variant="label" color={E.inkMuted}>
        Colour
      </Txt>
      <View style={styles.swatches}>
        {TEAM_COLORS.map((c) => {
          const on = c === team.color;
          const used = c === taken;
          return (
            <Pressable
              key={c}
              onPress={() => onChange({ color: c })}
              disabled={used}
              accessibilityLabel={used ? 'Colour used by the other team' : 'Pick colour'}
              accessibilityState={{ selected: on, disabled: used }}
              style={[styles.swatch, { backgroundColor: c }, on && styles.swatchOn, used && { opacity: 0.25 }]}>
              {on && <Ionicons name="checkmark" size={16} color="#fff" />}
              {used && <Ionicons name="lock-closed" size={12} color="#fff" />}
            </Pressable>
          );
        })}
      </View>
    </Panel>
  );
}

/* ---------- Step 3: roster ---------- */

function RosterStep({ draft, set, errors }: StepProps) {
  const { isDesktop } = useBreakpoint();
  const [a, b] = draft.teams;
  const assign = (runnerId: string, teamId: string | null) => {
    const next = { ...draft.assignments };
    if (teamId) next[runnerId] = teamId;
    else delete next[runnerId];
    set({ assignments: next });
  };
  /** Shuffle everyone and deal them out alternately (mock: no skill balancing). */
  const autoBalance = () => {
    const ids = RUNNERS.map((r) => r.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    const next: Record<string, string> = {};
    ids.forEach((id, i) => (next[id] = i % 2 === 0 ? a.id : b.id));
    set({ assignments: next });
  };

  const unassigned = RUNNERS.filter((r) => !draft.assignments[r.id]);
  const members = (t: Team) => RUNNERS.filter((r) => draft.assignments[r.id] === t.id);

  return (
    <>
      <Panel style={styles.rosterBar}>
        <View style={{ flex: 1, minWidth: 200 }}>
          <Txt variant="md">Pick the squads</Txt>
          <Txt variant="caption" color={E.inkMuted}>
            Tap a colour next to someone to put them on that team, or let us split everyone at random.
          </Txt>
        </View>
        <Button label="Auto-balance" kind="ink" size="sm" icon="shuffle" onPress={autoBalance} />
        {Object.keys(draft.assignments).length > 0 && (
          <Button label="Clear" kind="ghost" size="sm" onPress={() => set({ assignments: {} })} />
        )}
      </Panel>
      <FieldError text={errors.roster} />

      <View style={[styles.rosterCols, !isDesktop && { flexDirection: 'column' }]}>
        <RosterColumn title="Not on a team" subtitle={`${unassigned.length} available`} color={E.inkFaint}>
          {unassigned.map((r) => (
            <RosterRow key={r.id} runner={r} teams={draft.teams} onAssign={(t) => assign(r.id, t)} />
          ))}
          {!unassigned.length && (
            <Txt variant="caption" color={E.inkMuted} style={{ padding: 8 }}>
              Everyone’s picked a side.
            </Txt>
          )}
        </RosterColumn>
        {[a, b].map((t) => (
          <RosterColumn key={t.id} title={t.name} subtitle={`${members(t).length} runners`} color={t.color} raw>
            {members(t).map((r) => (
              <RosterRow key={r.id} runner={r} teams={draft.teams} current={t.id} onAssign={(x) => assign(r.id, x)} />
            ))}
            {!members(t).length && (
              <Txt variant="caption" color={E.inkMuted} style={{ padding: 8 }}>
                No one yet.
              </Txt>
            )}
          </RosterColumn>
        ))}
      </View>
    </>
  );
}

function RosterColumn({
  title,
  subtitle,
  color,
  raw,
  children,
}: {
  title: string;
  subtitle: string;
  color: string;
  raw?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Panel style={styles.rosterCol}>
      <View style={[styles.colHead, { borderLeftColor: color }]}>
        <Txt variant="bodySm" raw={raw} style={{ fontFamily: Font.bodyHeavy }} numberOfLines={1}>
          {title}
        </Txt>
        <Txt variant="caption" color={E.inkMuted}>
          {subtitle}
        </Txt>
      </View>
      <View style={{ gap: 6 }}>{children}</View>
    </Panel>
  );
}

function RosterRow({
  runner,
  teams,
  current,
  onAssign,
}: {
  runner: Runner;
  teams: Team[];
  current?: string;
  onAssign: (teamId: string | null) => void;
}) {
  return (
    <View style={styles.rosterRow}>
      <Avatar name={runner.name} size={30} ring={teams.find((t) => t.id === current)?.color} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt variant="caption" raw style={{ fontFamily: Font.bodyBold }} numberOfLines={1}>
          {runner.name}
        </Txt>
        {runner.id === ME_ID && (
          <Txt variant="label" color={E.coralInk}>
            That’s you
          </Txt>
        )}
      </View>
      {teams.map((t) =>
        t.id === current ? null : (
          <Pressable
            key={t.id}
            onPress={() => onAssign(t.id)}
            accessibilityLabel={`Move ${runner.name} to ${t.name}`}
            style={[styles.assign, { backgroundColor: t.color }]}>
            <Ionicons name="add" size={14} color="#fff" />
          </Pressable>
        ),
      )}
      {current && (
        <Pressable onPress={() => onAssign(null)} accessibilityLabel={`Remove ${runner.name} from team`} style={styles.unassign}>
          <Ionicons name="close" size={14} color={E.inkMuted} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  split: { flexDirection: 'row', gap: 16 },
  input: {
    height: 48,
    paddingHorizontal: 16,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: E.lineStrong,
    backgroundColor: E.field,
    fontFamily: Font.body,
    fontSize: 15,
    color: E.ink,
    outlineStyle: 'none',
  } as object,
  error: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 10, borderRadius: 12, backgroundColor: E.coralSoft },

  stepper: { flexDirection: 'row', gap: 8 },
  compactTrack: { flexDirection: 'row', gap: 6 },
  compactSeg: { flex: 1, height: 5, borderRadius: 3, backgroundColor: E.inkTint },
  step: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepDot: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: E.inkTint },
  stepLine: { flex: 1, height: 2, borderRadius: 1, backgroundColor: E.line },

  dt: { flex: 1, minWidth: 0, gap: 10, padding: 12, borderRadius: 20, backgroundColor: E.lavenderBg, borderWidth: 1, borderColor: E.line },
  dtHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  day: { width: 52, alignItems: 'center', gap: 2, paddingVertical: 8, borderRadius: 14, backgroundColor: E.card, borderWidth: 1, borderColor: E.line },
  dayOn: { backgroundColor: E.inkFill, borderColor: E.inkFill },
  timeRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  stepperBox: { flexDirection: 'row', alignItems: 'center', gap: 4, padding: 3, borderRadius: Radius.full, backgroundColor: E.card, borderWidth: 1, borderColor: E.line },
  timeBtn: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: E.lavender },
  preset: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: Radius.full, backgroundColor: E.card, borderWidth: 1, borderColor: E.line },
  presetOn: { backgroundColor: E.lime, borderColor: E.lime },

  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  swatch: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  swatchOn: { borderWidth: 3, borderColor: E.card, boxShadow: '0px 0px 0px 2px rgba(13,14,21,0.6)' },
  mapPreview: { height: 96, borderRadius: 16, backgroundColor: E.ground, overflow: 'hidden' },
  previewLine: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  previewStroke: { width: 120, height: 5, borderRadius: 3 },

  rosterBar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  rosterCols: { flexDirection: 'row', gap: 16, alignItems: 'flex-start' },
  rosterCol: { flex: 1, width: '100%', padding: 12, gap: 10 },
  colHead: { paddingLeft: 10, borderLeftWidth: 4, gap: 2 },
  rosterRow: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 6, borderRadius: 14, backgroundColor: E.lavenderBg },
  assign: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  unassign: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: E.card },
});
