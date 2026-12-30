import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { SOLO_COLOR } from '@/components/challenges/mock-data';
import { fmtKm, isLive, runFraction, teamStandings } from '@/components/challenges/scoring';
import type { Challenge, LatLng, Run } from '@/components/challenges/types';
import { PulseDot, Txt } from '@/components/landing/ui';
import { Polyline } from '@/components/polyline';
import { type MapMarker, type MapRoute, StreetMap } from '@/components/street-map';
import { E, Font, Radius } from '@/constants/electric';

export type MapMode = 'live' | 'recap';

/** The part of a run recorded so far. */
export function visibleRoute(r: Run): LatLng[] {
  const f = runFraction(r);
  if (f >= 1) return r.route;
  return r.route.slice(0, Math.max(2, Math.ceil(r.route.length * f)));
}

export function runColor(ch: Challenge, r: Run) {
  return ch.teams.find((t) => t.id === ch.assignments[r.runnerId])?.color ?? SOLO_COLOR;
}

function bounds(points: LatLng[]) {
  let [minLat, maxLat, minLng, maxLng] = [90, -90, 180, -180];
  for (const p of points) {
    minLat = Math.min(minLat, p.lat);
    maxLat = Math.max(maxLat, p.lat);
    minLng = Math.min(minLng, p.lng);
    maxLng = Math.max(maxLng, p.lng);
  }
  return { minLat, maxLat, minLng, maxLng };
}

/** Web-mercator y at zoom 0, in 256-px tiles. */
const mercY = (lat: number) => {
  const s = Math.sin((lat * Math.PI) / 180);
  return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 256;
};

/** Centre and the largest whole zoom that shows every point inside the box. */
function fit(points: LatLng[], width: number, height: number) {
  if (!points.length) return { center: { lat: 52.505, lng: 13.41 }, zoom: 12 };
  const b = bounds(points);
  const dx = ((b.maxLng - b.minLng) / 360) * 256;
  const dy = mercY(b.minLat) - mercY(b.maxLat);
  const pad = 56;
  const zx = Math.log2(Math.max(1, width - pad * 2) / Math.max(dx, 1e-6));
  const zy = Math.log2(Math.max(1, height - pad * 2) / Math.max(dy, 1e-6));
  return {
    center: { lat: (b.minLat + b.maxLat) / 2, lng: (b.minLng + b.maxLng) / 2 },
    zoom: Math.max(11, Math.min(16, Math.floor(Math.min(zx, zy)))),
  };
}

/**
 * Every run of a challenge on a real map, coloured by team. `live` grows the runs still in
 * progress and marks the runners; `recap` shows the finished picture with start points.
 */
export function ChallengeMap({ challenge, mode, height = 420 }: { challenge: Challenge; mode: MapMode; height?: number }) {
  const [width, setWidth] = useState(0);
  const runs = challenge.runs;
  const all = runs.flatMap((r) => r.route);

  const routes: MapRoute[] = [];
  const markers: MapMarker[] = [];
  // Finished runs first, so live ones sit on top.
  const ordered = [...runs].sort((a, b) => Number(isLive(a)) - Number(isLive(b)));
  for (const r of ordered) {
    const color = runColor(challenge, r);
    if (mode === 'recap') {
      routes.push({ points: r.route, color, width: 3.5, opacity: 0.85 });
      markers.push({ kind: 'dot', at: r.route[0], color, size: 6 });
    } else {
      const pts = visibleRoute(r);
      const live = isLive(r);
      routes.push({ points: pts, color, width: live ? 5 : 3, opacity: live ? 1 : 0.55 });
      if (live) markers.push({ kind: 'dot', at: pts[pts.length - 1], color, size: 10, pulse: true });
    }
  }

  const liveCount = runs.filter(isLive).length;
  // Fit once per size / view: new runs appearing mid-session shouldn't jerk the map around.
  const fitKey = `${width}-${height}-${mode}`;
  const [fitted, setFitted] = useState({ key: '', view: fit(all, width, height) });
  if (width > 0 && fitted.key !== fitKey) setFitted({ key: fitKey, view: fit(all, width, height) });
  const view = fitted.view;

  return (
    <View style={[styles.wrap, { height }]} onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}>
      {width > 0 && (
        <StreetMap
          // Re-fit when the box changes size or the view switches.
          key={`${width}-${height}-${mode}`}
          center={view.center}
          initialZoom={view.zoom}
          height={height}
          routes={routes}
          markers={markers}
          rounded={false}
          overlay={
            <>
              <Legend challenge={challenge} mode={mode} />
              {mode === 'live' ? (
                <View style={styles.badge} pointerEvents="none">
                  <PulseDot color={E.onLime} size={6} />
                  <Txt variant="label" color={E.onLime}>
                    {`Live · ${liveCount} running`}
                  </Txt>
                </View>
              ) : (
                <View style={[styles.badge, styles.badgeRecap]} pointerEvents="none">
                  <Txt variant="label" color="#fff">
                    {`Recap · ${runs.length} runs`}
                  </Txt>
                </View>
              )}
            </>
          }
        />
      )}
    </View>
  );
}

/** Team name + colour swatch (+ distance in recap). Quick challenges show a single entry. */
export function Legend({ challenge, mode }: { challenge: Challenge; mode: MapMode }) {
  const teams = teamStandings(challenge);
  return (
    <View style={styles.legend} pointerEvents="none">
      {teams.length ? (
        teams.map(({ team, stats }) => (
          <View key={team.id} style={styles.legendRow}>
            <View style={[styles.swatch, { backgroundColor: team.color }]} />
            <Txt variant="caption" raw style={styles.legendText} numberOfLines={1}>
              {team.name}
            </Txt>
            {mode === 'recap' && (
              <Txt variant="caption" color={E.inkMuted} style={{ fontSize: 11 }}>
                {fmtKm(stats.distanceM)}
              </Txt>
            )}
          </View>
        ))
      ) : (
        <View style={styles.legendRow}>
          <View style={[styles.swatch, { backgroundColor: SOLO_COLOR }]} />
          <Txt variant="caption" style={styles.legendText}>
            Everyone’s runs
          </Txt>
        </View>
      )}
    </View>
  );
}

/** A small stylised city behind the routes: streets, a park and a river, laid out per challenge. */
/** Colours for the stylised city: light (thumbnails) or night (dark share card). */
const CITY = {
  light: { road: E.card, park: E.limeSoft, river: E.violetSoft, casing: E.card, pin: E.card },
  dark: {
    road: 'rgba(255,255,255,0.07)',
    park: 'rgba(210,255,58,0.07)',
    river: 'rgba(139,99,255,0.2)',
    casing: 'rgba(10,9,20,0.85)',
    pin: '#14121F',
  },
};

function MiniCity({ seed, width, height, tone }: { seed: number; width: number; height: number; tone: 'light' | 'dark' }) {
  const r = (n: number) => ((seed * (n + 7) * 9301 + 49297) % 233280) / 233280; // stable 0–1
  const c = CITY[tone];
  const road = c.road;
  const streets = [
    // Two avenues across, two down, one diagonal boulevard.
    [{ x: -4, y: height * (0.25 + r(1) * 0.1) }, { x: width + 4, y: height * (0.2 + r(2) * 0.1) }],
    [{ x: -4, y: height * (0.7 + r(3) * 0.1) }, { x: width + 4, y: height * (0.75 + r(4) * 0.08) }],
    [{ x: width * (0.3 + r(5) * 0.1), y: -4 }, { x: width * (0.25 + r(6) * 0.1), y: height + 4 }],
    [{ x: width * (0.72 + r(7) * 0.1), y: -4 }, { x: width * (0.78 + r(8) * 0.08), y: height + 4 }],
  ];
  const boulevard = [{ x: -4, y: height * (0.9 - r(9) * 0.2) }, { x: width + 4, y: height * (0.05 + r(10) * 0.2) }];
  const river = Array.from({ length: 9 }, (_, i) => ({
    x: (width / 8) * i,
    y: height * (0.55 + r(11) * 0.15) + Math.sin(i * 0.9 + seed) * height * 0.08,
  }));
  const parkLeft = r(12) > 0.5;
  return (
    <>
      <View
        style={{
          position: 'absolute',
          width: width * 0.34,
          height: height * 0.3,
          borderRadius: 12,
          backgroundColor: c.park,
          top: height * 0.06,
          ...(parkLeft ? { left: width * 0.04 } : { right: width * 0.04 }),
        }}
      />
      <Polyline points={river} color={c.river} width={Math.max(5, width / 14)} />
      {streets.map((s, i) => (
        <Polyline key={i} points={s} color={road} width={Math.max(2.5, width / 34)} opacity={0.9} />
      ))}
      <Polyline points={boulevard} color={road} width={Math.max(4, width / 20)} opacity={0.9} />
    </>
  );
}

/**
 * Small static drawing of all routes, no map tiles: for share cards and list thumbnails.
 * `map` adds a stylised city underneath, white route casings and start / now markers.
 */
export function RouteSketch({
  challenge,
  width,
  height,
  stroke = 2,
  background = 'transparent',
  variant = 'plain',
  tone = 'light',
}: {
  challenge: Challenge;
  width: number;
  height: number;
  stroke?: number;
  background?: string;
  variant?: 'plain' | 'map';
  /** Colours of the `map` variant: light for thumbnails, dark for the night-themed share card. */
  tone?: 'light' | 'dark';
}) {
  const isMap = variant === 'map';
  const city = CITY[tone];
  const seed = [...challenge.id].reduce((s, ch) => s + ch.charCodeAt(0), 0);
  const all = challenge.runs.flatMap((r) => r.route);
  if (!all.length) {
    return (
      <View style={{ width, height, backgroundColor: background, overflow: 'hidden' }} pointerEvents="none">
        {isMap && <MiniCity seed={seed} width={width} height={height} tone={tone} />}
      </View>
    );
  }
  const b = bounds(all);
  const top = mercY(b.maxLat);
  const spanX = ((b.maxLng - b.minLng) / 360) * 256;
  const spanY = mercY(b.minLat) - top;
  const pad = isMap ? 14 : 8;
  const k = Math.min((width - pad * 2) / spanX, (height - pad * 2) / spanY);
  const offX = (width - spanX * k) / 2;
  const offY = (height - spanY * k) / 2;
  const toXY = (p: LatLng) => ({
    x: offX + ((p.lng - b.minLng) / 360) * 256 * k,
    y: offY + (mercY(p.lat) - top) * k,
  });

  if (!isMap) {
    return (
      <View style={{ width, height, backgroundColor: background, overflow: 'hidden' }} pointerEvents="none">
        {challenge.runs.map((r) => (
          <Polyline key={r.id} points={r.route.map(toXY)} color={runColor(challenge, r)} width={stroke} opacity={0.85} />
        ))}
      </View>
    );
  }

  // Finished runs underneath, live ones on top.
  const runs = [...challenge.runs].sort((a, c) => Number(isLive(a)) - Number(isLive(c)));
  const line = Math.max(2.4, stroke * 1.5);
  return (
    <View style={{ width, height, backgroundColor: background, overflow: 'hidden' }} pointerEvents="none">
      <MiniCity seed={seed} width={width} height={height} tone={tone} />
      {runs.map((r) => (
        <Polyline key={`${r.id}-casing`} points={visibleRoute(r).map(toXY)} color={city.casing} width={line + 3} />
      ))}
      {runs.map((r) => (
        <Polyline key={r.id} points={visibleRoute(r).map(toXY)} color={runColor(challenge, r)} width={line} />
      ))}
      {runs.map((r) => {
        const pts = visibleRoute(r).map(toXY);
        if (!pts.length) return null;
        const start = pts[0];
        const end = pts[pts.length - 1];
        const color = runColor(challenge, r);
        const live = isLive(r);
        return (
          <View key={`${r.id}-pins`} style={StyleSheet.absoluteFill}>
            <View style={[styles.sketchStart, { left: start.x - 3, top: start.y - 3, borderColor: color, backgroundColor: city.pin }]} />
            {live && (
              <View style={[styles.sketchNow, { left: end.x - 6, top: end.y - 6, backgroundColor: city.pin }]}>
                <PulseDot color={color} size={8} />
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', overflow: 'hidden', backgroundColor: E.ground },
  legend: {
    position: 'absolute',
    left: 12,
    bottom: 22,
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: E.glass,
    boxShadow: '0px 4px 12px rgba(13, 14, 21, 0.12)',
    maxWidth: 230,
  },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  swatch: { width: 18, height: 6, borderRadius: 3 },
  legendText: { fontFamily: Font.bodyBold, flexShrink: 1 },
  badge: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: E.lime,
  },
  badgeRecap: { backgroundColor: E.inkFill },
  sketchStart: { position: 'absolute', width: 6, height: 6, borderRadius: 3, borderWidth: 1.5, backgroundColor: E.card },
  sketchNow: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: E.card,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 1px 4px rgba(13, 14, 21, 0.25)',
  },
});
