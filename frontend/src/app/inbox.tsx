import { useWindowDimensions } from 'react-native';

import { InboxScreen } from '@/components/inbox/inbox-screen';
import { WebInbox } from '@/components/inbox/web-inbox';

/** Wide screens get the two-pane desktop inbox; phones get the stacked mobile one. */
const WIDE_INBOX = 900;

export default function Inbox() {
  const { width } = useWindowDimensions();
  return width >= WIDE_INBOX ? <WebInbox /> : <InboxScreen />;
}
