import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ChallengeCard } from '@/components/challenges/hub';
import { useChallenges, useNow } from '@/components/challenges/store';
import { ChallengePage, EmptyState, PageHeader } from '@/components/challenges/ui';
import { Button } from '@/components/landing/ui';

/** Past Challenges: finished ones, newest first. Each opens a read-only recap. */
export function PastChallenges() {
  const now = useNow();
  const past = useChallenges()
    .filter((c) => c.status === 'finished')
    .sort((a, b) => b.endsAt.localeCompare(a.endsAt));

  return (
    <ChallengePage>
      <PageHeader title="Past challenges" subtitle="Every finished Davai, with its final map and winners." backTo="/challenges" />
      {past.length ? (
        <View style={styles.list}>
          {past.map((c) => (
            <ChallengeCard key={c.id} challenge={c} now={now} />
          ))}
        </View>
      ) : (
        <EmptyState
          icon="trophy-outline"
          title="No finished challenges yet"
          body="When a challenge ends, its recap lands here."
          action={<Button label="Start one" icon="flash" onPress={() => router.push('/challenges')} />}
        />
      )}
    </ChallengePage>
  );
}

const styles = StyleSheet.create({
  list: { gap: 12 },
});
