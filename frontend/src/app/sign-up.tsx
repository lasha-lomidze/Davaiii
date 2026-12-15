import { AuthScreen } from '@/components/auth/auth-screen';
import { PageTitle } from '@/components/page-title';

function SignUpScreenPage() {
  return <AuthScreen mode="sign-up" />;
}

export default function SignUpScreen() {
  return (
    <>
      <PageTitle title="Create account" />
      <SignUpScreenPage />
    </>
  );
}
