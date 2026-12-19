import { router } from 'expo-router';
import { Image, Platform, StyleSheet, View } from 'react-native';

import { Txt } from '@/components/landing/ui';
import { Font } from '@/constants/electric';
import { Pressable } from '@/i18n/ui';

/**
 * App-only header: logo + wordmark. On web the site navbar already shows the brand,
 * and the profile lives in the bottom tab bar, so this renders nothing there.
 */
export function BrandHeader() {
  if (Platform.OS === 'web') return null;
  return (
    <View style={styles.header}>
      <Pressable onPress={() => router.push('/')} style={styles.brand} accessibilityRole="link" accessibilityLabel="Davaiii home">
        <Image source={require('../../assets/images/logo.png')} style={styles.logo} resizeMode="cover" />
        <Txt variant="md" style={styles.text}>
          Davaiii
        </Txt>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logo: { width: 32, height: 32, borderRadius: 9 },
  // No negative letterSpacing: iOS under-measures the wide display font with it and clips the word.
  text: { fontFamily: Font.displayBold, fontSize: 22, lineHeight: 28, paddingRight: 2, flexShrink: 0 },
});
