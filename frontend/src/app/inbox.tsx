import { useWindowDimensions } from 'react-native';

import { InboxScreen } from '@/components/inbox/inbox-screen';
import { WebInbox } from '@/components/inbox/web-inbox';
import { PageTitle } from '@/components/page-title';

/** Wide screens get the two-pane desktop inbox; phones get the stacked mobile one. */
const WIDE_INBOX = 900;

function InboxPage() {
  const { width } = useWindowDimensions();
  return width >= WIDE_INBOX ? <WebInbox /> : <InboxScreen />;
}

export default function Inbox() {
  return (
    <>
      <PageTitle title="Inbox" />
      <InboxPage />
    </>
  );
}
