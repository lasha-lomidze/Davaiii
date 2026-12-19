import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { lastTime, markAllRead, preview, useRooms } from '@/components/chat/data';
import { REQUESTS, useInbox } from '@/components/inbox/data';
import { Avatar, Txt } from '@/components/landing/ui';
import { E, Font, Glow, Radius } from '@/constants/electric';
import { Pressable } from '@/i18n/ui';

/** Navbar bell: pending join requests and unread chats, one click from each. */
export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const { decisions } = useInbox();
  const rooms = useRooms();
  const pending = REQUESTS.filter((r) => !decisions[r.id]);
  const unread = rooms.filter((r) => r.unread > 0);
  const count = pending.length + unread.length;

  const go = (to: () => void) => {
    setOpen(false);
    to();
  };

  return (
    <View style={{ position: 'relative', zIndex: 20 }}>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        accessibilityLabel={`Notifications${count ? `, ${count} new` : ''}`}
        style={({ hovered }) => [styles.bell, (hovered || open) && { backgroundColor: E.lavender }]}>
        <Ionicons name={open ? 'notifications' : 'notifications-outline'} size={18} color={E.ink} />
        {count > 0 && (
          <View style={styles.badge}>
            <Txt variant="caption" color="#fff" style={styles.badgeText}>
              {count}
            </Txt>
          </View>
        )}
      </Pressable>

      {open && (
        <>
          {/* Click anywhere else to close. */}
          <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityLabel="Close notifications" />
          <View style={styles.panel}>
            <View style={styles.head}>
              <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold, flex: 1 }}>
                Notifications
              </Txt>
              {unread.length > 0 && (
                <Pressable onPress={markAllRead} hitSlop={6}>
                  <Txt variant="caption" color={E.coralInk} style={{ fontFamily: Font.bodyBold }}>
                    Mark chats read
                  </Txt>
                </Pressable>
              )}
            </View>

            {count === 0 && (
              <View style={styles.empty}>
                <Ionicons name="checkmark-done-circle-outline" size={26} color={E.inkFaint} />
                <Txt variant="caption" color={E.inkMuted}>
                  You’re all caught up.
                </Txt>
              </View>
            )}

            {pending.slice(0, 3).map((r) => (
              <Pressable
                key={r.id}
                onPress={() => go(() => router.push('/inbox'))}
                style={({ hovered }) => [styles.item, hovered && styles.itemHover]}>
                <Avatar name={r.name} size={34} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Txt variant="caption" numberOfLines={2}>
                    <Txt variant="caption" style={{ fontFamily: Font.bodyBold }}>
                      {r.name}
                    </Txt>{' '}
                    wants to join {r.event}
                  </Txt>
                  <Txt variant="caption" color={E.inkFaint} style={{ fontSize: 11 }}>
                    {r.ago} · Join request
                  </Txt>
                </View>
                <View style={[styles.dot, { backgroundColor: E.coralFill }]} />
              </Pressable>
            ))}
            {pending.length > 3 && (
              <Txt variant="caption" color={E.inkMuted} style={{ paddingHorizontal: 14, paddingBottom: 6 }}>
                +{pending.length - 3} more requests
              </Txt>
            )}

            {unread.map((r) => (
              <Pressable
                key={r.id}
                onPress={() => go(() => router.push({ pathname: '/chat/[id]', params: { id: r.id } }))}
                style={({ hovered }) => [styles.item, hovered && styles.itemHover]}>
                <View style={styles.chatIcon}>
                  <Ionicons name="chatbubbles" size={15} color={E.violetInk} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Txt variant="caption" style={{ fontFamily: Font.bodyBold }} numberOfLines={1}>
                    {r.short} · {r.unread} new
                  </Txt>
                  <Txt variant="caption" color={E.inkMuted} numberOfLines={1} style={{ fontSize: 11 }}>
                    {preview(r)} · {lastTime(r)}
                  </Txt>
                </View>
                <View style={[styles.dot, { backgroundColor: E.violet }]} />
              </Pressable>
            ))}

            <Pressable onPress={() => go(() => router.push('/inbox'))} style={styles.footer}>
              <Txt variant="caption" style={{ fontFamily: Font.bodyBold }}>
                Open inbox
              </Txt>
              <Ionicons name="arrow-forward" size={13} color={E.ink} />
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bell: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    top: 2,
    right: 0,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 4,
    borderRadius: 8,
    backgroundColor: E.coralFill,
    borderWidth: 2,
    borderColor: E.navActive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontFamily: Font.bodyBold, fontSize: 9, lineHeight: 11 },
  backdrop: { position: 'fixed' as 'absolute', top: 0, left: 0, right: 0, bottom: 0, cursor: 'default' } as object,
  panel: {
    position: 'absolute',
    top: 44,
    right: -8,
    width: 340,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
    boxShadow: Glow.float,
  },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10 },
  empty: { alignItems: 'center', gap: 6, padding: 20 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10 },
  itemHover: { backgroundColor: E.inkTint },
  chatIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: E.violetSoft, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
    marginHorizontal: 8,
    paddingVertical: 10,
    borderRadius: Radius.full,
    backgroundColor: E.lavender,
  },
});
