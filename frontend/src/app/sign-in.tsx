import { AuthScreen } from '@/components/auth/auth-screen';
import { PageTitle } from '@/components/page-title';

function SignInScreenPage() {
  return <AuthScreen mode="sign-in" />;
}

export default function SignInScreen() {
  return (
    <>
      <PageTitle title="Sign in" />
      <SignInScreenPage />
    </>
  );
}
