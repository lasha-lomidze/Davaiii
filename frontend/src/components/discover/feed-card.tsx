import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { type GestureResponderEvent, StyleSheet, View } from 'react-native';

import { type FeedEvent, vibeLabel } from '@/components/discover/data';
import { Avatar, AvatarStack, Button, Chip, Txt } from '@/components/landing/ui';
import { E, Font, Glow, Radius } from '@/constants/electric';
import { useSaved } from '@/hooks/use-saved';
import { Pressable } from '@/i18n/ui';

export function FeedCard({
  item,
  horizontal,
  preview,
}: {
  item: FeedEvent;
  horizontal?: boolean;
  /** Preview (host form): no navigation; the heart toggles locally since the event isn't published yet. */
  preview?: boolean;
}) {
  const [stored, toggleStored] = useSaved(item.id);
  const [previewSaved, setPreviewSaved] = useState(false);
  const saved = preview ? previewSaved : stored;
  const onHeart = (e: GestureResponderEvent) => {
    e.stopPropagation(); // like only; don't also open the card
    if (preview) setPreviewSaved((v) => !v);
    else toggleStored();
  };
  const open = () => {
    if (!preview) router.push({ pathname: '/event/[id]', params: { id: item.id } });
  };
  const live = item.startsIn <= 0;
  const urgent = item.spotsLeft <= 3;

  return (
    <Pressable
      onPress={open}
      accessibilityRole="link"
      accessibilityLabel={item.title}
      style={(state) => {
        const hovered = (state as { hovered?: boolean }).hovered;
        return [
          styles.card,
          horizontal && styles.cardRow,
          hovered && {
            transform: [{ translateY: -4 }],
            borderColor: E.lineStrong,
            boxShadow: Glow.cardHover,
          },
        ];
      }}>
      <View style={[styles.media, horizontal && styles.mediaRow]}>
        <Image source={item.image} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
        <View style={styles.mediaShade} />
        <View style={styles.mediaTop}>
          <Chip label={vibeLabel(item.vibe)} tone="glass" />
          {live ? (
            <Chip label="Live now" tone="live" dot />
          ) : (
            <Chip
              label={`${item.spotsLeft} spot${item.spotsLeft === 1 ? '' : 's'} left`}
              tone={urgent ? 'live' : 'glass'}
              icon={urgent ? 'flame' : undefined}
            />
          )}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={saved ? 'Remove from saved' : 'Save'}
          accessibilityState={{ selected: saved }}
          onPress={onHeart}
          hitSlop={8}
          style={(state) => {
            const { pressed, hovered } = state as { pressed: boolean; hovered?: boolean };
            return [
              styles.save,
              saved && styles.saveOn,
              { transform: [{ scale: pressed ? 0.85 : hovered ? 1.1 : 1 }] },
            ];
          }}>
          <Ionicons name={saved ? 'heart' : 'heart-outline'} size={17} color={saved ? E.coralFill : E.ink} />
        </Pressable>
      </View>

      <View style={styles.body}>
        <View style={styles.meta}>
          <View style={styles.metaItem}>
            <Ionicons name="time-outline" size={13} color={live ? E.limeInk : E.coralInk} />
            <Txt variant="caption" color={live ? E.limeInk : E.coralInk} style={{ fontFamily: Font.bodyBold }}>
              {item.time}
            </Txt>
          </View>
          <View style={[styles.metaItem, { flexShrink: 1, maxWidth: '100%' }]}>
            <Ionicons name="location-outline" size={13} color={E.inkMuted} />
            <Txt variant="caption" color={E.inkMuted} numberOfLines={1} style={{ flexShrink: 1 }}>
              {item.place}, {item.hood}
            </Txt>
          </View>
        </View>

        <Txt variant="md" numberOfLines={2}>
          {item.title}
        </Txt>
        <Txt variant="bodySm" color={E.inkMuted} numberOfLines={2}>
          {item.blurb}
        </Txt>

        <View style={styles.hostRow}>
          <Avatar name={item.host} size={26} />
          <Txt variant="caption" style={{ fontFamily: Font.bodyBold }}>
            {item.host}
          </Txt>
          {item.superhost && <Ionicons name="checkmark-circle" size={14} color={E.violet} />}
          <View style={styles.rating}>
            <Ionicons name="star" size={12} color="#F5A524" />
            <Txt variant="caption" style={{ fontFamily: Font.bodyBold }}>
              {item.rating.toFixed(1)}
            </Txt>
            <Txt variant="caption" color={E.inkFaint}>
              ({item.reviews} reviews)
            </Txt>
          </View>
        </View>

        <View style={styles.footer}>
          <View style={styles.going}>
            <AvatarStack names={item.going} size={24} />
            <Txt variant="caption" color={E.inkMuted}>
              +{item.goingCount} going
            </Txt>
          </View>
          <View style={styles.footerRight}>
            {item.free && (
              <Txt variant="label" color={E.limeInk}>
                Free
              </Txt>
            )}
            <Button label={live ? 'Drop in' : 'Join'} kind="primary" size="sm" icon="arrow-forward" onPress={open} style={{ flexGrow: 1 }} />
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: E.card,
    borderRadius: Radius.card,
    borderWidth: 1,
    borderColor: E.line,
    boxShadow: Glow.card,
    padding: 10,
    gap: 14,
    height: '100%',
  },
  cardRow: { flexDirection: 'row' },
  media: { height: 210, borderRadius: 20, overflow: 'hidden', backgroundColor: E.media },
  mediaRow: { width: '40%', height: undefined, minHeight: 220 },
  mediaShade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(13, 14, 21, 0.12)' },
  mediaTop: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  saveOn: { backgroundColor: E.card, boxShadow: Glow.coral },
  save: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: E.glass,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1, paddingHorizontal: 8, paddingBottom: 8, paddingTop: 4, gap: 10 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 14, rowGap: 4 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  hostRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 2 },
  rating: { flexDirection: 'row', alignItems: 'center', gap: 3, marginLeft: 'auto' },
  footer: {
    flexWrap: 'wrap',
    marginTop: 'auto',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: E.line,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  // Side by side when both fit; otherwise the button drops below and fills the row.
  going: { flexGrow: 999, flexDirection: 'row', alignItems: 'center', gap: 8 },
  footerRight: { flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
});
