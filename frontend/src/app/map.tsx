import { LiveMap } from '@/components/map/live-map';
import { PageTitle } from '@/components/page-title';

function LiveMapScreenPage() {
  return <LiveMap />;
}

export default function LiveMapScreen() {
  return (
    <>
      <PageTitle title="Live Map" />
      <LiveMapScreenPage />
    </>
  );
}
