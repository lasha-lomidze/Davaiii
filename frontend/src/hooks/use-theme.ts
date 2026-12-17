/**
 * Learn more about light and dark modes:
 * https://docs.expo.dev/guides/color-schemes/
 */

import { Platform } from 'react-native';

import { Raw } from '@/constants/electric';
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

/** Native: built from the palette chosen at startup (light or dark). */
const nativeTheme: Theme = {
  text: Raw.tText,
  background: Raw.tBackground,
  backgroundElement: Raw.tBackgroundElement,
  backgroundSelected: Raw.tBackgroundSelected,
  textSecondary: Raw.tTextSecondary,
  primary: Raw.tPrimary,
  accent: Raw.tAccent,
};

export function useTheme(): Theme {
  return Platform.OS === 'web' ? webTheme : nativeTheme;
}
