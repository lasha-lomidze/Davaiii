import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { BrandHeader } from '@/components/brand-header';
import { lastTime, ME, preview, roomForRequest, useRooms } from '@/components/chat/data';
import { decide, type JoinRequest, REQUESTS, sendMessage, useInbox } from '@/components/inbox/data';
import { Avatar, AvatarStack, Txt } from '@/components/landing/ui';
import { E, Font, Radius } from '@/constants/electric';
import { useTabBarSpace } from '@/hooks/use-tab-bar-space';
import { Pressable, TextInput } from '@/i18n/ui';

type Tab = 'requests' | 'chats' | 'archive';

const LAVENDER = E.lavender;
const LAVENDER_BG = E.lavenderBg;
/** Requests shown before the "more pending" row. */
const FIRST_BATCH = 2;

export function InboxScreen() {
  const { decisions, messages } = useInbox();
  const [tab, setTab] = useState<Tab>('requests');
  const [expanded, setExpanded] = useState(false);
  const [replyId, setReplyId] = useState<string | null>(null);
  // Set right after Accept, to offer a shortcut into the group chat.
  const [joined, setJoined] = useState<{ name: string; roomId: string } | null>(null);
  const keyboardOpen = useKeyboardOpen();
  const isWeb = Platform.OS === 'web';
  // Height the floating tab bar takes at the bottom of the screen (app only).
  const tabBarSpace = useTabBarSpace();

  const pending = REQUESTS.filter((r) => !decisions[r.id]);
  const passed = REQUESTS.filter((r) => decisions[r.id] === 'passed');
  const shown = expanded ? pending : pending.slice(0, FIRST_BATCH);
  const hidden = pending.slice(shown.length);
  // Close the composer if the person it was for got accepted / passed.
  const replyTo = pending.find((r) => r.id === replyId) ?? null;

  // Group chat rooms; people you accept join the room for their Davai.
  const rooms = useRooms();
  const chats = rooms.map((room) => {
    const others = room.allMembers.filter((m) => m !== ME);
    return {
      id: room.id,
      name: others.length > 1 ? room.short : (others[0] ?? room.short),
      faces: others.slice(0, 2),
      event: room.title,
      members: room.allMembers.length,
      last: preview(room),
      ago: lastTime(room),
      unread: room.unread,
    };
  });

  const tabs: { key: Tab; label: string; count?: number }[] = [
    { key: 'requests', label: 'Requests', count: pending.length },
    { key: 'chats', label: 'Active Chats', count: chats.length },
    { key: 'archive', label: 'Archive' },
  ];

  return (
    <KeyboardAvoidingView style={styles.root} behavior={isWeb ? undefined : 'padding'}>
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={[styles.content, { paddingBottom: tabBarSpace + 40 }]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      showsVerticalScrollIndicator={false}>
      <BrandHeader />

      <View style={styles.page}>
        <View style={{ gap: 2 }}>
          <Txt variant="lg">Incoming Vibes</Txt>
          <Txt variant="caption" color={E.inkMuted}>
            {pending.length
              ? `${pending.length} eager soul${pending.length === 1 ? '' : 's'} want${pending.length === 1 ? 's' : ''} to sync up with you`
              : 'All caught up — no one waiting on you'}
          </Txt>
        </View>

        <View style={styles.tabs}>
          {tabs.map((t) => {
            const on = tab === t.key;
            return (
              <Pressable key={t.key} onPress={() => setTab(t.key)} style={styles.tab} accessibilityRole="tab" accessibilityState={{ selected: on }}>
                <View style={styles.inline}>
                  <Txt variant="bodySm" color={on ? E.ink : E.inkFaint} style={{ fontFamily: on ? Font.bodyBold : Font.bodySemi }} numberOfLines={1}>
                    {t.label}
                  </Txt>
                  {t.count !== undefined && t.count > 0 && (
                    <Txt variant="caption" color={on ? E.coralInk : E.inkFaint} style={{ fontFamily: Font.bodyBold }}>
                      {t.count}
                    </Txt>
                  )}
                </View>
                <View style={[styles.tabLine, on && { backgroundColor: E.ink }]} />
              </Pressable>
            );
          })}
        </View>

        {tab === 'requests' && (
          <>
            {joined && (
              <View style={styles.joinedBar}>
                <View style={styles.joinedIcon}>
                  <Ionicons name="checkmark" size={16} color={E.onLime} />
                </View>
                <Txt variant="caption" style={{ flex: 1, fontFamily: Font.bodyBold }} numberOfLines={2}>
                  {joined.name} is in! They’ve joined the group chat.
                </Txt>
                <Pressable
                  onPress={() => {
                    setJoined(null);
                    router.push({ pathname: '/chat/[id]', params: { id: joined.roomId } });
                  }}
                  style={styles.joinedBtn}>
                  <Txt variant="caption" color="#fff" style={{ fontFamily: Font.bodyBold }}>
                    Open chat
                  </Txt>
                </Pressable>
                <Pressable onPress={() => setJoined(null)} hitSlop={8} accessibilityLabel="Dismiss">
                  <Ionicons name="close" size={16} color={E.inkMuted} />
                </Pressable>
              </View>
            )}
            {shown.map((r) => (
              <RequestCard
                key={r.id}
                r={r}
                sent={messages[r.id] ?? []}
                replying={replyTo?.id === r.id}
                onReply={() => setReplyId(replyTo?.id === r.id ? null : r.id)}
                onAccepted={() => {
                  const roomId = roomForRequest(r.id);
                  if (roomId) setJoined({ name: r.name.split(' ')[0], roomId });
                }}
              />
            ))}
            {hidden.length > 0 && (
              <Pressable onPress={() => setExpanded(true)} style={styles.more} accessibilityRole="button">
                <AvatarStack names={hidden.map((r) => r.name)} size={30} />
                <View style={{ flex: 1 }}>
                  <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }}>
                    {hidden.length} more request{hidden.length === 1 ? '' : 's'} pending review
                  </Txt>
                  <Txt variant="caption" color={E.inkMuted}>
                    Tap to expand and see full roster queue
                  </Txt>
                </View>
                <View style={styles.moreChevron}>
                  <Ionicons name="chevron-down" size={16} color={E.ink} />
                </View>
              </Pressable>
            )}
            {pending.length === 0 && (
              <Empty icon="checkmark-done-circle-outline" title="Inbox zero" text="Every request has an answer. New ones land here the moment someone taps “I’m in”." />
            )}
          </>
        )}

        {tab === 'chats' &&
          chats.map((c) => (
            <Pressable
              key={c.id}
              style={styles.chat}
              onPress={() => router.push({ pathname: '/chat/[id]', params: { id: c.id } })}
              accessibilityRole="link"
              accessibilityLabel={`Open ${c.name} chat`}>
              {c.faces.length > 1 ? (
                <View style={styles.groupFaces}>
                  <View style={{ position: 'absolute', top: 0, left: 0 }}>
                    <Avatar name={c.faces[0]} size={32} ring={E.card} />
                  </View>
                  <View style={{ position: 'absolute', bottom: 0, right: 0 }}>
                    <Avatar name={c.faces[1]} size={32} ring={E.card} />
                  </View>
                </View>
              ) : (
                <Avatar name={c.faces[0] ?? c.name} size={46} />
              )}
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <View style={styles.inline}>
                  <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold, flexShrink: 1 }} numberOfLines={1}>
                    {c.name}
                  </Txt>
                  {c.members > 2 && (
                    <Txt variant="caption" color={E.inkFaint} style={{ flex: 1, fontSize: 11 }} numberOfLines={1}>
                      · {c.members} members
                    </Txt>
                  )}
                  {c.members <= 2 && <View style={{ flex: 1 }} />}
                  <Txt variant="caption" color={E.inkFaint}>
                    {c.ago}
                  </Txt>
                </View>
                <Txt variant="caption" color={E.violetInk} numberOfLines={1} style={{ fontFamily: Font.bodyBold }}>
                  {c.event}
                </Txt>
                <View style={styles.inline}>
                  <Txt variant="caption" color={c.unread ? E.ink : E.inkMuted} numberOfLines={1} style={{ flex: 1 }}>
                    {c.last}
                  </Txt>
                  {c.unread > 0 && (
                    <View style={styles.unread}>
                      <Txt variant="caption" color="#fff" style={styles.tabCountText}>
                        {c.unread}
                      </Txt>
                    </View>
                  )}
                </View>
              </View>
              <Ionicons name="chevron-forward" size={16} color={E.inkFaint} />
            </Pressable>
          ))}

        {tab === 'archive' &&
          (passed.length ? (
            passed.map((r) => (
              <View key={r.id} style={styles.chat}>
                <Avatar name={r.name} size={42} />
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }} numberOfLines={1}>
                    {r.name}
                  </Txt>
                  <Txt variant="caption" color={E.inkMuted} numberOfLines={1}>
                    Passed · {r.event}
                  </Txt>
                </View>
                <Pressable onPress={() => decide(r.id, null)} style={styles.restore} hitSlop={6}>
                  <Ionicons name="arrow-undo" size={13} color={E.ink} />
                  <Txt variant="caption" style={{ fontFamily: Font.bodyBold }}>
                    Restore
                  </Txt>
                </Pressable>
              </View>
            ))
          ) : (
            <Empty icon="archive-outline" title="Nothing archived" text="Requests you pass on are kept here, in case you change your mind." />
          ))}
      </View>
    </ScrollView>

    {/* Docked above the keyboard (or above the tab bar when it is closed), so it is never covered. */}
    {tab === 'requests' && replyTo && (
      <Composer
        key={replyTo.id}
        r={replyTo}
        sent={messages[replyTo.id] ?? []}
        onClose={() => setReplyId(null)}
        style={{ marginBottom: keyboardOpen ? 8 : tabBarSpace + 10 }}
      />
    )}
    </KeyboardAvoidingView>
  );
}

/** True while the on-screen keyboard is up. */
function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const show = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () => setOpen(true));
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return open;
}

export function Composer({
  r,
  sent,
  onClose,
  style,
}: {
  r: JoinRequest;
  sent: string[];
  onClose: () => void;
  style: { marginBottom: number };
}) {
  const [draft, setDraft] = useState('');
  const first = r.name.split(' ')[0];
  const send = () => {
    const text = draft.trim();
    if (!text) return;
    sendMessage(r.id, text);
    setDraft('');
  };

  return (
    <View style={[styles.composer, style]}>
      <View style={styles.composerHead}>
        <Avatar name={r.name} size={26} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt variant="caption" style={{ fontFamily: Font.bodyBold }} numberOfLines={1}>
            Message {first}
          </Txt>
          <Txt variant="caption" color={E.violetInk} numberOfLines={1} style={{ fontSize: 11 }}>
            {r.event}
          </Txt>
        </View>
        <Pressable onPress={onClose} hitSlop={8} style={styles.composerClose} accessibilityLabel="Close message">
          <Ionicons name="close" size={16} color={E.ink} />
        </Pressable>
      </View>
      {sent.slice(-2).map((m, i) => (
        <View key={i} style={styles.bubble}>
          <Txt variant="caption" color="#fff">
            {m}
          </Txt>
        </View>
      ))}
      <View style={styles.reply}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder={`Message ${first}…`}
          placeholderTextColor={E.inkFaint}
          style={styles.replyInput}
          onSubmitEditing={send}
          submitBehavior="submit"
          returnKeyType="send"
          autoFocus
        />
        <Pressable onPress={send} disabled={!draft.trim()} style={[styles.send, !draft.trim() && { opacity: 0.4 }]} accessibilityLabel="Send">
          <Ionicons name="arrow-up" size={16} color="#fff" />
        </Pressable>
      </View>
    </View>
  );
}

export function RequestCard({
  r,
  sent,
  replying,
  onReply,
  onAccepted,
  detailed,
}: {
  r: JoinRequest;
  sent: string[];
  replying: boolean;
  onReply: () => void;
  /** Called right after Accept, e.g. to open the group chat. */
  onAccepted?: () => void;
  /** Desktop: adds spots, attendance and profile tags. */
  detailed?: boolean;
}) {
  const first = r.name.split(' ')[0];

  return (
    <View style={styles.card}>
      {detailed ? (
        <>
          <View style={styles.forRowWide}>
            <View style={styles.forTag}>
              <Ionicons name="calendar" size={11} color={E.violetInk} />
              <Txt variant="caption" color={E.violetInk} style={styles.smallBold} numberOfLines={1}>
                For: {r.event}
              </Txt>
            </View>
            <View style={styles.spots}>
              <View style={styles.spotsDot} />
              <Txt variant="caption" color={E.limeInk} style={styles.smallBold}>
                {r.spotsOpen} spots open
              </Txt>
            </View>
          </View>

          <View style={styles.personWide}>
            <View>
              <Avatar name={r.name} size={48} ring={E.card} />
              <View style={styles.online} />
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <Txt variant="md" style={{ fontFamily: Font.displayBold, fontSize: 17, lineHeight: 22 }} numberOfLines={1}>
                {r.name}
              </Txt>
              <View style={styles.inline}>
                <Ionicons name="star" size={12} color="#F5A524" />
                <Txt variant="caption" style={{ fontFamily: Font.bodyBold }}>
                  {r.rating.toFixed(1)}
                </Txt>
                <Txt variant="caption" color={E.inkFaint}>
                  ({r.attended} attended)
                </Txt>
              </View>
              {r.frequentHost ? (
                <View style={styles.inline}>
                  <Ionicons name="ribbon" size={12} color={E.coralFill} />
                  <Txt variant="caption" color={E.coralInk} style={{ fontFamily: Font.bodyBold }}>
                    Frequent Host
                  </Txt>
                </View>
              ) : r.mutual ? (
                <View style={styles.inline}>
                  <Ionicons name="people" size={12} color={E.violet} />
                  <Txt variant="caption" color={E.violetInk} style={{ fontFamily: Font.bodyBold }}>
                    {r.mutual} mutual davai{r.mutual === 1 ? '' : 's'}
                  </Txt>
                </View>
              ) : null}
            </View>
            <Txt variant="caption" color={E.inkFaint}>
              {r.ago}
            </Txt>
          </View>

          <View style={styles.quote}>
            <Ionicons name="chatbubble-ellipses" size={14} color={E.inkFaint} style={{ marginTop: 2 }} />
            <Txt variant="bodySm" color={E.ink} style={{ flex: 1, lineHeight: 20 }}>
              {r.message}
            </Txt>
          </View>

          <View style={styles.tags}>
            {r.tags.map((t) => (
              <View
                key={t.label}
                style={[
                  styles.tag,
                  t.tone === 'lime' && { backgroundColor: E.limeSoft },
                  t.tone === 'violet' && { backgroundColor: E.violetSoft },
                ]}>
                <Ionicons name={t.icon} size={11} color={t.tone === 'lime' ? E.limeInk : t.tone === 'violet' ? E.violetInk : E.inkMuted} />
                <Txt variant="caption" style={styles.smallBold}>
                  {t.label}
                </Txt>
              </View>
            ))}
          </View>
        </>
      ) : (
        <>
          <View style={styles.person}>
            <Avatar name={r.name} size={42} />
            <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
              <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }} numberOfLines={1}>
                {r.name}
              </Txt>
              <Txt variant="caption" color={E.inkMuted} numberOfLines={1}>
                ★ {r.rating.toFixed(1)}
                {r.frequentHost ? ' · Frequent Host' : r.mutual ? ` · ${r.mutual} mutual davai${r.mutual === 1 ? '' : 's'}` : ''}
              </Txt>
            </View>
            <Txt variant="caption" color={E.inkFaint}>
              {r.ago}
            </Txt>
          </View>

          <Txt variant="bodySm" color={E.ink} style={{ lineHeight: 21 }}>
            {r.message}
          </Txt>

          <View style={styles.forRow}>
            <Ionicons name="calendar-outline" size={13} color={E.inkMuted} />
            <Txt variant="caption" color={E.inkMuted} style={{ flex: 1, minWidth: 0 }} numberOfLines={1}>
              {r.event}
            </Txt>
            <Txt variant="caption" color={E.inkFaint}>
              {r.spotsOpen} spots open
            </Txt>
          </View>
        </>
      )}

      {sent.length > 0 && (
        <View style={styles.inline}>
          <Ionicons name="checkmark-done" size={13} color={E.violet} />
          <Txt variant="caption" color={E.inkMuted} numberOfLines={1} style={{ flex: 1 }}>
            You: {sent[sent.length - 1]}
          </Txt>
        </View>
      )}

      <View style={styles.actions}>
        <Pressable onPress={() => decide(r.id, 'passed')} style={styles.pass} accessibilityRole="button">
          <Txt variant="caption" style={styles.actionText}>
            Pass
          </Txt>
        </Pressable>
        <Pressable
          onPress={onReply}
          style={[styles.chatBtn, replying && styles.chatBtnOn]}
          accessibilityLabel={`Message ${first}`}>
          <Ionicons name={replying ? 'chatbubble' : 'chatbubble-outline'} size={17} color={replying ? E.coralFill : E.ink} />
        </Pressable>
        <Pressable onPress={() => { decide(r.id, 'accepted'); onAccepted?.(); }} style={styles.accept} accessibilityRole="button" accessibilityLabel="Accept into Davai">
          <Txt variant="caption" color="#fff" style={[styles.actionText, { flexShrink: 1, textAlign: 'center' }]} numberOfLines={2}>
            Accept into Davai
          </Txt>
        </Pressable>
      </View>
    </View>
  );
}

function Empty({ icon, title, text }: { icon: React.ComponentProps<typeof Ionicons>['name']; title: string; text: string }) {
  return (
    <View style={styles.empty}>
      <Ionicons name={icon} size={30} color={E.inkFaint} />
      <Txt variant="md">{title}</Txt>
      <Txt variant="bodySm" color={E.inkMuted} style={{ textAlign: 'center' }}>
        {text}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: LAVENDER_BG },
  content: { paddingTop: 12, gap: 14 },
  page: { width: '100%', maxWidth: 640, alignSelf: 'center', paddingHorizontal: 16, gap: 14 },
  tabs: { flexDirection: 'row', gap: 22, borderBottomWidth: 1, borderBottomColor: E.line },
  tab: { gap: 8, paddingTop: 2 },
  tabLine: { height: 2, borderRadius: 1, marginBottom: -1, backgroundColor: 'transparent' },
  tabCountText: { fontFamily: Font.bodyBold, fontSize: 10, lineHeight: 13 },

  card: { backgroundColor: E.card, borderRadius: 22, padding: 16, gap: 12, borderWidth: 1, borderColor: E.line },
  forRowWide: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  personWide: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  forTag: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.full, backgroundColor: E.violetSoft, flexShrink: 1 },
  spots: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 4, borderRadius: Radius.full, backgroundColor: E.limeSoft },
  spotsDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: E.limeInk },
  smallBold: { fontFamily: Font.bodyBold, fontSize: 11 },
  online: { position: 'absolute', right: 0, bottom: 0, width: 13, height: 13, borderRadius: 7, backgroundColor: '#22C55E', borderWidth: 2, borderColor: E.card },
  quote: { flexDirection: 'row', gap: 8, padding: 12, borderRadius: 16, backgroundColor: LAVENDER_BG, borderLeftWidth: 3, borderLeftColor: E.coral },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 5, borderRadius: Radius.full, backgroundColor: E.inkTint },
  forRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  bubble: { alignSelf: 'flex-end', maxWidth: '85%', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, borderBottomRightRadius: 4, backgroundColor: E.violet },
  reply: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 14, paddingRight: 5, height: 44, borderRadius: Radius.full, backgroundColor: LAVENDER_BG, borderWidth: 1, borderColor: E.line },
  replyInput: { flex: 1, height: '100%', fontFamily: Font.body, fontSize: 14, color: E.ink, outlineStyle: 'none' } as object,
  send: { width: 34, height: 34, borderRadius: 17, backgroundColor: E.coralFill, alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  actionText: { fontFamily: Font.bodyBold, fontSize: 13 },
  pass: { paddingHorizontal: 14, height: 42, borderRadius: 14, backgroundColor: LAVENDER_BG, borderWidth: 1, borderColor: E.line, alignItems: 'center', justifyContent: 'center' },
  chatBtn: { width: 42, height: 42, borderRadius: 14, backgroundColor: LAVENDER, alignItems: 'center', justifyContent: 'center' },
  chatBtnOn: { backgroundColor: E.coralSoft, borderWidth: 1, borderColor: E.coral },
  accept: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 42,
    paddingHorizontal: 10,
    borderRadius: Radius.full,
    backgroundColor: E.coralFill,
  },
  composer: {
    marginHorizontal: 12,
    padding: 10,
    gap: 8,
    borderRadius: 24,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
    boxShadow: '0px 8px 28px rgba(13, 14, 21, 0.18)',
  },
  composerHead: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 },
  composerClose: { width: 28, height: 28, borderRadius: 14, backgroundColor: LAVENDER, alignItems: 'center', justifyContent: 'center' },

  more: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 22, backgroundColor: E.card, borderWidth: 1, borderColor: E.line },
  moreChevron: { width: 32, height: 32, borderRadius: 16, backgroundColor: LAVENDER, alignItems: 'center', justifyContent: 'center' },

  chat: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 20, backgroundColor: E.card, borderWidth: 1, borderColor: E.line },
  groupFaces: { width: 46, height: 46 },
  joinedBar: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 18, backgroundColor: E.limeSoft, borderWidth: 1, borderColor: 'rgba(81, 102, 0, 0.2)' },
  joinedIcon: { width: 28, height: 28, borderRadius: 14, backgroundColor: E.lime, alignItems: 'center', justifyContent: 'center' },
  joinedBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: E.inkFill },
  unread: { minWidth: 18, height: 18, paddingHorizontal: 5, borderRadius: 9, backgroundColor: E.coralFill, alignItems: 'center', justifyContent: 'center' },
  restore: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 7, borderRadius: Radius.full, backgroundColor: LAVENDER },
  empty: { alignItems: 'center', gap: 8, padding: 32, backgroundColor: E.card, borderRadius: 22 },
});
