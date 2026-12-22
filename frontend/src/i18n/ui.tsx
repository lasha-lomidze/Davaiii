import { Children, type ComponentProps, type ReactNode } from 'react';
import {
  Platform,
  Pressable as RNPressable,
  StyleSheet,
  Text as RNText,
  TextInput as RNTextInput,
  type TextStyle,
} from 'react-native';

import { Font } from '@/constants/electric';
import { useLanguage } from '@/i18n/language';
import { translate } from '@/i18n/translate';

/*
 * Drop-in Text, TextInput and Pressable that speak the selected language. Use these instead of the
 * react-native ones. `raw` shows text exactly as given, for anything a person typed.
 */

/**
 * Phones: text follows the system text size, but only up to this factor. Beyond it the wide
 * display fonts push words off the screen; 1.3× still gives a clearly larger reading size.
 */
export const MAX_FONT_SCALE = 1.3;
/** Big display type (titles) grows a little less. */
export const MAX_DISPLAY_FONT_SCALE = 1.15;

/** Georgian letters missing from the brand fonts, matched by weight. */
export const GEORGIAN_FONT: Record<string, string> = {
  [Font.display]: 'NotoSansGeorgian_800ExtraBold',
  [Font.displayBold]: 'NotoSansGeorgian_700Bold',
  [Font.body]: 'NotoSansGeorgian_500Medium',
  [Font.bodySemi]: 'NotoSansGeorgian_600SemiBold',
  [Font.bodyBold]: 'NotoSansGeorgian_700Bold',
  [Font.bodyHeavy]: 'NotoSansGeorgian_800ExtraBold',
};

const georgian = /[ა-ჰ]/;

/** Type tweaks for Georgian: a font that has the letters, and display sizes that fit longer words. */
function georgianStyle(style: ComponentProps<typeof RNText>['style']): TextStyle {
  const s = StyleSheet.flatten(style) ?? {};
  const out: { -readonly [K in keyof TextStyle]: TextStyle[K] } = {};
  const font = s.fontFamily ? GEORGIAN_FONT[s.fontFamily] : undefined;
  // Web falls back letter by letter, so Latin names and digits keep the brand font.
  if (font) out.fontFamily = Platform.OS === 'web' ? `${s.fontFamily}, ${font}` : font;
  if (s.letterSpacing) out.letterSpacing = s.letterSpacing > 0 ? 0.2 : 0;
  // Georgian has no everyday capitals; browsers would swap in a rarely used letter set.
  if (s.textTransform === 'uppercase') out.textTransform = 'none';
  const isDisplay = s.fontFamily === Font.display || s.fontFamily === Font.displayBold;
  if (isDisplay && typeof s.fontSize === 'number' && s.fontSize >= 18) {
    out.fontSize = Math.round(s.fontSize * (s.fontSize >= 28 ? 0.8 : 0.86));
  }
  return out;
}

/** Large display-font text (headings). */
function isDisplay(style: ComponentProps<typeof RNText>['style']) {
  const s = StyleSheet.flatten(style);
  return !!s && (s.fontFamily === Font.display || s.fontFamily === Font.displayBold) && (s.fontSize ?? 0) >= 18;
}

const isWord = (c: ReactNode): c is string | number => typeof c === 'string' || typeof c === 'number';

/**
 * Translates children. Inline elements become `<0>`, `<1>`… in the lookup key, so a Georgian sentence
 * can put them in its own order; without such a translation each run of text is translated by itself.
 */
function translateChildren(children: ReactNode): ReactNode {
  if (isWord(children)) return translate(String(children));
  if (!Array.isArray(children)) return children;

  const parts = Children.toArray(children);
  if (parts.every(isWord)) return translate(parts.join(''));

  const elements = parts.filter((p) => !isWord(p));
  let n = 0;
  const key = parts.map((p) => (isWord(p) ? p : `<${n++}>`)).join('');
  const whole = translate(key);
  const source = whole !== key ? whole : key;
  return source
    .split(/(<\d+>)/)
    .filter(Boolean)
    .map((piece) => {
      const token = /^<(\d+)>$/.exec(piece);
      if (token) return elements[Number(token[1])];
      return source === key ? translate(piece) : piece;
    });
}

const containsGeorgian = (node: ReactNode): boolean =>
  isWord(node) ? georgian.test(String(node)) : Array.isArray(node) && node.some(containsGeorgian);

export function Text({ children, style, accessibilityLabel, raw, ...rest }: ComponentProps<typeof RNText> & { raw?: boolean }) {
  const ka = useLanguage() === 'ka';
  const content = ka && !raw ? translateChildren(children) : children;
  return (
    <RNText
      maxFontSizeMultiplier={isDisplay(style) ? MAX_DISPLAY_FONT_SCALE : MAX_FONT_SCALE}
      {...rest}
      accessibilityLabel={ka && accessibilityLabel ? translate(accessibilityLabel) : accessibilityLabel}
      style={containsGeorgian(content) ? [style, georgianStyle(style)] : style}>
      {content}
    </RNText>
  );
}

export function TextInput({ placeholder, accessibilityLabel, style, ...rest }: ComponentProps<typeof RNTextInput>) {
  const ka = useLanguage() === 'ka';
  return (
    <RNTextInput
      maxFontSizeMultiplier={MAX_FONT_SCALE}
      {...rest}
      placeholder={ka && placeholder ? translate(placeholder) : placeholder}
      accessibilityLabel={ka && accessibilityLabel ? translate(accessibilityLabel) : accessibilityLabel}
      style={ka ? [style, georgianStyle(style)] : style}
    />
  );
}

export function Pressable({ accessibilityLabel, ...rest }: ComponentProps<typeof RNPressable>) {
  const ka = useLanguage() === 'ka';
  return (
    <RNPressable
      {...rest}
      accessibilityLabel={ka && accessibilityLabel ? translate(accessibilityLabel) : accessibilityLabel}
    />
  );
}
