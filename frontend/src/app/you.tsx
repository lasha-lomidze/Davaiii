import { MyProfileScreen } from '@/components/profile/profile-screen';
import { PageTitle } from '@/components/page-title';

function YouScreenPage() {
  return <MyProfileScreen />;
}

export default function YouScreen() {
  return (
    <>
      <PageTitle title="Your profile" />
      <YouScreenPage />
    </>
  );
}
