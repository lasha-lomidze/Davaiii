import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button, Chip, Txt } from '@/components/landing/ui';
import { E, Glow } from '@/constants/electric';
import { PageTitle } from '@/components/page-title';

/** Shown for any unknown URL. */
function NotFoundPage() {
  return (
    <View style={styles.root}>
      <View style={styles.card}>
        <View style={styles.icon}>
          <Ionicons name="compass-outline" size={30} color={E.coralFill} />
        </View>
        <Chip label="404 · Off the map" tone="coral" />
        <Txt variant="xl" style={{ textAlign: 'center' }}>
          This Davai already wrapped up
        </Txt>
        <Txt variant="body" color={E.inkMuted} style={{ textAlign: 'center', maxWidth: 420 }}>
          The page you’re looking for doesn’t exist or has moved. Plenty of others are starting right now, though.
        </Txt>
        <View style={styles.actions}>
          <Button label="See what’s live" icon="arrow-forward" onPress={() => router.replace('/discover')} />
          <Button label="Open the map" kind="ghost" icon="map-outline" onPress={() => router.replace('/map')} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: E.canvas },
  card: { alignItems: 'center', gap: 14, padding: 40, borderRadius: 32, backgroundColor: E.card, borderWidth: 1, borderColor: E.line, boxShadow: Glow.card, maxWidth: 560, width: '100%' },
  icon: { width: 64, height: 64, borderRadius: 32, backgroundColor: E.coralSoft, alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 6 },
});

export default function NotFound() {
  return (
    <>
      <PageTitle title="Page not found" />
      <NotFoundPage />
    </>
  );
}
