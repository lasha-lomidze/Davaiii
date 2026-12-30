import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';

import { cityEvents, cityInfo, type FeedEvent, vibeLabel } from '@/components/discover/data';
import { Footer } from '@/components/landing/footer';
import { ArrowLink, Avatar, AvatarStack, Button, Card, Chip, Container, Grid, type IconName, Txt, useBreakpoint } from '@/components/landing/ui';
import { E, Font, Glow, isWeb, Radius } from '@/constants/electric';
import { useTabBarSpace } from '@/hooks/use-tab-bar-space';
import { setNeighborhood, useLocation } from '@/hooks/use-neighborhood';
import { useJoin } from '@/hooks/use-social';
import { Pressable } from '@/i18n/ui';

const STEPS: { n: string; icon: IconName; title: string; body: string; link: string; to: '/host' | '/map' | '/inbox'; tint: string; ink: string }[] = [
  {
    n: '01',
    icon: 'add-circle',
    title: 'Drop an Invite',
    body: 'Pick a vibe — coffee, a gallery hop, ping-pong. Set a 2–8 person cap and a start time within the next few hours.',
    link: 'Start a Davai',
    to: '/host',
    tint: E.coralSoft,
    ink: E.coralInk,
  },
  {
    n: '02',
    icon: 'people',
    title: 'Nearby Davaiers Join',
    body: 'Verified people a short walk away get a ping. They tap “I’m in”, you see their vibe card and approve the ones who fit.',
    link: 'Find nearby Davais',
    to: '/map',
    tint: E.violetSoft,
    ink: E.violetInk,
  },
  {
    n: '03',
    icon: 'sparkles',
    title: 'Show Up & Connect',
    body: 'The exact spot unlocks in your group chat. Meet, hang out, then leave kudos — the chat archives itself after the night.',
    link: 'Open your inbox',
    to: '/inbox',
    tint: E.limeSoft,
    ink: E.limeInk,
  },
];

const SAFETY: { icon: IconName; title: string; body: string }[] = [
  { icon: 'shield-checkmark', title: 'Verified Hosts', body: 'Every host passes an ID check before their first Davai.' },
  { icon: 'people', title: '4–8 People', body: 'Small groups by default, so nobody gets lost in a crowd.' },
  { icon: 'ribbon', title: 'Kudos System', body: 'Good hangs earn kudos; repeat no-shows lose access.' },
];

const KUDOS_TAGS = ['Great Vibes', 'Always On Time', 'Welcoming Host'];

const FAQ: { q: string; a: string }[] = [
  {
    q: 'Is Davaiii free?',
    a: 'Joining and hosting are free. Some hosts ask for a small contribution to cover supplies — you always see it on the card before you tap “I’m in”.',
  },
  {
    q: 'How do you keep meetups safe?',
    a: 'Hosts are ID-verified, groups are small, and the exact address only unlocks once the host approves you. Anyone can be reported in two taps, and every Davai has a safety check-in.',
  },
  {
    q: 'What if I can’t make it any more?',
    a: 'Tap “Leave” in the chat so your spot goes to someone else. Leaving early is fine; repeated no-shows lower your kudos.',
  },
  {
    q: 'Do I need to know anyone?',
    a: 'Nope — that is the point. Most Davais are strangers who live a few streets apart and like the same thing.',
  },
];

/** Neighborhoods ranked by how many Davais they have right now. */
function topHubs(events: FeedEvent[], hoods: string[]) {
  return hoods
    .map((hood) => {
      const list = events.filter((e) => e.hood === hood);
      const vibes = [...new Set(list.map((e) => vibeLabel(e.vibe)))];
      const live = list.filter((e) => e.startsIn <= 60).length;
      return { hood, list, vibes, live };
    })
    .filter((h) => h.list.length > 0)
    .sort((a, b) => b.list.length - a.list.length)
    .slice(0, 3);
}

export function AboutPage() {
  const tabBarSpace = useTabBarSpace();
  const { isDesktop, isMobile, width } = useBreakpoint();
  // The copy column is about half the page on desktop; keep the longest word on one line.
  const heroSize = isMobile ? null : !isDesktop ? { fontSize: 60, lineHeight: 64 } : width < 1200 ? { fontSize: 42, lineHeight: 47 } : { fontSize: 52, lineHeight: 57 };
  const { city } = useLocation();
  const events = useMemo(() => cityEvents(city), [city]);
  const tonight = events.filter((e) => e.when === 'now' || e.when === 'tonight');
  const featured = [...events].sort((a, b) => a.startsIn - b.startsIn).find((e) => e.startsIn > -30) ?? events[0];
  const backdrop = events.find((e) => e.id !== featured?.id);
  const hubs = topHubs(events, cityInfo(city).hoods);
  const hosts = useMemo(() => {
    const seen = new Map<string, FeedEvent>();
    for (const e of [...events].sort((a, b) => b.rating - a.rating || b.reviews - a.reviews))
      if (e.host !== 'You' && !seen.has(e.host)) seen.set(e.host, e);
    return [...seen.values()].slice(0, 4);
  }, [events]);

  return (
    <ScrollView style={styles.root} contentContainerStyle={{ paddingBottom: tabBarSpace }}>
      {/* ---------- Hero ---------- */}
      <Container style={[styles.hero, !isDesktop && { flexDirection: 'column' }]}>
        <View style={[styles.heroCopy, isDesktop ? { flex: 1.1 } : { width: '100%' }]}>
          <Chip label={`Live across ${city}`} tone="live" dot style={{ alignSelf: 'flex-start' }} />
          <Txt variant="hero" style={heroSize}>
            Spontaneous moments,{' '}
            <Txt variant="hero" color={E.coralFill} style={heroSize}>
              real connections.
            </Txt>
          </Txt>
          <Txt variant="bodyXl" color={E.inkMuted} style={{ maxWidth: 540 }}>
            Davaiii turns <Txt variant="bodyXl" style={{ fontFamily: Font.bodyBold }}>“we should hang out sometime”</Txt> into{' '}
            <Txt variant="bodyXl" style={{ fontFamily: Font.bodyBold }}>“let’s meet in 20 minutes”</Txt> across {city}. Drop a pin, grab a few
            nearby Davaiers, and show up.
          </Txt>
          <View style={styles.heroActions}>
            <Button label="Explore Live Davais" icon="arrow-forward" size="lg" onPress={() => router.push('/discover')} />
            <Pressable onPress={() => router.push('/map')} style={styles.livePill} accessibilityRole="link">
              <View style={styles.liveDot} />
              <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }}>
                {tonight.length} Davais happening tonight
              </Txt>
              <Ionicons name="map-outline" size={14} color={E.inkMuted} />
            </Pressable>
          </View>
        </View>

        {featured && (
          <View style={[styles.heroArt, isDesktop ? { flex: 1 } : { width: '100%' }]}>
            {backdrop && (
              <View style={styles.backPhoto}>
                <Image source={backdrop.image} style={StyleSheet.absoluteFill} contentFit="cover" />
              </View>
            )}
            <View style={styles.frontPhoto}>
              <Image source={featured.image} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
              <View style={styles.photoTag}>
                <Ionicons name="location" size={11} color={E.coralFill} />
                <Txt variant="caption" style={{ fontFamily: Font.bodyBold, fontSize: 11 }}>
                  {featured.hood}
                </Txt>
              </View>
            </View>
            <HeroEventCard e={featured} />
          </View>
        )}
      </Container>

      {/* ---------- How it works ---------- */}
      <Container style={styles.section}>
        <View style={[styles.sectionHead, !isDesktop && { flexDirection: 'column', alignItems: 'flex-start' }]}>
          <View style={{ gap: 10 }}>
            <Chip label="The flow" tone="coral" style={{ alignSelf: 'flex-start' }} />
            <Txt variant="xl">How a Davai Works</Txt>
          </View>
          <Txt variant="bodySm" color={E.inkMuted} style={{ maxWidth: 360 }}>
            Zero endless group chats. A simple, time-boxed rhythm designed to get you out the door in minutes.
          </Txt>
        </View>
        <Grid columns={isDesktop ? 3 : 1} gap={20}>
          {STEPS.map((s, i) => (
            <Card key={s.n} style={styles.stepCard}>
              <View style={styles.stepTop}>
                <View style={[styles.stepNum, { backgroundColor: s.tint }]}>
                  <Txt variant="caption" color={s.ink} style={{ fontFamily: Font.bodyHeavy }}>
                    {s.n}
                  </Txt>
                </View>
                {i < STEPS.length - 1 && isDesktop && <View style={styles.stepLine} />}
                <View style={[styles.stepIcon, { backgroundColor: s.tint }]}>
                  <Ionicons name={s.icon} size={18} color={s.ink} />
                </View>
              </View>
              <Txt variant="lg" style={{ fontSize: 20, lineHeight: 26 }}>
                {s.title}
              </Txt>
              <Txt variant="bodySm" color={E.inkMuted}>
                {s.body}
              </Txt>
              <View style={{ marginTop: 'auto' }}>
                <ArrowLink label={s.link} color={s.ink} onPress={() => router.push(s.to)} />
              </View>
            </Card>
          ))}
        </Grid>
      </Container>

      {/* ---------- Safety & kudos ---------- */}
      <Container style={[styles.section, styles.trustRow, !isDesktop && { flexDirection: 'column' }]}>
        <Card style={[styles.trustCard, isDesktop && { flex: 1.4 }]}>
          <Chip label="Trust & vibe check" tone="vibe" style={{ alignSelf: 'flex-start' }} />
          <Txt variant="xl" style={{ fontSize: 30, lineHeight: 36 }}>
            Safety & Community Kudos
          </Txt>
          <Txt variant="bodySm" color={E.inkMuted} style={{ maxWidth: 520 }}>
            Spontaneous only works when everyone feels comfortable showing up. We keep Davais small, public-first, and powered by
            peer-earned kudos.
          </Txt>
          <View style={styles.safetyGrid}>
            {SAFETY.map((s) => (
              <View key={s.title} style={styles.safetyTile}>
                <View style={styles.safetyIcon}>
                  <Ionicons name={s.icon} size={16} color={E.violetInk} />
                </View>
                <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }}>
                  {s.title}
                </Txt>
                <Txt variant="caption" color={E.inkMuted}>
                  {s.body}
                </Txt>
              </View>
            ))}
          </View>
        </Card>
        <KudosSpotlight hosts={hosts} style={isDesktop ? { flex: 1 } : undefined} />
      </Container>

      {/* ---------- Hubs ---------- */}
      {hubs.length > 0 && (
        <Container style={styles.section}>
          <View style={[styles.sectionHead, !isDesktop && { flexDirection: 'column', alignItems: 'flex-start' }]}>
            <View style={{ gap: 10 }}>
              <Chip label="Neighborhoods" tone="live" style={{ alignSelf: 'flex-start' }} />
              <Txt variant="xl">Active {city} Hubs</Txt>
            </View>
            <Txt variant="bodySm" color={E.inkMuted} style={{ maxWidth: 360 }}>
              Where Davaiers are meeting right now — from canal-side sessions to late-night studio jams. Tap a hub to see it live.
            </Txt>
          </View>
          <Grid columns={isDesktop ? 3 : 1} gap={20}>
            {hubs.map((h) => (
              <Pressable
                key={h.hood}
                onPress={() => {
                  setNeighborhood(h.hood);
                  router.push('/map');
                }}
                // Web: entrance, hover lift and photo zoom live in global.css ([data-fx]).
                {...({ dataSet: { fx: 'card' } } as object)}
                style={styles.hubCard}
                accessibilityRole="link"
                accessibilityLabel={`See ${h.hood} on the live map`}>
                <View style={styles.hubMedia}>
                  <View style={StyleSheet.absoluteFill} {...({ dataSet: { fx: 'photo' } } as object)}>
                    <Image source={h.list[0].image} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} />
                  </View>
                  <View style={[styles.hubBadge, h.live > 0 && { backgroundColor: E.lime }]}>
                    {h.live > 0 && <View style={[styles.liveDot, { backgroundColor: E.onLime }]} />}
                    <Txt variant="caption" color={h.live > 0 ? E.onLime : E.ink} style={{ fontFamily: Font.bodyHeavy, fontSize: 10 }}>
                      {h.live > 0 ? `${h.live} LIVE NOW` : 'UPCOMING'}
                    </Txt>
                  </View>
                </View>
                <View style={styles.hubBody}>
                  <View style={styles.inline}>
                    <Txt variant="lg" style={{ fontSize: 20, lineHeight: 26, flex: 1 }}>
                      {h.hood}
                    </Txt>
                    <Txt variant="caption" color={E.coralInk} style={{ fontFamily: Font.bodyBold }}>
                      {h.list.length} Davai{h.list.length === 1 ? '' : 's'}
                    </Txt>
                  </View>
                  <Txt variant="caption" color={E.inkMuted} numberOfLines={2}>
                    {h.vibes.slice(0, 2).join(' & ')}. Next up: {h.list[0].title}.
                  </Txt>
                  <View style={[styles.inline, { marginTop: 4 }]}>
                    <AvatarStack names={h.list.flatMap((e) => e.going).slice(0, 3)} size={22} />
                    <Txt variant="caption" color={E.inkFaint} style={{ flex: 1, fontSize: 11 }}>
                      {h.list.reduce((s, e) => s + e.goingCount, 0)} going
                    </Txt>
                    <View {...({ dataSet: { fx: 'go' } } as object)}>
                      <Ionicons name="arrow-forward" size={14} color={E.ink} />
                    </View>
                  </View>
                </View>
              </Pressable>
            ))}
          </Grid>
        </Container>
      )}

      {/* ---------- FAQ ---------- */}
      <Container style={[styles.section, styles.faqRow, !isDesktop && { flexDirection: 'column' }]}>
        <View style={[{ gap: 10 }, isDesktop && { width: 320 }]}>
          <Chip label="Good to know" tone="coral" style={{ alignSelf: 'flex-start' }} />
          <Txt variant="xl">Questions, answered</Txt>
          <Txt variant="bodySm" color={E.inkMuted}>
            The short version of how Davaiii works. Still curious? Ask any host in their group chat.
          </Txt>
        </View>
        <View style={{ flex: 1, gap: 10, width: '100%' }}>
          {FAQ.map((f, i) => (
            <FaqItem key={f.q} q={f.q} a={f.a} defaultOpen={i === 0} />
          ))}
        </View>
      </Container>

      {/* ---------- Host CTA ---------- */}
      <Container style={{ paddingTop: 24, paddingBottom: 64 }}>
        <View style={[styles.cta, { padding: isMobile ? 28 : 44 }, !isDesktop && { flexDirection: 'column', alignItems: 'flex-start' }]}>
          {isWeb && (
            <>
              <View pointerEvents="none" style={[styles.glow, { top: -200, right: -60, backgroundColor: 'rgba(255, 77, 46, 0.45)' }]} />
              <View pointerEvents="none" style={[styles.glow, { bottom: -240, left: -40, backgroundColor: 'rgba(123, 77, 255, 0.4)' }]} />
            </>
          )}
          <View style={{ flex: isDesktop ? 1 : undefined, gap: 12 }}>
            <Chip label={`Your move, ${city}`} tone="live" style={{ alignSelf: 'flex-start' }} />
            <Txt variant="xl" color="#fff">
              Ready to host your{' '}
              <Txt variant="xl" color={E.lime}>
                first Davai?
              </Txt>
            </Txt>
            <Txt variant="body" color="rgba(255,255,255,0.7)">
              Pick a spot, set the vibe, and meet 4–8 Davaiers in under 20 minutes.
            </Txt>
          </View>
          <View style={{ gap: 10, minWidth: 220 }}>
            <Button label="Host a Davai" icon="add" size="lg" onPress={() => router.push('/host')} />
            <Button label="Browse first" kind="glassDark" icon="compass-outline" size="lg" onPress={() => router.push('/discover')} />
          </View>
        </View>
      </Container>

      {Platform.OS === 'web' && <Footer />}
    </ScrollView>
  );
}

/** Floating "join now" card over the hero photo, wired to the real join state. */
function HeroEventCard({ e }: { e: FeedEvent }) {
  const [join, setJoin] = useJoin(e.id);
  const live = e.startsIn <= 0;
  return (
    <Pressable onPress={() => router.push({ pathname: '/event/[id]', params: { id: e.id } })} style={styles.heroCard} accessibilityRole="link">
      <View style={[styles.inline, { gap: 6 }]}>
        <View style={[styles.miniTag, { backgroundColor: live ? E.lime : E.coralSoft }]}>
          <Txt variant="caption" color={live ? E.onLime : E.coralInk} style={{ fontFamily: Font.bodyHeavy, fontSize: 9 }}>
            {live ? 'LIVE NOW' : e.startsIn < 60 ? `IN ${e.startsIn} MIN` : e.time.toUpperCase()}
          </Txt>
        </View>
        <Txt variant="caption" color={E.inkFaint} style={{ fontSize: 11 }}>
          {e.spotsLeft} spots left
        </Txt>
      </View>
      <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }} numberOfLines={1}>
        {e.title}
      </Txt>
      <View style={styles.inline}>
        <AvatarStack names={e.going.slice(0, 3)} size={22} />
        <Txt variant="caption" color={E.inkMuted} style={{ flex: 1, fontSize: 11 }}>
          +{e.goingCount} going
        </Txt>
        <Pressable
          onPress={(ev) => {
            ev.stopPropagation();
            setJoin(join === 'idle' ? (e.instant ? 'joined' : 'requested') : 'idle');
          }}
          style={[styles.miniJoin, join !== 'idle' && { backgroundColor: E.lime }]}>
          <Txt variant="caption" color={join === 'idle' ? '#fff' : E.onLime} style={{ fontFamily: Font.bodyBold, fontSize: 11 }}>
            {join === 'joined' ? 'You’re in' : join === 'requested' ? 'Requested' : 'I’m in'}
          </Txt>
        </Pressable>
      </View>
    </Pressable>
  );
}

const KUDOS_ICONS: Record<string, IconName> = {
  'Great Vibes': 'sparkles',
  'Always On Time': 'time',
  'Welcoming Host': 'happy',
};
const ROTATE_MS = 6000;

/** RN Web passes `dataSet` through as data-* attributes; the card's motion lives in global.css. */
const kd = (part: string, extra?: Record<string, string>) => ({ dataSet: { kudos: part, ...extra } }) as object;

/** How a host's kudos split across the three tags (stable per host, so it doesn't flicker). */
function tagCounts(host: FeedEvent) {
  const total = host.reviews * 3;
  const seed = [...host.host].reduce((s, ch) => s + ch.charCodeAt(0), 0);
  const shares = [0.42 + (seed % 7) / 100, 0.31 + (seed % 5) / 100];
  const a = Math.round(total * shares[0]);
  const b = Math.round(total * shares[1]);
  return [a, b, total - a - b];
}

/**
 * Dark card that rotates through top-rated hosts (pauses while hovered).
 * Tap a kudos tag to send it: the count bumps and a "+1" floats away.
 */
function KudosSpotlight({ hosts, style }: { hosts: FeedEvent[]; style?: object }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  /** host name → the tag you sent them */
  const [given, setGiven] = useState<Record<string, string>>({});
  const n = hosts.length;

  useEffect(() => {
    if (paused || n < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), ROTATE_MS);
    return () => clearInterval(t);
  }, [paused, n, i]);

  const host = hosts[i % Math.max(1, n)];
  if (!host) return null;
  const sent = given[host.host];
  const counts = tagCounts(host).map((c, k) => c + (sent === KUDOS_TAGS[k] ? 1 : 0));
  const total = counts.reduce((s, c) => s + c, 0);
  const first = host.host.split(' ')[0];
  const go = (k: number) => setI(((k % n) + n) % n);

  return (
    <View
      style={[styles.kudos, style]}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      {...kd('card', { paused: String(paused) })}>
      <View pointerEvents="none" style={styles.kudosGlow} {...kd('glow')} />
      <View pointerEvents="none" style={styles.kudosGlow2} {...kd('glow2')} />

      <View style={styles.kudosTop}>
        <Chip label="Kudos spotlight" tone="live" dot />
        <View style={styles.inline}>
          <Ionicons name="heart" size={12} color={E.lime} />
          <Txt variant="caption" color="rgba(255,255,255,0.6)">
            Top hosts this week
          </Txt>
        </View>
      </View>

      <View style={{ gap: 8 }}>
        <Txt variant="xl" color="#fff" style={{ fontSize: 30, lineHeight: 36 }}>
          Good energy{'\n'}compounds.
        </Txt>
        <Txt variant="bodySm" color="rgba(255,255,255,0.65)">
          After every Davai, guests leave the host a quick kudos. Try it: tap one below.
        </Txt>
      </View>

      {/* Re-keyed per host, so each one fades in fresh. */}
      <View key={host.host} style={styles.kudosHost} {...kd('host')}>
        <View style={styles.kudosHostTop}>
          <View style={styles.kudosAvatar}>
            <Avatar name={host.host} size={48} ring={E.lime} />
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <View style={styles.inline}>
              <Txt variant="bodySm" color="#fff" style={{ fontFamily: Font.bodyBold, fontSize: 16 }} numberOfLines={1}>
                {host.host}
              </Txt>
              {host.superhost && <Ionicons name="checkmark-circle" size={14} color={E.lime} />}
            </View>
            <Txt variant="caption" color="rgba(255,255,255,0.55)" numberOfLines={1}>
              ★ {host.rating.toFixed(1)} · {host.hood}
              {host.superhost ? ' · Superhost' : ''}
            </Txt>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Txt key={total} variant="md" color={E.lime} style={{ fontSize: 22, lineHeight: 26 }} {...kd('bump')}>
              {total}
            </Txt>
            <Txt variant="label" color="rgba(255,255,255,0.5)">
              kudos
            </Txt>
          </View>
        </View>

        <View style={styles.kudosTags}>
          {KUDOS_TAGS.map((tag, k) => {
            const on = sent === tag;
            return (
              <Pressable
                key={tag}
                onPress={() =>
                  setGiven((g) => {
                    const next = { ...g };
                    if (on) delete next[host.host];
                    else next[host.host] = tag;
                    return next;
                  })
                }
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={on ? `Take back “${tag}”` : `Send ${first} “${tag}”`}
                {...kd('tag', { on: String(on) })}
                style={[styles.kudosTag, on && styles.kudosTagOn]}>
                <Ionicons name={KUDOS_ICONS[tag]} size={13} color={on ? E.onLime : E.lime} />
                <Txt variant="caption" color={on ? E.onLime : '#fff'} style={{ fontFamily: Font.bodyBold }}>
                  {tag}
                </Txt>
                <Txt variant="caption" color={on ? E.onLime : 'rgba(255,255,255,0.5)'} style={{ fontFamily: Font.bodyBold }}>
                  {counts[k]}
                </Txt>
                {on && (
                  <View pointerEvents="none" style={styles.plusOne} {...kd('plus')}>
                    <Txt variant="caption" color={E.lime} style={{ fontFamily: Font.bodyHeavy }}>
                      +1
                    </Txt>
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>

        <View key={sent ?? 'none'} style={styles.inline} {...kd('note')}>
          <Ionicons
            name={sent ? 'checkmark-circle' : 'hand-left-outline'}
            size={13}
            color={sent ? E.lime : 'rgba(255,255,255,0.45)'}
          />
          <Txt variant="caption" color={sent ? E.lime : 'rgba(255,255,255,0.45)'}>
            {sent ? `You sent ${first} “${sent}”` : `Tap a kudos to send it to ${first}`}
          </Txt>
        </View>
      </View>

      {n > 1 && (
        <View style={styles.kudosFoot}>
          <View style={[styles.inline, { gap: 6, flex: 1 }]}>
            {hosts.map((h, k) => {
              const on = k === i % n;
              return (
                <Pressable key={h.host} onPress={() => go(k)} hitSlop={8} accessibilityLabel={`Show ${h.host}`}>
                  <View style={[styles.dot, on && styles.dotOn]} {...kd('dot')}>
                    {/* The active dot fills up like a timer until the next host. */}
                    {on && <View key={i} style={styles.dotFill} {...kd('fill')} />}
                  </View>
                </Pressable>
              );
            })}
          </View>
          <Pressable onPress={() => go(i - 1)} style={styles.nextBtn} accessibilityLabel="Previous host" {...kd('nav')}>
            <Ionicons name="arrow-back" size={14} color="#fff" />
          </Pressable>
          <Pressable onPress={() => go(i + 1)} style={styles.nextBtn} accessibilityLabel="Next host" {...kd('nav')}>
            <Ionicons name="arrow-forward" size={14} color="#fff" />
          </Pressable>
        </View>
      )}
    </View>
  );
}

function FaqItem({ q, a, defaultOpen }: { q: string; a: string; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(!!defaultOpen);
  return (
    <Pressable onPress={() => setOpen((o) => !o)} style={[styles.faq, open && styles.faqOpen]} accessibilityRole="button" accessibilityState={{ expanded: open }}>
      <View style={styles.inline}>
        <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold, flex: 1 }}>
          {q}
        </Txt>
        <View style={[styles.faqIcon, open && { backgroundColor: E.coralFill }]}>
          <Ionicons name={open ? 'remove' : 'add'} size={14} color={open ? '#fff' : E.ink} />
        </View>
      </View>
      {open && (
        <Txt variant="bodySm" color={E.inkMuted} style={{ marginTop: 8 }}>
          {a}
        </Txt>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: E.canvas },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: E.limeInk },

  hero: { flexDirection: 'row', alignItems: 'center', gap: 48, paddingTop: 56, paddingBottom: 48 },
  heroCopy: { gap: 22 },
  heroActions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 14 },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: Radius.full,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.lineStrong,
  },
  heroArt: { height: 420, justifyContent: 'center' },
  backPhoto: {
    position: 'absolute',
    top: 10,
    right: 0,
    width: '62%',
    height: 300,
    borderRadius: 28,
    overflow: 'hidden',
    transform: [{ rotate: '5deg' }],
    opacity: 0.85,
    backgroundColor: E.media,
  },
  frontPhoto: {
    width: '82%',
    height: 340,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: E.media,
    boxShadow: '0px 24px 48px rgba(13, 14, 21, 0.2)',
    transform: [{ rotate: '-2deg' }],
  },
  photoTag: {
    position: 'absolute',
    top: 14,
    left: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    backgroundColor: E.glass,
  },
  heroCard: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    width: 300,
    maxWidth: '90%',
    gap: 8,
    padding: 14,
    borderRadius: 22,
    backgroundColor: E.card,
    boxShadow: '0px 18px 40px rgba(13, 14, 21, 0.22)',
  },
  miniTag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.full },
  miniJoin: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: Radius.full, backgroundColor: E.coralFill },

  section: { paddingVertical: 40 },
  sectionHead: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 20, marginBottom: 28 },
  stepCard: { padding: 24, gap: 12, height: '100%', minHeight: 250 },
  stepTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  stepNum: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.full },
  stepLine: { flex: 1, height: 1, marginHorizontal: 12, borderTopWidth: 1, borderStyle: 'dashed', borderColor: E.lineStrong },
  stepIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },

  trustRow: { flexDirection: 'row', gap: 20, alignItems: 'stretch' },
  trustCard: { padding: 28, gap: 14 },
  safetyGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 6 },
  safetyTile: { flexGrow: 1, flexShrink: 1, flexBasis: 170, gap: 6, padding: 14, borderRadius: 18, backgroundColor: E.lavenderBg, borderWidth: 1, borderColor: E.line },
  safetyIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: E.violetSoft, alignItems: 'center', justifyContent: 'center' },
  kudos: { padding: 28, gap: 16, borderRadius: Radius.card, backgroundColor: E.night, borderWidth: 1, borderColor: E.line, overflow: 'hidden' },
  kudosGlow: {
    position: 'absolute',
    top: -140,
    right: -120,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(210, 255, 58, 0.18)',
    filter: 'blur(60px)',
  } as object,
  kudosGlow2: {
    position: 'absolute',
    bottom: -160,
    left: -120,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(139, 99, 255, 0.16)',
    filter: 'blur(70px)',
  } as object,
  kudosTop: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  kudosHost: {
    gap: 14,
    padding: 16,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  kudosHostTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  kudosAvatar: { borderRadius: 999, boxShadow: '0 0 0 4px rgba(210, 255, 58, 0.12), 0 0 22px rgba(210, 255, 58, 0.25)' },
  kudosTags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  kudosTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(210, 255, 58, 0.35)',
  },
  kudosTagOn: { backgroundColor: E.lime, borderColor: E.lime, boxShadow: '0 6px 18px -6px rgba(210, 255, 58, 0.7)' },
  plusOne: { position: 'absolute', top: -4, right: 6 },
  kudosFoot: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.22)', overflow: 'hidden' },
  dotOn: { width: 32, backgroundColor: 'rgba(255,255,255,0.18)' },
  dotFill: { height: '100%', width: '100%', borderRadius: 4, backgroundColor: E.lime },
  nextBtn: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },

  hubCard: { borderRadius: Radius.card, overflow: 'hidden', backgroundColor: E.card, borderWidth: 1, borderColor: E.line, boxShadow: Glow.card, height: '100%' },
  hubMedia: { height: 180, backgroundColor: E.media, overflow: 'hidden' },
  hubBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.full,
    backgroundColor: E.glass,
  },
  hubBody: { padding: 18, gap: 6 },

  faqRow: { flexDirection: 'row', gap: 40, alignItems: 'flex-start' },
  faq: { padding: 18, borderRadius: 20, backgroundColor: E.card, borderWidth: 1, borderColor: E.line },
  faqOpen: { borderColor: 'rgba(255, 77, 46, 0.3)', boxShadow: Glow.card },
  faqIcon: { width: 26, height: 26, borderRadius: 13, backgroundColor: E.lavender, alignItems: 'center', justifyContent: 'center' },

  cta: { flexDirection: 'row', alignItems: 'center', gap: 32, borderRadius: Radius.xl, backgroundColor: E.night, borderWidth: 1, borderColor: E.line, overflow: 'hidden' },
  glow: { position: 'absolute', width: 420, height: 420, borderRadius: 420, filter: 'blur(90px)' } as object,
});
