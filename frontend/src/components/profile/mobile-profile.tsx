import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { ChallengesCard } from '@/components/challenges/challenges-card';
import type { FeedEvent } from '@/components/discover/data';
import { AvatarStack, Button, type IconName, Txt } from '@/components/landing/ui';
import type { Kudo, PastDavai, Profile } from '@/components/profile/data';
import { EmptyState, formatCount } from '@/components/profile/parts';
import { LanguageToggle } from '@/components/language-toggle';
import { ThemeToggle } from '@/components/theme-toggle';
import { E, Font, Radius } from '@/constants/electric';
import { useTabBarSpace } from '@/hooks/use-tab-bar-space';
import type { JoinState } from '@/hooks/use-social';
import { Pressable, Text } from '@/i18n/ui';

export type ProfileTab = 'hosted' | 'joined' | 'saved' | 'past';

const LAVENDER = E.lavender;
const ONLINE = '#22C55E';
const openEvent = (id: string) => router.push({ pathname: '/event/[id]', params: { id } });

/** Icons for the kudo tags, so each tag pill reads at a glance. */
const TAG_ICON: Record<string, IconName> = {
  'Warmest Host': 'heart',
  'High Voltage': 'flash',
  Curator: 'sparkles',
  'Free Snacks': 'pizza',
  'Vibe Champion': 'trophy',
  Punctual: 'time',
  'Reliable Davaier': 'shield-checkmark',
  Welcoming: 'hand-left',
};

/** Phone layout of a profile: cover, identity, stats, Davai tabs and participant kudos. */
export function MobileProfile({
  p,
  following,
  onFollow,
  onEdit,
  onShare,
  shareNote,
  onToggleFree,
  followers,
  tabs,
  tab,
  onTab,
  joins,
  joinedEvents,
  savedEvents,
  gutter,
  modal,
  signedInEmail,
  onSignOut,
}: {
  p: Profile;
  following: boolean;
  onFollow: () => void;
  onEdit: () => void;
  onShare: () => void;
  shareNote: string | null;
  onToggleFree: () => void;
  followers: number;
  tabs: { key: ProfileTab; label: string; count?: number }[];
  tab: ProfileTab;
  onTab: (t: ProfileTab) => void;
  joins: Partial<Record<string, Exclude<JoinState, 'idle'>>>;
  joinedEvents: FeedEvent[];
  savedEvents: FeedEvent[];
  gutter: number;
  modal?: ReactNode;
  signedInEmail?: string | null;
  onSignOut?: () => void;
}) {
  const tabBarSpace = useTabBarSpace();
  const where = (p.hood ?? p.city).toUpperCase();

  const upcomingRows = (events: FeedEvent[]) => events.map((e) => <UpcomingCard key={e.id} e={e} join={joins[e.id]} />);
  const list = () => {
    if (tab === 'past') return p.past.map((d) => <PastCard key={d.id} d={d} />);
    if (tab === 'joined')
      return joinedEvents.length ? (
        upcomingRows(joinedEvents)
      ) : (
        <EmptyState
          icon="flash-outline"
          text="Davais you join or request show up here."
          action={<Button label="Find a drop-in" size="sm" icon="arrow-forward" onPress={() => router.push('/discover')} />}
        />
      );
    if (tab === 'saved')
      return savedEvents.length ? (
        upcomingRows(savedEvents)
      ) : (
        <EmptyState icon="heart-outline" text="Tap the heart on any Davai to keep it here for later." />
      );
    return p.upcoming.length ? (
      upcomingRows(p.upcoming)
    ) : (
      <EmptyState
        icon="sparkles-outline"
        text={p.isMe ? 'You haven’t hosted a Davai yet. It takes about two minutes.' : 'No upcoming Davais right now.'}
        action={p.isMe ? <Button label="Host a Davai" size="sm" icon="add" onPress={() => router.push('/host')} /> : undefined}
      />
    );
  };

  const stats: { value: string; label: string; color?: string }[] = [
    { value: String(p.stats.hosted), label: 'Hosted' },
    { value: String(p.stats.joined), label: 'Joined' },
    { value: formatCount(followers), label: 'Followers' },
    { value: `${p.stats.showUp}%`, label: 'Show-up', color: E.limeInk },
  ];

  // Own profile: the status pill doubles as the "free tonight" switch.
  const statusPill = (p.isMe || p.freeTonight) && (
    <Pressable
      onPress={p.isMe ? onToggleFree : undefined}
      disabled={!p.isMe}
      accessibilityRole={p.isMe ? 'switch' : undefined}
      accessibilityState={p.isMe ? { checked: p.freeTonight } : undefined}
      style={styles.statusPill}>
      <View style={[styles.statusDot, { backgroundColor: p.freeTonight ? ONLINE : E.inkFaint }]} />
      <Text style={styles.statusText}>{p.freeTonight ? `Active in ${where}` : 'Not active'}</Text>
    </Pressable>
  );

  const narrow = useWindowDimensions().width < 350;

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={{ paddingBottom: 32 + tabBarSpace }}
      showsVerticalScrollIndicator={false}>
      {/* App bar. The website already has its own navbar with the same controls. */}
      {Platform.OS !== 'web' && <View style={[styles.appBar, { paddingHorizontal: gutter }]}>
        <Text style={[styles.logoText, narrow && { fontSize: 19 }]} maxFontSizeMultiplier={1}>
          Davaiii
        </Text>
        <Ionicons name="sparkles" size={narrow ? 13 : 16} color={E.coralFill} />
        {p.isMe && (
          <View style={styles.appBarRight}>
            <LanguageToggle />
            <ThemeToggle />
          </View>
        )}
      </View>}

      {/* Cover */}
      <LinearGradient
        colors={['#FF6A3D', '#DB3417', '#8E2A6B', '#5B3FD9']}
        locations={[0, 0.4, 0.75, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.cover}>
        <View style={[styles.coverTop, { paddingHorizontal: gutter }]}>
          {!p.isMe ? (
            <Pressable
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/discover'))}
              style={styles.coverBtn}
              accessibilityLabel="Back">
              <Ionicons name="chevron-back" size={18} color={E.onLime} />
            </Pressable>
          ) : (
            <View />
          )}
          <View style={styles.inline}>
            {statusPill}
            <Pressable onPress={onShare} style={styles.coverBtn} accessibilityLabel="Share profile">
              <Ionicons name={shareNote ? 'checkmark' : 'share-social'} size={16} color={E.onLime} />
            </Pressable>
          </View>
        </View>
      </LinearGradient>

      <View style={{ paddingHorizontal: gutter, gap: 14 }}>
        {/* Avatar + actions */}
        <View style={styles.head}>
          <View style={styles.avatarWrap}>
            <SquareAvatar name={p.name} size={76} />
            {p.freeTonight && <View style={styles.onlineDot} />}
          </View>
          <View style={[styles.inline, { marginLeft: 'auto', paddingTop: 10 }]}>
            {p.isMe ? (
              <PillButton label="Edit Profile" icon="create-outline" kind="primary" onPress={onEdit} />
            ) : (
              <>
                <PillButton label="Ping" icon="chatbubble-outline" kind="ghost" onPress={() => router.push('/inbox')} />
                <PillButton
                  label={following ? 'Following' : 'Follow'}
                  icon={following ? 'checkmark' : 'add'}
                  kind={following ? 'ghost' : 'primary'}
                  onPress={onFollow}
                />
              </>
            )}
          </View>
        </View>

        {/* Name */}
        <View style={{ gap: 2 }}>
          <View style={styles.inline}>
            <Text style={styles.name} numberOfLines={2}>
              {p.name}
            </Text>
            {p.superhost && <Ionicons name="checkmark-circle" size={20} color={E.coralFill} />}
            {p.pronouns ? (
              <View style={styles.pronouns}>
                <Text style={styles.pronounsText}>{p.pronouns}</Text>
              </View>
            ) : null}
          </View>
          <Txt variant="bodySm" color={E.inkMuted}>
            @{p.handle}
          </Txt>
        </View>

        {p.isMe && !onSignOut && (
          <View style={styles.joinCard}>
            <View style={{ gap: 2 }}>
              <Txt variant="md">Create your account</Txt>
              <Txt variant="bodySm" color={E.inkMuted}>
                Find your people, make a plan, and see where the night takes you.
              </Txt>
            </View>
            <Pressable onPress={() => router.push('/sign-up')} accessibilityRole="button" style={styles.joinBtn}>
              <Text style={[styles.joinText, { color: '#fff' }]}>Create account</Text>
            </Pressable>
            <Pressable onPress={() => router.push('/sign-in')} accessibilityRole="button" style={styles.joinAlt}>
              <Text style={styles.joinText}>I already have an account</Text>
            </Pressable>
          </View>
        )}

        {/* Bio */}
        {p.bio ? (
          <View>
            <Txt raw={p.isMe} variant="bodySm" color={E.ink}>
              {p.bio}
            </Txt>
          </View>
        ) : (
          p.isMe && (
            <Pressable onPress={onEdit}>
              <Txt variant="bodySm" color={E.violetInk} style={{ fontFamily: Font.bodyBold }}>
                + Add a short bio so hosts know your vibe
              </Txt>
            </Pressable>
          )
        )}

        {/* Badges */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {p.superhost && (
            <Badge icon="trophy" label={`Top host (${p.stats.hosted}+)`} bg={E.lime} fg={E.onLime} caps />
          )}
          {p.stats.rating ? (
            <Badge icon="star" label={`${p.stats.rating.toFixed(1)} Trust Score`} bg={LAVENDER} fg={E.violetInk} />
          ) : null}
          {p.badges
            .filter((b) => b.label !== 'Top Host')
            .map((b) => (
              <Badge key={b.label} icon={b.icon} label={b.label} bg={E.limeSoft} fg={E.limeInk} border={E.line} />
            ))}
        </ScrollView>

        {/* Stats */}
        <View style={styles.stats}>
          {stats.map((s) => (
            <View key={s.label} style={styles.stat}>
              <Text style={[styles.statValue, narrow && { fontSize: 16 }, s.color ? { color: s.color } : null]} numberOfLines={1}>{s.value}</Text>
              <Txt variant="caption" color={E.inkMuted} numberOfLines={1} style={narrow && { fontSize: 10 }}>
                {s.label}
              </Txt>
            </View>
          ))}
        </View>

        {p.isMe && <ChallengesCard />}

        {/* Tabs */}
        <View style={styles.tabs}>
          {tabs.map((t) => {
            const on = t.key === tab;
            return (
              <Pressable
                key={t.key}
                onPress={() => onTab(t.key)}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                style={styles.tab}>
                <Text style={[styles.tabText, narrow && { fontSize: 12 }, on && { color: E.ink }]} numberOfLines={1}>
                  {t.label}
                  {t.count ? ` (${t.count})` : ''}
                </Text>
                <View style={[styles.tabLine, on && { backgroundColor: E.ink }]} />
              </Pressable>
            );
          })}
        </View>
        <View style={{ gap: 12 }}>{list()}</View>

        <Kudos p={p} />

        {p.isMe && onSignOut && (
          <View style={styles.authCard}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Txt variant="caption" color={E.inkMuted}>
                You’re signed in
              </Txt>
              {signedInEmail ? (
                <Txt raw variant="bodySm" style={{ fontFamily: Font.bodyBold }} numberOfLines={1}>
                  {signedInEmail}
                </Txt>
              ) : null}
            </View>
            <PillButton label="Sign out" icon="log-out-outline" kind="ghost" onPress={onSignOut} />
          </View>
        )}
      </View>
      {modal}
    </ScrollView>
  );
}

/* ---------- pieces ---------- */

function SquareAvatar({ name, size }: { name: string; size: number }) {
  const initials = name
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('');
  return (
    <View style={[styles.square, { width: size, height: size, borderRadius: size * 0.3 }]}>
      <Text raw style={{ fontFamily: Font.bodyHeavy, fontSize: size * 0.34, color: E.ink }}>{initials}</Text>
    </View>
  );
}

function PillButton({
  label,
  icon,
  kind,
  onPress,
}: {
  label: string;
  icon: IconName;
  kind: 'primary' | 'ghost';
  onPress: () => void;
}) {
  const primary = kind === 'primary';
  const narrow = useWindowDimensions().width < 360;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.pillBtn, narrow && { paddingHorizontal: 12 }, primary ? styles.pillBtnPrimary : styles.pillBtnGhost, pressed && { opacity: 0.85 }]}>
      {!narrow && <Ionicons name={icon} size={14} color={primary ? '#fff' : E.ink} />}
      <Text style={[styles.pillBtnText, { color: primary ? '#fff' : E.ink }]}>{label}</Text>
    </Pressable>
  );
}

function Badge({
  icon,
  label,
  bg,
  fg,
  border,
  caps,
}: {
  icon: IconName;
  label: string;
  bg: string;
  fg: string;
  border?: string;
  caps?: boolean;
}) {
  return (
    <View style={[styles.badge, { backgroundColor: bg }, border ? { borderWidth: 1, borderColor: border } : null]}>
      <Ionicons name={icon} size={12} color={fg} />
      <Text style={[styles.badgeText, { color: fg }, caps && styles.caps]}>{label}</Text>
    </View>
  );
}

function Pill({ label, bg, fg, dot, icon }: { label: string; bg: string; fg: string; dot?: boolean; icon?: IconName }) {
  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      {dot && <View style={[styles.pillDot, { backgroundColor: fg }]} />}
      {icon && <Ionicons name={icon} size={10} color={fg} />}
      <Text style={[styles.pillText, { color: fg }]}>{label}</Text>
    </View>
  );
}

function statusOf(e: FeedEvent, join?: JoinState) {
  if (join === 'requested') return { label: 'Requested', bg: LAVENDER, fg: E.violetInk };
  if (join === 'joined') return { label: 'You’re going', bg: E.lime, fg: E.onLime };
  if (e.startsIn <= 0) return { label: 'Live now', bg: E.lime, fg: E.onLime };
  return { label: 'Upcoming', bg: E.coralSoft, fg: E.coralFill };
}

function UpcomingCard({ e, join }: { e: FeedEvent; join?: JoinState }) {
  const status = statusOf(e, join);
  const total = e.goingCount + e.spotsLeft;
  return (
    <Pressable
      onPress={() => openEvent(e.id)}
      accessibilityRole="link"
      accessibilityLabel={e.title}
      style={styles.card}>
      <View style={styles.cardRow}>
        <View style={{ flex: 1, minWidth: 0, gap: 8 }}>
          <View style={styles.pills}>
            <Pill label={status.label} bg={status.bg} fg={status.fg} dot />
            {e.spotsLeft <= 3 && <Pill
              label={e.spotsLeft <= 0 ? `Full (${total}/${total} spots)` : `${e.spotsLeft} spots left`}
              bg={E.gold}
              fg={E.goldInk}
            />}
          </View>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {e.title}
          </Text>
        </View>
        <Image source={e.image} style={styles.thumb} contentFit="cover" />
      </View>
      <View style={styles.cardFoot}>
        <View style={[styles.inline, { gap: 4 }]}>
          <Ionicons name="time-outline" size={13} color={E.coralFill} />
          <Txt variant="caption" color={E.coralFill} style={{ fontFamily: Font.bodyBold }}>
            {e.time}
          </Txt>
        </View>
        <View style={[styles.inline, { gap: 4, flexShrink: 1 }]}>
          <Ionicons name="location-outline" size={13} color={E.inkMuted} />
          <Txt variant="caption" color={E.inkMuted} numberOfLines={1} style={{ flexShrink: 1 }}>
            {e.place}
          </Txt>
        </View>
      </View>
    </Pressable>
  );
}

function PastCard({ d }: { d: PastDavai }) {
  return (
    <View style={styles.card}>
      <View style={styles.cardRow}>
        <View style={{ flex: 1, minWidth: 0, gap: 8 }}>
          <View style={styles.pills}>
            <Pill label="Completed" bg={E.lavender} fg={E.inkMuted} />
            <Pill label={d.rating.toFixed(1)} bg={E.lime} fg={E.onLime} icon="star" />
          </View>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {d.title}
          </Text>
        </View>
        <Image source={d.image} style={styles.thumb} contentFit="cover" />
      </View>
      <View style={styles.cardFoot}>
        <View style={styles.inline}>
          <AvatarStack names={d.going} size={22} />
          <Txt variant="caption" color={E.inkMuted}>
            {d.joined} joined
          </Txt>
        </View>
        <View style={[styles.inline, { gap: 4 }]}>
          <Ionicons name="calendar-outline" size={13} color={E.inkMuted} />
          <Txt variant="caption" color={E.inkMuted}>
            {d.when}
          </Txt>
        </View>
      </View>
    </View>
  );
}

function Kudos({ p }: { p: Profile }) {
  const [all, setAll] = useState(false);
  const shown = all ? p.kudos : p.kudos.slice(0, 2);
  return (
    <View style={{ gap: 12, marginTop: 8 }}>
      <View style={styles.kudosHead}>
        <View style={styles.inline}>
          <Text style={styles.kudosTitle}>Participant Kudos</Text>
          {p.kudos.length > 0 && <Text style={styles.countText}>{p.kudos.length}</Text>}
        </View>
        {p.kudos.length > 2 && (
          <Pressable onPress={() => setAll((a) => !a)} hitSlop={8}>
            <Txt variant="caption" color={E.coralFill} style={{ fontFamily: Font.bodyBold }}>
              {all ? 'Show less' : 'View All'}
            </Txt>
          </Pressable>
        )}
      </View>
      {p.kudos.length === 0 ? (
        <EmptyState
          icon="chatbubbles-outline"
          text={
            p.isMe
              ? 'Kudos from guests show up here after your first hosted Davai.'
              : `${p.name.split(' ')[0]} hasn’t received kudos yet.`
          }
        />
      ) : (
        shown.map((k) => <KudoCard key={k.id} k={k} />)
      )}
    </View>
  );
}

function KudoCard({ k }: { k: Kudo }) {
  return (
    <View style={styles.kudo}>
      <View style={styles.kudoTop}>
        <SquareAvatar name={k.author} size={40} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }} numberOfLines={1}>
            {k.author}
          </Txt>
          <Txt variant="caption" color={E.coralFill} numberOfLines={1}>
            {k.role}
          </Txt>
        </View>
        <View style={[styles.inline, { gap: 1 }]}>
          {[0, 1, 2, 3, 4].map((i) => (
            <Ionicons key={i} name={i < Math.round(k.rating) ? 'star' : 'star-outline'} size={13} color={E.coralFill} />
          ))}
        </View>
      </View>
      <Txt variant="bodySm" color={E.inkMuted} style={styles.quote}>
        “{k.text}”
      </Txt>
      <View style={styles.pills}>
        {k.tags.map((t) => (
          <View key={t} style={styles.tag}>
            {TAG_ICON[t] && <Ionicons name={TAG_ICON[t]} size={12} color={E.violetInk} />}
            <Text style={styles.tagText}>{t}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: E.canvas },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 8 },

  appBar: { flexDirection: 'row', alignItems: 'flex-start', gap: 2, paddingVertical: 10 },
  appBarRight: { marginLeft: 'auto', alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoText: { fontFamily: Font.display, fontSize: 24, lineHeight: 30, color: E.ink, paddingRight: 2 },

  cover: { height: 104 },
  coverTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12 },
  coverBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { fontFamily: Font.bodyHeavy, fontSize: 10, letterSpacing: 0.8, textTransform: 'uppercase', color: E.onLime },

  head: { flexDirection: 'row', alignItems: 'flex-start' },
  avatarWrap: { marginTop: -40, padding: 3, borderRadius: 26, backgroundColor: E.lime },
  square: { backgroundColor: E.peach, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: E.card },
  onlineDot: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: ONLINE,
    borderWidth: 3,
    borderColor: E.card,
  },
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: Radius.full,
  },
  pillBtnPrimary: { backgroundColor: E.coralFill },
  pillBtnGhost: { backgroundColor: E.card, borderWidth: 1, borderColor: E.lineStrong },
  pillBtnText: { fontFamily: Font.bodyBold, fontSize: 13 },
  joinCard: { gap: 12, padding: 18, borderRadius: 24, backgroundColor: E.peach },
  joinBtn: { height: 50, borderRadius: Radius.full, backgroundColor: E.coralFill, alignItems: 'center', justifyContent: 'center' },
  joinAlt: { height: 40, alignItems: 'center', justifyContent: 'center' },
  joinText: { fontFamily: Font.bodyBold, fontSize: 15, color: E.ink },
  authCard: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    padding: 12,
    borderRadius: 18,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
  },

  name: { fontFamily: Font.display, fontSize: 26, lineHeight: 32, color: E.ink, flexShrink: 1 },
  pronouns: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: E.lineStrong,
  },
  pronounsText: { fontFamily: Font.bodySemi, fontSize: 11, color: E.inkMuted },

  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.full,
  },
  badgeText: { fontFamily: Font.bodyBold, fontSize: 12 },
  caps: { textTransform: 'uppercase', fontFamily: Font.bodyHeavy, fontSize: 11, letterSpacing: 0.5 },

  stats: { flexDirection: 'row', gap: 8, paddingVertical: 12, borderTopWidth: 1, borderBottomWidth: 1, borderColor: E.line },
  stat: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 'auto',
    alignItems: 'center',
    gap: 2,
  },
  statValue: { fontFamily: Font.display, fontSize: 20, lineHeight: 26, color: E.ink },

  tabs: { flexDirection: 'row', gap: 20, borderBottomWidth: 1, borderBottomColor: E.line },
  tab: { flexShrink: 1, gap: 8, paddingTop: 4 },
  tabLine: { height: 2, borderRadius: 1, marginBottom: -1, backgroundColor: 'transparent' },
  tabText: { fontFamily: Font.bodyBold, fontSize: 13, color: E.inkMuted },

  card: {
    gap: 12,
    padding: 14,
    borderRadius: 20,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
  },
  cardRow: { flexDirection: 'row', gap: 12 },
  cardTitle: { fontFamily: Font.displayBold, fontSize: 17, lineHeight: 22, color: E.ink },
  thumb: { width: 64, height: 64, borderRadius: 14, backgroundColor: E.inkTint },
  cardFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  pillDot: { width: 6, height: 6, borderRadius: 3 },
  pillText: { fontFamily: Font.bodyHeavy, fontSize: 10, letterSpacing: 0.6, textTransform: 'uppercase' },

  kudosHead: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between' },
  kudosTitle: { fontFamily: Font.displayBold, fontSize: 18, color: E.ink },
  countText: { fontFamily: Font.bodyBold, fontSize: 13, color: E.inkFaint },
  kudo: {
    gap: 12,
    padding: 16,
    borderRadius: 20,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
  },
  kudoTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  quote: { fontStyle: 'italic' },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: LAVENDER,
  },
  tagText: { fontFamily: Font.bodyBold, fontSize: 12, color: E.violetInk },
});
