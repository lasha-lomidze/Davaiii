import { type ComponentRef, type RefObject, useEffect, useState } from 'react';
import type { View } from 'react-native';

/** Becomes true the first time `ref` is at least `threshold` visible, then stays true. */
export function useInView(ref: RefObject<ComponentRef<typeof View> | null>, threshold = 0.35) {
  const [inView, setInView] = useState(false);

  useEffect(() => {
    // On web a View ref is the underlying DOM element.
    const node = ref.current as unknown as Element | null;
    if (!node) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setInView(true);
        observer.disconnect();
      },
      { threshold },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, threshold]);

  return inView;
}
