import { useLocalSearchParams } from 'expo-router';

import { InviteScreen } from '@/components/challenges/invite';
import { SEED_CHALLENGE_IDS } from '@/components/challenges/mock-data';
import { PageTitle } from '@/components/page-title';

export function generateStaticParams() {
  return SEED_CHALLENGE_IDS.map((id) => ({ id }));
}

export default function ChallengeInviteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <>
      <PageTitle title="Invite" />
      <InviteScreen id={id} />
    </>
  );
}
