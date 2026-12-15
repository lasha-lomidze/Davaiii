import { Platform, ScrollView, StyleSheet } from 'react-native';

import { SwipeFeed } from '@/components/feed/swipe-feed';
import { HappeningTonight } from '@/components/landing/events';
import { Footer } from '@/components/landing/footer';
import { Hero } from '@/components/landing/hero';
import { HostCta } from '@/components/landing/host-cta';
import { Stats, Testimonials } from '@/components/landing/proof';
import { Triad } from '@/components/landing/triad';
import { VibeRadar } from '@/components/landing/vibe-radar';
import { E } from '@/constants/electric';
import { BottomTabInset } from '@/constants/theme';
import { PageTitle } from '@/components/page-title';

function HomeScreenPage() {
  // The phone app opens straight into the swipe feed; the marketing landing page is web-only.
  if (Platform.OS !== 'web') return <SwipeFeed />;
  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={{ paddingBottom: Platform.OS === 'web' ? 0 : BottomTabInset }}>
      <Hero />
      <HappeningTonight />
      <Triad />
      <VibeRadar />
      <Stats />
      <Testimonials />
      <HostCta />
      <Footer />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: E.canvas },
});

export default function HomeScreen() {
  return (
    <>
      <PageTitle title="Davaiii" />
      <HomeScreenPage />
    </>
  );
}
