import { useLocalSearchParams } from 'expo-router';

import { ResultsScreen } from '@/components/challenges/results';
import { SEED_CHALLENGE_IDS } from '@/components/challenges/mock-data';
import { PageTitle } from '@/components/page-title';

export function generateStaticParams() {
  return SEED_CHALLENGE_IDS.map((id) => ({ id }));
}

export default function ChallengeResultsScreen() {
  const { id, readonly } = useLocalSearchParams<{ id: string; readonly?: string }>();
  return (
    <>
      <PageTitle title="Results" />
      <ResultsScreen id={id} readOnly={readonly === '1'} />
    </>
  );
}
