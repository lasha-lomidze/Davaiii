import { Ionicons } from '@expo/vector-icons';
import { Link, Slot, usePathname } from 'expo-router';
import { type PressableProps, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useInboxBadge } from '@/components/chat/data';
import { ThemedText } from '@/components/themed-text';
import { E, nativeMode } from '@/constants/electric';
import { TAB_BAR_HEIGHT, tabBarBottom } from '@/hooks/use-tab-bar-space';
import { useTheme } from '@/hooks/use-theme';
import { useLanguage } from '@/i18n/language';
import { Pressable } from '@/i18n/ui';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

function TabButton({
  label,
  to,
  icon,
  activeIcon,
  badge,
  prefix,
  ...props
}: PressableProps & { label: string; to: string; icon: IconName; activeIcon: IconName; badge?: number; /** Also active on sub-pages. */ prefix?: boolean }) {
  const theme = useTheme();
  const pathname = usePathname();
  const isFocused = pathname === to || (!!prefix && pathname.startsWith(`${to}/`));
  const color = isFocused ? theme.primary : theme.textSecondary;

  return (
    <Pressable {...props} style={styles.tab}>
      <View>
        <Ionicons name={isFocused ? activeIcon : icon} size={22} color={color} />
        {badge ? (
          <View style={[styles.badge, { backgroundColor: theme.primary }]}>
            <ThemedText style={styles.badgeText}>{badge}</ThemedText>
          </View>
        ) : null}
      </View>
      <ThemedText style={[styles.label, { color }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

function HostButton(props: PressableProps) {
  const theme = useTheme();
  return (
    <Pressable {...props} style={styles.hostSlot}>
      <View style={[styles.host, { backgroundColor: theme.primary }]}>
        <Ionicons name="add" size={32} color="#fff" />
      </View>
    </Pressable>
  );
}

export default function AppTabs() {
  const insets = useSafeAreaInsets();
  // A chat room has its own composer at the bottom, so the tab bar steps aside.
  const hideBar = usePathname().startsWith('/chat/');
  const inboxBadge = useInboxBadge();
  // "აღმოაჩინე" is too long for a tab, so the tab says "search".
  const ka = useLanguage() === 'ka';

  return (
    // Keep every screen below the status bar / notch / Dynamic Island.
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <Slot />
      {!hideBar && (
      <View
        style={[
          styles.bar,
          { backgroundColor: E.card, bottom: tabBarBottom(insets.bottom), height: TAB_BAR_HEIGHT },
        ]}>
        {/* Two equal halves keep the host button in the middle with an odd number of tabs. */}
        <View style={styles.half}>
          <Link href="/" asChild>
            <TabButton to="/" label="Feed" icon="flame-outline" activeIcon="flame" />
          </Link>
          <Link href="/discover" asChild>
            <TabButton to="/discover" label={ka ? 'ძიება' : 'Discover'} icon="compass-outline" activeIcon="compass" />
          </Link>
        </View>
        <Link href="/host" asChild>
          <HostButton />
        </Link>
        <View style={styles.half}>
          <Link href="/challenges" asChild>
            <TabButton to="/challenges" prefix label={ka ? 'რბოლა' : 'Challenges'} icon="trophy-outline" activeIcon="trophy" />
          </Link>
          <Link href="/inbox" asChild>
            <TabButton to="/inbox" label="Inbox" icon="chatbox-outline" activeIcon="chatbox" badge={inboxBadge} />
          </Link>
          <Link href="/you" asChild>
            <TabButton to="/you" label="You" icon="person-circle-outline" activeIcon="person-circle" />
          </Link>
        </View>
      </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: E.canvas },
  bar: {
    position: 'absolute',
    left: 12,
    right: 12,
    height: 68,
    borderRadius: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: E.line,
    shadowColor: '#000',
    shadowOpacity: nativeMode === 'dark' ? 0.5 : 0.1,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  label: { fontSize: 11, lineHeight: 15, fontWeight: '600' },
  badge: {
    position: 'absolute',
    top: -4,
    right: -8,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '700', lineHeight: 14 },
  half: { flex: 1, flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch' },
  hostSlot: { width: 72, alignItems: 'center' },
  host: {
    width: 64,
    height: 64,
    borderRadius: 32,
    marginTop: -28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: E.canvas,
  },
});
