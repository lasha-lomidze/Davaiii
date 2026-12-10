import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState, useSyncExternalStore } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { cityInfo, publishEvent } from '@/components/discover/data';
import { FeedCard } from '@/components/discover/feed-card';
import { registerGeo } from '@/components/discover/geo';
import {
  clearDraft,
  type Draft,
  EMPTY_DRAFT,
  geoFor,
  progress,
  saveDraft,
  toEvent,
  useSavedDraft,
  validate,
} from '@/components/host/draft';
import { Basics, Guestlist, WhenWhere } from '@/components/host/sections';
import { Footer } from '@/components/landing/footer';
import { Avatar, Button, Card, Chip, Container, Txt, useBreakpoint } from '@/components/landing/ui';
import { E, Font, Glow, Radius } from '@/constants/electric';
import { BottomTabInset } from '@/constants/theme';
import { useCity } from '@/hooks/use-neighborhood';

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

function isPristine(d: Draft) {
  return JSON.stringify(d) === JSON.stringify(EMPTY_DRAFT);
}

export default function HostScreen() {
  const { isDesktop, gutter } = useBreakpoint();
  const [city] = useCity();
  const now = useNow();
  const saved = useSavedDraft();
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [tried, setTried] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  // A neighborhood from another city is meaningless: drop it when the city changes.
  if (draft.hood && draft.mode !== 'remote' && !cityInfo(city).hoods.includes(draft.hood)) {
    setDraft({ ...draft, hood: null });
  }

  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const errors = tried ? validate(draft, now) : {};
  const errorCount = Object.keys(errors).length;
  const prog = progress(draft);
  const preview = toEvent(draft, city, now);

  const flash = (text: string) => {
    setNote(text);
    setTimeout(() => setNote(null), 2200);
  };

  const onSaveDraft = () => flash(saveDraft(draft) ? 'Draft saved' : 'Couldn’t save on this device');

  const onPublish = () => {
    const at = new Date();
    const errs = validate(draft, at);
    if (Object.keys(errs).length) {
      setTried(true);
      setPreviewOpen(false);
      return;
    }
    const id = `you-${Date.now().toString(36)}`;
    publishEvent(toEvent(draft, city, at, id));
    registerGeo(id, geoFor(draft, city));
    clearDraft();
    setDraft(EMPTY_DRAFT);
    setTried(false);
    router.push({ pathname: '/event/[id]', params: { id, created: '1' } });
  };

  const restore = saved && isPristine(draft) && (
    <View style={styles.restore}>
      <Ionicons name="document-text-outline" size={18} color={E.violetInk} />
      <Txt variant="bodySm" style={{ flex: 1 }}>
        You have a saved draft{saved.title ? `: “${saved.title}”` : ''}.
      </Txt>
      <Button label="Restore" kind="ink" size="sm" onPress={() => setDraft(saved)} />
      <Pressable onPress={clearDraft} accessibilityLabel="Discard draft">
        <Txt variant="caption" color={E.inkMuted} style={{ textDecorationLine: 'underline' }}>
          Discard
        </Txt>
      </Pressable>
    </View>
  );

  const sectionProps = { draft, set, errors };

  /* ---------- Desktop ---------- */
  if (isDesktop) {
    return (
      <ScrollView style={styles.root}>
        <Container style={{ paddingTop: 36, gap: 24 }}>
          <View style={styles.header}>
            <View style={{ gap: 12, flexShrink: 1 }}>
              <Chip label={`Spontaneous mode · ${city}`} tone="live" dot style={{ alignSelf: 'flex-start' }} />
              <Txt variant="hero">
                Host a Davai in <Txt variant="hero" color={E.coralFill}>2 Minutes</Txt>
              </Txt>
              <Txt variant="bodyXl" color={E.inkMuted}>
                Spontaneous invites expire in 48 hours. Keep it intimate, visceral, and unscripted.
              </Txt>
            </View>
            <ProgressCard done={prog.done} total={prog.total} />
          </View>

          {restore}

          <View style={styles.columns}>
            <View style={styles.main}>
              <Basics {...sectionProps} />
              <WhenWhere {...sectionProps} city={city} />
              <Guestlist {...sectionProps} />
            </View>

            <View style={styles.side}>
              <Card style={styles.mirror}>
                <View style={styles.between}>
                  <View style={styles.inline}>
                    <View style={styles.liveDot} />
                    <Txt variant="label">Live Discover feed mirror</Txt>
                  </View>
                  <Txt variant="label" color={E.inkFaint}>
                    Updates as you type
                  </Txt>
                </View>
                <FeedCard item={preview} preview />
              </Card>

              <PublishCard
                draft={draft}
                city={city}
                errorCount={errorCount}
                note={note}
                onSave={onSaveDraft}
                onPublish={onPublish}
              />
            </View>
          </View>
        </Container>
        <Footer />
      </ScrollView>
    );
  }

  /* ---------- Mobile / tablet ---------- */
  return (
    <View style={styles.root}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 110 + (Platform.OS === 'web' ? 0 : BottomTabInset) }}>
        <View style={[styles.mHeader, { paddingHorizontal: gutter }]}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            style={styles.roundBtn}
            accessibilityLabel="Back">
            <Ionicons name="chevron-back" size={20} color={E.ink} />
          </Pressable>
          <Txt variant="md">Create Invite</Txt>
          <Avatar name="You" size={36} ring={E.lime} />
        </View>

        <View style={{ paddingHorizontal: gutter, gap: 28 }}>
          <View style={styles.mIntro}>
            <View style={{ flex: 1, gap: 4 }}>
              <Txt variant="xl">
                Set the <Txt variant="xl" color={E.coralFill}>vibe</Txt>
              </Txt>
              <Txt variant="caption" color={E.inkMuted}>
                Hosting in {city} · invites expire in 48 h
              </Txt>
            </View>
            <ProgressCard done={prog.done} total={prog.total} compact />
          </View>

          {restore}
          {errorCount > 0 && <ErrorBanner count={errorCount} />}

          <Basics {...sectionProps} compact />
          <View style={styles.divider} />
          <WhenWhere {...sectionProps} city={city} compact />
          <View style={styles.divider} />
          <Guestlist {...sectionProps} compact />

          <Pressable onPress={onSaveDraft} style={styles.mSave}>
            <Ionicons name={note ? 'checkmark-circle' : 'bookmark-outline'} size={16} color={E.inkMuted} />
            <Txt variant="bodySm" color={E.inkMuted} style={{ fontFamily: Font.bodyBold }}>
              {note ?? 'Save as draft'}
            </Txt>
          </Pressable>
        </View>
      </ScrollView>

      <View style={[styles.bar, { bottom: Platform.OS === 'web' ? 0 : BottomTabInset, paddingHorizontal: gutter }]}>
        <Button label="Preview" kind="ghost" icon="eye-outline" onPress={() => setPreviewOpen(true)} />
        <Button label="Launch Davai" kind="primary" icon="flash" onPress={onPublish} style={{ flex: 1 }} />
      </View>

      <Modal visible={previewOpen} transparent animationType="fade" onRequestClose={() => setPreviewOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setPreviewOpen(false)} accessibilityLabel="Close preview" />
        <View pointerEvents="box-none" style={styles.sheetWrap}>
          <View style={styles.sheet}>
            <View style={styles.between}>
              <Txt variant="md">How it looks in the feed</Txt>
              <Pressable onPress={() => setPreviewOpen(false)} accessibilityLabel="Close">
                <Ionicons name="close" size={22} color={E.ink} />
              </Pressable>
            </View>
            <FeedCard item={preview} preview />
            <Button label="Looks good, launch it" kind="primary" icon="flash" onPress={onPublish} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

function ProgressCard({ done, total, compact }: { done: number; total: number; compact?: boolean }) {
  const ready = done === total;
  return (
    <View style={[styles.progress, compact && { padding: 10 }]}>
      <View style={[styles.progressIcon, ready && { backgroundColor: E.lime }]}>
        <Ionicons name={ready ? 'rocket' : 'flag-outline'} size={compact ? 14 : 16} color={E.ink} />
      </View>
      <View style={{ gap: 6, minWidth: compact ? 70 : 120 }}>
        <Txt variant="caption" style={{ fontFamily: Font.bodyBold }}>
          {ready ? 'Ready to launch' : `${done} of ${total} ready`}
        </Txt>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${(done / total) * 100}%` }, ready && { backgroundColor: E.limeInk }]} />
        </View>
      </View>
    </View>
  );
}

function ErrorBanner({ count }: { count: number }) {
  return (
    <View style={styles.errorBanner}>
      <Ionicons name="alert-circle" size={16} color={E.coralInk} />
      <Txt variant="caption" color={E.coralInk} style={{ fontFamily: Font.bodyBold, flex: 1 }}>
        {count === 1 ? 'One thing needs your attention' : `${count} things need your attention`} before launching.
      </Txt>
    </View>
  );
}

function PublishCard({
  draft,
  city,
  errorCount,
  note,
  onSave,
  onPublish,
}: {
  draft: Draft;
  city: string;
  errorCount: number;
  note: string | null;
  onSave: () => void;
  onPublish: () => void;
}) {
  const reach = draft.mode === 'remote' ? 'everyone in the city' : `people near ${draft.hood ?? city}`;
  const rsvpMin = draft.instant ? 6 + Math.round(draft.capacity / 2) : 12 + draft.capacity;
  return (
    <Card style={styles.publish}>
      <View style={styles.inline}>
        <Ionicons name="radio-outline" size={16} color={E.violetInk} />
        <Txt variant="caption" color={E.inkMuted} style={{ flex: 1 }}>
          Goes live instantly on the radar for {reach}.
        </Txt>
        <Chip label="Instant ping" tone="live" />
      </View>

      {errorCount > 0 && <ErrorBanner count={errorCount} />}

      <View style={styles.publishRow}>
        <Button label={note ?? 'Save Draft'} kind="ghost" icon={note ? 'checkmark' : 'bookmark-outline'} onPress={onSave} />
        <Button label="Publish & Go Live" kind="primary" size="lg" icon="flash" onPress={onPublish} style={{ flex: 1 }} />
      </View>
      <Txt variant="caption" color={E.inkFaint} style={{ textAlign: 'center' }}>
        By publishing you agree to the Davai Safety Guidelines. Invites expire after 48 hours.
      </Txt>

      <View style={styles.rsvp}>
        <Ionicons name="time-outline" size={16} color={E.coralInk} />
        <Txt variant="caption" style={{ fontFamily: Font.bodyBold, flex: 1 }}>
          Estimated time to fill
        </Txt>
        <Txt variant="label" color={E.coralInk}>
          ~{rsvpMin} minutes
        </Txt>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: E.canvas },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },

  header: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 24 },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: 28, paddingBottom: 48 },
  main: { flex: 1, minWidth: 0, gap: 20 },
  side: {
    width: 380,
    gap: 16,
    ...(Platform.OS === 'web' ? { position: 'sticky' as 'relative', top: 16 } : null),
  },
  mirror: { padding: 14, gap: 12 },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: E.coralFill },
  publish: { padding: 20, gap: 14 },
  publishRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  rsvp: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: E.line,
  },

  progress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: Radius.lg,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
    boxShadow: Glow.card,
  },
  progressIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: E.inkTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: { height: 6, borderRadius: 3, backgroundColor: E.inkTint, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3, backgroundColor: E.coralFill },

  restore: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: Radius.lg,
    backgroundColor: E.violetSoft,
    flexWrap: 'wrap',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: Radius.md,
    backgroundColor: E.coralSoft,
  },

  mHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12 },
  roundBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mIntro: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  divider: { height: 1, backgroundColor: E.line },
  mSave: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 8 },
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderTopWidth: 1,
    borderTopColor: E.line,
    boxShadow: '0 -8px 24px rgba(13, 14, 21, 0.06)',
  },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(13, 14, 21, 0.45)' },
  sheetWrap: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end' },
  sheet: {
    gap: 14,
    padding: 18,
    paddingBottom: 28,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    backgroundColor: E.canvas,
  },
});
