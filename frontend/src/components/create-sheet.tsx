import { Ionicons } from '@expo/vector-icons';
import { type Href, router } from 'expo-router';
import { Modal, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isLive } from '@/components/challenges/scoring';
import { useChallenges } from '@/components/challenges/store';
import { type IconName, PulseDot, Txt } from '@/components/landing/ui';
import { E, Font, Radius } from '@/constants/electric';
import { Pressable } from '@/i18n/ui';

const OPTIONS: { href: Href; title: string; body: string; icon: IconName; bg: string; fg: string }[] = [
  {
    href: '/host',
    title: 'Host an event',
    body: 'A spontaneous meetup on the Discover feed',
    icon: 'sparkles',
    bg: E.coralFill,
    fg: '#fff',
  },
  {
    href: '/challenges/quick',
    title: 'Host a Davai run',
    body: 'Quick challenge with friends: share a code, go',
    icon: 'flash',
    bg: E.lime,
    fg: E.onLime,
  },
  {
    href: '/challenges/team',
    title: 'Team challenge',
    body: 'Red vs Blue, every run on one shared map',
    icon: 'people',
    bg: E.violet,
    fg: '#fff',
  },
];

/** Phone: what the centre + button opens. One place to start anything. */
export function CreateSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const live = useChallenges().filter((c) => c.status === 'active');
  const running = live.reduce((n, c) => n + c.runs.filter(isLive).length, 0);

  const go = (href: Href) => {
    onClose();
    router.push(href);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
        <View style={styles.handle} />
        <View style={styles.head}>
          <Txt variant="lg">Create</Txt>
          <Pressable onPress={onClose} style={styles.close} accessibilityLabel="Close">
            <Ionicons name="close" size={18} color={E.ink} />
          </Pressable>
        </View>

        <View style={{ gap: 10 }}>
          {OPTIONS.map((o) => (
            <Pressable
              key={o.title}
              onPress={() => go(o.href)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.option, pressed && { backgroundColor: E.hover }]}>
              <View style={[styles.icon, { backgroundColor: o.bg }]}>
                <Ionicons name={o.icon} size={20} color={o.fg} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }}>
                  {o.title}
                </Txt>
                <Txt variant="caption" color={E.inkMuted}>
                  {o.body}
                </Txt>
              </View>
              <Ionicons name="chevron-forward" size={18} color={E.inkFaint} />
            </Pressable>
          ))}
        </View>

        <Pressable onPress={() => go('/challenges')} style={styles.all} accessibilityRole="link">
          <Ionicons name="trophy-outline" size={18} color={E.ink} />
          <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold, flex: 1 }}>
            Your challenges
          </Txt>
          {live.length > 0 && (
            <View style={styles.livePill}>
              <PulseDot color={E.onLime} size={6} />
              <Txt variant="label" color={E.onLime}>
                {running > 0 ? `${running} running` : `${live.length} live`}
              </Txt>
            </View>
          )}
          <Ionicons name="chevron-forward" size={18} color={E.inkFaint} />
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(9, 8, 15, 0.45)' },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    gap: 14,
    paddingHorizontal: 16,
    paddingTop: 8,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: E.canvas,
  },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: E.lineStrong, marginBottom: 2 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  close: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: E.inkTint },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 22,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
  },
  icon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  all: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: Radius.full,
    backgroundColor: E.lavender,
  },
  livePill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, paddingVertical: 4, borderRadius: Radius.full, backgroundColor: E.lime },
});
