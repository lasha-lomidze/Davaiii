/**
 * "Electric Social" design tokens.
 * High-voltage social palette: Sunset Coral, Electric Lime, Party Ultraviolet on warm eggshell.
 */
import { Platform } from 'react-native';

export const E = {
  // Brand
  coral: '#FF4D2E', // glows, accents
  coralFill: '#DB3417', // button / badge fills (AA with white text)
  coralInk: '#B61B00', // coral text on light surfaces
  coralSoft: 'rgba(255, 77, 46, 0.1)',
  lime: '#D2FF3A',
  limeInk: '#516600',
  limeSoft: 'rgba(210, 255, 58, 0.35)',
  violet: '#7B4DFF',
  violetInk: '#6430E8',
  violetSoft: 'rgba(123, 77, 255, 0.1)',
  ink: '#0D0E15',
  inkMuted: '#5B5D6B',
  inkFaint: '#8A8C99',

  // Surfaces
  canvas: '#F8F7F4',
  card: '#FFFFFF',
  line: 'rgba(13, 14, 21, 0.07)',
  lineStrong: 'rgba(13, 14, 21, 0.12)',
  inkTint: 'rgba(13, 14, 21, 0.04)',
} as const;

export const Glow = {
  coral: '0px 10px 24px -4px rgba(255, 77, 46, 0.36), 0px 4px 10px -2px rgba(255, 77, 46, 0.2)',
  coralHover: '0px 14px 30px -4px rgba(255, 77, 46, 0.5), 0px 6px 14px -2px rgba(255, 77, 46, 0.3)',
  lime: '0px 0px 18px 2px rgba(210, 255, 58, 0.45)',
  violet: '0px 8px 20px -3px rgba(123, 77, 255, 0.35)',
  card: '0px 2px 4px rgba(13, 14, 21, 0.03), 0px 12px 32px rgba(13, 14, 21, 0.06)',
  cardHover: '0px 4px 8px rgba(13, 14, 21, 0.05), 0px 20px 40px rgba(13, 14, 21, 0.1)',
} as const;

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

export const isWeb = Platform.OS === 'web';
