import type { StyleProp, TextStyle } from 'react-native';

import { Txt } from '@/components/landing/ui';
import { useCountUp } from '@/hooks/use-count-up';

type Props = {
  value: number;
  prefix?: string;
  suffix?: string;
  /** Flip to true to begin counting. */
  start: boolean;
  style?: StyleProp<TextStyle>;
};

export function AnimatedStat({ value, prefix = '', suffix = '', start, style }: Props) {
  const current = useCountUp(value, start);
  const format = (n: number) => `${prefix}${n.toLocaleString('en-US')}${suffix}`;

  return (
    // Screen readers get the final figure, not whichever frame is on screen.
    <Txt variant="hero" style={style} accessibilityLabel={format(value)}>
      {format(current)}
    </Txt>
  );
}
