import { Ionicons } from '@expo/vector-icons';
import { Link, Slot, usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, type PressableProps, StyleSheet, useWindowDimensions, View } from 'react-native';

import { useInboxBadge } from '@/components/chat/data';
import { cityInfo, neighborhoodOptions } from '@/components/discover/data';
import { Dropdown } from '@/components/dropdown';
import { LanguageToggle } from '@/components/language-toggle';
import { NotificationBell } from '@/components/notification-bell';
import { QuickSearch } from '@/components/quick-search';
import { ThemedText } from '@/components/themed-text';
import { ThemeToggle } from '@/components/theme-toggle';
import { E } from '@/constants/electric';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useLocation, setNeighborhood } from '@/hooks/use-neighborhood';
import { useMe } from '@/hooks/use-me';
import { useTheme } from '@/hooks/use-theme';
import { useLanguage } from '@/i18n/language';
import { Pressable } from '@/i18n/ui';
import { useSession } from '@/lib/auth-client';

function NavLink({
  label,
  to,
  badge,
  stacked,
  prefix,
  ...props
}: PressableProps & { label: string; to: string; badge?: number; stacked?: boolean; /** Also active on sub-pages. */ prefix?: boolean }) {
  const theme = useTheme();
  const pathname = usePathname();
  const isFocused = pathname === to || (!!prefix && pathname.startsWith(`${to}/`));
  return (
    <Pressable
      {...props}
      style={[styles.link, stacked && styles.linkStacked, isFocused && (stacked ? styles.linkActiveStacked : styles.linkActive)]}>
      <ThemedText
        type="small"
        themeColor={isFocused ? 'text' : 'textSecondary'}
        style={styles.linkText}>
        {label}
      </ThemedText>
      {badge ? (
        <View style={[styles.badge, { backgroundColor: theme.primary }]}>
          <ThemedText style={styles.badgeText}>{badge}</ThemedText>
        </View>
      ) : null}
    </Pressable>
  );
}

function HostButton(props: PressableProps) {
  const theme = useTheme();
  return (
    <Pressable {...props} style={[styles.host, { backgroundColor: theme.primary }]}>
      <ThemedText style={styles.hostText}>Host a Davai</ThemedText>
      <Ionicons name="add" size={16} color="#fff" />
    </Pressable>
  );
}

function NeighborhoodPill() {
  const theme = useTheme();
  const { city, hood } = useLocation();
  return (
    <Dropdown
      title={`${city} neighborhoods`}
      options={neighborhoodOptions(city)}
      value={hood}
      onSelect={setNeighborhood}>
      {(open) => (
        <View style={[styles.pill, { borderColor: open ? theme.primary : theme.backgroundSelected }]}>
          <View style={[styles.dot, { backgroundColor: theme.accent }]} />
          <View style={styles.pillText}>
            <ThemedText style={styles.pillCaption} themeColor="textSecondary" numberOfLines={1}>
              {`${city}, ${cityInfo(city).country}`.toUpperCase()}
            </ThemedText>
            <ThemedText style={styles.pillValue} numberOfLines={1}>
              {hood ?? 'All Neighborhoods'}
            </ThemedText>
          </View>
          <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={14} color={theme.textSecondary} />
        </View>
      )}
    </Dropdown>
  );
}

function MeAvatar({ name }: { name?: string }) {
  const theme = useTheme();
  const me = useMe();
  const displayName = name || me.name;
  const initials =
    displayName
      .split(' ')
      .map((w) => w[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'Y';
  return (
    <Link href="/you" asChild>
      {/* Link asChild requires a single style object, not an array. */}
      <Pressable
        accessibilityLabel="Your profile"
        style={StyleSheet.flatten([styles.avatar, { backgroundColor: theme.accent }])}>
        <ThemedText raw style={styles.avatarText}>{initials}</ThemedText>
      </Pressable>
    </Link>
  );
}

function AuthButtons({ theme }: { theme: ReturnType<typeof useTheme> }) {
  return (
    <View style={styles.authRow}>
      <Link href="/sign-in" asChild>
        <Pressable
          accessibilityRole="link"
          style={StyleSheet.flatten([styles.authBtn, styles.authBtnGhost, { borderColor: theme.backgroundSelected }])}>
          <ThemedText style={styles.authBtnText}>Sign in</ThemedText>
        </Pressable>
      </Link>
      <Link href="/sign-up" asChild>
        <Pressable
          accessibilityRole="link"
          style={StyleSheet.flatten([styles.authBtn, { backgroundColor: E.ink }])}>
          <ThemedText style={StyleSheet.flatten([styles.authBtnText, { color: E.canvas }])}>Sign up</ThemedText>
        </Pressable>
      </Link>
    </View>
  );
}

function NavLinks({ theme, stacked }: { theme: ReturnType<typeof useTheme>; stacked?: boolean }) {
  const inboxBadge = useInboxBadge();
  return (
    <View style={stacked ? styles.linksStacked : [styles.links, { backgroundColor: theme.backgroundElement }]}>
      <Link href="/" asChild>
        <NavLink to="/" label="Home" stacked={stacked} />
      </Link>
      <Link href="/discover" asChild>
        <NavLink to="/discover" label="Discover" stacked={stacked} />
      </Link>
      <Link href="/map" asChild>
        <NavLink to="/map" label="Live Map" stacked={stacked} />
      </Link>
      <Link href="/challenges" asChild>
        <NavLink to="/challenges" label="Challenges" stacked={stacked} prefix />
      </Link>
      <Link href="/inbox" asChild>
        <NavLink to="/inbox" label="Inbox" badge={inboxBadge} stacked={stacked} />
      </Link>
      <Link href="/about" asChild>
        <NavLink to="/about" label="About" stacked={stacked} />
      </Link>
    </View>
  );
}

function Navbar({ theme, width }: { theme: ReturnType<typeof useTheme>; width: number }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  // Georgian labels run longer, so each part of the bar needs more room before it appears.
  const ka = useLanguage() === 'ka';
  const authExtra = session?.user ? 0 : 140;
  const compact = width < (ka ? 1290 : 1120) + authExtra;
  const showSearchText = width >= (ka ? 1650 : 1560) + authExtra;
  const showPill = width >= (ka ? 1470 : 1340) + authExtra;
  const showBrandText = width >= 385;
  const showHostText = width >= 520;

  // Close the mobile menu after navigating or resizing (adjusting state during render, no effect needed).
  const [menuKey, setMenuKey] = useState(`${pathname}|${compact}`);
  if (menuKey !== `${pathname}|${compact}`) {
    setMenuKey(`${pathname}|${compact}`);
    setOpen(false);
  }

  // Ctrl/Cmd + K opens search from anywhere (web only).
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearching(true);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return (
    <View style={{ borderBottomWidth: 1, borderBottomColor: E.line, backgroundColor: E.navBg, backdropFilter: 'saturate(180%) blur(16px)', zIndex: 10 } as object}>
      <View style={styles.header}>
        <View style={[styles.inner, ka && styles.innerWide]}>
          <View style={styles.left}>
            <Link href="/" asChild>
              <Pressable style={styles.logoWrap}>
                <Image source={require('../../assets/images/logo.png')} style={styles.logo} resizeMode="cover" />
                {showBrandText && <ThemedText style={styles.brand}>Davaiii</ThemedText>}
              </Pressable>
            </Link>
            {showPill && <NeighborhoodPill />}
          </View>

          {!compact && <NavLinks theme={theme} />}

          <View style={styles.right}>
            {!compact && (
              <Pressable
                onPress={() => setSearching(true)}
                accessibilityLabel="Quick search"
                style={[styles.search, { backgroundColor: theme.backgroundElement }]}>
                <Ionicons name="search" size={14} color={theme.textSecondary} />
                {showSearchText && (
                  <>
                    <ThemedText type="small" themeColor="textSecondary">
                      Quick search
                    </ThemedText>
                    <View style={[styles.kbd, { borderColor: theme.backgroundSelected }]}>
                      <ThemedText style={styles.kbdText} themeColor="textSecondary">
                        Ctrl K
                      </ThemedText>
                    </View>
                  </>
                )}
              </Pressable>
            )}
            <LanguageToggle />
            {!compact && <ThemeToggle />}
            <NotificationBell />
            <Link href="/host" asChild>
              {showHostText ? (
                <HostButton />
              ) : (
                <Pressable style={StyleSheet.flatten([styles.hostIcon, { backgroundColor: theme.primary }])}>
                  <Ionicons name="add" size={18} color="#fff" />
                </Pressable>
              )}
            </Link>
            {!compact && (
              session?.user ? <MeAvatar name={session.user.name} /> : <AuthButtons theme={theme} />
            )}
            {compact && (
              <Pressable
                onPress={() => setOpen((o) => !o)}
                accessibilityLabel="Menu"
                style={[styles.menuBtn, { backgroundColor: theme.backgroundElement }]}>
                <Ionicons name={open ? 'close' : 'menu'} size={20} color={theme.text} />
              </Pressable>
            )}
          </View>
        </View>
      </View>

      {compact && open && (
        <View style={[styles.menu, { borderTopColor: theme.backgroundSelected }]}>
          <Pressable
            onPress={() => setSearching(true)}
            style={[styles.menuSearch, { backgroundColor: theme.backgroundElement }]}>
            <Ionicons name="search" size={16} color={theme.textSecondary} />
            <ThemedText type="small" themeColor="textSecondary">
              Quick search
            </ThemedText>
          </Pressable>
          <NavLinks theme={theme} stacked />
          <View style={styles.menuFooter}>
            <NeighborhoodPill />
            <View style={styles.menuFooterRight}>
              <ThemeToggle />
              {session?.user ? <MeAvatar name={session.user.name} /> : <AuthButtons theme={theme} />}
            </View>
          </View>
        </View>
      )}
      <QuickSearch visible={searching} onClose={() => setSearching(false)} />
    </View>
  );
}

export default function AppTabs() {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  return (
    <View style={styles.root}>
      <Navbar theme={theme} width={width} />
      <Slot />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inner: {
    width: '100%',
    // A little wider than page content: the bar holds logo, city pill, links, search and the theme toggle.
    maxWidth: MaxContentWidth + 120,
    paddingHorizontal: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  innerWide: { maxWidth: MaxContentWidth + 290 },
  left: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, flexShrink: 1, minWidth: 0 },
  logoWrap: { flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 0 },
  logo: { width: 40, height: 40, borderRadius: 10 },
  linksStacked: { gap: 2 },
  linkStacked: { paddingVertical: 12, paddingHorizontal: 12, borderRadius: 12 },
  linkActiveStacked: { backgroundColor: E.navActive },
  menuBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  menu: { borderTopWidth: 1, padding: Spacing.three, gap: Spacing.three },
  menuSearch: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderRadius: 12, padding: 12 },
  menuFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  menuFooterRight: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  hostIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  brand: { fontSize: 22, fontWeight: '800', letterSpacing: -0.5 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: 4,
    paddingHorizontal: 12,
    backgroundColor: E.card,
    flexShrink: 1,
    minWidth: 0,
    maxWidth: 190,
  },
  pillText: { flexShrink: 1, minWidth: 0 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  pillCaption: { fontSize: 9, fontWeight: '700', lineHeight: 11 },
  pillValue: { fontSize: 11, fontWeight: '600', lineHeight: 13 },
  links: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    padding: 4,
    gap: 2,
  },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 999,
  },
  linkActive: {
    backgroundColor: E.navActive,
    boxShadow: '0 1px 4px rgba(0,0,0,0.12)',
  },
  linkText: { fontWeight: '600' },
  badge: {
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '700', lineHeight: 14 },
  right: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexShrink: 0 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  host: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  hostText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 11, fontWeight: '700' },
  authRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  authBtn: { borderRadius: 999, paddingVertical: 7, paddingHorizontal: 12 },
  authBtnGhost: { borderWidth: 1, backgroundColor: E.card },
  authBtnText: { fontSize: 12, fontWeight: '700' },
  kbd: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 5, paddingVertical: 1, marginLeft: 4 },
  kbdText: { fontSize: 10, fontWeight: '700', lineHeight: 14 },
});
