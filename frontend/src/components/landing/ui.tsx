import { Ionicons } from '@expo/vector-icons';
import { useEffect, type ReactNode } from 'react';
import {
  Platform,
  type PressableProps,
  type StyleProp,
  StyleSheet,
  type TextProps,
  useWindowDimensions,
  View,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { E, Font, Glow, Radius } from '@/constants/electric';
import { MaxContentWidth } from '@/constants/theme';
import { Pressable, Text } from '@/i18n/ui';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

/** Pressable state on web also carries `hovered`. */
type PressState = { pressed: boolean; hovered?: boolean };

export function useBreakpoint() {
  const { width } = useWindowDimensions();
  return {
    width,
    isDesktop: width >= 1024,
    isTablet: width >= 700 && width < 1024,
    isMobile: width < 700,
    gutter: width >= 1024 ? 48 : width >= 700 ? 32 : 20,
  };
}

/* ---------- Typography ---------- */

type Variant = 'hero' | 'xl' | 'lg' | 'md' | 'bodyXl' | 'body' | 'bodySm' | 'caption' | 'ticket' | 'label';

export function Txt({
  variant = 'body',
  color = E.ink,
  style,
  ...rest
}: TextProps & { variant?: Variant; color?: string; /** Show as typed, untranslated. */ raw?: boolean }) {
  const { isMobile, width } = useBreakpoint();
  const big = variant === 'hero' || variant === 'xl';
  // Display type is very wide: step it down again on the smallest phones so a word never leaves the screen.
  const mobile = isMobile && big ? [styles[`${variant}Mobile`], width < 372 && styles[`${variant}Small`]] : null;
  return <Text style={[styles[variant], mobile, { color }, style]} {...rest} />;
}

/* ---------- Layout ---------- */

export function Container({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { gutter } = useBreakpoint();
  return (
    <View style={styles.containerOuter}>
      <View style={[styles.container, { paddingHorizontal: gutter }, style]}>{children}</View>
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

/** Grid that collapses: 3 → 2 → 1 columns. */
export function Grid({
  children,
  columns,
  gap = 24,
}: {
  children: ReactNode[];
  columns: number;
  gap?: number;
}) {
  return (
    <View style={[styles.grid, { gap }]}>
      {children.map((child, i) => (
        <View
          key={i}
          style={{
            flexBasis: columns === 1 ? '100%' : `${100 / columns - 4}%`,
            flexGrow: 1,
            minWidth: 0,
          }}>
          {child}
        </View>
      ))}
    </View>
  );
}

/* ---------- Chips ---------- */

type ChipTone = 'live' | 'coral' | 'vibe' | 'ink' | 'soft' | 'glass';

const chipTones: Record<ChipTone, { bg: string; fg: string; border?: string }> = {
  live: { bg: E.lime, fg: E.onLime },
  coral: { bg: E.coralSoft, fg: E.coralInk },
  vibe: { bg: E.violetSoft, fg: E.violetInk },
  ink: { bg: E.inkFill, fg: '#fff' },
  soft: { bg: E.inkTint, fg: E.inkMuted },
  glass: { bg: E.glass, fg: E.ink },
};

export function Chip({
  label,
  tone = 'soft',
  dot,
  icon,
  style,
}: {
  label: string;
  tone?: ChipTone;
  dot?: boolean;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
}) {
  const t = chipTones[tone];
  return (
    <View style={[styles.chip, { backgroundColor: t.bg }, style]}>
      {dot && <PulseDot color={tone === 'live' ? E.onLime : tone === 'ink' ? E.lime : t.fg} />}
      {icon && <Ionicons name={icon} size={11} color={t.fg} />}
      <Text style={[styles.ticket, { color: t.fg, flexShrink: 1 }]}>{label}</Text>
    </View>
  );
}

/** Small uppercase section eyebrow. */
export function Eyebrow({ label, tone = 'coral' }: { label: string; tone?: ChipTone }) {
  return <Chip label={label} tone={tone} style={{ alignSelf: 'flex-start' }} />;
}

export function PulseDot({ color = E.lime, size = 7 }: { color?: string; size?: number }) {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withRepeat(withTiming(1, { duration: 1100, easing: Easing.out(Easing.quad) }), -1, false);
  }, [progress]);
  const ring = useAnimatedStyle(() => ({
    opacity: 0.6 * (1 - progress.value),
    transform: [{ scale: 1 + progress.value * 0.9 }],
  }));
  return (
    <View style={{ width: size, height: size }}>
      <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: size, backgroundColor: color }, ring]} />
      <View style={[StyleSheet.absoluteFill, { borderRadius: size, backgroundColor: color }]} />
    </View>
  );
}

/* ---------- Buttons ---------- */

type ButtonKind = 'primary' | 'live' | 'ghost' | 'ink' | 'glassDark';

const isWeb = Platform.OS === 'web';

/** How a button's icon moves on hover: arrows nudge ahead, "+" turns, the rest give a small pop. */
function iconMotion(icon: IconName) {
  if (/(arrow-forward|chevron-forward)/.test(icon)) return 'forward';
  if (/(arrow-back|chevron-back)/.test(icon)) return 'back';
  if (/(chevron-down|arrow-down)/.test(icon)) return 'down';
  if (/^add/.test(icon)) return 'add';
  return 'pop';
}

export function Button({
  label,
  kind = 'primary',
  icon,
  size = 'md',
  style,
  ...props
}: PressableProps & {
  label: string;
  kind?: ButtonKind;
  icon?: IconName;
  size?: 'sm' | 'md' | 'lg';
  style?: StyleProp<ViewStyle>;
}) {
  const fg = kind === 'primary' || kind === 'ink' || kind === 'glassDark' ? '#fff' : kind === 'live' ? E.onLime : E.ink;
  const pad = size === 'sm' ? styles.btnSm : size === 'lg' ? styles.btnLg : styles.btnMd;
  // Web: hover lift, glow, light sweep, press squish and icon motion are eased in global.css
  // ([data-btn]). Native has no hover, so it keeps a simple press scale here.
  const extra = (props as { dataSet?: Record<string, string> }).dataSet;
  const data = { dataSet: { ...extra, btn: kind, ...(icon ? { btnicon: iconMotion(icon) } : null) } } as object;
  return (
    <Pressable
      accessibilityRole="button"
      {...props}
      {...data}
      style={(state) => [
        styles.btn,
        pad,
        buttonKinds[kind],
        kind === 'primary' && { boxShadow: Glow.coral },
        !isWeb && { transform: [{ scale: (state as PressState).pressed ? 0.96 : 1 }] },
        style,
      ]}>
      <Text style={[size === 'sm' ? styles.btnTextSm : styles.btnText, { color: fg, flexShrink: 1, textAlign: 'center' }]}>{label}</Text>
      {icon && (
        <View {...({ dataSet: { btnpart: 'icon' } } as object)}>
          <Ionicons name={icon} size={size === 'sm' ? 14 : 16} color={fg} />
        </View>
      )}
    </Pressable>
  );
}

const buttonKinds: Record<ButtonKind, ViewStyle> = {
  primary: { backgroundColor: E.coralFill },
  live: { backgroundColor: E.lime },
  ghost: { backgroundColor: E.inkTint, borderWidth: 1, borderColor: E.lineStrong },
  ink: { backgroundColor: E.inkFill },
  glassDark: { backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
};

/** Text link with arrow. */
export function ArrowLink({
  label,
  color = E.coralInk,
  onPress,
}: {
  label: string;
  color?: string;
  onPress?: () => void;
}) {
  return (
    <Pressable style={styles.arrowLink} onPress={onPress} accessibilityRole="link">
      <Text style={[styles.bodySm, { color, fontFamily: Font.bodyBold }]}>{label}</Text>
      <Ionicons name="arrow-forward" size={13} color={color} />
    </Pressable>
  );
}

/* ---------- Avatars ---------- */

const avatarPalette = ['#FFB4A5', '#CDBDFF', '#D2FF3A', '#FFD27A', '#9EE6FF', '#FFC2E2'];

export function Avatar({ name, size = 32, ring }: { name: string; size?: number; ring?: string }) {
  const initials = name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('');
  const bg = avatarPalette[name.length % avatarPalette.length];
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: ring ? 2 : 0,
        borderColor: ring,
      }}>
      <Text raw style={{ fontFamily: Font.bodyHeavy, fontSize: size * 0.36, color: E.onLime }}>{initials}</Text>
    </View>
  );
}

export function AvatarStack({ names, size = 28, ring = E.card }: { names: string[]; size?: number; ring?: string }) {
  return (
    <View style={{ flexDirection: 'row' }}>
      {names.map((n, i) => (
        <View key={n} style={{ marginLeft: i === 0 ? 0 : -size / 3 }}>
          <Avatar name={n} size={size} ring={ring} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { fontFamily: Font.display, fontSize: 56, lineHeight: 60, letterSpacing: -1.7 },
  heroSmall: { fontSize: 26, lineHeight: 31 },
  xlSmall: { fontSize: 25, lineHeight: 31 },
  heroMobile: { fontSize: 32, lineHeight: 37, letterSpacing: -0.6 },
  xl: { fontFamily: Font.displayBold, fontSize: 36, lineHeight: 42, letterSpacing: -0.7 },
  xlMobile: { fontSize: 28, lineHeight: 34, letterSpacing: -0.4 },
  lg: { fontFamily: Font.displayBold, fontSize: 24, lineHeight: 30, letterSpacing: -0.24 },
  md: { fontFamily: Font.displayBold, fontSize: 20, lineHeight: 26 },
  bodyXl: { fontFamily: Font.body, fontSize: 18, lineHeight: 28 },
  body: { fontFamily: Font.body, fontSize: 16, lineHeight: 24 },
  bodySm: { fontFamily: Font.body, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: Font.body, fontSize: 12, lineHeight: 16 },
  ticket: { fontFamily: Font.bodyHeavy, fontSize: 11, lineHeight: 14, letterSpacing: 1.3, textTransform: 'uppercase' },
  label: { fontFamily: Font.bodyBold, fontSize: 10, lineHeight: 12, letterSpacing: 1, textTransform: 'uppercase' },

  containerOuter: { width: '100%', alignItems: 'center' },
  container: { width: '100%', maxWidth: MaxContentWidth },
  card: {
    backgroundColor: E.card,
    borderRadius: Radius.card,
    borderWidth: 1,
    borderColor: E.line,
    boxShadow: Glow.card,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },

  chip: {
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },

  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: Radius.full,
  },
  btnSm: { paddingHorizontal: 14, paddingVertical: 9 },
  btnMd: { paddingHorizontal: 20, paddingVertical: 12 },
  btnLg: { paddingHorizontal: 26, paddingVertical: 16 },
  btnText: { fontFamily: Font.bodyBold, fontSize: 15, lineHeight: 20 },
  btnTextSm: { fontFamily: Font.bodyBold, fontSize: 13, lineHeight: 16 },
  arrowLink: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});

