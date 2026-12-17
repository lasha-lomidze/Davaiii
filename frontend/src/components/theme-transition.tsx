// @refresh reset
// (Fast Refresh remounts this overlay on every edit instead of reusing old hook state.)
import { Ionicons } from '@expo/vector-icons';
import { reloadAppAsync } from 'expo';
import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';

import { Font, nativeMode } from '@/constants/electric';
import { darkPalette, lightPalette } from '@/constants/palette';
import { readStoredTheme, writeStoredTheme } from '@/constants/theme-storage';
import { type ColorMode, usePendingColorMode } from '@/hooks/use-color-mode';

/** A switch made this recently means we just reloaded into the new theme: fade in from the veil. */
const JUST_SWITCHED_MS = 8000;

function Veil({ mode, opacity, iconScale }: { mode: ColorMode; opacity: Animated.Value; iconScale: Animated.AnimatedInterpolation<number> }) {
  const p = mode === 'dark' ? darkPalette : lightPalette;
  const dark = mode === 'dark';
  return (
    <Animated.View pointerEvents="auto" style={[StyleSheet.absoluteFill, styles.veil, { backgroundColor: p.canvas, opacity }]}>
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
    </Animated.View>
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

  // Fade in, save and reload when the user flips the switch.
  useEffect(() => {
    if (!pending) return;
    opacity.setValue(0);
    pop.setValue(0);
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 380, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.spring(pop, { toValue: 1, friction: 5, tension: 70, useNativeDriver: true }),
    ]).start(() => {
      writeStoredTheme({ mode: pending, switchedAt: Date.now() });
      setTimeout(() => {
        reloadAppAsync('Theme changed').catch(() => {});
      }, 180);
    });
  }, [pending, opacity, pop]);

  const iconScale = pop.interpolate({ inputRange: [0, 1, 1.6], outputRange: [0.4, 1, 1.25] });

  if (pending) return <Veil mode={pending} opacity={opacity} iconScale={iconScale} />;
  if (showArrival) return <Veil mode={nativeMode} opacity={opacity} iconScale={iconScale} />;
  return null;
}

const styles = StyleSheet.create({
  veil: { zIndex: 1000, elevation: 1000, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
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
