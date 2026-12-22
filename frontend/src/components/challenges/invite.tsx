import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { hashString, rng } from '@/components/challenges/mock-data';
import { metricInfo } from '@/components/challenges/scoring';
import { copyText, inviteLink, shareText } from '@/components/challenges/share';
import { DURATIONS, useChallenge } from '@/components/challenges/store';
import { ChallengeNotFound, ChallengePage, PageHeader, Panel } from '@/components/challenges/ui';
import { Button, Chip, Txt, useBreakpoint } from '@/components/landing/ui';
import { E, Font, Radius } from '@/constants/electric';
import { Pressable } from '@/i18n/ui';

/** Host a Davai, step 2: code, link and QR to share. */
export function InviteScreen({ id }: { id: string }) {
  const ch = useChallenge(id);
  const { isMobile } = useBreakpoint();
  const [note, setNote] = useState<string | null>(null);
  if (!ch) return <ChallengeNotFound />;

  const link = inviteLink(ch.code);
  const flash = (text: string) => {
    setNote(text);
    setTimeout(() => setNote(null), 1800);
  };
  const copy = async (text: string) => flash((await copyText(text)) ? 'Copied!' : 'Copy isn’t wired up on this device yet');
  const share = async () => {
    const r = await shareText(`Join my Davai “${ch.title}” with code ${ch.code}`, link);
    if (r === 'copied') flash('Link copied');
    if (r === 'stub') flash('Sharing is a stub for now');
  };
  const duration = DURATIONS.find((d) => d.key === ch.durationKey)?.label;

  return (
    <ChallengePage
      maxWidth={860}
      actions={
        <>
          <Button label="Share invite" kind="ghost" icon="share-outline" onPress={share} style={{ flex: isMobile ? 1 : undefined }} />
          <View style={{ flex: isMobile ? 0 : 1 }} />
          <Button
            label="Open lobby"
            icon="arrow-forward"
            onPress={() => router.replace({ pathname: '/challenges/[id]/lobby', params: { id } })}
            style={{ flex: isMobile ? 1 : undefined }}
          />
        </>
      }>
      <PageHeader
        eyebrow={<Chip label="Invite ready" tone="live" icon="checkmark" />}
        title={ch.title}
        rawTitle
        subtitle={`${duration ?? 'Custom window'} · ${metricInfo(ch.metric).label}. Anyone with the code can join until you start.`}
      />

      <View style={[styles.split, isMobile && { flexDirection: 'column' }]}>
        <Panel style={[styles.codePanel, { flex: 1 }]}>
          <Txt variant="label" color={E.inkMuted}>
            Invite code
          </Txt>
          <Pressable onPress={() => copy(ch.code)} accessibilityLabel="Copy invite code" style={styles.code}>
            <Txt raw style={styles.codeText} numberOfLines={1} adjustsFontSizeToFit>
              {ch.code}
            </Txt>
            <Ionicons name="copy-outline" size={20} color={E.inkMuted} />
          </Pressable>

          <Txt variant="label" color={E.inkMuted} style={{ marginTop: 8 }}>
            Invite link
          </Txt>
          <View style={styles.linkRow}>
            <Txt variant="bodySm" raw numberOfLines={1} style={{ flex: 1 }}>
              {link}
            </Txt>
            <Button label="Copy" kind="ink" size="sm" icon="copy-outline" onPress={() => copy(link)} />
          </View>
          {note && (
            <Txt variant="caption" color={E.limeInk} style={{ fontFamily: Font.bodyBold }}>
              {note}
            </Txt>
          )}
        </Panel>

        <Panel style={[styles.qrPanel, !isMobile && { width: 290 }]}>
          <FakeQr value={link} size={isMobile ? 200 : 220} />
          <Txt variant="caption" color={E.inkMuted} style={{ textAlign: 'center' }}>
            Friends scan this with their camera to join.
          </Txt>
        </Panel>
      </View>
    </ChallengePage>
  );
}

/**
 * QR-looking grid built from the link, so the screen reads right in demos. It is NOT a
 * scannable QR code: swap in a real encoder (e.g. react-native-qrcode-svg) with the backend.
 */
export function FakeQr({ value, size }: { value: string; size: number }) {
  const n = 25;
  const cell = size / n;
  const rand = rng(hashString(value));
  const finder = (r: number, c: number) => {
    for (const [fr, fc] of [
      [0, 0],
      [0, n - 7],
      [n - 7, 0],
    ]) {
      const y = r - fr;
      const x = c - fc;
      if (y >= -1 && y <= 7 && x >= -1 && x <= 7) {
        if (y < 0 || y > 6 || x < 0 || x > 6) return 0; // quiet ring
        return y === 0 || y === 6 || x === 0 || x === 6 || (y >= 2 && y <= 4 && x >= 2 && x <= 4) ? 1 : 0;
      }
    }
    return -1;
  };
  const cells = [];
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) {
      const f = finder(r, c);
      const on = f === -1 ? rand() < 0.48 : f === 1;
      if (on) cells.push(<View key={`${r}-${c}`} style={{ position: 'absolute', left: c * cell, top: r * cell, width: cell + 0.5, height: cell + 0.5, backgroundColor: '#0D0E15' }} />);
    }
  return (
    <View style={styles.qrFrame} accessibilityLabel="Invite QR code" accessible>
      <View style={{ width: size, height: size }}>{cells}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  split: { flexDirection: 'row', gap: 16, alignItems: 'stretch' },
  codePanel: { justifyContent: 'center' },
  code: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 16,
    borderRadius: 20,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: E.coral,
    backgroundColor: E.coralSoft,
  },
  codeText: { flexShrink: 1, fontFamily: Font.display, fontSize: 28, letterSpacing: 1.5, color: E.ink },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 14,
    paddingRight: 6,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: E.lavenderBg,
    borderWidth: 1,
    borderColor: E.line,
  },
  qrPanel: { alignItems: 'center', justifyContent: 'center' },
  qrFrame: { padding: 14, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: E.line },
});
