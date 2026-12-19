import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Message } from '@/components/chat/chat-room';
import { lastTime, type LiveRoom, markAllRead, markRead, ME, postToRoom, preview, roomForRequest, useRooms } from '@/components/chat/data';
import { REQUESTS, useInbox } from '@/components/inbox/data';
import { Composer, RequestCard } from '@/components/inbox/inbox-screen';
import { Avatar, AvatarStack, Txt } from '@/components/landing/ui';
import { E, Font, Glow, Radius } from '@/constants/electric';
import { t } from '@/i18n/language';
import { Pressable, TextInput } from '@/i18n/ui';
import { searchable } from '@/i18n/translate';

type Filter = 'all' | 'groups' | 'direct' | 'requests';
type Selection = { kind: 'room' | 'request'; id: string } | null;

const LAVENDER = E.lavender;
const LAVENDER_BG = E.lavenderBg;
const QUICK = ['On my way 🏃', 'Running 5 min late', 'See you there! 🙌', 'Who’s bringing what?'];

const isGroup = (r: LiveRoom) => r.allMembers.filter((m) => m !== ME).length > 1;
const roomName = (r: LiveRoom) => (isGroup(r) ? r.title : (r.allMembers.find((m) => m !== ME) ?? r.title));

/** Desktop inbox: chat list on the left, the open conversation (or request) on the right. */
export function WebInbox({ initialRoom }: { initialRoom?: string }) {
  const rooms = useRooms();
  const { decisions, messages } = useInbox();
  const pending = REQUESTS.filter((r) => !decisions[r.id]);

  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [selection, setSelection] = useState<Selection>(
    initialRoom ? { kind: 'room', id: initialRoom } : rooms[0] ? { kind: 'room', id: rooms[0].id } : null,
  );
  const { width } = useWindowDimensions();
  // Big screens get a third column with the Davai's details and members.
  const showDetails = width >= 1280;

  const unreadTotal = rooms.filter((r) => r.unread > 0).length;

  const q = query.trim().toLowerCase();
  const visibleRooms = rooms.filter(
    (r) =>
      (filter === 'all' || (filter === 'groups' ? isGroup(r) : filter === 'direct' && !isGroup(r))) &&
      (!q || searchable(r.title, r.short, ...r.allMembers, preview(r)).includes(q)),
  );
  const visibleRequests = pending.filter((r) => !q || searchable(r.name, r.event).includes(q));

  const openRoom = (id: string) => {
    setSelection({ kind: 'room', id });
    setFilter((f) => (f === 'requests' ? 'all' : f));
  };

  const room = selection?.kind === 'room' ? rooms.find((r) => r.id === selection.id) : undefined;
  // Whatever chat is on screen counts as read.
  const openId = room?.id;
  useEffect(() => {
    if (openId) markRead(openId);
  }, [openId]);
  const request = selection?.kind === 'request' ? pending.find((r) => r.id === selection.id) : undefined;

  const filters: { key: Filter; label: string; count?: number }[] = [
    { key: 'all', label: 'All' },
    { key: 'groups', label: 'Davai Groups' },
    { key: 'direct', label: 'Direct' },
    { key: 'requests', label: 'Requests', count: pending.length },
  ];

  return (
    // Fills the whole window under the site navbar, like a desktop chat app.
    <View style={styles.root}>
        <View style={styles.shell}>
          {/* ---------- left: list ---------- */}
          <View style={styles.side}>
            <View style={styles.sideHead}>
              <Txt variant="xl" style={{ fontSize: 26, lineHeight: 32 }}>
                Inbox
              </Txt>
              {unreadTotal > 0 && (
                <View style={styles.inline}>
                  <View style={styles.unreadPill}>
                    <Txt variant="caption" color={E.onLime} style={styles.bold11}>
                      {unreadTotal} unread
                    </Txt>
                  </View>
                  <Pressable onPress={markAllRead} hitSlop={6} accessibilityLabel="Mark all as read">
                    <Ionicons name="checkmark-done" size={18} color={E.inkMuted} />
                  </Pressable>
                </View>
              )}
            </View>

            <View style={styles.search}>
              <Ionicons name="search" size={15} color={E.inkFaint} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search Davaiers or chats…"
                placeholderTextColor={E.inkFaint}
                style={styles.searchInput}
              />
              {query.length > 0 && (
                <Pressable onPress={() => setQuery('')} accessibilityLabel="Clear search">
                  <Ionicons name="close-circle" size={16} color={E.inkFaint} />
                </Pressable>
              )}
            </View>

            <View style={styles.filters}>
              {filters.map((f) => {
                const on = filter === f.key;
                return (
                  <Pressable key={f.key} onPress={() => setFilter(f.key)} style={[styles.filter, on && styles.filterOn]}>
                    <Txt variant="caption" color={on ? '#fff' : E.inkMuted} style={styles.bold11}>
                      {f.label}
                    </Txt>
                    {!!f.count && (
                      <View style={[styles.count, on && { backgroundColor: E.coralFill }]}>
                        <Txt variant="caption" color={on ? '#fff' : E.ink} style={styles.countText}>
                          {f.count}
                        </Txt>
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>

            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 8 }}>
              {filter === 'requests'
                ? visibleRequests.map((r) => {
                    const on = selection?.kind === 'request' && selection.id === r.id;
                    return (
                      <Pressable key={r.id} onPress={() => setSelection({ kind: 'request', id: r.id })} style={[styles.row, on && styles.rowOn]}>
                        <Avatar name={r.name} size={40} />
                        <View style={styles.rowText}>
                          <View style={styles.inline}>
                            <Txt variant="bodySm" style={[styles.rowTitle, { flex: 1 }]} numberOfLines={1}>
                              {r.name}
                            </Txt>
                            <Txt variant="caption" color={E.inkFaint} style={{ fontSize: 11 }}>
                              {r.ago}
                            </Txt>
                          </View>
                          <Txt variant="caption" color={E.violetInk} numberOfLines={1} style={{ fontSize: 11 }}>
                            Wants in · {r.event}
                          </Txt>
                        </View>
                      </Pressable>
                    );
                  })
                : visibleRooms.map((r) => {
                    const on = selection?.kind === 'room' && selection.id === r.id;
                    const unread = r.unread;
                    const others = r.allMembers.filter((m) => m !== ME);
                    return (
                      <Pressable key={r.id} onPress={() => openRoom(r.id)} style={[styles.row, on && styles.rowOn]}>
                        {isGroup(r) ? (
                          <View style={styles.groupIcon}>
                            <Ionicons name="people" size={18} color={E.coralFill} />
                          </View>
                        ) : (
                          <Avatar name={others[0] ?? r.title} size={40} />
                        )}
                        <View style={styles.rowText}>
                          <View style={styles.inline}>
                            <Txt variant="bodySm" style={[styles.rowTitle, { flex: 1 }]} numberOfLines={1}>
                              {roomName(r)}
                            </Txt>
                            <Txt variant="caption" color={E.inkFaint} style={{ fontSize: 11 }}>
                              {lastTime(r)}
                            </Txt>
                          </View>
                          <View style={styles.inline}>
                            <Txt variant="caption" color={unread ? E.ink : E.inkMuted} numberOfLines={1} style={{ flex: 1, fontSize: 12 }}>
                              {preview(r)}
                            </Txt>
                            {unread > 0 && (
                              <View style={styles.badge}>
                                <Txt variant="caption" color="#fff" style={styles.countText}>
                                  {unread}
                                </Txt>
                              </View>
                            )}
                          </View>
                        </View>
                      </Pressable>
                    );
                  })}
              {(filter === 'requests' ? visibleRequests.length : visibleRooms.length) === 0 && (
                <Txt variant="caption" color={E.inkMuted} style={{ textAlign: 'center', padding: 24 }}>
                  {filter === 'requests' ? 'No pending requests.' : 'No chats match.'}
                </Txt>
              )}
            </ScrollView>
          </View>

          {/* ---------- right: conversation ---------- */}
          <View style={styles.main}>
            {room ? (
              <RoomPane key={room.id} room={room} hasDetails={showDetails} />
            ) : request ? (
              <RequestPane
                key={request.id}
                id={request.id}
                sent={messages[request.id] ?? []}
                onAccepted={() => {
                  // Jump straight into the group chat they just joined.
                  const target = roomForRequest(request.id);
                  if (target) openRoom(target);
                  else setSelection(null);
                }}
              />
            ) : (
              <View style={styles.blank}>
                <View style={styles.blankIcon}>
                  <Ionicons name="chatbubbles-outline" size={26} color={E.coralFill} />
                </View>
                <Txt variant="md">Pick a conversation</Txt>
                <Txt variant="bodySm" color={E.inkMuted}>
                  Your Davai groups, direct chats and join requests live here.
                </Txt>
              </View>
            )}
          </View>

          {room && showDetails && <DetailsPanel room={room} />}
        </View>
    </View>
  );
}

/** Third column on big screens: when / where, quick actions and who's in. */
function DetailsPanel({ room }: { room: LiveRoom }) {
  const group = room.allMembers.filter((m) => m !== ME).length > 1;
  return (
    <ScrollView style={styles.details} contentContainerStyle={{ padding: 20, gap: 18 }}>
      <View style={{ alignItems: 'center', gap: 8 }}>
        {group ? (
          <View style={[styles.groupIcon, { width: 64, height: 64, borderRadius: 32 }]}>
            <Ionicons name="people" size={28} color={E.coralFill} />
          </View>
        ) : (
          <Avatar name={room.allMembers.find((m) => m !== ME) ?? room.title} size={64} />
        )}
        <Txt variant="md" style={{ fontSize: 17, lineHeight: 22, textAlign: 'center' }}>
          {roomName(room)}
        </Txt>
        <View style={[styles.live, { backgroundColor: room.countdown === 'TONIGHT' ? E.lime : LAVENDER }]}>
          <Ionicons name="time" size={10} color={room.countdown === 'TONIGHT' ? E.onLime : E.ink} />
          <Txt variant="caption" color={room.countdown === 'TONIGHT' ? E.onLime : E.ink} style={{ fontFamily: Font.bodyHeavy, fontSize: 9, lineHeight: 12 }}>
            {room.countdown}
          </Txt>
        </View>
      </View>

      <View style={styles.infoCard}>
        <InfoRow icon="calendar-outline" label="When" value={room.when} />
        <InfoRow icon="location-outline" label="Where" value={room.place} hint={room.placeHint} />
        <InfoRow icon="star-outline" label="Host" value={room.host === ME ? 'You' : room.host} />
      </View>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Pressable onPress={() => router.push('/map')} style={[styles.ghostBtn, styles.actionBtn]}>
          <Ionicons name="map-outline" size={14} color={E.ink} />
          <Txt variant="caption" style={styles.bold11}>
            Open Map
          </Txt>
        </Pressable>
        {room.eventId && (
          <Pressable
            onPress={() => router.push({ pathname: '/event/[id]', params: { id: room.eventId! } })}
            style={[styles.ghostBtn, styles.actionBtn, { backgroundColor: E.coralFill }]}>
            <Ionicons name="open-outline" size={14} color="#fff" />
            <Txt variant="caption" color="#fff" style={styles.bold11}>
              View Davai
            </Txt>
          </Pressable>
        )}
      </View>

      <View style={{ gap: 10 }}>
        <Txt variant="caption" color={E.inkFaint} style={{ fontFamily: Font.bodyHeavy, fontSize: 10, letterSpacing: 0.6 }}>
          {room.allMembers.length} MEMBERS
        </Txt>
        {room.allMembers.map((m) => (
          <View key={m} style={styles.memberRow}>
            <Avatar name={m} size={32} />
            <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold, flex: 1, fontSize: 13 }} numberOfLines={1}>
              {m === ME ? 'You' : m}
            </Txt>
            {m === room.host && (
              <View style={[styles.live, { backgroundColor: E.lime }]}>
                <Txt variant="caption" color={E.onLime} style={{ fontFamily: Font.bodyHeavy, fontSize: 9, lineHeight: 12 }}>
                  HOST
                </Txt>
              </View>
            )}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

function InfoRow({ icon, label, value, hint }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; value: string; hint?: string }) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIcon}>
        <Ionicons name={icon} size={15} color={E.coralFill} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt variant="caption" color={E.inkFaint} style={{ fontSize: 11 }}>
          {label}
        </Txt>
        <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold, fontSize: 13 }}>
          {value}
        </Txt>
        {hint && (
          <Txt variant="caption" color={E.inkMuted} style={{ fontSize: 11 }}>
            {hint}
          </Txt>
        )}
      </View>
    </View>
  );
}

function RoomPane({ room, hasDetails }: { room: LiveRoom; hasDetails: boolean }) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [draft, setDraft] = useState('');
  const [showQuick, setShowQuick] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const others = room.allMembers.filter((m) => m !== ME);
  const group = others.length > 1;

  const send = (text = draft) => {
    const t = text.trim();
    if (!t) return;
    postToRoom(room.id, t);
    setDraft('');
    setShowQuick(false);
  };

  return (
    <>
      <View style={styles.paneHead}>
        {group ? <AvatarStack names={others.slice(0, 3)} size={34} /> : <Avatar name={others[0] ?? room.title} size={40} />}
        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={styles.inline}>
            <Txt variant="md" style={{ fontSize: 18, lineHeight: 23, flexShrink: 1 }} numberOfLines={1}>
              {roomName(room)}
            </Txt>
            {room.countdown === 'TONIGHT' && (
              <View style={styles.live}>
                <View style={styles.liveDot} />
                <Txt variant="caption" color={E.onLime} style={{ fontFamily: Font.bodyHeavy, fontSize: 9, lineHeight: 12 }}>
                  LIVE
                </Txt>
              </View>
            )}
          </View>
          <Txt variant="caption" color={E.inkMuted} numberOfLines={1}>
            {group ? `${room.allMembers.length} Davaiers going · ` : `${room.title} · `}
            {room.when}
          </Txt>
        </View>
        {!hasDetails && (
          <Pressable onPress={() => setShowMembers((s) => !s)} style={[styles.ghostBtn, showMembers && { backgroundColor: E.inkFill }]}>
            <Ionicons name="people-outline" size={14} color={showMembers ? '#fff' : E.ink} />
            <Txt variant="caption" color={showMembers ? '#fff' : E.ink} style={styles.bold11}>
              Members
            </Txt>
          </Pressable>
        )}
        {room.eventId && !hasDetails && (
          <Pressable
            onPress={() => router.push({ pathname: '/event/[id]', params: { id: room.eventId! } })}
            style={styles.ghostBtn}>
            <Txt variant="caption" style={styles.bold11}>
              View Davai
            </Txt>
          </Pressable>
        )}
      </View>

      {showMembers && !hasDetails && (
        <View style={styles.members}>
          {room.allMembers.map((m) => (
            <View key={m} style={styles.memberChip}>
              <Avatar name={m} size={22} />
              <Txt variant="caption" style={styles.bold11}>
                {m === ME ? 'You' : m}
              </Txt>
              {m === room.host && (
                <Txt variant="caption" color={E.limeInk} style={{ fontFamily: Font.bodyHeavy, fontSize: 9 }}>
                  HOST
                </Txt>
              )}
            </View>
          ))}
        </View>
      )}

      <View style={styles.pinned}>
        <View style={styles.pinIcon}>
          <Ionicons name="location" size={16} color="#fff" />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt variant="caption" color={E.violetInk} style={{ fontFamily: Font.bodyHeavy, fontSize: 10, letterSpacing: 0.6 }}>
            PINNED MEETUP SPOT · {room.countdown}
          </Txt>
          <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }} numberOfLines={1}>
            Meet at {room.place}
            <Txt variant="caption" color={E.inkMuted}>
              {'  '}· {room.placeHint}
            </Txt>
          </Txt>
        </View>
        <Pressable onPress={() => router.push('/map')} hitSlop={6}>
          <Txt variant="caption" color={E.violetInk} style={{ fontFamily: Font.bodyBold }}>
            Open Map
          </Txt>
        </Pressable>
      </View>

      <ScrollView
        ref={scroll}
        style={{ flex: 1 }}
        contentContainerStyle={styles.feed}
        onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}>
        {room.feed.map((m, i) => (
          <Message key={i} m={m} prev={room.feed[i - 1]} host={room.host} />
        ))}
      </ScrollView>

      {showQuick && (
        <View style={styles.quick}>
          {QUICK.map((q) => (
            <Pressable key={q} onPress={() => send(t(q))} style={styles.quickChip}>
              <Txt variant="caption" style={styles.bold11}>
                {q}
              </Txt>
            </Pressable>
          ))}
        </View>
      )}
      <View style={styles.composer}>
        <Pressable
          onPress={() => setShowQuick((s) => !s)}
          style={[styles.iconBtn, showQuick && { backgroundColor: E.inkFill }]}
          accessibilityLabel="Quick replies">
          <Ionicons name="happy-outline" size={18} color={showQuick ? '#fff' : E.ink} />
        </Pressable>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder={group ? 'Message the group…' : `Message ${(others[0] ?? '').split(' ')[0]}…`}
          placeholderTextColor={E.inkFaint}
          style={styles.input}
          onSubmitEditing={() => send()}
          submitBehavior="submit"
        />
        <Pressable onPress={() => send()} disabled={!draft.trim()} style={[styles.send, !draft.trim() && { opacity: 0.5 }]}>
          <Txt variant="caption" color="#fff" style={{ fontFamily: Font.bodyBold, fontSize: 13 }}>
            Send
          </Txt>
          <Ionicons name="send" size={13} color="#fff" />
        </Pressable>
      </View>
    </>
  );
}

function RequestPane({ id, sent, onAccepted }: { id: string; sent: string[]; onAccepted: () => void }) {
  const r = REQUESTS.find((x) => x.id === id)!;
  const [replying, setReplying] = useState(false);
  return (
    <ScrollView contentContainerStyle={{ padding: 24, gap: 14, maxWidth: 620, width: '100%', alignSelf: 'center' }}>
      <Txt variant="caption" color={E.inkFaint} style={{ fontFamily: Font.bodyHeavy, letterSpacing: 0.6, fontSize: 10 }}>
        JOIN REQUEST
      </Txt>
      <RequestCard r={r} sent={sent} replying={replying} onReply={() => setReplying((v) => !v)} onAccepted={onAccepted} />
      {replying && <Composer r={r} sent={sent} onClose={() => setReplying(false)} style={{ marginBottom: 0 }} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, minHeight: 0, backgroundColor: E.card },
  shell: { flex: 1, minHeight: 0, flexDirection: 'row', overflow: 'hidden' },
  side: { width: 360, borderRightWidth: 1, borderRightColor: E.line, paddingTop: 20, gap: 12 },
  sideHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 },
  unreadPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.full, backgroundColor: E.lime },
  bold11: { fontFamily: Font.bodyBold, fontSize: 11 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    paddingHorizontal: 14,
    height: 40,
    borderRadius: Radius.full,
    backgroundColor: LAVENDER_BG,
    borderWidth: 1,
    borderColor: E.line,
  },
  searchInput: { flex: 1, height: '100%', fontFamily: Font.body, fontSize: 13, color: E.ink, outlineStyle: 'none' } as object,
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 16 },
  filter: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 6, borderRadius: Radius.full, backgroundColor: LAVENDER },
  filterOn: { backgroundColor: E.inkFill },
  count: { minWidth: 16, height: 16, paddingHorizontal: 4, borderRadius: 8, backgroundColor: E.card, alignItems: 'center', justifyContent: 'center' },
  countText: { fontFamily: Font.bodyBold, fontSize: 10, lineHeight: 13 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderLeftWidth: 3,
    borderLeftColor: 'transparent',
    cursor: 'pointer',
  } as object,
  rowOn: { backgroundColor: E.coralSoft, borderLeftColor: E.coralFill },
  rowText: { flex: 1, minWidth: 0, gap: 2 },
  rowTitle: { fontFamily: Font.bodyBold, fontSize: 13 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  groupIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: E.coralSoft, alignItems: 'center', justifyContent: 'center' },
  badge: { minWidth: 18, height: 18, paddingHorizontal: 5, borderRadius: 9, backgroundColor: E.coralFill, alignItems: 'center', justifyContent: 'center' },

  main: { flex: 1, minWidth: 0, backgroundColor: LAVENDER_BG },
  paneHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: E.card,
    borderBottomWidth: 1,
    borderBottomColor: E.line,
  },
  live: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 2, borderRadius: Radius.full, backgroundColor: E.lime },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: E.onLime },
  ghostBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 7, borderRadius: Radius.full, backgroundColor: LAVENDER },
  members: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 20, paddingVertical: 10, backgroundColor: E.card, borderBottomWidth: 1, borderBottomColor: E.line },
  memberChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 3, paddingRight: 10, paddingVertical: 3, borderRadius: Radius.full, backgroundColor: LAVENDER_BG },
  pinned: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 20,
    marginTop: 14,
    padding: 12,
    borderRadius: 18,
    backgroundColor: E.violetSoft,
    borderWidth: 1,
    borderColor: 'rgba(123, 77, 255, 0.18)',
  },
  pinIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: E.violet, alignItems: 'center', justifyContent: 'center' },
  feed: { padding: 20, gap: 12, maxWidth: 760, width: '100%', alignSelf: 'center' },
  quick: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 20, paddingBottom: 8 },
  quickChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: Radius.full, backgroundColor: E.card, borderWidth: 1, borderColor: E.line },
  composer: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, backgroundColor: E.card, borderTopWidth: 1, borderTopColor: E.line },
  iconBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: LAVENDER, alignItems: 'center', justifyContent: 'center' },
  input: {
    flex: 1,
    height: 42,
    paddingHorizontal: 16,
    borderRadius: Radius.full,
    backgroundColor: LAVENDER_BG,
    borderWidth: 1,
    borderColor: E.line,
    fontFamily: Font.body,
    fontSize: 14,
    color: E.ink,
    outlineStyle: 'none',
  } as object,
  send: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 18, height: 42, borderRadius: Radius.full, backgroundColor: E.coralFill, boxShadow: Glow.coral },

  details: { width: 300, flexGrow: 0, borderLeftWidth: 1, borderLeftColor: E.line, backgroundColor: E.card },
  infoCard: { gap: 12, padding: 14, borderRadius: 18, backgroundColor: LAVENDER_BG },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  infoIcon: { width: 30, height: 30, borderRadius: 10, backgroundColor: E.coralSoft, alignItems: 'center', justifyContent: 'center' },
  actionBtn: { flex: 1, justifyContent: 'center', paddingVertical: 10 },
  memberRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  blank: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 24 },
  blankIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: E.coralSoft, alignItems: 'center', justifyContent: 'center' },
});
