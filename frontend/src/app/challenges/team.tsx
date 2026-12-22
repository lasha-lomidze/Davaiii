import { TeamSetup } from '@/components/challenges/team-setup';
import { PageTitle } from '@/components/page-title';

export default function TeamChallengeScreen() {
  return (
    <>
      <PageTitle title="Create Team Challenge" />
      <TeamSetup />
    </>
  );
}
