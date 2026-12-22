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

/** Small static drawing of all routes, no map tiles: for share cards and list thumbnails. */
export function RouteSketch({
  challenge,
  width,
  height,
  stroke = 2,
  background = 'transparent',
}: {
  challenge: Challenge;
  width: number;
  height: number;
  stroke?: number;
  background?: string;
}) {
  const all = challenge.runs.flatMap((r) => r.route);
  if (!all.length) return <View style={{ width, height, backgroundColor: background }} />;
  const b = bounds(all);
  const top = mercY(b.maxLat);
  const spanX = ((b.maxLng - b.minLng) / 360) * 256;
  const spanY = mercY(b.minLat) - top;
  const pad = 8;
  const k = Math.min((width - pad * 2) / spanX, (height - pad * 2) / spanY);
  const offX = (width - spanX * k) / 2;
  const offY = (height - spanY * k) / 2;
  const toXY = (p: LatLng) => ({
    x: offX + ((p.lng - b.minLng) / 360) * 256 * k,
    y: offY + (mercY(p.lat) - top) * k,
  });
  return (
    <View style={{ width, height, backgroundColor: background, overflow: 'hidden' }} pointerEvents="none">
      {challenge.runs.map((r) => (
        <Polyline key={r.id} points={r.route.map(toXY)} color={runColor(challenge, r)} width={stroke} opacity={0.85} />
      ))}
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
});
