import { useLocalSearchParams } from 'expo-router';

import { ActiveChallenge } from '@/components/challenges/active';
import { SEED_CHALLENGE_IDS } from '@/components/challenges/mock-data';
import { PageTitle } from '@/components/page-title';

export function generateStaticParams() {
  return SEED_CHALLENGE_IDS.map((id) => ({ id }));
}

export default function ChallengeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <>
      <PageTitle title="Challenge" />
      <ActiveChallenge id={id} />
    </>
  );
}
