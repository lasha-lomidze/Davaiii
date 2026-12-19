import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { ChatRoom } from '@/components/chat/chat-room';
import { ROOMS, useRooms } from '@/components/chat/data';
import { WebInbox } from '@/components/inbox/web-inbox';
import { Txt } from '@/components/landing/ui';
import { E, Font } from '@/constants/electric';
import { PageTitle } from '@/components/page-title';
import { Pressable } from '@/i18n/ui';

/** Pre-render a page per chat room for the static web export. */
export function generateStaticParams() {
  return ROOMS.map((r) => ({ id: r.id }));
}

function ChatScreenPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { width } = useWindowDimensions();
  const room = useRooms().find((r) => r.id === id);
  // On wide screens a chat opens inside the two-pane inbox instead of full screen.
  if (room && width >= 900) return <WebInbox key={room.id} initialRoom={room.id} />;
  if (!room) {
    return (
      <View style={styles.missing}>
        <Txt variant="md">Chat not found</Txt>
        <Pressable onPress={() => router.replace('/inbox')} style={styles.btn}>
          <Txt variant="caption" color="#fff" style={{ fontFamily: Font.bodyBold }}>
            Back to Inbox
          </Txt>
        </Pressable>
      </View>
    );
  }
  return <ChatRoom key={room.id} room={room} />;
}

const styles = StyleSheet.create({
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: E.canvas },
  btn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999, backgroundColor: E.coralFill },
});

export default function ChatScreen() {
  return (
    <>
      <PageTitle title="Chat" />
      <ChatScreenPage />
    </>
  );
}
