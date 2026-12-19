import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';

import { EVENTS, type FeedEvent, vibeLabel } from '@/components/discover/data';
import { getEventDetails } from '@/components/event/details';
import {
  About,
  BookingCard,
  CapacityBar,
  Discussion,
  GoingStrip,
  GroundRules,
  HostCard,
  JoinButton,
  MetaRow,
  NeighborhoodMap,
  priceLabel,
  RunOfShow,
  SafetyNote,
  shareEvent,
  VibeCheck,
  WhosInTheRoom,
} from '@/components/event/parts';
import { Footer } from '@/components/landing/footer';
import { Button, Card, Chip, Container, Txt, useBreakpoint } from '@/components/landing/ui';
import { E, Font, Glow, Radius } from '@/constants/electric';
import { useTabBarSpace } from '@/hooks/use-tab-bar-space';
import { setCity, setNeighborhood } from '@/hooks/use-neighborhood';
import { useSaved } from '@/hooks/use-saved';
import { useJoin } from '@/hooks/use-social';
import { PageTitle } from '@/components/page-title';
import { Pressable } from '@/i18n/ui';

/** Pre-render a page per event for the static web export. */
export function generateStaticParams() {
  return EVENTS.map((e) => ({ id: e.id }));
}

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/discover');
}

function openCity(e: FeedEvent, hood?: string) {
  setCity(e.city); // resets the neighborhood, so set it afterwards
  if (hood) setNeighborhood(hood);
  router.push({ pathname: '/discover', params: { q: '' } });
}

function EventScreenPage() {
  const { id, created } = useLocalSearchParams<{ id: string; created?: string }>();
  const event = EVENTS.find((e) => e.id === id);
  if (!event) return <NotFound />;
  // Keyed so join/comment state never leaks between events.
  return <EventDetail key={event.id} e={event} justCreated={created === '1'} />;
}

function CreatedBanner({ e, onShare, shareNote }: { e: FeedEvent; onShare: () => void; shareNote: string | null }) {
  return (
    <View style={styles.created}>
      <View style={styles.createdIcon}>
        <Ionicons name="rocket" size={18} color={E.onLime} />
      </View>
      <View style={{ flex: 1, minWidth: 180, gap: 2 }}>
        <Txt variant="md">Your Davai is live!</Txt>
        <Txt variant="caption" color={E.inkMuted}>
          It’s now in the {e.city} feed and on the radar. Share it to fill spots faster.
        </Txt>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button label={shareNote ?? 'Share'} kind="ink" size="sm" icon="share-outline" onPress={onShare} />
        <Button label="Host another" kind="ghost" size="sm" icon="add" onPress={() => router.push('/host')} />
      </View>
    </View>
  );
}

function EventDetail({ e, justCreated }: { e: FeedEvent; justCreated: boolean }) {
  const { isDesktop, gutter } = useBreakpoint();
  const tabBarSpace = useTabBarSpace();
  const details = useMemo(() => getEventDetails(e), [e]);
  const [join, setJoin] = useJoin(e.id);
  const [saved, toggleSaved] = useSaved(e.id);
  const [shareNote, setShareNote] = useState<string | null>(null);

  const spots = e.spotsLeft - (join === 'joined' ? 1 : 0);
  const onJoin = () => setJoin(e.instant && e.spotsLeft > 0 ? 'joined' : 'requested');
  const onCancel = () => setJoin('idle');
  const onShare = async () => {
    const note = await shareEvent(e);
    if (note) {
      setShareNote(note);
      setTimeout(() => setShareNote(null), 2000);
    }
  };

  if (isDesktop) {
    return (
      <ScrollView style={styles.root}>
        <Container style={{ paddingTop: 20, gap: 20 }}>
          {justCreated && <CreatedBanner e={e} onShare={onShare} shareNote={shareNote} />}
          <Breadcrumb e={e} />
          <Hero e={e} height={400} />
          <View style={styles.columns}>
            <View style={styles.main}>
              <TitleBlock e={e} details={details} />
              <VibeCheck details={details} />
              <About details={details} />
              <WhosInTheRoom e={e} details={details} joined={join === 'joined'} columns={4} />
              <View style={styles.pair}>
                <View style={{ flex: 1 }}>
                  <RunOfShow details={details} />
                </View>
                <View style={{ flex: 1 }}>
                  <GroundRules details={details} />
                </View>
              </View>
              {e.hood !== 'Online' && (
                <NeighborhoodMap e={e} details={details} joined={join === 'joined'} height={360} />
              )}
              <Discussion details={details} />
            </View>
            <View style={styles.side}>
              <BookingCard
                e={e}
                details={details}
                join={join}
                onJoin={onJoin}
                onCancel={onCancel}
                saved={saved}
                onSave={toggleSaved}
                onShare={onShare}
                shareNote={shareNote}
              />
              <HostCard e={e} details={details} />
              <SafetyNote />
            </View>
          </View>
        </Container>
        <Footer />
      </ScrollView>
    );
  }

  // Mobile / tablet
  const taken = details.capacity - spots;
  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 + tabBarSpace }}>
        <View style={[styles.mHeader, { paddingHorizontal: gutter }]}>
          <Pressable onPress={goBack} style={styles.roundBtn} accessibilityLabel="Back">
            <Ionicons name="chevron-back" size={20} color={E.ink} />
          </Pressable>
          <Txt variant="md">Invite Detail</Txt>
          <Pressable onPress={onShare} style={styles.roundBtn} accessibilityLabel="Share">
            <Ionicons name={shareNote ? 'checkmark' : 'share-outline'} size={18} color={E.ink} />
          </Pressable>
        </View>

        <View style={{ paddingHorizontal: gutter, gap: 16 }}>
          {justCreated && <CreatedBanner e={e} onShare={onShare} shareNote={shareNote} />}
          <Hero e={e} height={260} />
          <TitleBlock e={e} details={details} compact />

          <Card style={styles.mCard}>
            <View style={styles.between}>
              <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }}>
                {taken} of {details.capacity} spots claimed
              </Txt>
              <Chip
                label={spots > 0 ? `${spots} left` : 'Full'}
                tone={spots <= 3 ? 'live' : 'soft'}
                icon={spots <= 3 ? 'flame' : undefined}
              />
            </View>
            <CapacityBar taken={taken} total={details.capacity} />
            <GoingStrip e={e} joined={join === 'joined'} />
            {join !== 'idle' && (
              <Pressable onPress={onCancel}>
                <Txt variant="caption" color={E.inkMuted} style={{ textDecorationLine: 'underline' }}>
                  {join === 'joined' ? 'Can’t make it? Leave this Davai' : 'Cancel your request'}
                </Txt>
              </Pressable>
            )}
          </Card>

          <HostCard e={e} details={details} compact />

          <View style={[styles.priceNote, e.free && { backgroundColor: E.limeSoft }]}>
            <Ionicons
              name={e.free ? 'gift-outline' : 'card-outline'}
              size={18}
              color={e.free ? E.limeInk : E.coralInk}
            />
            <View style={{ flex: 1 }}>
              <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }}>
                {e.free ? 'Free Davai' : `${priceLabel(e)} per person`}
              </Txt>
              <Txt variant="caption" color={E.inkMuted}>
                {e.free ? 'Community hosted, just show up on time.' : 'Pay at the door, card or cash.'}
              </Txt>
            </View>
          </View>

          <RunOfShow details={details} />
          <GroundRules details={details} />
          <About details={details} />
          {e.hood !== 'Online' && <NeighborhoodMap e={e} details={details} joined={join === 'joined'} height={280} />}
          <WhosInTheRoom e={e} details={details} joined={join === 'joined'} columns={2} />
          <Discussion details={details} />
          <SafetyNote />
        </View>
      </ScrollView>

      {/* In the app the bar floats just above the tab bar, matching its shape; on the web it is docked. */}
      <View style={[styles.bar, Platform.OS === 'web' ? { bottom: 0, paddingHorizontal: gutter } : [styles.barFloating, { bottom: tabBarSpace + 10 }]]}>
        <Pressable onPress={toggleSaved} style={styles.barIcon} accessibilityLabel={saved ? 'Unsave' : 'Save'}>
          <Ionicons name={saved ? 'heart' : 'heart-outline'} size={20} color={saved ? E.coralFill : E.ink} />
        </Pressable>
        <JoinButton e={e} join={join} spots={spots} onJoin={onJoin} onCancel={onCancel} compact />
        <View style={styles.barPrice}>
          <Txt variant="md" color={e.free ? E.limeInk : E.ink}>
            {priceLabel(e)}
          </Txt>
          <Txt variant="label" color={E.inkFaint}>
            {e.free ? 'Free' : 'per person'}
          </Txt>
        </View>
      </View>
    </View>
  );
}

function Breadcrumb({ e }: { e: FeedEvent }) {
  const crumbs: { label: string; onPress?: () => void }[] = [
    { label: 'Home', onPress: () => router.push('/') },
    { label: e.city, onPress: () => openCity(e) },
    { label: e.hood, onPress: () => openCity(e, e.hood) },
    { label: e.title },
  ];
  return (
    <View style={styles.crumbs}>
      <Pressable onPress={goBack} style={styles.crumbBack} accessibilityLabel="Back">
        <Ionicons name="arrow-back" size={14} color={E.ink} />
      </Pressable>
      {crumbs.map((c, i) => (
        <View key={c.label} style={styles.crumb}>
          {i > 0 && <Ionicons name="chevron-forward" size={12} color={E.inkFaint} />}
          {c.onPress ? (
            <Pressable onPress={c.onPress}>
              <Txt variant="caption" color={E.inkMuted} style={{ fontFamily: Font.bodySemi }}>
                {c.label}
              </Txt>
            </Pressable>
          ) : (
            <Txt variant="caption" style={{ fontFamily: Font.bodyBold }} numberOfLines={1}>
              {c.label}
            </Txt>
          )}
        </View>
      ))}
    </View>
  );
}

function Hero({ e, height }: { e: FeedEvent; height: number }) {
  const live = e.startsIn <= 0;
  const soon = !live && e.startsIn <= 60;
  return (
    <View style={[styles.hero, { height }]}>
      <Image
        source={e.image.replace('/900/600', '/1600/900')}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        transition={200}
      />
      <View style={styles.heroShade} />
      <View style={styles.heroTop}>
        {live ? (
          <Chip label="Live now" tone="live" dot />
        ) : (
          <Chip label={soon ? `Starts in ${e.startsIn} min` : e.time} tone={soon ? 'live' : 'ink'} icon="time" />
        )}
        <Chip label={vibeLabel(e.vibe)} tone="glass" />
      </View>
      <View style={styles.heroBottom}>
        <Txt variant="label" color={E.lime}>
          Meeting point
        </Txt>
        <Txt variant="md" color="#fff">
          {e.place}, {e.hood}
        </Txt>
      </View>
    </View>
  );
}

function TitleBlock({
  e,
  details,
  compact,
}: {
  e: FeedEvent;
  details: ReturnType<typeof getEventDetails>;
  compact?: boolean;
}) {
  return (
    <View style={{ gap: 12 }}>
      <View style={styles.tags}>
        <Chip label={details.tagline} tone="coral" />
        <Chip label={e.hood} tone="soft" icon="location" />
        {e.instant && <Chip label="Instant join" tone="vibe" icon="flash" />}
        {e.superhost && <Chip label="Superhost" tone="live" />}
      </View>
      <Txt variant={compact ? 'xl' : 'hero'}>{e.title}</Txt>
      {!compact && (
        <Txt variant="bodyXl" color={E.inkMuted}>
          {e.blurb}
        </Txt>
      )}
      <MetaRow e={e} details={details} />
    </View>
  );
}

function NotFound() {
  return (
    <View style={[styles.root, styles.notFound]}>
      <Ionicons name="moon-outline" size={40} color={E.inkFaint} />
      <Txt variant="xl" style={{ textAlign: 'center' }}>
        This Davai has wrapped up
      </Txt>
      <Txt variant="body" color={E.inkMuted} style={{ textAlign: 'center', maxWidth: 420 }}>
        It may have ended or been removed by the host. There’s always something else happening nearby.
      </Txt>
      <Button label="Browse Discover" icon="arrow-forward" onPress={() => router.replace('/discover')} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: E.canvas },
  created: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: Radius.lg,
    backgroundColor: 'rgba(210, 255, 58, 0.3)',
    borderWidth: 1,
    borderColor: 'rgba(81, 102, 0, 0.25)',
  },
  createdIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: E.lime,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: Glow.lime,
  },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: 28, paddingBottom: 40 },
  main: { flex: 1, minWidth: 0, gap: 20 },
  side: {
    width: 360,
    gap: 16,
    ...(Platform.OS === 'web' ? { position: 'sticky' as 'relative', top: 16 } : null),
  },
  pair: { flexDirection: 'row', gap: 20, alignItems: 'stretch' },

  crumbs: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  crumbBack: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 4,
  },
  crumb: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },

  hero: { borderRadius: Radius.card, overflow: 'hidden', backgroundColor: E.media },
  heroShade: {
    ...StyleSheet.absoluteFill,
    // Darken the bottom so the meeting-point text stays readable on any photo.
    [Platform.OS === 'web' ? 'backgroundImage' : 'experimental_backgroundImage']:
      'linear-gradient(180deg, rgba(13,14,21,0.15) 0%, rgba(13,14,21,0) 40%, rgba(13,14,21,0.7) 100%)',
  } as object,
  heroTop: {
    position: 'absolute',
    top: 16,
    left: 16,
    right: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  heroBottom: { position: 'absolute', left: 20, bottom: 18, right: 20, gap: 2 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },

  mHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12 },
  roundBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mCard: { padding: 16, gap: 12 },
  priceNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: Radius.lg,
    backgroundColor: E.coralSoft,
  },
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    backgroundColor: E.navBg,
    backdropFilter: 'saturate(180%) blur(16px)',
    borderTopWidth: 1,
    borderTopColor: E.line,
    boxShadow: '0 -8px 24px rgba(13, 14, 21, 0.06)',
  },
  barIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: E.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  barFloating: { left: 12, right: 12, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 26, borderWidth: 1, borderColor: E.line, backgroundColor: E.card, boxShadow: '0 8px 24px rgba(13, 14, 21, 0.12)' },
  barPrice: { alignItems: 'flex-end', paddingRight: 4 },
  notFound: { alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24 },
});

export default function EventScreen() {
  return (
    <>
      <PageTitle title="Davai details" />
      <EventScreenPage />
    </>
  );
}
