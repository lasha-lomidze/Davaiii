// @refresh reset
// (Fast Refresh remounts this switch on every edit instead of reusing old hook state.)
import { LinearGradient } from 'expo-linear-gradient';
import { useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { nativeMode } from '@/constants/electric';
import { toggleColorMode, useColorMode } from '@/hooks/use-color-mode';
import { Pressable } from '@/i18n/ui';

/*
 * Native: the same little sky as the web switch (theme-toggle.web.tsx). Day is a sunrise with
 * drifting clouds and a glowing sun; night is a violet sky with twinkling stars and a lime moon.
 * Every part is driven by one shared 0→1 value, so all switches on screen move together, and
 * everything animates on the native thread.
 */

const W = 60;
const H = 32;
const KNOB = 24;
const INSET = 3;
const TRAVEL = W - 2 - KNOB - INSET * 2; // inside the 1px border

const slide = new Animated.Value(nativeMode === 'dark' ? 1 : 0);
const press = new Animated.Value(0);
const twinkle = [0, 1, 2, 3].map(() => new Animated.Value(1));

// Stars shimmer gently, each on its own rhythm.
twinkle.forEach((v, i) => {
  Animated.loop(
    Animated.sequence([
      Animated.delay(i * 520),
      Animated.timing(v, { toValue: 0.3, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(v, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]),
  ).start();
});

const clamp = 'clamp' as const;
const between = (a: number, b: number, from = 0, to = 1) =>
  slide.interpolate({ inputRange: [a, b], outputRange: [from, to], extrapolate: clamp });

const STARS = [
  { left: 9, top: 7, size: 2.5, color: '#FFFFFF' },
  { left: 19, top: 17, size: 2, color: '#FFFFFF' },
  { left: 8, top: 20, size: 1.8, color: '#FFFFFF' },
  { left: 25, top: 6, size: 2.5, color: '#EAFF9E' },
];

const CRATERS = [
  { left: 12, top: 5, size: 6 },
  { left: 6, top: 13, size: 4 },
  { left: 14, top: 15, size: 3 },
];

const knobMotion = {
  transform: [
    { translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [0, TRAVEL] }) },
    { rotate: slide.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-360deg'] }) },
    { scaleX: press.interpolate({ inputRange: [0, 1], outputRange: [1, 1.16] }) },
    { scaleY: press.interpolate({ inputRange: [0, 1], outputRange: [1, 0.92] }) },
  ],
};
const haloMotion = {
  transform: [
    { translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [0, TRAVEL] }) },
    { scale: press.interpolate({ inputRange: [0, 1], outputRange: [1, 1.15] }) },
  ],
};

/** Sliding sky switch: sun by day, moon by night. Light is the default. */
export function ThemeToggle() {
  const { isDark } = useColorMode();
  const ref = useRef<React.ComponentRef<typeof View>>(null);

  const onPress = () => {
    const go = (origin?: { x: number; y: number }) => {
      const next = toggleColorMode(origin);
      Animated.spring(slide, { toValue: next === 'dark' ? 1 : 0, friction: 7, tension: 38, useNativeDriver: true }).start();
    };
    const node = ref.current;
    if (!node) return go();
    node.measureInWindow((x, y, w, h) => go(w ? { x: x + w / 2, y: y + h / 2 } : undefined));
  };
  const pressTo = (v: number) => Animated.spring(press, { toValue: v, friction: 6, tension: 160, useNativeDriver: true }).start();

  return (
    <Pressable
      ref={ref}
      onPress={onPress}
      onPressIn={() => pressTo(1)}
      onPressOut={() => pressTo(0)}
      hitSlop={8}
      accessibilityRole="switch"
      accessibilityState={{ checked: isDark }}
      accessibilityLabel={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      style={styles.track}>
      {/* Day sky */}
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: between(0.15, 0.75, 1, 0) }]}>
        <LinearGradient colors={['#FFE2B4', '#FFC6C0', '#E4D6FF']} locations={[0, 0.55, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      </Animated.View>
      {/* Night sky */}
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: between(0.15, 0.75) }]}>
        <LinearGradient colors={['#3D2B8C', '#1F1752', '#0B0920']} locations={[0, 0.5, 1]} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={StyleSheet.absoluteFill} />
      </Animated.View>

      {/* Clouds drift off to the right as night falls */}
      <Animated.View
        style={[
          styles.cloud,
          { opacity: between(0, 0.45, 1, 0), transform: [{ translateX: between(0, 0.6, 0, 26) }] },
        ]}>
        <View style={styles.cloudPuff} />
      </Animated.View>
      <Animated.View
        style={[
          styles.cloudSmall,
          { opacity: between(0.05, 0.5, 0.75, 0), transform: [{ translateX: between(0.05, 0.7, 0, 26) }] },
        ]}
      />

      {/* Stars rise in one by one, then twinkle */}
      {STARS.map((s, i) => {
        const a = 0.35 + i * 0.1;
        return (
          <Animated.View
            key={i}
            style={[
              styles.star,
              {
                left: s.left,
                top: s.top,
                width: s.size,
                height: s.size,
                borderRadius: s.size,
                backgroundColor: s.color,
                shadowColor: s.color,
                opacity: Animated.multiply(between(a, a + 0.3), twinkle[i]),
                transform: [{ translateY: between(a, a + 0.4, 8, 0) }, { scale: between(a, a + 0.4, 0.2, 1) }],
              },
            ]}
          />
        );
      })}

      {/* Glow behind the knob: warm sun by day, lime moon by night */}
      <Animated.View style={[styles.halo, haloMotion]} pointerEvents="none">
        <Animated.View style={[styles.haloFill, { backgroundColor: 'rgba(255, 176, 50, 0.45)', opacity: between(0.2, 0.7, 1, 0) }]} />
        <Animated.View style={[styles.haloFill, { backgroundColor: 'rgba(210, 255, 58, 0.38)', opacity: between(0.3, 0.8) }]} />
      </Animated.View>

      {/* Knob: the sun spins into the moon */}
      <Animated.View style={[styles.knob, knobMotion]} pointerEvents="none">
        <LinearGradient colors={['#FFF7D1', '#FFD24A', '#FF9F1C']} locations={[0, 0.45, 1]} start={{ x: 0.2, y: 0.1 }} end={{ x: 0.85, y: 0.95 }} style={StyleSheet.absoluteFill} />
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: between(0.25, 0.65) }]}>
          <LinearGradient colors={['#FBFFE6', '#E4FF7A', '#B5E32A']} locations={[0, 0.45, 1]} start={{ x: 0.2, y: 0.1 }} end={{ x: 0.85, y: 0.95 }} style={StyleSheet.absoluteFill} />
        </Animated.View>
        {CRATERS.map((c, i) => (
          <Animated.View
            key={i}
            style={[
              styles.crater,
              {
                left: c.left,
                top: c.top,
                width: c.size,
                height: c.size,
                borderRadius: c.size,
                opacity: between(0.5 + i * 0.08, 0.8 + i * 0.08),
                transform: [{ scale: between(0.5 + i * 0.08, 0.9 + i * 0.08, 0.2, 1) }],
              },
            ]}
          />
        ))}
      </Animated.View>

      {/* Border on top so the sky never bleeds past it */}
      <Animated.View style={[styles.border, { borderColor: 'rgba(255, 160, 110, 0.55)', opacity: between(0.2, 0.7, 1, 0) }]} pointerEvents="none" />
      <Animated.View style={[styles.border, { borderColor: 'rgba(139, 99, 255, 0.6)', opacity: between(0.2, 0.7) }]} pointerEvents="none" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    width: W,
    height: H,
    borderRadius: H / 2,
    overflow: 'hidden',
    backgroundColor: '#FFD9C0',
  },
  border: { ...StyleSheet.absoluteFill, borderRadius: H / 2, borderWidth: 1 },
  cloud: { position: 'absolute', top: 8, right: 8, width: 15, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.95)' },
  cloudPuff: { position: 'absolute', left: -6, top: 3, width: 12, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.85)' },
  cloudSmall: { position: 'absolute', top: 19, right: 15, width: 11, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.95)' },
  star: { position: 'absolute', shadowOpacity: 0.9, shadowRadius: 3, shadowOffset: { width: 0, height: 0 } },
  halo: { position: 'absolute', top: (H - KNOB) / 2 - 3, left: INSET + 1 - 3, width: KNOB + 6, height: KNOB + 6 },
  haloFill: { ...StyleSheet.absoluteFill, borderRadius: (KNOB + 6) / 2 },
  knob: {
    position: 'absolute',
    top: (H - KNOB) / 2,
    left: INSET + 1,
    width: KNOB,
    height: KNOB,
    borderRadius: KNOB / 2,
    overflow: 'hidden',
  },
  crater: { position: 'absolute', backgroundColor: 'rgba(96, 120, 10, 0.32)' },
});
