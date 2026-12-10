import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => subscription.remove();
  }, []);
  return reduce;
}

/**
 * Counts from 0 to `target` once `start` is true.
 * With reduced motion on, returns `target` straight away.
 */
export function useCountUp(target: number, start: boolean, duration = 1800) {
  const [value, setValue] = useState(0);
  const reduceMotion = useReduceMotion();

  useEffect(() => {
    if (!start || reduceMotion) return;
    let frame: number;
    let startedAt: number | undefined;
    const tick = (now: number) => {
      startedAt ??= now;
      const progress = Math.min((now - startedAt) / duration, 1);
      setValue(Math.round(target * easeOutCubic(progress)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, start, duration, reduceMotion]);

  return reduceMotion ? target : value;
}
