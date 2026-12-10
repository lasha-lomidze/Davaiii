import { type ComponentRef, type RefObject, useEffect, useState } from 'react';
import { useWindowDimensions, type View } from 'react-native';

/**
 * Native counterpart of use-in-view.web.ts. React Native does not enable
 * IntersectionObserver by default, so measure the view's position until it shows up.
 */
export function useInView(ref: RefObject<ComponentRef<typeof View> | null>, threshold = 0.35) {
  const [inView, setInView] = useState(false);
  const { height: windowHeight } = useWindowDimensions();

  useEffect(() => {
    if (inView) return;
    const timer = setInterval(() => {
      ref.current?.measureInWindow((_x, y, _width, height) => {
        const visible = Math.min(y + height, windowHeight) - Math.max(y, 0);
        if (height > 0 && visible >= height * threshold) setInView(true);
      });
    }, 150);
    return () => clearInterval(timer);
  }, [ref, threshold, windowHeight, inView]);

  return inView;
}
