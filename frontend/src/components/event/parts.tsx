import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Platform, Share, StyleSheet, View } from 'react-native';

import type { FeedEvent } from '@/components/discover/data';
import { eventGeo, fuzzedCenter } from '@/components/discover/geo';
import type { Comment, EventDetails } from '@/components/event/details';
import { profileSlug } from '@/components/profile/data';
import { Avatar, AvatarStack, Button, Card, Chip, type IconName, Txt } from '@/components/landing/ui';
import { StreetMap } from '@/components/street-map';
import { E, Font, Glow, Radius } from '@/constants/electric';
import { type JoinState, useFollowing } from '@/hooks/use-social';
import { t } from '@/i18n/language';
import { Pressable, TextInput } from '@/i18n/ui';

export type { JoinState };

/* ---------- helpers ---------- */

export function priceLabel(e: FeedEvent) {
  return e.free ? 'Free' : (e.price ?? '');
}

export async function shareEvent(e: FeedEvent): Promise<string | null> {
  const url = typeof window !== 'undefined' ? window.location.href : `https://davai.app/event/${e.id}`;
  const text = `${t(e.title)} · ${t(`${e.time} in ${e.hood}, ${e.city}`)}`;
  try {
    if (Platform.OS === 'web') {
      const nav = globalThis.navigator as Navigator | undefined;
      if (nav?.share) {
        await nav.share({ title: t(e.title), text, url });
        return null;
      }
      await nav?.clipboard?.writeText(url);
      return 'Link copied';
    }
    await Share.share({ message: `${text}\n${url}`, url });
    return null;
  } catch {
    return null; // user cancelled the share sheet
  }
}

/** Before joining only the neighborhood is revealed; afterwards the exact coordinates. */
export function openInMaps(e: FeedEvent, exact: boolean) {
  const geo = eventGeo(e.id, e.city);
  const q = exact ? `${geo.lat},${geo.lng}` : encodeURIComponent(`${e.hood}, ${e.city}`);
  Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${q}`);
}

/* ---------- small building blocks ---------- */

export function SectionTitle({ title, accent, right }: { title: string; accent?: string; right?: React.ReactNode }) {
  return (
    <View style={styles.sectionTitle}>
      <Txt variant="lg" style={{ flexShrink: 1 }}>
        {title}
        {accent ? <Txt variant="lg" color={E.coralFill}>{` ${accent}`}</Txt> : null}
      </Txt>
      {right}
    </View>
  );
}

function IconTile({ icon, tone = 'coral' }: { icon: IconName; tone?: 'coral' | 'violet' | 'lime' }) {
  const bg = tone === 'coral' ? E.coralSoft : tone === 'violet' ? E.violetSoft : E.limeSoft;
  const fg = tone === 'coral' ? E.coralInk : tone === 'violet' ? E.violetInk : E.limeInk;
  return (
    <View style={[styles.iconTile, { backgroundColor: bg }]}>
      <Ionicons name={icon} size={18} color={fg} />
    </View>
  );
}

export function MetaRow({ e, details }: { e: FeedEvent; details: EventDetails }) {
  const hours = details.durationMin / 60;
  return (
    <View style={styles.metaRow}>
      <View style={styles.metaItem}>
        <IconTile icon="calendar-outline" />
        <View>
          <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }}>
            {e.time}
          </Txt>
          <Txt variant="caption" color={E.inkMuted}>
            About {hours % 1 ? hours.toFixed(1) : hours} hours
          </Txt>
        </View>
      </View>
      <View style={styles.metaItem}>
        <IconTile icon="location-outline" tone="violet" />
        <View style={{ flexShrink: 1 }}>
          <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }} numberOfLines={1}>
            {e.place}
          </Txt>
          <Txt variant="caption" color={E.inkMuted}>
            {e.hood}, {e.city}
          </Txt>
        </View>
      </View>
    </View>
  );
}

/* ---------- capacity ---------- */

export function CapacityBar({ taken, total }: { taken: number; total: number }) {
  const segments = Math.min(total, 12);
  const filled = Math.round((taken / Math.max(total, 1)) * segments);
  return (
    <View style={styles.capacity}>
      {Array.from({ length: segments }, (_, i) => (
        <View key={i} style={[styles.capSeg, { backgroundColor: i < filled ? E.coralFill : E.inkTint }]} />
      ))}
    </View>
  );
}

/* ---------- vibe check ---------- */

export function VibeCheck({ details }: { details: EventDetails }) {
  return (
    <Card style={styles.pad}>
      <View style={styles.facts}>
        {details.quickFacts.map((f) => (
          <View key={f.label} style={styles.fact}>
            <Ionicons name={f.icon} size={16} color={E.violetInk} />
            <Txt variant="caption" style={{ fontFamily: Font.bodyBold }}>
              {f.label}
            </Txt>
          </View>
        ))}
      </View>
      <View style={{ gap: 12, marginTop: 16 }}>
        {details.vibeMeter.map((m) => (
          <View key={m.label} style={{ gap: 6 }}>
            <View style={styles.between}>
              <Txt variant="label" color={E.inkFaint}>
                {m.label}
              </Txt>
              <Txt variant="label" color={E.violetInk}>
                {m.value}%
              </Txt>
            </View>
            <View style={styles.meterTrack}>
              <View style={[styles.meterFill, { width: `${m.value}%` }]} />
            </View>
          </View>
        ))}
      </View>
    </Card>
  );
}

/* ---------- about ---------- */

export function About({ details }: { details: EventDetails }) {
  return (
    <Card style={[styles.pad, { gap: 14 }]}>
      <SectionTitle title="About this" accent="Davai" />
      {details.about.map((p) => (
        <Txt key={p.slice(0, 24)} variant="body" color={E.inkMuted}>
          {p}
        </Txt>
      ))}
      <View style={styles.highlights}>
        {details.highlights.map((h, i) => (
          <View key={h.title} style={[styles.highlight, i === 1 && { backgroundColor: E.violetSoft }]}>
            <IconTile icon={h.icon} tone={i === 0 ? 'coral' : 'violet'} />
            <View style={{ flex: 1, gap: 2 }}>
              <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }}>
                {h.title}
              </Txt>
              <Txt variant="caption" color={E.inkMuted}>
                {h.text}
              </Txt>
            </View>
          </View>
        ))}
      </View>
      <View style={styles.note}>
        <Ionicons name="information-circle" size={16} color={E.limeInk} />
        <Txt variant="caption" style={{ flex: 1 }}>
          <Txt variant="caption" style={{ fontFamily: Font.bodyBold }}>
            Good to know:{' '}
          </Txt>
          {details.goodToKnow}
        </Txt>
      </View>
    </Card>
  );
}

/* ---------- run of show + rules ---------- */

export function RunOfShow({ details }: { details: EventDetails }) {
  return (
    <Card style={[styles.pad, { gap: 16 }]}>
      <SectionTitle title="The Run of" accent="Show" />
      <View>
        {details.schedule.map((s, i) => {
          const last = i === details.schedule.length - 1;
          return (
            <View key={s.title} style={styles.step}>
              <View style={styles.stepTime}>
                <Txt variant="label" color={E.coralInk}>
                  {s.time}
                </Txt>
              </View>
              <View style={styles.stepRail}>
                <View style={[styles.stepDot, i === 0 && { backgroundColor: E.coralFill }]} />
                {!last && <View style={styles.stepLine} />}
              </View>
              <View style={[styles.stepBody, !last && { paddingBottom: 18 }]}>
                <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }}>
                  {s.title}
                </Txt>
                <Txt variant="caption" color={E.inkMuted}>
                  {s.text}
                </Txt>
              </View>
            </View>
          );
        })}
      </View>
    </Card>
  );
}

export function GroundRules({ details }: { details: EventDetails }) {
  return (
    <Card style={[styles.pad, { gap: 14 }]}>
      <SectionTitle title="Vibe Check &" accent="Ground Rules" />
      <View style={styles.rules}>
        {details.rules.map((r, i) => (
          <View key={r.title} style={styles.rule}>
            <IconTile icon={r.icon} tone={i === 0 ? 'coral' : 'violet'} />
            <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }}>
              {r.title}
            </Txt>
            <Txt variant="caption" color={E.inkMuted}>
              {r.text}
            </Txt>
          </View>
        ))}
      </View>
    </Card>
  );
}

/* ---------- host ---------- */

export function HostCard({ e, details, compact }: { e: FeedEvent; details: EventDetails; compact?: boolean }) {
  const isMe = e.host === 'You';
  const slug = profileSlug(e.host);
  const [following, toggleFollow] = useFollowing(slug);
  const openProfile = () =>
    isMe ? router.push('/you') : router.push({ pathname: '/profile/[id]', params: { id: slug } });
  return (
    <Card style={[styles.pad, { gap: 12 }]}>
      <View style={styles.hostRow}>
        <Pressable onPress={openProfile} accessibilityRole="link" accessibilityLabel={`${e.host}'s profile`}>
          <Avatar name={e.host} size={48} ring={E.lime} />
        </Pressable>
        <View style={{ flex: 1, gap: 2 }}>
          <View style={styles.inline}>
            <Pressable onPress={openProfile}>
              <Txt variant="md" style={{ textDecorationLine: 'underline', textDecorationColor: E.lineStrong }}>
                {e.host}
              </Txt>
            </Pressable>
            {e.superhost && <Chip label="Superhost" tone="live" />}
          </View>
          <Txt variant="caption" color={E.inkMuted}>
            {details.hostTitle}
          </Txt>
          <View style={styles.inline}>
            <Ionicons name="star" size={12} color="#F5A524" />
            <Txt variant="caption" style={{ fontFamily: Font.bodyBold }}>
              {e.rating.toFixed(1)}
            </Txt>
            <Txt variant="caption" color={E.inkFaint}>
              · {e.reviews} reviews
            </Txt>
          </View>
        </View>
        {!compact && !isMe && (
          <Button
            label={following ? 'Following' : 'Follow'}
            kind={following ? 'ink' : 'ghost'}
            size="sm"
            onPress={toggleFollow}
          />
        )}
      </View>
      <Txt variant="bodySm" style={styles.quote}>
        “{details.hostQuote}”
      </Txt>
    </Card>
  );
}

/* ---------- booking ---------- */

export function BookingCard({
  e,
  details,
  join,
  onJoin,
  onCancel,
  saved,
  onSave,
  onShare,
  shareNote,
}: {
  e: FeedEvent;
  details: EventDetails;
  join: JoinState;
  onJoin: () => void;
  onCancel: () => void;
  saved: boolean;
  onSave: () => void;
  onShare: () => void;
  shareNote: string | null;
}) {
  const spots = e.spotsLeft - (join === 'joined' ? 1 : 0);
  const taken = details.capacity - spots;
  return (
    <Card style={[styles.pad, { gap: 16 }]}>
      <View style={styles.between}>
        <View>
          <Txt variant="xl" color={e.free ? E.limeInk : E.ink}>
            {priceLabel(e)}
          </Txt>
          <Txt variant="caption" color={E.inkFaint}>
            {e.free ? 'Community event' : 'per person, pay at the door'}
          </Txt>
        </View>
        <Chip
          label={spots > 0 ? `${spots} spot${spots === 1 ? '' : 's'} left` : 'Full'}
          tone={spots <= 3 ? 'live' : 'soft'}
          icon={spots <= 3 ? 'flame' : undefined}
        />
      </View>

      <View style={{ gap: 8 }}>
        <View style={styles.between}>
          <Txt variant="label" color={E.inkFaint}>
            {taken} of {details.capacity} spots claimed
          </Txt>
          <Txt variant="label" color={E.coralInk}>
            {Math.round((taken / details.capacity) * 100)}%
          </Txt>
        </View>
        <CapacityBar taken={taken} total={details.capacity} />
      </View>

      <View style={{ gap: 8 }}>
        {details.perks.map((p) => (
          <View key={p} style={styles.inline}>
            <Ionicons name="checkmark-circle" size={16} color={E.limeInk} />
            <Txt variant="bodySm">{p}</Txt>
          </View>
        ))}
      </View>

      <JoinButton e={e} join={join} spots={spots} onJoin={onJoin} onCancel={onCancel} />

      <View style={styles.actions}>
        <Button
          label={saved ? 'Saved' : 'Save'}
          kind="ghost"
          size="sm"
          icon={saved ? 'heart' : 'heart-outline'}
          onPress={onSave}
          style={{ flex: 1 }}
        />
        <Button
          label={shareNote ?? 'Share'}
          kind="ghost"
          size="sm"
          icon="share-outline"
          onPress={onShare}
          style={{ flex: 1 }}
        />
      </View>
    </Card>
  );
}

export function JoinButton({
  e,
  join,
  spots,
  onJoin,
  onCancel,
  compact,
}: {
  e: FeedEvent;
  join: JoinState;
  spots: number;
  onJoin: () => void;
  onCancel: () => void;
  compact?: boolean;
}) {
  if (e.host === 'You') {
    return (
      <View style={[styles.joinState, styles.joined, compact && { flex: 1 }]}>
        <Ionicons name="star" size={16} color={E.onLime} />
        <Txt variant="bodySm" color={E.onLime} style={{ fontFamily: Font.bodyBold }} numberOfLines={1}>
          You’re hosting this Davai
        </Txt>
      </View>
    );
  }
  if (join !== 'idle') {
    const joined = join === 'joined';
    return (
      <View style={{ gap: 6, flex: compact ? 1 : undefined }}>
        <View style={[styles.joinState, joined ? styles.joined : styles.requested]}>
          <Ionicons
            name={joined ? 'checkmark-circle' : 'hourglass-outline'}
            size={18}
            color={joined ? E.onLime : '#fff'}
          />
          <Txt variant="bodySm" color={joined ? E.onLime : '#fff'} style={{ fontFamily: Font.bodyBold }} numberOfLines={1}>
            {joined ? 'You’re in! See you there' : compact ? 'Requested' : 'Drop-in Requested! (Awaiting host)'}
          </Txt>
        </View>
        {!compact && (
          <Pressable onPress={onCancel} style={{ alignSelf: 'center' }}>
            <Txt variant="caption" color={E.inkMuted} style={{ textDecorationLine: 'underline' }}>
              {joined ? 'Can’t make it? Leave this Davai' : 'Cancel request'}
            </Txt>
          </Pressable>
        )}
      </View>
    );
  }
  const label = spots <= 0 ? 'Join Waitlist' : e.instant ? 'Join Now' : 'Request to Join';
  return (
    <Button
      label={label}
      kind={spots <= 0 ? 'ink' : 'primary'}
      size={compact ? 'md' : 'lg'}
      icon={e.instant ? 'flash' : 'arrow-forward'}
      onPress={onJoin}
      style={compact ? { flex: 1 } : undefined}
    />
  );
}

export function SafetyNote() {
  return (
    <View style={styles.safety}>
      <Ionicons name="shield-checkmark" size={18} color={E.violetInk} />
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }}>
          Good People of Davai
        </Txt>
        <Txt variant="caption" color={E.inkMuted}>
          Every host is ID-verified and reviewed by the community. Exact address is shared once you’re in.
        </Txt>
      </View>
    </View>
  );
}

/* ---------- attendees ---------- */

export function WhosInTheRoom({
  e,
  details,
  joined,
  columns,
}: {
  e: FeedEvent;
  details: EventDetails;
  joined: boolean;
  columns: number;
}) {
  const people = joined
    ? [{ name: 'You', tag: 'Just joined', note: 'Going' }, ...details.attendees]
    : details.attendees;
  const going = e.goingCount + (joined ? 1 : 0);
  const shown = people.slice(0, columns * 3);
  return (
    <Card style={[styles.pad, { gap: 16 }]}>
      <SectionTitle title="Who’s in the" accent="Room" right={<Chip label={`${going} going`} tone="live" dot />} />
      <View style={styles.people}>
        {shown.map((p) => (
          <View key={p.name} style={[styles.person, { flexBasis: `${100 / columns - 3}%`, minWidth: 150 }]}>
            <Avatar name={p.name} size={36} ring={p.name === 'You' ? E.coral : undefined} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Txt variant="caption" style={{ fontFamily: Font.bodyBold }} numberOfLines={1}>
                {p.name}
              </Txt>
              <Txt variant="label" color={E.violetInk} numberOfLines={2}>
                {p.tag}
              </Txt>
            </View>
          </View>
        ))}
      </View>
      {going > shown.length && (
        <Txt variant="caption" color={E.inkMuted}>
          + {going - shown.length} more people going
        </Txt>
      )}
    </Card>
  );
}

export function GoingStrip({ e, joined }: { e: FeedEvent; joined: boolean }) {
  const names = joined ? ['You', ...e.going] : e.going;
  return (
    <View style={styles.inline}>
      <AvatarStack names={names.slice(0, 4)} size={28} />
      <Txt variant="caption" color={E.inkMuted}>
        {e.goingCount + (joined ? 1 : 0)} going
      </Txt>
      <View style={[styles.inline, { marginLeft: 'auto' }]}>
        <Ionicons name="pulse" size={14} color={E.limeInk} />
        <Txt variant="label" color={E.limeInk}>
          Fast filling
        </Txt>
      </View>
    </View>
  );
}

/* ---------- map ---------- */

export function NeighborhoodMap({
  e,
  details,
  joined,
  height = 300,
}: {
  e: FeedEvent;
  details: EventDetails;
  joined: boolean;
  height?: number;
}) {
  const geo = eventGeo(e.id, e.city);
  const area = fuzzedCenter(e.id, geo);
  const { transit } = geo;
  const firstLine = transit.lines.split(',')[0].trim();
  const tiles: { icon: IconName; title: string; text: string }[] = [
    { icon: 'train-outline', title: transit.stop, text: `${transit.lines} (${transit.walkMin} min walk)` },
    { icon: 'bicycle-outline', title: 'Bike Parking', text: 'Racks right by the entrance' },
    { icon: details.rules[0].icon, title: details.rules[0].title, text: details.rules[0].text },
  ];

  return (
    <Card style={[styles.pad, { gap: 16 }]}>
      <View style={styles.sectionTitle}>
        <View style={{ flexShrink: 1, gap: 2 }}>
          <Txt variant="lg">The Neighborhood &amp; Arrival</Txt>
          <Txt variant="caption" color={E.inkMuted}>
            {joined ? e.place : 'Approximate area'} • {e.hood}, {e.city}
          </Txt>
        </View>
        <View style={styles.transitChip}>
          <Ionicons name="train" size={14} color={E.coralInk} />
          <Txt variant="caption" color={E.coralInk} style={{ fontFamily: Font.bodyBold, flexShrink: 1 }}>
            {firstLine} {transit.stop} ({transit.walkMin} min)
          </Txt>
        </View>
      </View>

      <StreetMap
        // Re-centre when the exact spot is revealed.
        key={joined ? 'exact' : 'area'}
        center={joined ? geo : area}
        initialZoom={joined ? 16 : 15}
        height={height}
        markers={joined ? [{ kind: 'pin', at: geo }] : [{ kind: 'area', at: area, radiusMeters: 220 }]}
        overlay={
          <>
            <View style={styles.entryCard} pointerEvents="none">
              <View style={[styles.entryIcon, !joined && { backgroundColor: E.inkTint }]}>
                <Ionicons name={joined ? 'key' : 'lock-closed'} size={16} color={joined ? E.onLime : E.ink} />
              </View>
              <View style={{ flexShrink: 1 }}>
                <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }}>
                  {joined ? 'Your Entrance' : 'Exact spot is private'}
                </Txt>
                <Txt variant="caption" color={E.inkMuted} numberOfLines={2}>
                  {joined ? geo.entry : 'Shown here the moment you’re in'}
                </Txt>
              </View>
            </View>
            <Pressable onPress={() => openInMaps(e, joined)} style={styles.mapOpen} accessibilityRole="link">
              <Ionicons name="navigate" size={12} color="#fff" />
              <Txt variant="label" color="#fff">
                Open in Maps
              </Txt>
            </Pressable>
          </>
        }
      />

      <View style={styles.arrival}>
        {tiles.map((a) => (
          <View key={a.title} style={styles.arrivalItem}>
            <Ionicons name={a.icon} size={18} color={E.ink} />
            <View style={{ flex: 1 }}>
              <Txt variant="caption" style={{ fontFamily: Font.bodyBold }}>
                {a.title}
              </Txt>
              <Txt variant="caption" color={E.inkMuted} numberOfLines={2}>
                {a.text}
              </Txt>
            </View>
          </View>
        ))}
      </View>
    </Card>
  );
}

/* ---------- discussion ---------- */

function CommentRow({ c, reply }: { c: Comment; reply?: boolean }) {
  return (
    <View style={[styles.comment, reply && styles.reply]}>
      <Avatar name={c.author} size={reply ? 28 : 34} />
      <View style={{ flex: 1, gap: 2 }}>
        <View style={styles.inline}>
          <Txt variant="caption" style={{ fontFamily: Font.bodyBold }}>
            {c.author}
          </Txt>
          {c.isHost && <Chip label="Host" tone="coral" />}
          <Txt variant="caption" color={E.inkFaint}>
            {c.ago}
          </Txt>
        </View>
        <Txt raw={c.author === 'You'} variant="bodySm">
          {c.text}
        </Txt>
      </View>
    </View>
  );
}

export function Discussion({ details }: { details: EventDetails }) {
  const [comments, setComments] = useState<Comment[]>(details.comments);
  const [draft, setDraft] = useState('');
  const [focused, setFocused] = useState(false);

  const post = () => {
    const text = draft.trim();
    if (!text) return;
    setComments((cs) => [{ id: `me-${Date.now()}`, author: 'You', text, ago: 'now' }, ...cs]);
    setDraft('');
  };

  return (
    <Card style={[styles.pad, { gap: 16 }]}>
      <SectionTitle
        title="Drop-in"
        accent="Discussion"
        right={
          <Txt variant="caption" color={E.inkFaint}>
            {comments.length} threads
          </Txt>
        }
      />
      <View style={[styles.composer, focused && styles.composerFocus]}>
        <Avatar name="You" size={30} />
        <TextInput
          value={draft}
          onChangeText={setDraft}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSubmitEditing={post}
          placeholder="Ask the host or say hi to the group…"
          placeholderTextColor={E.inkFaint}
          style={styles.composerInput}
          returnKeyType="send"
        />
        <Button label="Send" kind="primary" size="sm" icon="send" onPress={post} disabled={!draft.trim()} />
      </View>
      <View style={{ gap: 14 }}>
        {comments.map((c) => (
          <View key={c.id} style={{ gap: 10 }}>
            <CommentRow c={c} />
            {c.replies?.map((r) => (
              <CommentRow key={r.id} c={r} reply />
            ))}
          </View>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 20 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  sectionTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },
  iconTile: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },

  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 20 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1 },

  capacity: { flexDirection: 'row', gap: 4 },
  capSeg: { flex: 1, height: 8, borderRadius: 4 },

  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  fact: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: Radius.md,
    backgroundColor: E.violetSoft,
  },
  meterTrack: { height: 6, borderRadius: 3, backgroundColor: E.inkTint, overflow: 'hidden' },
  meterFill: { height: '100%', borderRadius: 3, backgroundColor: E.violet },

  highlights: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  highlight: {
    flexGrow: 1,
    flexBasis: 220,
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    borderRadius: Radius.md,
    backgroundColor: E.coralSoft,
  },
  note: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
    borderRadius: Radius.md,
    backgroundColor: E.limeSoft,
    alignItems: 'flex-start',
  },

  step: { flexDirection: 'row', gap: 12 },
  stepTime: { width: 64, paddingTop: 2 },
  stepRail: { alignItems: 'center', width: 12 },
  stepDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: E.violet, marginTop: 2 },
  stepLine: { flex: 1, width: 2, backgroundColor: E.line, marginTop: 4 },
  stepBody: { flex: 1, gap: 2 },

  rules: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  rule: {
    flexGrow: 1,
    flexBasis: 140,
    gap: 6,
    padding: 14,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: E.line,
  },

  hostRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  quote: { fontFamily: Font.bodySemi, fontStyle: 'italic', color: E.inkMuted },

  actions: { flexDirection: 'row', gap: 8 },
  joinState: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    paddingHorizontal: 16,
    borderRadius: Radius.full,
  },
  requested: { backgroundColor: E.coralFill, boxShadow: Glow.coral },
  joined: { backgroundColor: E.lime, boxShadow: Glow.lime },
  safety: {
    flexDirection: 'row',
    gap: 10,
    padding: 16,
    borderRadius: Radius.lg,
    backgroundColor: E.violetSoft,
    alignItems: 'flex-start',
  },

  people: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  person: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: E.line,
    minWidth: 0,
  },

  transitChip: {
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: E.coralSoft,
  },
  entryCard: {
    position: 'absolute',
    left: 12,
    bottom: 22,
    right: 12,
    maxWidth: 300,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    paddingRight: 14,
    borderRadius: Radius.md,
    backgroundColor: E.glass,
    boxShadow: Glow.card,
  },
  entryIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: E.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapOpen: {
    position: 'absolute',
    left: 12,
    top: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.full,
    backgroundColor: E.inkFill,
  },
  arrival: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  arrivalItem: {
    flexGrow: 1,
    flexBasis: 180,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: Radius.md,
    backgroundColor: E.inkTint,
  },

  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 6,
    paddingLeft: 8,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    borderColor: E.lineStrong,
  },
  composerFocus: { borderColor: E.coral, boxShadow: '0 0 0 3px rgba(255, 77, 46, 0.15)' },
  composerInput: {
    flex: 1,
    minWidth: 0,
    fontFamily: Font.body,
    fontSize: 14,
    color: E.ink,
    paddingVertical: 8,
    outlineStyle: 'none',
  } as object,
  comment: { flexDirection: 'row', gap: 10 },
  reply: { marginLeft: 44, paddingLeft: 12, borderLeftWidth: 2, borderLeftColor: E.coralSoft },
});
