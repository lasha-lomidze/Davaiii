import {
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import {
  NotoSansGeorgian_500Medium,
  NotoSansGeorgian_600SemiBold,
  NotoSansGeorgian_700Bold,
  NotoSansGeorgian_800ExtraBold,
} from '@expo-google-fonts/noto-sans-georgian';
import { Syne_700Bold, Syne_800ExtraBold } from '@expo-google-fonts/syne';
import { useFonts } from 'expo-font';
import { DefaultTheme, ThemeProvider, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Appearance, Platform } from 'react-native';

import AppTabs from '@/components/app-tabs';
import { ThemeTransition } from '@/components/theme-transition';
import { nativeMode, Raw } from '@/constants/electric';
import { syncColorModeToDocument, useColorMode } from '@/hooks/use-color-mode';
import { useLanguage } from '@/i18n/language';

// On the phone, keep the splash screen up until the brand fonts are ready. Text laid out in the
// fallback font isn't re-measured when the wider display font swaps in, which clipped the
// "Davaiii" wordmark on first launch.
if (Platform.OS !== 'web') SplashScreen.preventAutoHideAsync().catch(() => {});

// Native: system UI (keyboard, alerts, pickers) follows the app's chosen theme, not the phone's.
if (Platform.OS !== 'web') {
  try {
    Appearance.setColorScheme(nativeMode);
  } catch {
    // Older runtimes without an override: system UI keeps the phone's setting.
  }
}

const navTheme =
  Platform.OS === 'web'
    ? DefaultTheme
    : {
        ...DefaultTheme,
        dark: nativeMode === 'dark',
        colors: {
          ...DefaultTheme.colors,
          primary: Raw.coralFill,
          background: Raw.canvas,
          card: Raw.card,
          text: Raw.ink,
          border: Raw.line,
          notification: Raw.coralFill,
        },
      };

/** Web: keeps <html data-theme> in step with the saved light / dark choice. */
function WebThemeSync() {
  const { mode } = useColorMode();
  useEffect(() => {
    syncColorModeToDocument();
  }, [mode]);
  return null;
}

/** Web: tells the browser and screen readers which language the page is in. */
function WebLanguageSync() {
  const language = useLanguage();
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  return null;
}

export default function RootLayout() {
  // The phone feed is a full-screen photo: light status-bar icons there.
  const onFeed = usePathname() === '/';
  const [loaded, error] = useFonts({
    Syne_700Bold,
    Syne_800ExtraBold,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
    NotoSansGeorgian_500Medium,
    NotoSansGeorgian_600SemiBold,
    NotoSansGeorgian_700Bold,
    NotoSansGeorgian_800ExtraBold,
  });
  // A font that fails to load shouldn't keep the app stuck on the splash screen.
  const ready = loaded || !!error;

  useEffect(() => {
    if (ready && Platform.OS !== 'web') SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  // The web build renders immediately (static pages); text swaps to the brand fonts once they load.
  if (!ready && Platform.OS !== 'web') return null;

  return (
    <ThemeProvider value={navTheme}>
      {Platform.OS === 'web' && <WebThemeSync />}
      {Platform.OS === 'web' && <WebLanguageSync />}
      <AppTabs />
      {Platform.OS !== 'web' && (
        <>
          <StatusBar style={onFeed || nativeMode === 'dark' ? 'light' : 'dark'} />
          <ThemeTransition />
        </>
      )}
    </ThemeProvider>
  );
}
