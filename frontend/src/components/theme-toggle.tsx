// @refresh reset
// (Fast Refresh remounts this switch on every edit instead of reusing old hook state.)
import { Ionicons } from '@expo/vector-icons';
import { Animated, Platform, Pressable, StyleSheet, View } from 'react-native';

import { E, nativeMode } from '@/constants/electric';
import { toggleColorMode, useColorMode } from '@/hooks/use-color-mode';

type PressState = { pressed: boolean; hovered?: boolean };

// Native: one shared knob position for every switch on screen (they always show the same mode).
// Web glides via CSS transitions instead.
const slide = Platform.OS === 'web' ? null : new Animated.Value(nativeMode === 'dark' ? 1 : 0);
const nativeKnob = slide && {
  transform: [
    { translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [0, 26] }) },
    { rotate: slide.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-20deg'] }) },
  ],
};

function onToggle() {
  const next = toggleColorMode();
  if (slide) {
    Animated.spring(slide, { toValue: next === 'dark' ? 1 : 0, friction: 6, tension: 90, useNativeDriver: true }).start();
  }
}

/** Sliding sun / moon switch. Light by default; the knob glides to a glowing moon in dark mode. */
export function ThemeToggle() {
  const { isDark } = useColorMode();
  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="switch"
      accessibilityState={{ checked: isDark }}
      accessibilityLabel={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      style={(state) => {
        const { hovered } = state as PressState;
        return [styles.track, isDark && styles.trackDark, hovered && (isDark ? styles.trackDarkHover : styles.trackHover)];
      }}>
      <View style={styles.icons} pointerEvents="none">
        <Ionicons name="sunny" size={12} color={isDark ? 'rgba(255,255,255,0.35)' : 'transparent'} />
        <Ionicons name="moon" size={11} color={isDark ? 'transparent' : E.inkFaint} />
      </View>
      <Animated.View style={[styles.knob, isDark ? styles.knobDark : styles.knobLight, nativeKnob]} pointerEvents="none">
        <Ionicons name={isDark ? 'moon' : 'sunny'} size={13} color={isDark ? '#0D0E15' : '#F59E0B'} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    width: 58,
    height: 32,
    borderRadius: 16,
    padding: 3,
    justifyContent: 'center',
    backgroundColor: E.lavender,
    borderWidth: 1,
    borderColor: E.line,
    transitionProperty: 'background-color, border-color, box-shadow',
    transitionDuration: '300ms',
  } as object,
  trackHover: { borderColor: E.lineStrong },
  trackDark: {
    backgroundColor: '#1C1830',
    borderColor: 'rgba(139, 99, 255, 0.35)',
    boxShadow: '0px 0px 18px -2px rgba(139, 99, 255, 0.45) inset',
  },
  trackDarkHover: { borderColor: 'rgba(139, 99, 255, 0.6)' },
  icons: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 9,
  },
  knob: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    transitionProperty: 'transform, background-color, box-shadow',
    transitionDuration: '380ms',
    transitionTimingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  } as object,
  knobLight: {
    backgroundColor: '#FFFFFF',
    boxShadow: '0px 2px 6px rgba(13, 14, 21, 0.18)',
    transform: [{ translateX: 0 }, { rotate: '0deg' }],
  },
  knobDark: {
    backgroundColor: '#D2FF3A',
    boxShadow: '0px 0px 14px 2px rgba(210, 255, 58, 0.55)',
    transform: [{ translateX: 26 }, { rotate: '-20deg' }],
  },
});
