import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';

import { type City, cityInfo, EVENTS, type FeedEvent, VIBES, type VibeKey } from '@/components/discover/data';
import { hoodCenter } from '@/components/discover/geo';
import { Dropdown } from '@/components/dropdown';
import { Avatar, AvatarStack, Button, Card, Chip, type IconName, Txt } from '@/components/landing/ui';
import type { Kudo, PastDavai, Profile } from '@/components/profile/data';
import { StreetMap } from '@/components/street-map';
import { E, Font, Glow, Radius } from '@/constants/electric';
import { type Me, updateMe } from '@/hooks/use-me';
import type { JoinState } from '@/hooks/use-social';
import { Pressable, TextInput } from '@/i18n/ui';

const first = (name: string) => name.split(' ')[0];
const openEvent = (id: string) => router.push({ pathname: '/event/[id]', params: { id } });

/* ---------- small pieces ---------- */

export function SectionHead({ title, accent, right }: { title: string; accent?: string; right?: ReactNode }) {
  return (
    <View style={styles.sectionHead}>
      <Txt variant="lg" style={{ flexShrink: 1 }}>
        {title}
        {accent ? <Txt variant="lg" color={E.coralFill}>{` ${accent}`}</Txt> : null}
      </Txt>
      {right}
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Txt variant="lg">{value}</Txt>
      <Txt variant="label" color={E.inkFaint}>
        {label}
      </Txt>
    </View>
  );
}

function Stars({ value }: { value: number }) {
  return (
    <View style={styles.inline}>
      {[0, 1, 2, 3, 4].map((i) => (
        <Ionicons key={i} name={i < Math.round(value) ? 'star' : 'star-outline'} size={12} color="#F5A524" />
      ))}
    </View>
  );
}

export function formatCount(n: number) {
  return n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);
}

/* ---------- live pulse banner ---------- */

export function PulseBanner({ p, onToggleFree }: { p: Profile; onToggleFree?: () => void }) {
  const where = p.hood ?? p.city;
  return (
    <View style={[styles.pulse, p.freeTonight && styles.pulseOn]}>
      <View style={{ flex: 1, minWidth: 220, gap: 4 }}>
        <View style={styles.inline}>
          <Chip
            label={p.freeTonight ? 'Live pulse' : 'Pulse off'}
            tone={p.freeTonight ? 'live' : 'soft'}
            dot={p.freeTonight}
          />
        </View>
        <Txt variant="md">
          {p.isMe
            ? p.freeTonight
              ? `You’re free tonight in ${where}. Hosts nearby can invite you.`
              : 'Free tonight? Let people nearby invite you.'
            : p.freeTonight
              ? `Free tonight for spontaneous drop-ins in ${where}`
              : `${first(p.name)} isn’t taking invites tonight`}
        </Txt>
      </View>
      {p.isMe ? (
        <Pressable
          onPress={onToggleFree}
          accessibilityRole="switch"
          accessibilityState={{ checked: p.freeTonight }}
          style={styles.inline}>
          <Txt variant="bodySm" style={{ fontFamily: Font.bodyBold }}>
            Free tonight
          </Txt>
          <View style={[styles.track, p.freeTonight && styles.trackOn]}>
            <View style={[styles.thumb, p.freeTonight && styles.thumbOn]} />
          </View>
        </Pressable>
      ) : (
        p.freeTonight && (
          <Button label={`Invite ${first(p.name)} to a Davai`} icon="add" onPress={() => router.push('/host')} />
        )
      )}
    </View>
  );
}

/* ---------- identity card ---------- */

export function IdentityCard({
  p,
  following,
  onFollow,
  onEdit,
  onShare,
  shareNote,
  signedInEmail,
  onSignOut,
}: {
  p: Profile;
  following: boolean;
  onFollow: () => void;
  onEdit: () => void;
  onShare: () => void;
  shareNote: string | null;
  signedInEmail?: string | null;
  onSignOut?: () => void;
}) {
  return (
    <Card style={styles.identity}>
      <View style={styles.identityTop}>
        <View>
          <Avatar name={p.name} size={88} ring={E.lime} />
          {p.freeTonight && <View style={styles.onlineDot} />}
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Txt variant="xl" numberOfLines={2}>
            {p.name}
          </Txt>
          <Txt variant="bodySm" color={E.inkMuted}>
            @{p.handle}
            {p.pronouns ? ` · ${p.pronouns}` : ''}
          </Txt>
          <View style={styles.inline}>
            <Ionicons name="location" size={13} color={E.coralFill} />
            <Txt variant="caption" color={E.inkMuted}>
              {p.hood ? `${p.hood}, ` : ''}
              {p.city} · Since {p.memberSince}
            </Txt>
          </View>
        </View>
      </View>

      <View style={styles.chips}>
        {p.superhost && <Chip label="Superhost" tone="live" icon="checkmark-circle" />}
        <Chip label={p.title} tone="vibe" />
      </View>

      {p.bio ? (
        <Txt raw={p.isMe} variant="bodySm" color={E.inkMuted}>
          {p.bio}
        </Txt>
      ) : (
        p.isMe && (
          <Pressable onPress={onEdit}>
            <Txt variant="bodySm" color={E.violetInk} style={{ fontFamily: Font.bodyBold }}>
              + Add a short bio so hosts know your vibe
            </Txt>
          </Pressable>
        )
      )}

      <View style={styles.stats}>
        <Stat value={String(p.stats.hosted)} label="Hosted" />
        <View style={styles.statDivider} />
        <Stat value={String(p.stats.joined)} label="Joined" />
        <View style={styles.statDivider} />
        <Stat value={p.stats.rating ? p.stats.rating.toFixed(2) : 'New'} label="Rating" />
      </View>

      {p.badges.length > 0 && (
        <View style={{ gap: 8 }}>
          <Txt variant="label" color={E.inkFaint}>
            Earned vibe badges
          </Txt>
          <View style={styles.chips}>
            {p.badges.map((b, i) => (
              <View key={b.label} style={[styles.badge, i % 3 === 1 && { backgroundColor: E.limeSoft }]}>
                <Ionicons name={b.icon} size={12} color={E.ink} />
                <Txt variant="caption" style={{ fontFamily: Font.bodyBold }}>
                  {b.label}
                </Txt>
              </View>
            ))}
          </View>
        </View>
      )}

      <View style={styles.actions}>
        {p.isMe ? (
          <Button label="Edit Profile" kind="ink" icon="create-outline" onPress={onEdit} style={{ flex: 1 }} />
        ) : (
          <>
            <Button
              label={following ? 'Following' : 'Follow'}
              kind={following ? 'ghost' : 'primary'}
              icon={following ? 'checkmark' : 'add'}
              onPress={onFollow}
              style={{ flex: 1 }}
            />
            <Button label="Ping" kind="ghost" icon="chatbubble-outline" onPress={() => router.push('/inbox')} />
          </>
        )}
        <Pressable onPress={onShare} style={styles.iconBtn} accessibilityLabel="Share profile">
          <Ionicons name={shareNote ? 'checkmark' : 'share-outline'} size={18} color={E.ink} />
        </Pressable>
      </View>

      {p.isMe && (
        onSignOut ? (
          <View style={{ gap: 8, paddingTop: 12, borderTopWidth: 1, borderTopColor: E.line }}>
            {signedInEmail ? (
              <Txt raw variant="caption" color={E.inkMuted} numberOfLines={1}>
                {signedInEmail}
              </Txt>
            ) : null}
            <Button label="Sign out" kind="ghost" size="sm" icon="log-out-outline" onPress={onSignOut} />
          </View>
        ) : (
          <View style={{ gap: 8, paddingTop: 12, borderTopWidth: 1, borderTopColor: E.line }}>
            <Txt variant="caption" color={E.inkMuted}>
              Sign in to sync your profile and plans.
            </Txt>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button label="Sign in" kind="ghost" size="sm" onPress={() => router.push('/sign-in')} style={{ flex: 1 }} />
              <Button label="Create account" kind="primary" size="sm" onPress={() => router.push('/sign-up')} style={{ flex: 1 }} />
            </View>
          </View>
        )
      )}
    </Card>
  );
}

/* ---------- trust ---------- */

export function TrustCard({ p }: { p: Profile }) {
  const rows: { icon: IconName; label: string; ok: boolean; value: string }[] = [
    { icon: 'id-card-outline', label: 'Government ID', ok: p.trust.id, value: p.trust.id ? 'Verified' : 'Not yet' },
    {
      icon: 'logo-instagram',
      label: 'Instagram',
      ok: p.trust.instagram,
      value: p.trust.instagram ? 'Linked' : 'Not linked',
    },
    {
      icon: 'calendar-outline',
      label: 'Attendance reliability',
      ok: p.trust.reliability >= 90,
      value: `${p.trust.reliability}% show-up`,
    },
  ];
  const verified = rows.filter((r) => r.ok).length;
  return (
    <Card style={styles.pad}>
      <SectionHead
        title="Vetting & Trust"
        right={
          <Chip
            label={`${Math.round((verified / rows.length) * 100)}% vetted`}
            tone={verified === rows.length ? 'live' : 'soft'}
          />
        }
      />
      <View style={{ gap: 10 }}>
        {rows.map((r) => (
          <View key={r.label} style={styles.trustRow}>
            <Ionicons name={r.icon} size={16} color={r.ok ? E.limeInk : E.inkFaint} />
            <Txt variant="bodySm" style={{ flex: 1, fontFamily: Font.bodySemi }}>
              {r.label}
            </Txt>
            <View style={styles.inline}>
              <Ionicons
                name={r.ok ? 'checkmark-circle' : 'ellipse-outline'}
                size={14}
                color={r.ok ? E.limeInk : E.inkFaint}
              />
              <Txt variant="label" color={r.ok ? E.limeInk : E.inkFaint}>
                {r.value}
              </Txt>
            </View>
          </View>
        ))}
      </View>
      <View style={{ gap: 6 }}>
        <View style={styles.between}>
          <Txt variant="label" color={E.inkFaint}>
            Community karma
          </Txt>
          <Txt variant="label" color={E.violetInk}>
            {p.trust.karma} / 1000 pts
          </Txt>
        </View>
        <View style={styles.meter}>
          <View style={[styles.meterFill, { width: `${Math.min(100, p.trust.karma / 10)}%` }]} />
        </View>
      </View>
      {p.isMe && verified < rows.length && (
        <Txt variant="caption" color={E.inkMuted}>
          Verifying your ID and socials unlocks host-vetted Davais. Coming soon.
        </Txt>
      )}
    </Card>
  );
}

/* ---------- local turf map ---------- */

export function TurfMap({ p, onEdit, height = 200 }: { p: Profile; onEdit: () => void; height?: number }) {
  const center = hoodCenter(p.city, p.hood, EVENTS);
  return (
    <Card style={styles.pad}>
      <SectionHead
        title={p.isMe ? 'Your local turf' : `${first(p.name)}’s local turf`}
        right={p.hood ? <Chip label={p.hood} tone="coral" icon="location" /> : undefined}
      />
      {p.hood ? (
        <StreetMap
          key={`${p.city}-${p.hood}`}
          center={center}
          initialZoom={13}
          height={height}
          markers={[{ kind: 'area', at: center, radiusMeters: 900 }]}
        />
      ) : (
        <Pressable onPress={onEdit} style={[styles.empty, { height: 120 }]}>
          <Ionicons name="map-outline" size={22} color={E.inkFaint} />
          <Txt variant="caption" color={E.inkMuted}>
            Set your neighborhood to see your turf
          </Txt>
        </Pressable>
      )}
    </Card>
  );
}

/* ---------- event rows ---------- */

type RowStatus = { label: string; tone: 'live' | 'coral' | 'ink' | 'soft' | 'vibe' };

function statusFor(e: FeedEvent, join?: JoinState): RowStatus {
  if (join === 'requested') return { label: 'Requested', tone: 'vibe' };
  if (join === 'joined') return { label: 'You’re going', tone: 'live' };
  if (e.startsIn <= 0) return { label: 'Live now', tone: 'live' };
  if (e.spotsLeft <= 3) return { label: `${e.spotsLeft} spots left`, tone: 'coral' };
  return { label: 'Upcoming', tone: 'ink' };
}

export function EventRow({ e, join, compact }: { e: FeedEvent; join?: JoinState; compact?: boolean }) {
  const status = statusFor(e, join);
  return (
    <Pressable
      onPress={() => openEvent(e.id)}
      accessibilityRole="link"
      accessibilityLabel={e.title}
      style={(state) => [
        styles.row,
        (state as { hovered?: boolean }).hovered && { borderColor: E.lineStrong, boxShadow: Glow.cardHover },
      ]}>
      <View style={[styles.rowImg, compact && { width: 84, height: 84 }]}>
        <Image source={e.image} style={StyleSheet.absoluteFill} contentFit="cover" />
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
        <View style={styles.inline}>
          <Chip label={status.label} tone={status.tone} dot={status.tone === 'live'} />
        </View>
        <Txt variant={compact ? 'bodySm' : 'md'} numberOfLines={2} style={compact && { fontFamily: Font.bodyBold }}>
          {e.title}
        </Txt>
        <View style={styles.inline}>
          <Ionicons name="time-outline" size={12} color={E.coralInk} />
          <Txt variant="caption" color={E.coralInk} style={{ fontFamily: Font.bodyBold }}>
            {e.time}
          </Txt>
          <Txt variant="caption" color={E.inkMuted} numberOfLines={1} style={{ flexShrink: 1 }}>
            · {e.hood}
          </Txt>
        </View>
        {!compact && (
          <View style={styles.between}>
            <View style={styles.inline}>
              {e.going.length > 0 && <AvatarStack names={e.going} size={22} />}
              <Txt variant="caption" color={E.inkMuted}>
                {e.goingCount}/{e.goingCount + e.spotsLeft} going
              </Txt>
            </View>
            <Txt variant="caption" color={E.coralInk} style={{ fontFamily: Font.bodyBold }}>
              View →
            </Txt>
          </View>
        )}
      </View>
    </Pressable>
  );
}

export function PastRow({ d, compact }: { d: PastDavai; compact?: boolean }) {
  return (
    <View style={[styles.row, { opacity: 0.92 }]}>
      <View style={[styles.rowImg, compact && { width: 84, height: 84 }]}>
        <Image source={d.image} style={StyleSheet.absoluteFill} contentFit="cover" />
        <View style={styles.pastShade} />
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
        <View style={styles.inline}>
          <Chip label="Completed" tone="soft" />
          <View style={styles.inline}>
            <Ionicons name="star" size={12} color="#F5A524" />
            <Txt variant="caption" style={{ fontFamily: Font.bodyBold }}>
              {d.rating.toFixed(1)}
            </Txt>
          </View>
        </View>
        <Txt variant={compact ? 'bodySm' : 'md'} numberOfLines={2} style={compact && { fontFamily: Font.bodyBold }}>
          {d.title}
        </Txt>
        <Txt variant="caption" color={E.inkMuted}>
          {d.joined} joined · {d.when}
        </Txt>
      </View>
    </View>
  );
}

export function EmptyState({ icon, text, action }: { icon: IconName; text: string; action?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <Ionicons name={icon} size={24} color={E.inkFaint} />
      <Txt variant="bodySm" color={E.inkMuted} style={{ textAlign: 'center', maxWidth: 320 }}>
        {text}
      </Txt>
      {action}
    </View>
  );
}

/* ---------- tabs ---------- */

export function Tabs<T extends string>({
  value,
  onChange,
  tabs,
}: {
  value: T;
  onChange: (t: T) => void;
  tabs: { key: T; label: string; count?: number }[];
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
      {tabs.map((t) => {
        const on = t.key === value;
        return (
          <Pressable
            key={t.key}
            onPress={() => onChange(t.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={[styles.tab, on && styles.tabOn]}>
            <Txt variant="caption" color={on ? E.coralInk : E.inkMuted} style={{ fontFamily: Font.bodyBold }}>
              {t.label}
              {t.count !== undefined ? ` (${t.count})` : ''}
            </Txt>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/* ---------- kudos ---------- */

function KudoCard({ k }: { k: Kudo }) {
  return (
    <View style={styles.kudo}>
      <View style={[styles.between, { flexWrap: 'wrap', gap: 6 }]}>
        <Chip label={k.tags[0]} tone="coral" />
        <Stars value={k.rating} />
      </View>
      <Txt variant="bodySm" color={E.ink} style={styles.quote}>
        “{k.text}”
      </Txt>
      <View style={styles.inline}>
        <Avatar name={k.author} size={30} />
        <View style={{ flex: 1 }}>
          <Txt variant="caption" style={{ fontFamily: Font.bodyBold }}>
            {k.author}
          </Txt>
          <Txt variant="caption" color={E.inkFaint}>
            {k.role}
          </Txt>
        </View>
        <Txt variant="caption" color={E.inkFaint}>
          {k.ago}
        </Txt>
      </View>
      <View style={styles.chips}>
        {k.tags.slice(1).map((t) => (
          <Chip key={t} label={t} tone="vibe" />
        ))}
      </View>
    </View>
  );
}

export function Kudos({ p, columns }: { p: Profile; columns: number }) {
  const [all, setAll] = useState(false);
  const shown = all ? p.kudos : p.kudos.slice(0, columns === 1 ? 2 : 4);
  return (
    <Card style={styles.pad}>
      <SectionHead title="Community" accent="Kudos" right={<Chip label={`${p.kudos.length} reviews`} tone="live" />} />
      {p.kudos.length === 0 ? (
        <EmptyState
          icon="chatbubbles-outline"
          text={
            p.isMe
              ? 'Kudos from guests show up here after your first hosted Davai.'
              : `${first(p.name)} hasn’t received kudos yet.`
          }
        />
      ) : (
        <>
          <View style={styles.kudoGrid}>
            {shown.map((k) => (
              <View key={k.id} style={{ flexBasis: columns === 1 ? '100%' : '48%', flexGrow: 1 }}>
                <KudoCard k={k} />
              </View>
            ))}
          </View>
          {p.kudos.length > shown.length && (
            <Button
              label={`Show all ${p.kudos.length} kudos`}
              kind="ghost"
              size="sm"
              icon="chevron-down"
              onPress={() => setAll(true)}
            />
          )}
        </>
      )}
    </Card>
  );
}

/* ---------- gear ---------- */

export function GearCard({ p }: { p: Profile }) {
  if (!p.gear) return null;
  return (
    <Card style={[styles.pad, { backgroundColor: E.night, borderColor: E.line }]}>
      <View style={{ gap: 4 }}>
        <Txt variant="label" color={E.lime}>
          Sound & setup spec
        </Txt>
        <Txt variant="lg" color="#fff">
          {p.gear.title}
        </Txt>
      </View>
      <View style={styles.gear}>
        {p.gear.items.map((g) => (
          <View key={g.label} style={styles.gearItem}>
            <Txt variant="label" color="rgba(255,255,255,0.55)">
              {g.label}
            </Txt>
            <Txt variant="bodySm" color="#fff" style={{ fontFamily: Font.bodyBold }}>
              {g.value}
            </Txt>
            <Txt variant="caption" color={E.lime}>
              {g.note}
            </Txt>
          </View>
        ))}
      </View>
    </Card>
  );
}

/* ---------- edit profile ---------- */

export function EditProfileModal({
  visible,
  me,
  city,
  onClose,
}: {
  visible: boolean;
  me: Me;
  city: City;
  onClose: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      {/* Mounted only while open so each open starts from the saved profile. */}
      {visible && <EditForm me={me} city={city} onClose={onClose} />}
    </Modal>
  );
}

function EditForm({ me, city, onClose }: { me: Me; city: City; onClose: () => void }) {
  const [form, setForm] = useState(me);
  const hoods = cityInfo(city).hoods;
  const set = (patch: Partial<Me>) => setForm((f) => ({ ...f, ...patch }));
  const toggleVibe = (v: VibeKey) =>
    set({ vibes: form.vibes.includes(v) ? form.vibes.filter((x) => x !== v) : [...form.vibes, v].slice(0, 3) });
  const nameOk = form.name.trim().length >= 2;
  const handleOk = /^[a-z0-9_.]{2,24}$/.test(form.handle);

  const save = () => {
    if (!nameOk || !handleOk) return;
    updateMe({ ...form, name: form.name.trim(), bio: form.bio.trim() });
    onClose();
  };

  return (
    <>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <View pointerEvents="box-none" style={styles.modalWrap}>
        <View style={styles.modal}>
          <View style={styles.between}>
            <Txt variant="lg">Edit profile</Txt>
            <Pressable onPress={onClose} accessibilityLabel="Close">
              <Ionicons name="close" size={22} color={E.ink} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ gap: 14 }} keyboardShouldPersistTaps="handled">
            <View style={styles.formRow}>
              <FormField label="Name" error={!nameOk ? 'At least 2 characters' : undefined}>
                <TextInput
                  value={form.name}
                  onChangeText={(name) => set({ name: name.slice(0, 40) })}
                  style={styles.input}
                />
              </FormField>
              <FormField label="Pronouns">
                <TextInput
                  value={form.pronouns}
                  onChangeText={(pronouns) => set({ pronouns: pronouns.slice(0, 16) })}
                  placeholder="she/her"
                  placeholderTextColor={E.inkFaint}
                  style={styles.input}
                />
              </FormField>
            </View>
            <FormField label="Handle" error={!handleOk ? 'Lowercase letters, numbers, _ or . (2–24)' : undefined}>
              <View style={[styles.input, styles.inline]}>
                <Txt variant="bodySm" color={E.inkFaint}>
                  @
                </Txt>
                <TextInput
                  value={form.handle}
                  onChangeText={(handle) => set({ handle: handle.toLowerCase().replace(/\s/g, '') })}
                  autoCapitalize="none"
                  style={[styles.inputBare, { flex: 1 }]}
                />
              </View>
            </FormField>
            <FormField label={`Bio (${form.bio.length}/200)`}>
              <TextInput
                value={form.bio}
                onChangeText={(bio) => set({ bio: bio.slice(0, 200) })}
                placeholder="What gets you out of the house on a Tuesday?"
                placeholderTextColor={E.inkFaint}
                multiline
                style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
              />
            </FormField>
            <FormField label={`Neighborhood in ${city}`}>
              <Dropdown
                title={`${city} neighborhoods`}
                options={[
                  { value: null as string | null, label: 'Not set' },
                  ...hoods.map((h) => ({ value: h as string | null, label: h })),
                ]}
                value={hoods.includes(form.hood ?? '') ? form.hood : null}
                onSelect={(hood) => set({ hood })}>
                {(open) => (
                  <View style={[styles.input, styles.between]}>
                    <Txt variant="bodySm" color={form.hood ? E.ink : E.inkFaint}>
                      {form.hood && hoods.includes(form.hood) ? form.hood : 'Choose a neighborhood'}
                    </Txt>
                    <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={14} color={E.inkMuted} />
                  </View>
                )}
              </Dropdown>
            </FormField>
            <FormField label="Favorite vibes (up to 3)">
              <View style={styles.chips}>
                {VIBES.map((v) => {
                  const on = form.vibes.includes(v.key);
                  return (
                    <Pressable key={v.key} onPress={() => toggleVibe(v.key)} style={[styles.vibe, on && styles.vibeOn]}>
                      <Ionicons name={v.icon} size={12} color={on ? '#fff' : E.inkMuted} />
                      <Txt variant="caption" color={on ? '#fff' : E.ink} style={{ fontFamily: Font.bodyBold }}>
                        {v.label}
                      </Txt>
                    </Pressable>
                  );
                })}
              </View>
            </FormField>
          </ScrollView>
          <View style={styles.actions}>
            <Button label="Cancel" kind="ghost" onPress={onClose} />
            <Button
              label="Save profile"
              kind="primary"
              icon="checkmark"
              onPress={save}
              disabled={!nameOk || !handleOk}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      </View>
    </>
  );
}

function FormField({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <View style={{ gap: 6, flex: 1, minWidth: 160 }}>
      <Txt variant="label" color={E.inkMuted}>
        {label}
      </Txt>
      {children}
      {error && (
        <Txt variant="caption" color={E.coralInk}>
          {error}
        </Txt>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 20, gap: 16 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },

  pulse: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 16,
    padding: 18,
    borderRadius: Radius.lg,
    backgroundColor: E.card,
    borderWidth: 1,
    borderColor: E.line,
    boxShadow: Glow.card,
  },
  pulseOn: { borderColor: 'rgba(81, 102, 0, 0.3)', backgroundColor: E.limeSoft },
  track: { width: 40, height: 22, borderRadius: 11, backgroundColor: E.lineStrong, padding: 2 },
  trackOn: { backgroundColor: E.limeInk },
  thumb: { width: 18, height: 18, borderRadius: 9, backgroundColor: '#fff' },
  thumbOn: { transform: [{ translateX: 18 }] },

  identity: { padding: 20, gap: 16 },
  identityTop: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  onlineDot: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: E.lime,
    borderWidth: 3,
    borderColor: E.card,
  },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: Radius.md,
    backgroundColor: E.inkTint,
  },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  statDivider: { width: 1, height: 28, backgroundColor: E.lineStrong },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: E.violetSoft,
  },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: E.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },

  trustRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  meter: { height: 6, borderRadius: 3, backgroundColor: E.inkTint, overflow: 'hidden' },
  meterFill: { height: '100%', borderRadius: 3, backgroundColor: E.violet },

  row: {
    flexDirection: 'row',
    gap: 14,
    padding: 10,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: E.line,
    backgroundColor: E.card,
  },
  rowImg: { width: 128, height: 112, borderRadius: Radius.md, overflow: 'hidden', backgroundColor: E.inkTint },
  pastShade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(255,255,255,0.25)' },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 24,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: E.lineStrong,
  },

  tabs: { gap: 6, padding: 4, borderRadius: Radius.full, backgroundColor: E.inkTint },
  tab: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: Radius.full },
  tabOn: { backgroundColor: E.card, boxShadow: '0 1px 4px rgba(0,0,0,0.1)' },

  kudoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  kudo: {
    gap: 12,
    padding: 16,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: E.line,
    backgroundColor: E.card,
    height: '100%',
  },
  quote: { fontStyle: 'italic', fontFamily: Font.bodySemi },

  gear: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  gearItem: {
    flexGrow: 1,
    flexBasis: 150,
    gap: 3,
    padding: 14,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(255,255,255,0.07)',
  },

  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(13, 14, 21, 0.45)' },
  modalWrap: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', padding: 16 },
  modal: {
    width: '100%',
    maxWidth: 560,
    maxHeight: '90%',
    gap: 16,
    padding: 22,
    borderRadius: Radius.xl,
    backgroundColor: E.canvas,
    boxShadow: Glow.cardHover,
  },
  formRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  input: {
    fontFamily: Font.bodySemi,
    fontSize: 15,
    color: E.ink,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: E.line,
    backgroundColor: E.field,
    outlineStyle: 'none',
  } as object,
  inputBare: { fontFamily: Font.bodySemi, fontSize: 15, color: E.ink, outlineStyle: 'none' } as object,
  vibe: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: E.inkTint,
  },
  vibeOn: { backgroundColor: E.coralFill },
});
