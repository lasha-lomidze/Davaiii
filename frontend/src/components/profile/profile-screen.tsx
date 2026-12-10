import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';

import { EVENTS, type FeedEvent } from '@/components/discover/data';
import { Footer } from '@/components/landing/footer';
import { Avatar, Button, Card, Chip, Container, Txt, useBreakpoint } from '@/components/landing/ui';
import { meProfile, type Profile } from '@/components/profile/data';
import {
  EditProfileModal,
  EmptyState,
  EventRow,
  formatCount,
  GearCard,
  IdentityCard,
  Kudos,
  PastRow,
  PulseBanner,
  SectionHead,
  Tabs,
  TrustCard,
  TurfMap,
} from '@/components/profile/parts';
import { E, Font, Radius } from '@/constants/electric';
import { BottomTabInset } from '@/constants/theme';
import { updateMe, useMe } from '@/hooks/use-me';
import { useCity } from '@/hooks/use-neighborhood';
import { useSavedIds } from '@/hooks/use-saved';
import { type JoinState, useFollowing, useFollowingCount, useJoins } from '@/hooks/use-social';

type Tab = 'hosted' | 'joined' | 'saved' | 'past';

async function shareProfile(p: Profile): Promise<string | null> {
  const url = typeof window !== 'undefined' ? window.location.href : `https://davai.app/profile/${p.id}`;
  try {
    if (Platform.OS === 'web') {
      const nav = globalThis.navigator as Navigator | undefined;
      if (nav?.share) {
        await nav.share({ title: `${p.name} on Davai`, url });
        return null;
      }
      await nav?.clipboard?.writeText(url);
      return 'Link copied';
    }
    await Share.share({ message: `${p.name} on Davai\n${url}`, url });
    return null;
  } catch {
    return null;
  }
}

/** The signed-in user's profile (/you). */
export function MyProfileScreen() {
  const me = useMe();
  const [city] = useCity();
  const joins = useJoins();
  const saved = useSavedIds();
  const following = useFollowingCount();
  const hosted = EVENTS.filter((e) => e.host === 'You');
  const joinedCount = Object.values(joins).filter((s) => s === 'joined').length;
  const profile = meProfile(me, { hosted, joined: joinedCount, following, city });
  return <ProfileScreen p={profile} joins={joins} savedIds={saved} followingCount={following} />;
}

export function ProfileScreen({
  p,
  joins = {},
  savedIds = [],
  followingCount = 0,
}: {
  p: Profile;
  joins?: Partial<Record<string, Exclude<JoinState, 'idle'>>>;
  savedIds?: string[];
  followingCount?: number;
}) {
  const { isDesktop, isMobile, gutter } = useBreakpoint();
  const me = useMe();
  const [following, toggleFollow] = useFollowing(p.id);
  const [tab, setTab] = useState<Tab>('hosted');
  const [editing, setEditing] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);

  const joinedEvents = EVENTS.filter((e) => joins[e.id]);
  const savedEvents = EVENTS.filter((e) => savedIds.includes(e.id));
  const followers = p.stats.followers + (following ? 1 : 0);

  const onShare = async () => {
    const note = await shareProfile(p);
    if (note) {
      setShareNote(note);
      setTimeout(() => setShareNote(null), 2000);
    }
  };
  const onEdit = () => setEditing(true);
  const onToggleFree = () => updateMe({ freeTonight: !me.freeTonight });

  const tabs: { key: Tab; label: string; count?: number }[] = p.isMe
    ? [
        { key: 'hosted', label: 'Hosted', count: p.upcoming.length },
        { key: 'joined', label: 'Joined', count: joinedEvents.length },
        { key: 'saved', label: 'Saved', count: savedEvents.length },
      ]
    : [
        { key: 'hosted', label: 'Upcoming', count: p.upcoming.length },
        { key: 'past', label: 'Past', count: p.past.length },
      ];

  const list = (compact: boolean) => {
    const rows = (events: FeedEvent[]) => (
      <View style={{ gap: 10 }}>
        {events.map((e) => (
          <EventRow key={e.id} e={e} join={joins[e.id]} compact={compact} />
        ))}
      </View>
    );
    if (tab === 'past')
      return (
        <View style={{ gap: 10 }}>
          {p.past.map((d) => (
            <PastRow key={d.id} d={d} compact={compact} />
          ))}
        </View>
      );
    if (tab === 'joined')
      return joinedEvents.length ? (
        rows(joinedEvents)
      ) : (
        <EmptyState
          icon="flash-outline"
          text="Davais you join or request show up here."
          action={
            <Button label="Find a drop-in" size="sm" icon="arrow-forward" onPress={() => router.push('/discover')} />
          }
        />
      );
    if (tab === 'saved')
      return savedEvents.length ? (
        rows(savedEvents)
      ) : (
        <EmptyState icon="heart-outline" text="Tap the heart on any Davai to keep it here for later." />
      );
    return p.upcoming.length ? (
      rows(p.upcoming)
    ) : (
      <EmptyState
        icon="sparkles-outline"
        text={p.isMe ? 'You haven’t hosted a Davai yet. It takes about two minutes.' : 'No upcoming Davais right now.'}
        action={
          p.isMe ? <Button label="Host a Davai" size="sm" icon="add" onPress={() => router.push('/host')} /> : undefined
        }
      />
    );
  };

  const editModal = p.isMe && (
    <EditProfileModal visible={editing} me={me} city={p.city} onClose={() => setEditing(false)} />
  );

  /* ---------- Desktop ---------- */
  if (isDesktop) {
    return (
      <ScrollView style={styles.root}>
        <Container style={{ paddingTop: 28, gap: 20 }}>
          <PulseBanner p={p} onToggleFree={onToggleFree} />
          <View style={styles.columns}>
            <View style={styles.side}>
              <IdentityCard
                p={{ ...p, stats: { ...p.stats } }}
                following={following}
                onFollow={toggleFollow}
                onEdit={onEdit}
                onShare={onShare}
                shareNote={shareNote}
              />
              <View style={styles.socialRow}>
                <SocialStat value={formatCount(followers)} label="Followers" />
                <SocialStat value={formatCount(p.isMe ? followingCount : 40 + (followers % 90))} label="Following" />
                <SocialStat value={`${p.stats.showUp}%`} label="Show-up" />
              </View>
              <TrustCard p={p} />
              <TurfMap p={p} onEdit={onEdit} />
            </View>

            <View style={styles.main}>
              <Card style={styles.pad}>
                <SectionHead
                  title={p.isMe ? 'Your' : 'Active &'}
                  accent={p.isMe ? 'Davaiis' : 'Upcoming Davaiis'}
                  right={<Tabs value={tab} onChange={setTab} tabs={tabs} />}
                />
                {list(false)}
              </Card>
              <Kudos p={p} columns={2} />
              <GearCard p={p} />
            </View>
          </View>
        </Container>
        <Footer />
        {editModal}
      </ScrollView>
    );
  }

  /* ---------- Mobile / tablet ---------- */
  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={{ paddingBottom: 32 + (Platform.OS === 'web' ? 0 : BottomTabInset) }}>
      <View style={styles.cover}>
        <View style={[styles.coverTop, { paddingHorizontal: gutter }]}>
          {!p.isMe ? (
            <Pressable
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/discover'))}
              style={styles.coverBtn}
              accessibilityLabel="Back">
              <Ionicons name="chevron-back" size={18} color="#fff" />
            </Pressable>
          ) : (
            <View />
          )}
          <View style={styles.inline}>
            {p.freeTonight && <Chip label="Free tonight" tone="live" dot />}
            <Pressable onPress={onShare} style={styles.coverBtn} accessibilityLabel="Share profile">
              <Ionicons name={shareNote ? 'checkmark' : 'share-outline'} size={16} color="#fff" />
            </Pressable>
          </View>
        </View>
      </View>

      <View style={{ paddingHorizontal: gutter, gap: 18 }}>
        <View style={styles.mHead}>
          <View style={styles.mAvatar}>
            <Avatar name={p.name} size={92} ring="#fff" />
          </View>
          <View style={[styles.inline, { marginLeft: 'auto', paddingTop: 12 }]}>
            {p.isMe ? (
              <Button label="Edit Profile" kind="ink" size="sm" icon="create-outline" onPress={onEdit} />
            ) : (
              <>
                <Button
                  label="Ping"
                  kind="ghost"
                  size="sm"
                  icon="chatbubble-outline"
                  onPress={() => router.push('/inbox')}
                />
                <Button
                  label={following ? 'Following' : 'Follow'}
                  kind={following ? 'ghost' : 'primary'}
                  size="sm"
                  icon={following ? 'checkmark' : 'add'}
                  onPress={toggleFollow}
                />
              </>
            )}
          </View>
        </View>

        <View style={{ gap: 6 }}>
          <View style={styles.inline}>
            <Txt variant="xl" style={{ flexShrink: 1 }}>
              {p.name}
            </Txt>
            {p.superhost && <Ionicons name="checkmark-circle" size={20} color={E.violet} />}
            {p.pronouns ? (
              <Txt variant="caption" color={E.inkMuted}>
                {p.pronouns}
              </Txt>
            ) : null}
          </View>
          <Txt variant="bodySm" color={E.inkMuted}>
            @{p.handle} · {p.hood ? `${p.hood}, ` : ''}
            {p.city}
          </Txt>
        </View>

        {p.bio ? (
          <View style={styles.bio}>
            <Txt variant="bodySm">{p.bio}</Txt>
          </View>
        ) : (
          p.isMe && (
            <Pressable onPress={onEdit} style={styles.bio}>
              <Txt variant="bodySm" color={E.violetInk} style={{ fontFamily: Font.bodyBold }}>
                + Add a short bio so hosts know your vibe
              </Txt>
            </Pressable>
          )
        )}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {p.superhost && <Chip label={`Top host (${p.stats.hosted}+)`} tone="live" icon="trophy" />}
          {p.stats.rating && <Chip label={`${p.stats.rating.toFixed(1)} trust score`} tone="vibe" icon="star" />}
          {p.badges.map((b) => (
            <Chip key={b.label} label={b.label} tone="soft" icon={b.icon} />
          ))}
        </ScrollView>

        <View style={styles.mStats}>
          {[
            [String(p.stats.hosted), 'Hosted'],
            [String(p.stats.joined), 'Joined'],
            [formatCount(followers), 'Followers'],
            [`${p.stats.showUp}%`, 'Show-up'],
          ].map(([v, l]) => (
            <View key={l} style={styles.mStat}>
              <Txt variant="lg">{v}</Txt>
              <Txt variant="label" color={E.inkFaint}>
                {l}
              </Txt>
            </View>
          ))}
        </View>

        {p.isMe && <PulseBanner p={p} onToggleFree={onToggleFree} />}

        <Tabs value={tab} onChange={setTab} tabs={tabs} />
        {list(isMobile)}

        <Kudos p={p} columns={1} />
        <GearCard p={p} />
        <TrustCard p={p} />
        <TurfMap p={p} onEdit={onEdit} height={180} />
      </View>
      {editModal}
    </ScrollView>
  );
}

function SocialStat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.socialStat}>
      <Txt variant="md">{value}</Txt>
      <Txt variant="label" color={E.inkFaint}>
        {label}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: E.canvas },
  pad: { padding: 20, gap: 16 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: 24, paddingBottom: 48 },
  side: { width: 360, gap: 16 },
  main: { flex: 1, minWidth: 0, gap: 20 },
  socialRow: { flexDirection: 'row', gap: 8 },
  socialStat: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: 12,
    borderRadius: Radius.lg,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
  },

  cover: {
    height: 150,
    backgroundColor: E.coralFill,
    ...(Platform.OS === 'web'
      ? ({ backgroundImage: 'linear-gradient(120deg, #FF4D2E 0%, #DB3417 45%, #7B4DFF 100%)' } as object)
      : null),
  },
  coverTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 14 },
  coverBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mHead: { flexDirection: 'row', alignItems: 'flex-start' },
  mAvatar: { marginTop: -52, borderRadius: 50, backgroundColor: '#fff', padding: 2 },
  bio: { padding: 14, borderRadius: Radius.lg, backgroundColor: E.violetSoft },
  chipRow: { gap: 6 },
  mStats: { flexDirection: 'row', gap: 8 },
  mStat: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: 12,
    borderRadius: Radius.lg,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
  },
});
