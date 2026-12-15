import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Height of the floating tab bar (app-tabs.tsx). */
export const TAB_BAR_HEIGHT = 68;

/** Gap the floating tab bar keeps from the bottom edge: the home-indicator inset, at least 12. */
export function tabBarBottom(insetBottom: number) {
  return Math.max(insetBottom, 12);
}

/**
 * Screen space the floating tab bar covers at the bottom of the app, from the very bottom
 * edge to the top of the bar. Use it to keep sticky buttons and the end of scroll content
 * above the bar. 0 on web, where there is no bottom bar.
 */
export function useTabBarSpace() {
  const insets = useSafeAreaInsets();
  if (Platform.OS === 'web') return 0;
  return tabBarBottom(insets.bottom) + TAB_BAR_HEIGHT;
}
