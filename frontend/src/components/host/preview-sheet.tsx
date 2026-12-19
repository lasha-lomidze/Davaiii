import { Ionicons } from '@expo/vector-icons';
import { Modal, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { FeedEvent } from '@/components/discover/data';
import { MobileEventCard } from '@/components/discover/mobile-discover';
import { type Draft, type Errors, validate } from '@/components/host/draft';
import { Txt } from '@/components/landing/ui';
import { E, Font, Radius } from '@/constants/electric';
import { Pressable, Text } from '@/i18n/ui';

/** The launch checklist, in the order the form asks for things. */
const CHECKS: { key: keyof Errors; label: string }[] = [
  { key: 'title', label: 'Name' },
  { key: 'vibe', label: 'Vibe' },
  { key: 'rundown', label: 'What to expect' },
  { key: 'date', label: 'Day' },
  { key: 'start', label: 'Start time' },
  { key: 'hood', label: 'Neighborhood' },
  { key: 'price', label: 'Price' },
];

/**
 * Phone preview of a draft: the exact Discover card, a launch checklist and
 * Keep editing / Launch actions. Sized to the screen so nothing is pushed out of view.
 */
export function PreviewSheet({
  visible,
  draft,
  event,
  now,
  onClose,
  onPublish,
}: {
  visible: boolean;
  draft: Draft;
  event: FeedEvent;
  now: Date;
  onClose: () => void;
  onPublish: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const errors = validate(draft, now);
  const issues = CHECKS.filter((c) => errors[c.key]);
  // Only list the steps that apply to this draft (Day only for a picked date, etc.).
  const shown = CHECKS.filter(
    (c) =>
      errors[c.key] ||
      (c.key !== 'date' && c.key !== 'start' && (c.key !== 'hood' || draft.mode !== 'remote') && (c.key !== 'price' || draft.cost !== 'free')),
  );
  const ready = issues.length === 0;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.wrap}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close preview" />
        <View style={[styles.sheet, { maxHeight: height - insets.top - 24, paddingBottom: Math.max(insets.bottom, 12) + 8 }]}>
          <View style={styles.handle} />
          <View style={styles.head}>
            <View style={{ flex: 1 }}>
              <Txt variant="md" style={{ fontSize: 19, lineHeight: 24 }}>
                Preview
              </Txt>
              <Txt variant="caption" color={E.inkMuted}>
                Exactly how it shows up in Discover
              </Txt>
            </View>
            <Pressable onPress={onClose} style={styles.close} accessibilityLabel="Close" hitSlop={8}>
              <Ionicons name="close" size={18} color={E.ink} />
            </Pressable>
          </View>

          <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
            <MobileEventCard e={event} preview />

            <View style={[styles.checklist, ready && styles.checklistReady]}>
              <View style={styles.inline}>
                <Ionicons name={ready ? 'rocket' : 'list'} size={15} color={ready ? E.limeInk : E.coralInk} />
                <Txt variant="caption" style={{ fontFamily: Font.bodyBold, flex: 1 }}>
                  {ready ? 'Ready to go live' : `${issues.length} thing${issues.length === 1 ? '' : 's'} left before launch`}
                </Txt>
              </View>
              {shown.map((c) => {
                const msg = errors[c.key];
                return (
                  <View key={c.key} style={styles.check}>
                    <View style={[styles.checkIcon, msg ? styles.checkTodo : styles.checkDone]}>
                      <Ionicons name={msg ? 'ellipse-outline' : 'checkmark'} size={11} color={msg ? E.coralInk : E.onLime} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Txt variant="caption" style={{ fontFamily: Font.bodyBold }} color={msg ? E.ink : E.inkMuted}>
                        {c.label}
                      </Txt>
                      {msg && (
                        <Txt variant="caption" color={E.coralInk} style={{ fontSize: 11 }}>
                          {msg}
                        </Txt>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          </ScrollView>

          <View style={styles.actions}>
            <Pressable onPress={onClose} style={styles.edit} accessibilityRole="button">
              <Text style={styles.editText}>Keep editing</Text>
            </Pressable>
            <Pressable onPress={onPublish} style={[styles.launch, !ready && styles.launchTodo]} accessibilityRole="button">
              <Ionicons name={ready ? 'flash' : 'create-outline'} size={16} color="#fff" />
              <Text style={styles.launchText}>{ready ? 'Launch it' : 'Fix & launch'}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(13, 14, 21, 0.5)' },
  sheet: {
    backgroundColor: E.lavenderBg,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 8,
  },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: E.lineStrong, marginBottom: 8 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingBottom: 10 },
  close: { width: 34, height: 34, borderRadius: 17, backgroundColor: E.lavender, alignItems: 'center', justifyContent: 'center' },
  body: { paddingHorizontal: 16, paddingBottom: 12, gap: 14 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  checklist: { gap: 10, padding: 14, borderRadius: 20, backgroundColor: E.card, borderWidth: 1, borderColor: E.line },
  checklistReady: { backgroundColor: E.limeSoft, borderColor: 'rgba(81, 102, 0, 0.2)' },
  check: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  checkIcon: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  checkDone: { backgroundColor: E.lime },
  checkTodo: { backgroundColor: E.coralSoft },
  actions: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 10, borderTopWidth: 1, borderTopColor: E.line },
  edit: {
    paddingHorizontal: 18,
    height: 50,
    borderRadius: Radius.full,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editText: { fontFamily: Font.bodyBold, fontSize: 14, color: E.ink },
  launch: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 50,
    borderRadius: Radius.full,
    backgroundColor: E.coralFill,
    boxShadow: '0px 8px 18px -6px rgba(219, 52, 23, 0.6)',
  },
  launchTodo: { backgroundColor: E.inkFill, boxShadow: 'none' },
  launchText: { fontFamily: Font.bodyBold, fontSize: 15, color: '#fff' },
});
