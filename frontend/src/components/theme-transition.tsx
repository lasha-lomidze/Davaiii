// @refresh reset
// (Fast Refresh remounts this overlay on every edit instead of reusing old hook state.)
import { Ionicons } from '@expo/vector-icons';
import { reloadAppAsync } from 'expo';
import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Font, nativeMode } from '@/constants/electric';
import { darkPalette, lightPalette } from '@/constants/palette';
import { readStoredTheme, writeStoredTheme } from '@/constants/theme-storage';
import { type ColorMode, getPendingOrigin, usePendingColorMode } from '@/hooks/use-color-mode';
import { Text } from '@/i18n/ui';

/** A switch made this recently means we just reloaded into the new theme: fade in from the veil. */
const JUST_SWITCHED_MS = 8000;

type Circle = { left: number; top: number; size: number; scale: Animated.AnimatedInterpolation<number> };

function Veil({
  mode,
  opacity,
  iconScale,
  circle,
  contentOpacity,
}: {
  mode: ColorMode;
  opacity: Animated.Value;
  iconScale: Animated.AnimatedInterpolation<number>;
  /** Switching: the new theme grows as a circle out of the toggle. Arriving: a full-screen fade. */
  circle?: Circle;
  contentOpacity?: Animated.AnimatedInterpolation<number>;
}) {
  const p = mode === 'dark' ? darkPalette : lightPalette;
  const dark = mode === 'dark';
  return (
    <Animated.View pointerEvents="auto" style={[StyleSheet.absoluteFill, styles.veil, { opacity }]}>
      {circle ? (
        <Animated.View
          style={{
            position: 'absolute',
            left: circle.left,
            top: circle.top,
            width: circle.size,
            height: circle.size,
            borderRadius: circle.size / 2,
            backgroundColor: p.canvas,
            transform: [{ scale: circle.scale }],
          }}
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: p.canvas }]} />
      )}
      <Animated.View style={[StyleSheet.absoluteFill, styles.content, contentOpacity && { opacity: contentOpacity }]}>
        <VeilContent dark={dark} p={p} iconScale={iconScale} />
      </Animated.View>
    </Animated.View>
  );
}

function VeilContent({
  dark,
  p,
  iconScale,
}: {
  dark: boolean;
  p: typeof lightPalette | typeof darkPalette;
  iconScale: Animated.AnimatedInterpolation<number>;
}) {
  return (
    <>
      {/* Soft brand glows, like the web hero. */}
      <View style={[styles.glow, { top: '18%', left: -80, backgroundColor: dark ? 'rgba(139, 99, 255, 0.28)' : 'rgba(255, 77, 46, 0.16)' }]} />
      <View style={[styles.glow, { bottom: '14%', right: -90, backgroundColor: dark ? 'rgba(210, 255, 58, 0.14)' : 'rgba(123, 77, 255, 0.14)' }]} />
      <Animated.View
        style={[
          styles.orb,
          dark ? styles.orbDark : styles.orbLight,
          { transform: [{ scale: iconScale }] },
        ]}>
        <Ionicons name={dark ? 'moon' : 'sunny'} size={34} color={dark ? '#0D0E15' : '#F59E0B'} />
      </Animated.View>
      <Text style={[styles.title, { color: p.ink }]}>{dark ? 'Night mode' : 'Day mode'}</Text>
      <Text style={[styles.sub, { color: p.inkMuted }]}>{dark ? 'Lights down, vibes up.' : 'Fresh and bright.'}</Text>
    </>
  );
}

/**
 * Native only. Plays the theme switch: fade to the new palette's canvas, save, reload the bundle
 * (styles are built once per bundle), then fade back in on the fresh app.
 */
export function ThemeTransition() {
  const pending = usePendingColorMode();
  const [arrived] = useState(() => {
    if (Platform.OS === 'web') return false;
    const t = readStoredTheme().switchedAt;
    return typeof t === 'number' && Date.now() - t < JUST_SWITCHED_MS;
  });
  const [opacity] = useState(() => new Animated.Value(arrived ? 1 : 0));
  const [pop] = useState(() => new Animated.Value(arrived ? 1 : 0));
  const [showArrival, setShowArrival] = useState(arrived);
  const [grow] = useState(() => new Animated.Value(0));
  const { width, height } = useWindowDimensions();

  // Fade out after reloading into the new theme.
  useEffect(() => {
    if (!arrived) return;
    Animated.parallel([
      Animated.timing(opacity, { toValue: 0, duration: 520, delay: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(pop, { toValue: 1.6, duration: 520, delay: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start(() => {
      setShowArrival(false);
      writeStoredTheme({ mode: nativeMode }); // the switch is done; a later cold start won't replay it
    });
  }, [arrived, opacity, pop]);

  // The user flipped the switch: let the knob spin, grow the new theme out of the toggle, then save
  // and reload into it.
  useEffect(() => {
    if (!pending) return;
    opacity.setValue(1);
    pop.setValue(0);
    grow.setValue(0);
    Animated.sequence([
      Animated.delay(380),
      Animated.timing(grow, { toValue: 1, duration: 680, easing: Easing.bezier(0.76, 0, 0.24, 1), useNativeDriver: true }),
      Animated.spring(pop, { toValue: 1, friction: 5, tension: 70, useNativeDriver: true }),
    ]).start(() => {
      writeStoredTheme({ mode: pending, switchedAt: Date.now() });
      setTimeout(() => {
        reloadAppAsync('Theme changed').catch(() => {});
      }, 260);
    });
  }, [pending, opacity, pop, grow]);

  const iconScale = pop.interpolate({ inputRange: [0, 1, 1.6], outputRange: [0.4, 1, 1.25] });

  if (pending) {
    // Default origin: top-right, where the Feed switch sits.
    const o = getPendingOrigin() ?? { x: width - 44, y: 60 };
    const radius = Math.hypot(Math.max(o.x, width - o.x), Math.max(o.y, height - o.y)) + 8;
    // Scale from a hair above 0: some platforms drop a View scaled to exactly 0.
    const scale = grow.interpolate({ inputRange: [0, 1], outputRange: [0.001, 1] });
    return (
      <Veil
        mode={pending}
        opacity={opacity}
        iconScale={iconScale}
        circle={{ left: o.x - radius, top: o.y - radius, size: radius * 2, scale }}
        contentOpacity={pop.interpolate({ inputRange: [0, 0.6, 1.6], outputRange: [0, 1, 1], extrapolate: 'clamp' })}
      />
    );
  }
  if (showArrival) return <Veil mode={nativeMode} opacity={opacity} iconScale={iconScale} />;
  return null;
}

const styles = StyleSheet.create({
  veil: { zIndex: 1000, elevation: 1000, overflow: 'hidden' },
  content: { alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', width: 320, height: 320, borderRadius: 160 },
  orb: { width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center', marginBottom: 22 },
  orbDark: {
    backgroundColor: '#D2FF3A',
    shadowColor: '#D2FF3A',
    shadowOpacity: 0.7,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 0 },
    elevation: 12,
  },
  orbLight: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#F59E0B',
    shadowOpacity: 0.35,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  title: { fontFamily: Font.display, fontSize: 30, letterSpacing: -0.6 },
  sub: { fontFamily: Font.body, fontSize: 14, marginTop: 6 },
});
