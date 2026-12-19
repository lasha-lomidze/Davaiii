import { StyleSheet, View } from 'react-native';

import { E, Font, Radius } from '@/constants/electric';
import { type Language, setLanguage, useLanguage } from '@/i18n/language';
import { Pressable, Text } from '@/i18n/ui';

const OPTIONS: { key: Language; label: string }[] = [
  { key: 'ka', label: 'ქარ' },
  { key: 'en', label: 'EN' },
];

/** Georgian / English switch. Georgian is the default; the choice is remembered. */
export function LanguageToggle() {
  const language = useLanguage();
  const next = language === 'ka' ? 'en' : 'ka';

  return (
    <Pressable
      onPress={() => setLanguage(next)}
      hitSlop={6}
      accessibilityRole="button"
      // Named in the language it switches to, so people who can't read the current one can find it.
      accessibilityLabel={next === 'en' ? 'Switch language to English' : 'ქართულ ენაზე გადართვა'}
      style={styles.track}>
      {OPTIONS.map((o) => {
        const on = o.key === language;
        return (
          <View key={o.key} style={[styles.option, on && styles.optionOn]}>
            <Text raw style={[styles.label, { color: on ? '#fff' : E.inkMuted }]}>
              {o.label}
            </Text>
          </View>
        );
      })}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 32,
    padding: 3,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: E.lineStrong,
    backgroundColor: E.inkTint,
    flexShrink: 0,
  },
  option: { height: 24, minWidth: 32, paddingHorizontal: 7, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center' },
  optionOn: { backgroundColor: E.inkFill },
  label: { fontFamily: Font.bodyBold, fontSize: 11, lineHeight: 16 },
});
