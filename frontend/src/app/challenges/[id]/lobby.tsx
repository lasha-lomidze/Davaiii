import { useLocalSearchParams } from 'expo-router';

import { LobbyScreen } from '@/components/challenges/lobby';
import { SEED_CHALLENGE_IDS } from '@/components/challenges/mock-data';
import { PageTitle } from '@/components/page-title';

export function generateStaticParams() {
  return SEED_CHALLENGE_IDS.map((id) => ({ id }));
}

export default function ChallengeLobbyScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <>
      <PageTitle title="Lobby" />
      <LobbyScreen id={id} />
    </>
  );
}
