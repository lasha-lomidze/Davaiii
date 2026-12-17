/**
 * "Electric Social" design tokens.
 * High-voltage social palette: Sunset Coral, Electric Lime, Party Ultraviolet on warm eggshell
 * (light) or midnight violet (dark, web only).
 *
 * On web each token is a CSS variable (see constants/palette.ts), so the light / dark switch is
 * instant and global. Native uses the light values directly.
 */
import { Platform } from 'react-native';

import { cssVar, darkPalette, lightPalette, type PaletteKey } from '@/constants/palette';
import { readStoredTheme } from '@/constants/theme-storage';

export const isWeb = Platform.OS === 'web';

/**
 * Native: the theme is fixed for the life of the JS bundle (chosen at startup from the saved
 * preference). Web: always 'light' here; the live theme is the CSS variables.
 */
export const nativeMode: 'light' | 'dark' = isWeb ? 'light' : readStoredTheme().mode;

/** Raw values of the palette in use (native) or the light palette (web, for parseable colors). */
export const Raw: Record<PaletteKey, string> = nativeMode === 'dark' ? darkPalette : lightPalette;

const token = (k: PaletteKey): string => (isWeb ? cssVar(k) : Raw[k]);

/** `#RRGGBB` + alpha → `rgba()`; passes other formats through. For gradients on native. */
export function withAlpha(hex: string, alpha: number) {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) return hex;
  return `rgba(${parseInt(m[1], 16)}, ${parseInt(m[2], 16)}, ${parseInt(m[3], 16)}, ${alpha})`;
}

export const E = {
  coral: token('coral'),
  coralFill: token('coralFill'),
  coralInk: token('coralInk'),
  coralSoft: token('coralSoft'),
  lime: token('lime'),
  limeInk: token('limeInk'),
  limeSoft: token('limeSoft'),
  violet: token('violet'),
  violetInk: token('violetInk'),
  violetSoft: token('violetSoft'),
  ink: token('ink'),
  inkMuted: token('inkMuted'),
  inkFaint: token('inkFaint'),

  canvas: token('canvas'),
  card: token('card'),
  line: token('line'),
  lineStrong: token('lineStrong'),
  inkTint: token('inkTint'),

  onLime: token('onLime'),
  inkFill: token('inkFill'),
  night: token('night'),
  glass: token('glass'),
  lavender: token('lavender'),
  lavenderBg: token('lavenderBg'),
  field: token('field'),
  hover: token('hover'),
  selected: token('selected'),
  media: token('media'),
  ground: token('ground'),
  peach: token('peach'),
  gold: token('gold'),
  goldInk: token('goldInk'),
  navBg: token('navBg'),
  navActive: token('navActive'),
};

export const Glow = {
  coral: '0px 10px 24px -4px rgba(255, 77, 46, 0.36), 0px 4px 10px -2px rgba(255, 77, 46, 0.2)',
  coralHover: '0px 14px 30px -4px rgba(255, 77, 46, 0.5), 0px 6px 14px -2px rgba(255, 77, 46, 0.3)',
  lime: '0px 0px 18px 2px rgba(210, 255, 58, 0.45)',
  violet: '0px 8px 20px -3px rgba(123, 77, 255, 0.35)',
  card: token('glowCard'),
  cardHover: token('glowCardHover'),
  float: token('glowFloat'),
};

export const Radius = { sm: 8, md: 16, lg: 24, card: 28, xl: 32, full: 9999 } as const;

/** Font family names registered via expo-font in the root layout. */
export const Font = {
  display: 'Syne_800ExtraBold',
  displayBold: 'Syne_700Bold',
  body: 'PlusJakartaSans_500Medium',
  bodySemi: 'PlusJakartaSans_600SemiBold',
  bodyBold: 'PlusJakartaSans_700Bold',
  bodyHeavy: 'PlusJakartaSans_800ExtraBold',
} as const;
