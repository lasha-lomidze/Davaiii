/**
 * Palette token names and their light values (pure data, no React Native imports).
 *
 * On web every token is read through a CSS variable (`--e-<name>`) defined in global.css for both
 * the light and dark themes, so switching theme is one attribute change on <html> and no component
 * re-renders. Native uses the light values below. Add a token here and in both blocks of global.css.
 */

export const lightPalette = {
  // Brand
  coral: '#FF4D2E', // glows, accents
  coralFill: '#DB3417', // button / badge fills (AA with white text)
  coralInk: '#B61B00', // coral text on surfaces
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

  /** Text / icons that sit on a bright accent (lime, pastel avatars): always dark. */
  onLime: '#0D0E15',
  /** Solid "selected" fill (chips, toggles, ink buttons). White content sits on it. */
  inkFill: '#0D0E15',
  /** Always-dark feature panel (CTA blocks, toasts). White content sits on it. */
  night: '#0D0E15',
  /** Frosted surface for pills floating over media / maps. */
  glass: 'rgba(255, 255, 255, 0.9)',
  /** Soft lavender wells and the app background used by the mobile layouts. */
  lavender: '#ECEBF4',
  lavenderBg: '#F7F6FB',
  /** Form field fill. */
  field: '#FBFAF8',
  /** Card hover tint. */
  hover: '#FCFBFF',
  /** Selected card tint. */
  selected: '#FFF8F6',
  /** Media placeholder. */
  media: '#2A1F3D',
  /** Cold cells / empty map ground. */
  ground: '#EEECE7',
  /** Warm coral-tinted panel. */
  peach: '#FFE7DD',
  gold: '#FFF1B8',
  goldInk: '#7A5A00',

  // Glows (box-shadow strings)
  glowCard: '0px 2px 4px rgba(13, 14, 21, 0.03), 0px 12px 32px rgba(13, 14, 21, 0.06)',
  glowCardHover: '0px 4px 8px rgba(13, 14, 21, 0.05), 0px 20px 40px rgba(13, 14, 21, 0.1)',
  glowFloat: '0px 18px 40px rgba(13, 14, 21, 0.16)',

  // Legacy theme (navbar / ThemedText)
  tText: '#000000',
  tBackground: '#FBF9FF',
  tBackgroundElement: '#F2EEF9',
  tBackgroundSelected: '#E8E3F3',
  tTextSecondary: '#60646C',
  tPrimary: '#C0200F',
  tAccent: '#C6F432',
  navBg: 'rgba(255, 255, 255, 0.86)',
  navActive: '#FFFFFF',
} as const;

export type PaletteKey = keyof typeof lightPalette;

export const cssVar = (k: PaletteKey) => `var(--e-${k})`;

export const THEME_STORAGE_KEY = 'davaiii-theme';
