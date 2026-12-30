import { type RefObject, useEffect, useRef } from 'react';
import { Platform } from 'react-native';

/*
 * Keeps the host flow in view without the person having to scroll:
 * the new step lines up at the top, fields that appear after a choice slide into view,
 * and a problem found on "Next" is centred on screen. Web only; native scrolls the ScrollView.
 */

const isWeb = Platform.OS === 'web' && typeof document !== 'undefined';
const smooth = (): ScrollBehavior =>
  globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

let lastStepAt = 0;
let lastAutoScrollAt = 0;

/** Brings the top of the step into view, but only if it has scrolled out of sight. */
export function scrollStepIntoView(node: unknown) {
  lastStepAt = Date.now();
  if (!isWeb || !node) return false;
  const el = node as HTMLElement;
  if (typeof el.getBoundingClientRect !== 'function') return false;
  if (el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: smooth(), block: 'start' });
  return true;
}

/**
 * Scrolls this element into view when it appears.
 * `reveal`: only after a choice (not when a step first opens), and only as far as needed.
 * `error`: always, centred, so the problem is the first thing they see.
 */
export function useScrollOnMount<T>(kind: 'reveal' | 'error'): RefObject<T | null> {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current as unknown as HTMLElement | null;
    if (!isWeb || !el?.scrollIntoView) return;
    if (kind === 'reveal' && Date.now() - lastStepAt < 600) return;
    // Wait a frame so the new content has its size before measuring.
    const id = requestAnimationFrame(() => {
      // Several errors can appear at once: the first one (top of the page) wins.
      if (Date.now() - lastAutoScrollAt < 80) return;
      lastAutoScrollAt = Date.now();
      el.scrollIntoView({ behavior: smooth(), block: kind === 'error' ? 'center' : 'nearest' });
    });
    return () => cancelAnimationFrame(id);
  }, [kind]);
  return ref;
}
