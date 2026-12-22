import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Linking, PanResponder, Platform, StyleSheet, View } from 'react-native';

import { PulseDot } from '@/components/landing/ui';
import { Polyline } from '@/components/polyline';
import { E, Font, Glow, isWeb, nativeMode, Radius } from '@/constants/electric';
import { Pressable, Text } from '@/i18n/ui';

/**
 * Lightweight slippy map built from raster tiles. No native module needed, so it works
 * the same on web, iOS and Android.
 *
 * - Drag to pan, +/- to zoom, recenter button to jump back.
 * - The mouse wheel is intentionally NOT captured, so the page keeps scrolling over the map.
 *
 * Tiles default to the public OpenStreetMap server, which is fine for development and light
 * use. For production, point EXPO_PUBLIC_MAP_TILE_URL at a provider with an API key
 * (e.g. MapTiler, Stadia, CARTO) and update MAP_ATTRIBUTION to match. Template placeholders:
 * {s} subdomain, {z}/{x}/{y} tile, {r} "@2x" on retina-capable providers.
 */

const TILE = 256;
const MIN_ZOOM = 11;
const MAX_ZOOM = 18;
const TILE_URL = process.env.EXPO_PUBLIC_MAP_TILE_URL ?? 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const MAP_ATTRIBUTION = process.env.EXPO_PUBLIC_MAP_ATTRIBUTION ?? '© OpenStreetMap contributors';
const SUBDOMAINS = 'abcd';
/** Duration of the animated pan to a focused point. */
const PAN_MS = 380;

type LatLng = { lat: number; lng: number };

function project({ lat, lng }: LatLng, zoom: number) {
  const scale = TILE * 2 ** zoom;
  const sin = Math.sin((lat * Math.PI) / 180);
  return {
    x: ((lng + 180) / 360) * scale,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale,
  };
}

function metersPerPixel(lat: number, zoom: number) {
  return (156543.03392 * Math.cos((lat * Math.PI) / 180)) / 2 ** zoom;
}

function tileUrl(x: number, y: number, z: number) {
  const n = 2 ** z;
  const wx = ((x % n) + n) % n;
  return TILE_URL.replace('{s}', SUBDOMAINS[(wx + y) % SUBDOMAINS.length])
    .replace('{z}', String(z))
    .replace('{x}', String(wx))
    .replace('{y}', String(y))
    .replace('{r}', '@2x');
}

export type MapMarker =
  | { kind: 'pin'; at: LatLng }
  | { kind: 'area'; at: LatLng; radiusMeters: number }
  /** Soft glow sized in metres; `intensity` 0..1 drives the color. */
  | { kind: 'heat'; at: LatLng; radiusMeters: number; intensity: number }
  /** Tappable event dot with an optional label bubble. */
  | { kind: 'drop'; at: LatLng; label?: string; color?: string; onPress?: () => void }
  /** Small round marker, e.g. a route's start / finish or a runner on the move (`pulse`). */
  | { kind: 'dot'; at: LatLng; color: string; size?: number; pulse?: boolean };

/** A line drawn on the map through geographic points (a GPS track). */
export type MapRoute = { points: LatLng[]; color: string; width?: number; opacity?: number };

export function StreetMap({
  center,
  markers,
  routes,
  height = 300,
  initialZoom = 15,
  overlay,
  rounded = true,
  controlsTop = 12,
  focus,
  focusInsets,
}: {
  center: LatLng;
  /**
   * Smoothly pans to `at` whenever `seq` changes (bump it to re-pan to the same point).
   * The first value is ignored, so the map still opens on `center`.
   */
  focus?: { at: LatLng; seq: number };
  /** Screen space covered by floating UI; focused points are centered in what's left. */
  focusInsets?: { top: number; bottom: number };
  markers: MapMarker[];
  /** Lines drawn under the markers. */
  routes?: MapRoute[];
  height?: number;
  initialZoom?: number;
  /** Extra UI drawn on top of the map (cards, buttons). */
  overlay?: ReactNode;
  /** Rounded card corners; turn off for an edge-to-edge map. */
  rounded?: boolean;
  /** Distance of the zoom / recenter buttons from the top, to clear UI floating over the map. */
  controlsTop?: number;
}) {
  const [width, setWidth] = useState(0);
  const [zoom, setZoom] = useState(initialZoom);
  // Pan offset in screen pixels from `center` at the current zoom.
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  // Created once. Drag deltas and pan animations are applied with functional updates, so the
  // handlers never need to read render-time values; `lastX/lastY` and the pending animation
  // frame live in this closure, not in refs.
  const [{ pan, animateTo, stopAnim }] = useState(() => {
    let lastX = 0;
    let lastY = 0;
    let frame: number | null = null;

    const stop = () => {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
    };
    /** Eases the pan offset to `to` (ease-out cubic). Any drag, zoom or new pan cancels it. */
    const animate = (to: { x: number; y: number }) => {
      stop();
      let from: { x: number; y: number } | null = null;
      const start = Date.now();
      const tick = () => {
        const t = Math.min(1, (Date.now() - start) / PAN_MS);
        const k = 1 - (1 - t) ** 3;
        setOffset((o) => {
          from ??= o;
          return { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k };
        });
        frame = t < 1 ? requestAnimationFrame(tick) : null;
      };
      frame = requestAnimationFrame(tick);
    };

    const responder = PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) + Math.abs(g.dy) > 4,
      onPanResponderGrant: () => {
        stop();
        lastX = 0;
        lastY = 0;
        setDragging(true);
      },
      onPanResponderMove: (_e, g) => {
        const dx = g.dx - lastX;
        const dy = g.dy - lastY;
        lastX = g.dx;
        lastY = g.dy;
        setOffset((o) => ({ x: o.x - dx, y: o.y - dy }));
      },
      onPanResponderRelease: () => setDragging(false),
      onPanResponderTerminate: () => setDragging(false),
      // Keep the gesture while dragging the map instead of handing it to the page.
      onPanResponderTerminationRequest: () => false,
    });
    return { pan: responder, animateTo: animate, stopAnim: stop };
  });
  useEffect(() => stopAnim, [stopAnim]);

  // Pan to the focused point when its seq changes. Only the seq matters: zoom, size and
  // center are read as they are at that moment.
  const focusSeq = focus?.seq;
  const firstSeq = useRef(focusSeq);
  useEffect(() => {
    if (!focus || focusSeq === firstSeq.current || width === 0) return;
    firstSeq.current = undefined; // from now on every change pans, including back to the first one
    const p = project(focus.at, zoom);
    const c = project(center, zoom);
    const top = focusInsets?.top ?? 0;
    const bottom = focusInsets?.bottom ?? 0;
    const targetY = Math.max(top, Math.min(height - bottom, (top + height - bottom) / 2));
    animateTo({ x: p.x - c.x, y: p.y - c.y + height / 2 - targetY });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusSeq]);

  const changeZoom = (delta: number) => {
    const next = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom + delta));
    if (next === zoom) return;
    stopAnim();
    const f = 2 ** (next - zoom);
    setOffset({ x: offset.x * f, y: offset.y * f });
    setZoom(next);
  };
  const recenter = () => {
    stopAnim();
    setOffset({ x: 0, y: 0 });
    setZoom(initialZoom);
  };

  const c = project(center, zoom);
  const originX = c.x + offset.x - width / 2; // world px at the map's left edge
  const originY = c.y + offset.y - height / 2;

  const tiles: { key: string; url: string; left: number; top: number }[] = [];
  if (width > 0) {
    const max = 2 ** zoom;
    for (let ty = Math.floor(originY / TILE); ty <= Math.floor((originY + height) / TILE); ty++) {
      if (ty < 0 || ty >= max) continue;
      for (let tx = Math.floor(originX / TILE); tx <= Math.floor((originX + width) / TILE); tx++) {
        tiles.push({
          key: `${zoom}/${tx}/${ty}`,
          url: tileUrl(tx, ty, zoom),
          left: tx * TILE - originX,
          top: ty * TILE - originY,
        });
      }
    }
  }

  const toScreen = (p: LatLng) => {
    const w = project(p, zoom);
    return { left: w.x - originX, top: w.y - originY };
  };
  const moved = offset.x !== 0 || offset.y !== 0 || zoom !== initialZoom;

  return (
    <View
      style={[
        styles.wrap,
        { height },
        !rounded && { borderRadius: 0 },
        Platform.OS === 'web' &&
          ({
            cursor: dragging ? 'grabbing' : 'grab',
            userSelect: 'none',
          } as object),
      ]}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      {...pan.panHandlers}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {/* Tagged so the web dark theme can re-tint the raster tiles (see constants/palette.ts). */}
        <View style={StyleSheet.absoluteFill} {...({ dataSet: { maptiles: 'true' } } as object)}>
          {tiles.map((t) => (
            <Image
              key={t.key}
              source={t.url}
              style={[styles.tile, { left: t.left, top: t.top }]}
              cachePolicy="memory-disk"
              transition={120}
            />
          ))}
          {/* Native night mode: raster tiles can't be re-tinted, so lay a deep veil over them. */}
          {!isWeb && nativeMode === 'dark' && <View style={[StyleSheet.absoluteFill, styles.nightVeil]} />}
        </View>

        {width > 0 &&
          routes?.map((r, i) => (
            <Polyline
              key={`route-${i}`}
              points={r.points.map((pt) => {
                const s = toScreen(pt);
                return { x: s.left, y: s.top };
              })}
              color={r.color}
              width={r.width}
              opacity={r.opacity}
            />
          ))}

        {width > 0 &&
          markers.map((m, i) => {
            if (m.kind === 'drop') return null; // drawn in the interactive layer below
            const p = toScreen(m.at);
            if (m.kind === 'dot') {
              const size = m.size ?? 10;
              return (
                <View
                  key={i}
                  style={[
                    styles.dot,
                    { left: p.left - size / 2 - 2, top: p.top - size / 2 - 2, width: size + 4, height: size + 4, borderRadius: size },
                  ]}>
                  {m.pulse ? <PulseDot color={m.color} size={size} /> : <View style={{ width: size, height: size, borderRadius: size, backgroundColor: m.color }} />}
                </View>
              );
            }
            if (m.kind === 'area' || m.kind === 'heat') {
              const r = m.radiusMeters / metersPerPixel(m.at.lat, zoom);
              return (
                <View
                  key={i}
                  style={[
                    m.kind === 'area' ? styles.area : heatStyle(m.intensity),
                    { left: p.left - r, top: p.top - r, width: r * 2, height: r * 2, borderRadius: r },
                  ]}
                />
              );
            }
            return (
              <View key={i} style={[styles.pinWrap, { left: p.left - 22, top: p.top - 50 }]}>
                <View style={styles.pin}>
                  <Ionicons name="location" size={22} color="#fff" />
                </View>
                <View style={styles.pinTip} />
              </View>
            );
          })}
      </View>

      {/* Interactive markers: taps open them, drags still pan the map. */}
      {width > 0 && (
        <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
          {markers.map((m, i) => {
            if (m.kind !== 'drop') return null;
            const p = toScreen(m.at);
            if (p.left < -40 || p.top < -40 || p.left > width + 40 || p.top > height + 40) return null;
            return (
              <View key={i} pointerEvents="box-none" style={[styles.dropWrap, { left: p.left - 80, top: p.top - 14 }]}>
                {m.label && (
                  <View style={styles.dropLabel} pointerEvents="none">
                    <Text style={styles.dropLabelText} numberOfLines={1}>
                      {m.label}
                    </Text>
                  </View>
                )}
                <Pressable
                  onPress={m.onPress}
                  disabled={!m.onPress}
                  accessibilityRole={m.onPress ? 'link' : undefined}
                  accessibilityLabel={m.label}
                  style={(state) => [
                    styles.drop,
                    { backgroundColor: m.color ?? E.coralFill },
                    (state as { hovered?: boolean }).hovered && { transform: [{ scale: 1.15 }] },
                  ]}>
                  <Ionicons name="flash" size={12} color="#fff" />
                </Pressable>
              </View>
            );
          })}
        </View>
      )}

      {overlay}

      <View style={[styles.controls, { top: controlsTop }]}>
        <MapButton icon="add" label="Zoom in" onPress={() => changeZoom(1)} disabled={zoom >= MAX_ZOOM} />
        <View style={styles.controlDivider} />
        <MapButton icon="remove" label="Zoom out" onPress={() => changeZoom(-1)} disabled={zoom <= MIN_ZOOM} />
      </View>
      {moved && (
        <Pressable onPress={recenter} style={[styles.recenter, { top: controlsTop + 80 }]} accessibilityLabel="Recenter map">
          <Ionicons name="locate" size={16} color={E.ink} />
        </Pressable>
      )}

      <Pressable
        onPress={() => Linking.openURL('https://www.openstreetmap.org/copyright')}
        style={styles.attribution}
        accessibilityRole="link">
        <Text style={styles.attributionText}>{MAP_ATTRIBUTION}</Text>
      </Pressable>
    </View>
  );
}

/** Low intensity = lime glow, high = coral; blurred on web for a heat-map feel. */
function heatStyle(intensity: number) {
  const t = Math.max(0, Math.min(1, intensity));
  const color = t > 0.66 ? '255, 77, 46' : t > 0.33 ? '255, 140, 60' : '190, 235, 40';
  return {
    position: 'absolute' as const,
    backgroundColor: `rgba(${color}, ${0.22 + t * 0.25})`,
    ...(Platform.OS === 'web' ? ({ filter: 'blur(14px)' } as object) : null),
  };
}

function MapButton({
  icon,
  label,
  onPress,
  disabled,
}: {
  icon: 'add' | 'remove';
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityLabel={label} style={styles.control}>
      <Ionicons name={icon} size={18} color={disabled ? E.inkFaint : E.ink} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: 20, overflow: 'hidden', backgroundColor: E.ground },
  tile: { position: 'absolute', width: TILE, height: TILE },
  nightVeil: { backgroundColor: 'rgba(9, 8, 15, 0.58)' },

  area: {
    position: 'absolute',
    backgroundColor: 'rgba(255, 77, 46, 0.16)',
    borderWidth: 2,
    borderColor: 'rgba(219, 52, 23, 0.55)',
  },
  pinWrap: { position: 'absolute', width: 44, alignItems: 'center' },
  dot: { position: 'absolute', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', boxShadow: '0px 1px 4px rgba(0,0,0,0.3)' },
  pin: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: E.coralFill,
    borderWidth: 3,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: Glow.coral,
  },
  pinTip: {
    width: 10,
    height: 10,
    marginTop: -6,
    backgroundColor: E.coralFill,
    transform: [{ rotate: '45deg' }],
    borderRightWidth: 3,
    borderBottomWidth: 3,
    borderColor: '#fff',
  },

  dropWrap: { position: 'absolute', width: 160, alignItems: 'center' },
  dropLabel: {
    position: 'absolute',
    bottom: 32,
    maxWidth: 160,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
    backgroundColor: E.card,
    boxShadow: Glow.card,
  },
  dropLabelText: { fontFamily: Font.bodyBold, fontSize: 12, color: E.ink },
  drop: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
    boxShadow: Glow.coral,
  },
  controls: {
    position: 'absolute',
    top: 12,
    right: 12,
    borderRadius: 12,
    backgroundColor: E.card,
    boxShadow: Glow.card,
    overflow: 'hidden',
  },
  control: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlDivider: { height: 1, backgroundColor: E.line },
  recenter: {
    position: 'absolute',
    top: 92,
    right: 12,
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: E.card,
    boxShadow: Glow.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attribution: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    paddingHorizontal: 6,
    paddingVertical: 2,
    backgroundColor: E.glass,
    borderTopLeftRadius: Radius.sm,
  },
  attributionText: { fontFamily: Font.body, fontSize: 9, color: E.inkMuted },
});
