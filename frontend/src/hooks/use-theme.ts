/**
 * Learn more about light and dark modes:
 * https://docs.expo.dev/guides/color-schemes/
 */

import { Platform } from 'react-native';

import { cssVar } from '@/constants/palette';
import { Colors } from '@/constants/theme';

type Theme = { [K in keyof typeof Colors.light]: string };

/** Web reads CSS variables, so the light / dark switch applies without re-rendering. */
const webTheme: Theme = {
  text: cssVar('tText'),
  background: cssVar('tBackground'),
  backgroundElement: cssVar('tBackgroundElement'),
  backgroundSelected: cssVar('tBackgroundSelected'),
  textSecondary: cssVar('tTextSecondary'),
  primary: cssVar('tPrimary'),
  accent: cssVar('tAccent'),
};

export function useTheme(): Theme {
  return Platform.OS === 'web' ? webTheme : Colors.light;
}
