import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { type LiveRoom, markRead, ME, type Msg, postToRoom } from '@/components/chat/data';
import { EVENTS, vibeLabel } from '@/components/discover/data';
import { Avatar, AvatarStack, Txt } from '@/components/landing/ui';
import { E, Font, Radius } from '@/constants/electric';
import { useJoin } from '@/hooks/use-social';
import { t } from '@/i18n/language';
import { Pressable, TextInput } from '@/i18n/ui';

const LAVENDER = E.lavender;
const LAVENDER_BG = E.lavenderBg;
const QUICK = ['On my way 🏃', 'Running 5 min late', 'See you there! 🙌', 'Who’s bringing what?'];

const firstName = (n: string) => n.split(' ')[0];

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/inbox');
}

/** Group chat for one Davai: header, pinned meetup bar, message feed and composer. */
export function ChatRoom({ room }: { room: LiveRoom }) {
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === 'web';
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [draft, setDraft] = useState('');
  const [showDetails, setShowDetails] = useState(false);
  const [showQuick, setShowQuick] = useState(false);
  const others = room.allMembers.filter((m) => m !== ME);
  useEffect(() => markRead(room.id), [room.id]);

  const send = (text = draft) => {
    const t = text.trim();
    if (!t) return;
    postToRoom(room.id, t);
    setDraft('');
    setShowQuick(false);
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={isWeb ? undefined : 'padding'}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <Pressable onPress={goBack} style={styles.roundBtn} accessibilityLabel="Back" hitSlop={6}>
            <Ionicons name="chevron-back" size={18} color={E.ink} />
          </Pressable>
          <AvatarStack names={(others.length ? others : room.allMembers).slice(0, 3)} size={30} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Txt variant="bodySm" style={styles.headerTitle} numberOfLines={1}>
              {room.title}
            </Txt>
            <View style={styles.inline}>
              <View style={styles.onlineDot} />
              <Txt variant="caption" color={E.inkMuted} numberOfLines={1} style={{ fontSize: 11 }}>
                {room.allMembers.length} members · {room.when}
              </Txt>
            </View>
          </View>
          <Pressable
            onPress={() => setShowDetails((s) => !s)}
            style={[styles.roundBtn, showDetails && { backgroundColor: E.inkFill }]}
            accessibilityLabel="Chat info">
            <Ionicons name="information" size={17} color={showDetails ? '#fff' : E.ink} />
          </Pressable>
        </View>

        {/* Pinned meetup bar */}
        <View style={styles.pinned}>
          <View style={styles.countdown}>
            <Ionicons name="time" size={13} color={E.onLime} />
            <Txt variant="caption" style={styles.countdownText}>
              {room.countdown}
            </Txt>
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Txt variant="caption" style={{ fontFamily: Font.bodyBold }} numberOfLines={1}>
              {room.place}
            </Txt>
            <Txt variant="caption" color={E.inkMuted} numberOfLines={1} style={{ fontSize: 11 }}>
              {room.placeHint}
            </Txt>
          </View>
          <Pressable onPress={() => setShowDetails((s) => !s)} style={styles.detailsBtn}>
            <Txt variant="caption" color="#fff" style={{ fontFamily: Font.bodyBold, fontSize: 11 }}>
              {showDetails ? 'Hide' : 'View Details'}
            </Txt>
          </Pressable>
        </View>

        {showDetails && (
          <View style={styles.details}>
            <View style={styles.inline}>
              <Ionicons name="calendar-outline" size={13} color={E.coralFill} />
              <Txt variant="caption" style={{ fontFamily: Font.bodyBold }}>
                {room.when}
              </Txt>
              <Txt variant="caption" color={E.inkFaint}>
                · {room.place}
              </Txt>
            </View>
            {room.allMembers.map((m) => (
              <View key={m} style={styles.member}>
                <Avatar name={m === ME ? 'You' : m} size={28} />
                <Txt variant="caption" style={{ fontFamily: Font.bodyBold, flex: 1 }}>
                  {m === ME ? 'You' : m}
                </Txt>
                {m === room.host && <HostBadge />}
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Feed */}
      <ScrollView
        ref={scroll}
        style={{ flex: 1 }}
        contentContainerStyle={styles.feed}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}
        showsVerticalScrollIndicator={false}>
        {room.feed.map((m, i) => (
          <Message key={i} m={m} prev={room.feed[i - 1]} host={room.host} />
        ))}
      </ScrollView>

      {/* Composer */}
      {showQuick && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={styles.quick}>
          {QUICK.map((q) => (
            <Pressable key={q} onPress={() => send(t(q))} style={styles.quickChip}>
              <Txt variant="caption" style={{ fontFamily: Font.bodyBold }}>
                {q}
              </Txt>
            </Pressable>
          ))}
        </ScrollView>
      )}
      <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <Pressable
          onPress={() => setShowQuick((s) => !s)}
          style={[styles.plus, showQuick && { backgroundColor: E.inkFill }]}
          accessibilityLabel="Quick replies">
          <Ionicons name={showQuick ? 'close' : 'add'} size={20} color={showQuick ? '#fff' : E.ink} />
        </Pressable>
        <View style={styles.inputWrap}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder={`Message ${room.short}`}
            placeholderTextColor={E.inkFaint}
            style={styles.input}
            onSubmitEditing={() => send()}
            submitBehavior="submit"
            returnKeyType="send"
          />
        </View>
        <Pressable
          onPress={() => send()}
          disabled={!draft.trim()}
          style={[styles.send, !draft.trim() && { opacity: 0.45 }]}
          accessibilityLabel="Send">
          <Ionicons name="send" size={16} color="#fff" />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

function HostBadge() {
  return (
    <View style={styles.hostBadge}>
      <Txt variant="caption" color={E.onLime} style={{ fontFamily: Font.bodyBold, fontSize: 9, lineHeight: 12 }}>
        HOST
      </Txt>
    </View>
  );
}

/** Sender line ("Marcus  HOST  10:18 AM") shown when the sender changes. */
function SenderLine({ from, time, host, mine }: { from: string; time: string; host: string; mine: boolean }) {
  return (
    <View style={[styles.inline, { gap: 6 }, mine && { alignSelf: 'flex-end' }]}>
      {!mine && (
        <Txt variant="caption" style={{ fontFamily: Font.bodyBold }}>
          {firstName(from)}
        </Txt>
      )}
      {!mine && from === host && <HostBadge />}
      <Txt variant="caption" color={E.inkFaint} style={{ fontSize: 11 }}>
        {time}
      </Txt>
      {mine && <Ionicons name="checkmark-done" size={13} color={E.violet} />}
    </View>
  );
}

export function Message({ m, prev, host }: { m: Msg; prev?: Msg; host: string }) {
  if (m.kind === 'date') {
    return (
      <View style={styles.date}>
        <Txt variant="caption" color={E.inkMuted} style={{ fontFamily: Font.bodyBold, fontSize: 11 }}>
          {m.text}
        </Txt>
      </View>
    );
  }
  if (m.kind === 'system') {
    return (
      <View style={styles.system}>
        <Txt variant="caption" style={{ fontFamily: Font.bodyBold, textAlign: 'center' }}>
          {m.text}
        </Txt>
      </View>
    );
  }
  if (m.kind === 'event') return <SharedEvent from={m.from} eventId={m.eventId} />;

  const mine = m.from === ME;
  const sameSender = prev && 'from' in prev && prev.from === m.from && prev.kind !== 'event';

  return (
    <View style={[styles.msgRow, mine && { justifyContent: 'flex-end' }]}>
      {!mine && <View style={{ width: 30 }}>{!sameSender || m.kind === 'image' ? <Avatar name={m.from} size={30} /> : null}</View>}
      <View style={[styles.msgCol, mine && { alignItems: 'flex-end' }, m.kind === 'image' && { width: '78%' }]}>
        {!sameSender && <SenderLine from={m.from} time={m.time} host={host} mine={mine} />}
        {m.kind === 'text' ? (
          <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]}>
            <Txt raw={m.typed} variant="bodySm" color={mine ? '#fff' : E.ink} style={{ lineHeight: 20 }}>
              {m.text}
            </Txt>
          </View>
        ) : (
          <View style={{ gap: 6, width: '100%' }}>
            <View style={styles.photo}>
              <Image source={m.image} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
              {m.place && (
                <View style={[styles.overlayTag, { position: 'absolute', left: 10, bottom: 10 }]}>
                  <Ionicons name="location" size={11} color={E.coralFill} />
                  <Txt variant="caption" style={styles.tagText}>
                    {m.place}
                  </Txt>
                </View>
              )}
            </View>
            {m.caption && (
              <Txt variant="bodySm" style={{ lineHeight: 20 }}>
                {m.caption}
              </Txt>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

function SharedEvent({ from, eventId }: { from: string; eventId: string }) {
  const e = EVENTS.find((x) => x.id === eventId);
  const [join, setJoin] = useJoin(eventId);
  if (!e) return null;
  const open = () => router.push({ pathname: '/event/[id]', params: { id: e.id } });

  return (
    <View style={{ gap: 6 }}>
      <Txt variant="caption" color={E.inkFaint} style={styles.sharedLabel}>
        {from === ME ? 'YOU' : firstName(from).toUpperCase()} SHARED AN UPCOMING DAVAI
      </Txt>
      <Pressable onPress={open} style={styles.eventCard} accessibilityRole="link" accessibilityLabel={e.title}>
        <View style={styles.eventMedia}>
          <Image source={e.image} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
          <LinearGradient colors={['rgba(13,14,21,0)', 'rgba(13,14,21,0.8)']} style={StyleSheet.absoluteFill} />
          <View style={styles.eventTop}>
            <View style={styles.overlayTag}>
              <Txt variant="caption" style={styles.tagText}>
                {vibeLabel(e.vibe)}
              </Txt>
            </View>
            <View style={[styles.overlayTag, { backgroundColor: E.lime }]}>
              <View style={styles.spotDot} />
              <Txt variant="caption" style={styles.tagText}>
                {e.spotsLeft} SPOTS OPEN
              </Txt>
            </View>
          </View>
          <View style={styles.eventBottom}>
            <Txt variant="md" color="#fff" style={{ fontFamily: Font.displayBold, fontSize: 17, lineHeight: 22 }} numberOfLines={2}>
              {e.title}
            </Txt>
            <View style={styles.inline}>
              <Ionicons name="calendar-outline" size={11} color="#fff" />
              <Txt variant="caption" color="rgba(255,255,255,0.9)" style={{ fontSize: 11 }} numberOfLines={1}>
                {e.time} · {e.place}
              </Txt>
            </View>
          </View>
        </View>
        <View style={styles.eventFoot}>
          <AvatarStack names={e.going.slice(0, 2)} size={24} />
          <Txt variant="caption" color={E.inkMuted} style={{ flex: 1, fontFamily: Font.bodyBold }}>
            +{Math.max(0, e.goingCount - 2)} going
          </Txt>
          <Pressable
            onPress={(ev) => {
              ev.stopPropagation();
              setJoin(join === 'idle' ? (e.instant ? 'joined' : 'requested') : 'idle');
            }}
            style={[styles.joinBtn, join !== 'idle' && { backgroundColor: E.lime }]}>
            <Ionicons
              name={join === 'joined' ? 'checkmark' : join === 'requested' ? 'hourglass-outline' : 'flash'}
              size={12}
              color={join === 'idle' ? '#fff' : E.onLime}
            />
            <Txt variant="caption" color={join === 'idle' ? '#fff' : E.onLime} style={{ fontFamily: Font.bodyBold }}>
              {join === 'joined' ? 'You’re in' : join === 'requested' ? 'Requested' : 'I’m in'}
            </Txt>
          </Pressable>
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: LAVENDER_BG },
  header: {
    backgroundColor: E.card,
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 10,
    gap: 10,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    boxShadow: '0px 6px 18px rgba(13, 14, 21, 0.06)',
    zIndex: 2,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerTitle: { fontFamily: Font.displayBold, fontSize: 16, lineHeight: 20 },
  roundBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: LAVENDER, alignItems: 'center', justifyContent: 'center' },
  onlineDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#22C55E' },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pinned: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8, borderRadius: 18, backgroundColor: LAVENDER_BG, borderWidth: 1, borderColor: E.line },
  countdown: { alignItems: 'center', gap: 1, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 12, backgroundColor: E.lime },
  countdownText: { fontFamily: Font.bodyHeavy, fontSize: 9, lineHeight: 11, color: E.onLime },
  detailsBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: Radius.full, backgroundColor: E.coralFill },
  details: { gap: 8, padding: 10, borderRadius: 18, backgroundColor: LAVENDER_BG },
  member: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  hostBadge: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6, backgroundColor: E.lime },

  feed: { width: '100%', maxWidth: 720, alignSelf: 'center', padding: 14, gap: 12 },
  date: { alignSelf: 'center', paddingHorizontal: 12, paddingVertical: 4, borderRadius: Radius.full, backgroundColor: LAVENDER },
  system: { alignSelf: 'center', paddingHorizontal: 14, paddingVertical: 7, borderRadius: Radius.full, backgroundColor: E.limeSoft, maxWidth: '90%' },
  msgRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  msgCol: { flexShrink: 1, maxWidth: '82%', gap: 4 },
  bubble: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20 },
  bubbleTheirs: { backgroundColor: E.card, borderBottomLeftRadius: 6, boxShadow: '0px 2px 8px rgba(13, 14, 21, 0.05)' },
  bubbleMine: { backgroundColor: E.coralFill, borderBottomRightRadius: 6, boxShadow: '0px 6px 14px -4px rgba(219, 52, 23, 0.5)' },
  photo: { width: '100%', aspectRatio: 4 / 3, minWidth: 220, borderRadius: 20, overflow: 'hidden', backgroundColor: E.media },
  overlayTag: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 4, borderRadius: Radius.full, backgroundColor: 'rgba(255,255,255,0.92)' },
  tagText: { fontFamily: Font.bodyBold, fontSize: 10, color: E.onLime },
  spotDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: E.onLime },

  sharedLabel: { alignSelf: 'center', fontFamily: Font.bodyBold, fontSize: 10, letterSpacing: 0.6 },
  eventCard: { borderRadius: 22, overflow: 'hidden', backgroundColor: E.card, borderWidth: 1, borderColor: E.line, boxShadow: '0px 8px 22px rgba(13, 14, 21, 0.08)' },
  eventMedia: { height: 150, backgroundColor: E.media },
  eventTop: { position: 'absolute', top: 10, left: 10, right: 10, flexDirection: 'row', justifyContent: 'space-between' },
  eventBottom: { position: 'absolute', left: 12, right: 12, bottom: 10, gap: 3 },
  eventFoot: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10 },
  joinBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 14, paddingVertical: 8, borderRadius: Radius.full, backgroundColor: E.coralFill },

  quick: { gap: 8, paddingHorizontal: 12, paddingBottom: 8 },
  quickChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: Radius.full, backgroundColor: E.card, borderWidth: 1, borderColor: E.line },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 10,
    backgroundColor: E.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    boxShadow: '0px -6px 18px rgba(13, 14, 21, 0.06)',
  },
  plus: { width: 40, height: 40, borderRadius: 20, backgroundColor: LAVENDER, alignItems: 'center', justifyContent: 'center' },
  inputWrap: { flex: 1, height: 44, paddingHorizontal: 16, borderRadius: Radius.full, backgroundColor: LAVENDER_BG, borderWidth: 1, borderColor: E.line, justifyContent: 'center' },
  input: { height: '100%', fontFamily: Font.body, fontSize: 15, color: E.ink, outlineStyle: 'none' } as object,
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: E.coralFill, alignItems: 'center', justifyContent: 'center', boxShadow: '0px 6px 14px -4px rgba(219, 52, 23, 0.55)' },
});
