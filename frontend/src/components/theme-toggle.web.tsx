import { useRef } from 'react';
import { View } from 'react-native';

import { toggleColorMode, useColorMode } from '@/hooks/use-color-mode';
import { Pressable } from '@/i18n/ui';

/** RN Web passes `dataSet` through as data-* attributes; the look and motion live in global.css. */
const tt = (part: string) => ({ dataSet: { tt: part } }) as object;

/**
 * Web: a little sky in a pill. Day is a soft sunrise with drifting clouds and a glowing sun; night is a
 * violet sky with twinkling stars and a lime moon. On click the knob glides over with a spin, the sky
 * cross-fades, and the new theme spreads across the page from the switch (see use-color-mode).
 * All visuals key off <html data-theme>, so the first paint is already right for a saved theme.
 */
export function ThemeToggle() {
  const { isDark } = useColorMode();
  const ref = useRef<React.ComponentRef<typeof View>>(null);

  const onPress = () => {
    const el = ref.current as unknown as HTMLElement | null;
    const r = el?.getBoundingClientRect?.();
    toggleColorMode(r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : undefined);
  };

  return (
    <Pressable
      ref={ref}
      onPress={onPress}
      accessibilityRole="switch"
      accessibilityState={{ checked: isDark }}
      accessibilityLabel={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      {...tt('track')}>
      <View {...tt('day')}>
        <View {...tt('cloud')} />
        <View {...tt('cloud2')} />
      </View>
      <View {...tt('night')}>
        <View {...tt('star')} />
        <View {...tt('star')} />
        <View {...tt('star')} />
        <View {...tt('star')} />
      </View>
      <View {...tt('knob')}>
        <View {...tt('crater')} />
        <View {...tt('crater')} />
        <View {...tt('crater')} />
      </View>
    </Pressable>
  );
}
