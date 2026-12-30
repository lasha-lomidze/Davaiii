import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { type ComponentRef, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cityInfo, publishEvent } from '@/components/discover/data';
import { FeedCard } from '@/components/discover/feed-card';
import { registerGeo } from '@/components/discover/geo';
import {
  clearDraft,
  type Draft,
  EMPTY_DRAFT,
  type Errors,
  geoFor,
  saveDraft,
  toEvent,
  useSavedDraft,
  validate,
} from '@/components/host/draft';
import {
  firstStepWithError,
  LAST_STEP,
  StepHead,
  StepIdea,
  type StepProps,
  StepReview,
  STEPS,
  StepWhen,
  StepWhere,
  StepWho,
} from '@/components/host/wizard';
import { scrollStepIntoView } from '@/components/host/scroll';
import { Footer } from '@/components/landing/footer';
import { Button, Card, Chip, Container, Txt, useBreakpoint } from '@/components/landing/ui';
import { PageTitle } from '@/components/page-title';
import { E, Font, Glow, Radius } from '@/constants/electric';
import { useCity, useNeighborhood } from '@/hooks/use-neighborhood';
import { Pressable } from '@/i18n/ui';

/** Current minute on the client (0 during server render, so static HTML stays deterministic). */
const subscribeMinute = (cb: () => void) => {
  const t = setInterval(cb, 30_000);
  return () => clearInterval(t);
};
const currentMinute = () => Math.floor(Date.now() / 60_000);
function useNow() {
  const minute = useSyncExternalStore(subscribeMinute, currentMinute, () => 0);
  return new Date(minute * 60_000);
}

const isPristine = (d: Draft) => JSON.stringify(d) === JSON.stringify(EMPTY_DRAFT);

/** RN Web passes `dataSet` through as data-* attributes; motion lives in global.css ([data-host]). */
const ds = (host: string) => ({ dataSet: { host } }) as object;

function HostScreenPage() {
  const { isDesktop, gutter } = useBreakpoint();
  const [city] = useCity();
  const [myHood] = useNeighborhood();
  const now = useNow();
  const saved = useSavedDraft();
  const insets = useSafeAreaInsets();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const wizardTop = useRef<ComponentRef<typeof View>>(null);

  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(0);
  /** Steps where "Next" was pressed with something missing: only those show their errors. */
  const [tried, setTried] = useState<number[]>([]);
  const [autoSaved, setAutoSaved] = useState(false);

  // A neighborhood from another city is meaningless: drop it when the city changes.
  if (draft.hood && draft.mode !== 'remote' && !cityInfo(city).hoods.includes(draft.hood)) {
    setDraft({ ...draft, hood: null });
  }

  // Quietly keep a draft while they type, so nothing is ever lost.
  useEffect(() => {
    if (isPristine(draft)) return;
    const t = setTimeout(() => setAutoSaved(saveDraft(draft)), 700);
    return () => clearTimeout(t);
  }, [draft]);

  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const all = validate(draft, now);
  const errors: Errors = {};
  for (const i of tried) for (const k of STEPS[i].keys) if (all[k]) errors[k] = all[k];
  const stepOk = STEPS[step].keys.every((k) => !all[k]);
  const allOk = Object.keys(all).length === 0;
  const preview = toEvent(draft, city, now);

  const goTo = (n: number) => {
    setStep(n);
    setReached((r) => Math.max(r, n));
    // Desktop: line the steps card up with the top of the screen (only if it has scrolled away),
    // never the page header above it. Phones: back to the top, where the step starts.
    if (!scrollStepIntoView(isDesktop ? wizardTop.current : null)) scroll.current?.scrollTo({ y: 0, animated: true });
  };

  const next = () => {
    if (!stepOk) {
      setTried((t) => (t.includes(step) ? t : [...t, step]));
      return;
    }
    goTo(Math.min(LAST_STEP, step + 1));
  };

  const back = () => (step > 0 ? goTo(step - 1) : router.canGoBack() ? router.back() : router.replace('/'));

  const onPublish = () => {
    const at = new Date();
    const errs = validate(draft, at);
    const bad = firstStepWithError(errs);
    if (bad >= 0) {
      setTried(STEPS.map((_, i) => i));
      goTo(bad);
      return;
    }
    const id = `you-${Date.now().toString(36)}`;
    publishEvent(toEvent(draft, city, at, id));
    registerGeo(id, geoFor(draft, city));
    clearDraft();
    setDraft(EMPTY_DRAFT);
    router.push({ pathname: '/event/[id]', params: { id, created: '1' } });
  };

  const restore = saved && isPristine(draft) && (
    <View style={styles.restore} {...ds('reveal')}>
      <Ionicons name="document-text-outline" size={18} color={E.violetInk} />
      <Txt variant="bodySm" style={{ flex: 1, minWidth: 160 }}>
        Pick up where you left off{saved.title ? `: “${saved.title}”` : ''}?
      </Txt>
      <Button label="Continue" kind="ink" size="sm" onPress={() => setDraft(saved)} />
      <Pressable onPress={clearDraft} accessibilityLabel="Discard draft">
        <Txt variant="caption" color={E.inkMuted} style={{ textDecorationLine: 'underline' }}>
          Start fresh
        </Txt>
      </Pressable>
    </View>
  );

  const props: StepProps = { draft, set, errors, compact: !isDesktop, city, now };
  const body = [
    <StepIdea key="idea" {...props} onNext={next} />,
    <StepWhen key="when" {...props} />,
    <StepWhere key="where" {...props} myHood={myHood} />,
    <StepWho key="who" {...props} />,
    <StepReview key="review" {...props} goTo={goTo} />,
  ][step];

  const isLast = step === LAST_STEP;
  const nextLabel = isLast ? 'Launch Davai' : step === LAST_STEP - 1 ? 'Review' : `Next: ${STEPS[step + 1].label}`;
  const onPrimary = isLast ? onPublish : next;
  const skip = !isLast && step > 0 && allOk && (
    <Pressable onPress={() => goTo(LAST_STEP)} hitSlop={8}>
      <Txt variant="caption" color={E.inkMuted} style={{ fontFamily: Font.bodyBold, textDecorationLine: 'underline' }}>
        Skip to review
      </Txt>
    </Pressable>
  );
  const savedNote = autoSaved && !isPristine(draft) && (
    <View style={styles.inline}>
      <Ionicons name="cloud-done-outline" size={14} color={E.inkFaint} />
      <Txt variant="caption" color={E.inkFaint}>
        Saved automatically
      </Txt>
    </View>
  );

  const content = (
    <View key={step} style={{ gap: 24 }} {...ds('step')}>
      <StepHead step={step} />
      {body}
    </View>
  );

  /* ---------- Desktop ---------- */
  if (isDesktop) {
    return (
      <ScrollView ref={scroll} style={styles.root}>
        <Container style={{ paddingTop: 36, gap: 24 }}>
          <View style={{ gap: 12 }}>
            <Chip label={`Spontaneous mode · ${city}`} tone="live" dot style={{ alignSelf: 'flex-start' }} />
            <Txt variant="hero">
              Host a Davai in <Txt variant="hero" color={E.coralFill}>2 Minutes</Txt>
            </Txt>
            <Txt variant="bodyXl" color={E.inkMuted}>
              No pressure. Five quick steps, and only the first one really needs you.
            </Txt>
          </View>

          {restore}

          <View style={styles.columns}>
            <Card style={styles.wizard}>
              <View ref={wizardTop} style={styles.anchor} {...ds('anchor')} />
              <StepRail step={step} reached={reached} onJump={goTo} />
              {content}
              <View style={styles.nav} {...ds('nav')}>
                {step > 0 ? (
                  <Pressable
                    onPress={back}
                    accessibilityRole="button"
                    {...ds('back')}
                    style={(state) => [styles.back, (state as { hovered?: boolean }).hovered && styles.backHover]}>
                    <Ionicons name="arrow-back" size={16} color={E.inkMuted} />
                    <Txt variant="bodySm" color={E.inkMuted} style={{ fontFamily: Font.bodyBold }}>
                      Back
                    </Txt>
                  </Pressable>
                ) : (
                  <View style={styles.navStepTag}>
                    <Txt variant="caption" color={E.inkFaint} style={{ fontFamily: Font.bodyBold }}>
                      Step {step + 1} of {STEPS.length}
                    </Txt>
                  </View>
                )}
                <View style={styles.navMid}>
                  {skip}
                  {savedNote}
                </View>
                <Button label={nextLabel} kind="primary" icon={isLast ? 'rocket' : 'arrow-forward'} onPress={onPrimary} />
              </View>
            </Card>

            <View style={styles.side}>
              <Card style={styles.mirror}>
                <View style={styles.between}>
                  <View style={styles.inline}>
                    <View style={styles.liveDot} />
                    <Txt variant="label">Live preview</Txt>
                  </View>
                  <Txt variant="label" color={E.inkFaint}>
                    Updates as you go
                  </Txt>
                </View>
                <FeedCard item={preview} preview />
              </Card>
              <Reassurance />
            </View>
          </View>
        </Container>
        <Footer />
      </ScrollView>
    );
  }

  /* ---------- Phone / tablet ---------- */
  const barBottom = Platform.OS === 'web' ? 12 : Math.max(insets.bottom, 12);
  return (
    <View style={styles.root}>
      <ScrollView
        ref={scroll}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: gutter, paddingTop: 14, paddingBottom: 110 + barBottom, gap: 20 }}>
        <View style={styles.mHeader}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            hitSlop={10}
            style={styles.mClose}
            accessibilityLabel="Close">
            <Ionicons name="close" size={20} color={E.ink} />
          </Pressable>
          <Txt variant="md" style={{ flex: 1 }}>
            Host a Davai
          </Txt>
          <Txt variant="label" color={E.inkFaint}>
            Step {step + 1} of {STEPS.length}
          </Txt>
        </View>
        <Segments step={step} reached={reached} onJump={goTo} />
        {restore}
        {content}
        <View style={styles.mFoot}>
          {skip}
          {savedNote}
        </View>
      </ScrollView>

      <View style={[styles.bar, { paddingHorizontal: gutter, paddingBottom: barBottom }]}>
        {step > 0 && (
          <Pressable onPress={back} style={styles.barBack} accessibilityRole="button" accessibilityLabel="Back">
            <Ionicons name="arrow-back" size={18} color={E.ink} />
          </Pressable>
        )}
        <Pressable
          onPress={onPrimary}
          accessibilityRole="button"
          {...ds('cta')}
          style={({ pressed }) => [styles.barNext, pressed && { transform: [{ scale: 0.98 }] }]}>
          <Txt variant="bodySm" color="#fff" style={{ fontFamily: Font.bodyHeavy }}>
            {nextLabel}
          </Txt>
          <Ionicons name={isLast ? 'rocket' : 'arrow-forward'} size={16} color="#fff" />
        </Pressable>
      </View>
    </View>
  );
}

/** Desktop: numbered steps with labels; finished ones get a check and can be revisited. */
function StepRail({ step, reached, onJump }: { step: number; reached: number; onJump: (n: number) => void }) {
  return (
    <View style={styles.rail}>
      {STEPS.map((s, i) => {
        const current = i === step;
        const done = i < step || (i <= reached && i !== step);
        const reachable = i <= reached;
        return (
          <View key={s.label} style={styles.railItem}>
            {i > 0 && <View style={[styles.railLine, i <= reached && styles.railLineOn]} {...ds('rail')} />}
            <Pressable
              onPress={() => reachable && onJump(i)}
              disabled={!reachable}
              accessibilityLabel={s.label}
              accessibilityState={{ selected: current, disabled: !reachable }}
              style={styles.railHit}>
              <View style={[styles.railDot, done && styles.railDotDone, current && styles.railDotOn]} {...ds('dot')}>
                {done && !current ? (
                  <Ionicons name="checkmark" size={14} color={E.onLime} />
                ) : (
                  <Ionicons name={s.icon} size={14} color={current ? '#fff' : E.inkFaint} />
                )}
              </View>
              <Txt
                variant="caption"
                color={current ? E.ink : reachable ? E.inkMuted : E.inkFaint}
                style={{ fontFamily: current ? Font.bodyHeavy : Font.bodyBold }}>
                {s.label}
              </Txt>
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

/** Phone: a slim segmented progress bar (tap a filled one to go back). */
function Segments({ step, reached, onJump }: { step: number; reached: number; onJump: (n: number) => void }) {
  return (
    <View style={{ gap: 8 }}>
      <View style={styles.segments}>
        {STEPS.map((s, i) => (
          <Pressable
            key={s.label}
            onPress={() => i <= reached && onJump(i)}
            disabled={i > reached}
            hitSlop={{ top: 10, bottom: 10 }}
            accessibilityLabel={s.label}
            style={styles.segmentHit}>
            <View style={styles.segment}>
              <View style={[styles.segmentFill, { width: i <= step ? '100%' : '0%' }]} {...ds('seg')} />
            </View>
          </Pressable>
        ))}
      </View>
      <Txt variant="label" color={E.coralInk}>
        {STEPS[step].label}
      </Txt>
    </View>
  );
}

function Reassurance() {
  const items: { icon: React.ComponentProps<typeof Ionicons>['name']; text: string }[] = [
    { icon: 'create-outline', text: 'Edit or cancel anytime, even after launching' },
    { icon: 'lock-closed-outline', text: 'Your exact spot is only shown to guests' },
    { icon: 'hourglass-outline', text: 'Invites expire by themselves after 48 hours' },
    { icon: 'cloud-done-outline', text: 'Your draft saves automatically' },
  ];
  return (
    <Card style={styles.reassure}>
      <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }}>
        Hosting is easy
      </Txt>
      {items.map((it) => (
        <View key={it.text} style={styles.inline}>
          <View style={styles.reassureIcon}>
            <Ionicons name={it.icon} size={14} color={E.limeInk} />
          </View>
          <Txt variant="caption" color={E.inkMuted} style={{ flex: 1 }}>
            {it.text}
          </Txt>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: E.canvas },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },

  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: 28, paddingBottom: 48 },
  wizard: { flex: 1, minWidth: 0, padding: 28, gap: 28 },
  side: {
    width: 380,
    gap: 16,
    ...(Platform.OS === 'web' ? { position: 'sticky' as 'relative', top: 16 } : null),
  },
  mirror: { padding: 14, gap: 12 },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: E.coralFill },
  // Zero-height marker at the very top of the card: where "Next" scrolls to.
  anchor: { position: 'absolute', top: 0, left: 0, height: 0, width: 0 },
  // A slim frosted pill that floats just above the bottom of the screen while the step is taller
  // than the window, so Back / Next are always one click away.
  nav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: 6,
    paddingLeft: 8,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: E.line,
    backgroundColor: E.navBg,
    backdropFilter: 'saturate(180%) blur(14px)',
    zIndex: 2,
    ...(Platform.OS === 'web' ? { position: 'sticky' as 'relative', bottom: 16 } : null),
  },
  navMid: { flex: 1, alignItems: 'center', gap: 4 },
  navStepTag: { paddingHorizontal: 12 },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 44,
    paddingHorizontal: 16,
    borderRadius: Radius.full,
  },
  backHover: { backgroundColor: E.inkTint },

  rail: { flexDirection: 'row', alignItems: 'flex-start' },
  railItem: { flex: 1, alignItems: 'center' },
  railHit: { alignItems: 'center', gap: 6, zIndex: 1 },
  railLine: { position: 'absolute', top: 15, right: '50%', width: '100%', height: 2, backgroundColor: E.line },
  railLineOn: { backgroundColor: E.limeInk },
  railDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: E.inkTint,
    borderWidth: 3,
    borderColor: E.card,
  },
  railDotDone: { backgroundColor: E.lime },
  railDotOn: { backgroundColor: E.coralFill, boxShadow: Glow.coral },

  reassure: { padding: 18, gap: 12 },
  reassureIcon: { width: 26, height: 26, borderRadius: 13, backgroundColor: E.limeSoft, alignItems: 'center', justifyContent: 'center' },

  restore: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: Radius.lg,
    backgroundColor: E.violetSoft,
    flexWrap: 'wrap',
  },

  mHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  mClose: { width: 36, height: 36, borderRadius: 18, backgroundColor: E.inkTint, alignItems: 'center', justifyContent: 'center' },
  mFoot: { alignItems: 'center', gap: 8 },
  segments: { flexDirection: 'row', gap: 6 },
  segmentHit: { flex: 1 },
  segment: { height: 6, borderRadius: 3, backgroundColor: E.inkTint, overflow: 'hidden' },
  segmentFill: { height: '100%', borderRadius: 3, backgroundColor: E.coralFill },

  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 12,
    backgroundColor: E.navBg,
    backdropFilter: 'saturate(180%) blur(16px)',
    borderTopWidth: 1,
    borderTopColor: E.line,
  },
  barBack: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: E.inkTint,
  },
  barNext: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 52,
    borderRadius: Radius.full,
    backgroundColor: E.coralFill,
    boxShadow: Glow.coral,
  },
});

export default function HostScreen() {
  return (
    <>
      <PageTitle title="Host a Davai" />
      <HostScreenPage />
    </>
  );
}
