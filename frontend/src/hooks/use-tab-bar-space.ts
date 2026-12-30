import { usePathname } from 'expo-router';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Height of the floating tab bar (app-tabs.tsx). */
export const TAB_BAR_HEIGHT = 68;

/** Gap the floating tab bar keeps from the bottom edge: the home-indicator inset, at least 12. */
export function tabBarBottom(insetBottom: number) {
  return Math.max(insetBottom, 12);
}

/**
 * Phone: screens that are a focused task (typing, a multi-step flow, a challenge) hide the
 * tab bar, so their own bottom buttons get the space instead of stacking two bars.
 */
export function hidesTabBar(pathname: string) {
  return (
    pathname.startsWith('/chat/') ||
    pathname === '/host' ||
    pathname === '/sign-in' ||
    pathname === '/sign-up' ||
    // Every challenge screen except the hub itself.
    pathname.startsWith('/challenges/')
  );
}

/**
 * Screen space the floating tab bar covers at the bottom of the app, from the very bottom
 * edge to the top of the bar. Use it to keep sticky buttons and the end of scroll content
 * above the bar. 0 on web (no bottom bar) and on screens that hide it.
 */
export function useTabBarSpace() {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  if (Platform.OS === 'web' || hidesTabBar(pathname)) return 0;
  return tabBarBottom(insets.bottom) + TAB_BAR_HEIGHT;
}
