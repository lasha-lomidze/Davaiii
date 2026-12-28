import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, ScrollView, Share, StyleSheet, View } from 'react-native';

import { EVENTS, type FeedEvent } from '@/components/discover/data';
import { Footer } from '@/components/landing/footer';
import { Button, Card, Container, Txt, useBreakpoint } from '@/components/landing/ui';
import { meProfile, type Profile } from '@/components/profile/data';
import { MobileProfile, type ProfileTab } from '@/components/profile/mobile-profile';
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
import { E, Radius } from '@/constants/electric';
import { DEFAULT_ME, updateMe, useMe } from '@/hooks/use-me';
import { useCity } from '@/hooks/use-neighborhood';
import { useSavedIds } from '@/hooks/use-saved';
import { type JoinState, useFollowing, useFollowingCount, useJoins } from '@/hooks/use-social';
import { t } from '@/i18n/language';
import { signOut, useSession } from '@/lib/auth-client';

type Tab = ProfileTab;

async function shareProfile(p: Profile): Promise<string | null> {
  const url = typeof window !== 'undefined' ? window.location.href : `https://davai.app/profile/${p.id}`;
  try {
    if (Platform.OS === 'web') {
      const nav = globalThis.navigator as Navigator | undefined;
      if (nav?.share) {
        await nav.share({ title: t(`${p.name} on Davai`), url });
        return null;
      }
      await nav?.clipboard?.writeText(url);
      return 'Link copied';
    }
    await Share.share({ message: `${t(`${p.name} on Davai`)}\n${url}`, url });
    return null;
  } catch {
    return null;
  }
}

/** The signed-in user's profile (/you). */
export function MyProfileScreen() {
  const me = useMe();
  const { data: session } = useSession();
  const [city] = useCity();
  const joins = useJoins();
  const saved = useSavedIds();
  const following = useFollowingCount();
  const hosted = EVENTS.filter((e) => e.host === 'You');
  const joinedCount = Object.values(joins).filter((s) => s === 'joined').length;
  const authUser = session?.user;
  const displayMe = authUser
    ? {
        ...me,
        name: me.name === DEFAULT_ME.name ? authUser.name : me.name,
        handle: me.handle === DEFAULT_ME.handle ? authUser.email.split('@')[0] || me.handle : me.handle,
      }
    : me;
  const profile = meProfile(displayMe, { hosted, joined: joinedCount, following, city });
  const handleSignOut = async () => {
    try {
      await signOut();
    } catch {
      // Errors are surfaced on the auth screen when reachable.
    }
  };
  return (
    <ProfileScreen
      p={profile}
      joins={joins}
      savedIds={saved}
      followingCount={following}
      signedInEmail={authUser?.email ?? null}
      onSignOut={authUser ? handleSignOut : undefined}
    />
  );
}

export function ProfileScreen({
  p,
  joins = {},
  savedIds = [],
  followingCount = 0,
  signedInEmail = null,
  onSignOut,
}: {
  p: Profile;
  joins?: Partial<Record<string, Exclude<JoinState, 'idle'>>>;
  savedIds?: string[];
  followingCount?: number;
  signedInEmail?: string | null;
  onSignOut?: () => void;
}) {
  const { isDesktop, gutter } = useBreakpoint();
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
                signedInEmail={signedInEmail}
                onSignOut={onSignOut}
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
    <MobileProfile
      p={p}
      following={following}
      onFollow={toggleFollow}
      onEdit={onEdit}
      onShare={onShare}
      shareNote={shareNote}
      onToggleFree={onToggleFree}
      followers={followers}
      tabs={tabs}
      tab={tab}
      onTab={setTab}
      joins={joins}
      joinedEvents={joinedEvents}
      savedEvents={savedEvents}
      gutter={gutter}
      modal={editModal}
      signedInEmail={signedInEmail}
      onSignOut={onSignOut}
    />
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
});
