import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button, Txt } from '@/components/landing/ui';
import { hostProfile, hostSlugs } from '@/components/profile/data';
import { ProfileScreen } from '@/components/profile/profile-screen';
import { E } from '@/constants/electric';
import { PageTitle } from '@/components/page-title';

/** Pre-render a page per host for the static web export. */
export function generateStaticParams() {
  return hostSlugs().map((id) => ({ id }));
}

function HostProfileScreenPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const profile = id ? hostProfile(id) : null;
  if (!profile) {
    return (
      <View style={styles.missing}>
        <Ionicons name="person-outline" size={36} color={E.inkFaint} />
        <Txt variant="xl" style={{ textAlign: 'center' }}>
          Profile not found
        </Txt>
        <Txt variant="body" color={E.inkMuted} style={{ textAlign: 'center' }}>
          This person may have changed their handle or left Davai.
        </Txt>
        <Button label="Browse Discover" icon="arrow-forward" onPress={() => router.replace('/discover')} />
      </View>
    );
  }
  // Keyed so tab/follow UI state resets when moving between profiles.
  return <ProfileScreen key={profile.id} p={profile} />;
}

const styles = StyleSheet.create({
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24, backgroundColor: E.canvas },
});

export default function HostProfileScreen() {
  return (
    <>
      <PageTitle title="Profile" />
      <HostProfileScreenPage />
    </>
  );
}
