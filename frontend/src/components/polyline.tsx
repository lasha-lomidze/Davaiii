import { memo } from 'react';
import { View } from 'react-native';

export type ScreenPoint = { x: number; y: number };

/**
 * A line through screen points, drawn as rotated rounded bars. Plain Views, so it renders the
 * same on web, iOS and Android without an SVG or native map module. Rounded ends double as
 * joints, so bends look smooth at the widths we use (2–8 px).
 */
export const Polyline = memo(function Polyline({
  points,
  color,
  width = 4,
  opacity = 1,
}: {
  points: ScreenPoint[];
  color: string;
  width?: number;
  opacity?: number;
}) {
  const segments = [];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len < 0.5) continue;
    segments.push(
      <View
        key={i}
        style={{
          position: 'absolute',
          left: (a.x + b.x) / 2 - (len + width) / 2,
          top: (a.y + b.y) / 2 - width / 2,
          width: len + width,
          height: width,
          borderRadius: width / 2,
          backgroundColor: color,
          transform: [{ rotate: `${Math.atan2(dy, dx)}rad` }],
        }}
      />,
    );
  }
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, opacity }}>
      {segments}
    </View>
  );
});
