import { AboutPage } from '@/components/about/about-page';
import { PageTitle } from '@/components/page-title';

function AboutScreenPage() {
  return <AboutPage />;
}

export default function AboutScreen() {
  return (
    <>
      <PageTitle title="About" />
      <AboutScreenPage />
    </>
  );
}
