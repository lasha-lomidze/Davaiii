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

/**
 * Night palette, used by the native app when dark mode is on. The web reads the same values from
 * the dark block of global.css: keep the two in step.
 */
export const darkPalette: Record<PaletteKey, string> = {
  coral: '#FF5A3D',
  coralFill: '#E8401F',
  coralInk: '#FF8C73',
  coralSoft: 'rgba(255, 90, 61, 0.15)',
  lime: '#D2FF3A',
  limeInk: '#C6F135',
  limeSoft: 'rgba(210, 255, 58, 0.13)',
  violet: '#8B63FF',
  violetInk: '#B9A2FF',
  violetSoft: 'rgba(139, 99, 255, 0.18)',
  ink: '#F2F0F8',
  inkMuted: '#A9A6BA',
  inkFaint: '#75728A',
  canvas: '#09080F',
  card: '#14121C',
  line: 'rgba(255, 255, 255, 0.07)',
  lineStrong: 'rgba(255, 255, 255, 0.13)',
  inkTint: 'rgba(255, 255, 255, 0.05)',
  onLime: '#0D0E15',
  inkFill: '#7B4DFF',
  night: '#1A1628',
  glass: 'rgba(22, 20, 32, 0.82)',
  lavender: '#221F2E',
  lavenderBg: '#0E0C16',
  field: '#1A1824',
  hover: '#1A1726',
  selected: '#221521',
  media: '#231B35',
  ground: '#1D1B27',
  peach: '#211219',
  gold: 'rgba(245, 165, 36, 0.16)',
  goldInk: '#FFCE6B',
  glowCard: '0px 1px 0px rgba(255, 255, 255, 0.04) inset, 0px 12px 32px rgba(0, 0, 0, 0.45)',
  glowCardHover: '0px 1px 0px rgba(255, 255, 255, 0.06) inset, 0px 20px 44px rgba(0, 0, 0, 0.55), 0px 0px 0px 1px rgba(139, 99, 255, 0.22)',
  glowFloat: '0px 24px 56px rgba(0, 0, 0, 0.6), 0px 0px 0px 1px rgba(255, 255, 255, 0.06)',
  tText: '#F2F0F8',
  tBackground: '#09080F',
  tBackgroundElement: '#1C1A27',
  tBackgroundSelected: '#2A2738',
  tTextSecondary: '#A9A6BA',
  tPrimary: '#E8401F',
  tAccent: '#D2FF3A',
  navBg: 'rgba(12, 11, 19, 0.78)',
  navActive: '#2A2738',
};

export const cssVar = (k: PaletteKey) => `var(--e-${k})`;

export const THEME_STORAGE_KEY = 'davaiii-theme';
