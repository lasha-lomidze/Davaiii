import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { METRICS, metricInfo } from '@/components/challenges/scoring';
import { createQuickChallenge, DURATIONS } from '@/components/challenges/store';
import type { DurationKey, Metric } from '@/components/challenges/types';
import { ChallengePage, OptionCard, OptionGrid, PageHeader, Panel, SectionTitle } from '@/components/challenges/ui';
import { Button, Chip, type IconName, Txt } from '@/components/landing/ui';
import { E, Font, Radius } from '@/constants/electric';
import { TextInput } from '@/i18n/ui';

const DURATION_ICONS: Record<DurationKey, IconName> = { '24h': 'flash-outline', '3d': 'calendar-outline', '1w': 'trophy-outline' };

/** Host a Davai, step 1: name, time window and what counts. */
export function QuickSetup() {
  const [title, setTitle] = useState('');
  const [duration, setDuration] = useState<DurationKey>('24h');
  const [metric, setMetric] = useState<Metric>('distance');

  const create = () => {
    const ch = createQuickChallenge({ title, durationKey: duration, metric });
    router.replace({ pathname: '/challenges/[id]/invite', params: { id: ch.id } });
  };

  const d = DURATIONS.find((x) => x.key === duration)!;

  return (
    <ChallengePage
      maxWidth={860}
      actions={
        <>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Txt variant="caption" color={E.inkMuted} numberOfLines={1}>
              {`${d.label} · ${metricInfo(metric).label}`}
            </Txt>
            <Txt variant="caption" style={{ fontFamily: Font.bodyBold }} numberOfLines={1}>
              Invite code is ready on the next screen
            </Txt>
          </View>
          <Button label="Create & invite" icon="arrow-forward" onPress={create} />
        </>
      }>
      <PageHeader
        eyebrow={<Chip label="Quick mode" tone="live" icon="flash" />}
        title="Host a Davai"
        subtitle="A casual challenge in under a minute. Your friends join with a code."
      />

      <Panel>
        <SectionTitle title="Name it" hint="Optional. We’ll call it “Davai Run” if you skip this." />
        <TextInput
          value={title}
          onChangeText={(v) => setTitle(v.slice(0, 40))}
          placeholder="e.g. Friday Spree Loop"
          placeholderTextColor={E.inkFaint}
          style={styles.input}
          maxLength={40}
        />
      </Panel>

      <Panel>
        <SectionTitle title="How long?" hint="The clock starts when you hit Start in the lobby." />
        <OptionGrid columns={3}>
          {DURATIONS.map((x) => (
            <OptionCard
              key={x.key}
              label={x.label}
              hint={x.hint}
              icon={DURATION_ICONS[x.key]}
              selected={duration === x.key}
              onPress={() => setDuration(x.key)}
            />
          ))}
        </OptionGrid>
      </Panel>

      <Panel>
        <SectionTitle title="What counts?" hint="Everyone’s runs during the window are scored by this." />
        <OptionGrid columns={2}>
          {METRICS.map((m) => (
            <OptionCard
              key={m.key}
              label={m.label}
              hint={m.hint}
              icon={m.icon as IconName}
              selected={metric === m.key}
              onPress={() => setMetric(m.key)}
              accent={E.violet}
            />
          ))}
        </OptionGrid>
      </Panel>
    </ChallengePage>
  );
}

const styles = StyleSheet.create({
  input: {
    height: 48,
    paddingHorizontal: 16,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: E.lineStrong,
    backgroundColor: E.field,
    fontFamily: Font.body,
    fontSize: 15,
    color: E.ink,
    outlineStyle: 'none',
  } as object,
});
