import {
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { Syne_700Bold, Syne_800ExtraBold } from '@expo-google-fonts/syne';
import { useFonts } from 'expo-font';
import { DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import AppTabs from '@/components/app-tabs';

// On the phone, keep the splash screen up until the brand fonts are ready. Text laid out in the
// fallback font isn't re-measured when the wider display font swaps in, which clipped the
// "Davaiii" wordmark on first launch.
if (Platform.OS !== 'web') SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Syne_700Bold,
    Syne_800ExtraBold,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
  // A font that fails to load shouldn't keep the app stuck on the splash screen.
  const ready = loaded || !!error;

  useEffect(() => {
    if (ready && Platform.OS !== 'web') SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  // The web build renders immediately (static pages); text swaps to the brand fonts once they load.
  if (!ready && Platform.OS !== 'web') return null;

  return (
    <ThemeProvider value={DefaultTheme}>
      <AppTabs />
    </ThemeProvider>
  );
}
