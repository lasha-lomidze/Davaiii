import { Ionicons } from '@expo/vector-icons';
import { type Href, router } from 'expo-router';
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { CITIES } from '@/components/discover/data';
import { Chip, Container, Txt, useBreakpoint } from '@/components/landing/ui';
import { E, Font, Radius } from '@/constants/electric';
import { useCity } from '@/hooks/use-neighborhood';
import { Pressable, TextInput } from '@/i18n/ui';
import { useT } from '@/i18n/language';

type FooterLink = { label: string; href: Href };

const COLUMNS: { title: string; links: FooterLink[] }[] = [
  {
    title: 'Explore',
    links: [
      { label: 'Tonight', href: { pathname: '/discover', params: { when: 'tonight' } } },
      { label: 'Live Map', href: '/map' },
      { label: 'Discover', href: '/discover' },
      { label: 'Inbox', href: '/inbox' },
    ],
  },
  {
    title: 'Davaiii',
    links: [
      { label: 'About', href: '/about' },
      { label: 'Host a Davai', href: '/host' },
      { label: 'Safety & Kudos', href: '/about' },
      { label: 'Your profile', href: '/you' },
    ],
  },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function Footer() {
  const { isDesktop, isMobile, gutter } = useBreakpoint();
  const [email, setEmail] = useState('');
  const [focused, setFocused] = useState(false);
  const [city, setCity] = useCity();
  const t = useT();
  const [subscribed, setSubscribed] = useState(false);
  const [emailError, setEmailError] = useState(false);
  const subscribe = () => {
    if (!EMAIL_RE.test(email.trim())) return setEmailError(true);
    setEmailError(false);
    setSubscribed(true);
  };

  return (
    <View style={styles.wrap}>
      <Container style={[styles.top, !isDesktop && { flexDirection: 'column' }]}>
        <View style={[styles.brandCol, isDesktop && { flex: 1.4 }]}>
          <View style={styles.brandRow}>
            <Image source={require('../../../assets/images/logo.png')} style={styles.logo} />
            <Txt variant="lg" style={{ fontFamily: Font.display }}>
              Davaiii
            </Txt>
            <Chip label="Beta" tone="live" />
          </View>
          <Txt variant="bodySm" color={E.inkMuted} style={{ maxWidth: 320 }}>
            Real-life spontaneity, right-now gatherings, and the people who make a city feel like home.
          </Txt>
          <View style={styles.cities} accessibilityRole="radiogroup" accessibilityLabel={t('Choose your city')}>
            {CITIES.map((c) => {
              const active = c.name === city;
              return (
                <Pressable
                  key={c.name}
                  onPress={() => setCity(c.name)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active }}
                  accessibilityLabel={`${c.name}, ${c.country}`}
                  style={(state) => [
                    styles.cityChip,
                    (state as { hovered?: boolean }).hovered && !active && styles.cityChipHover,
                  ]}>
                  <Chip label={c.name} tone={active ? 'ink' : 'soft'} dot={active} />
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={[styles.linkCols, isMobile && { gap: 20 }]}>
          {COLUMNS.map((col) => (
            <View key={col.title} style={isMobile ? { gap: 12, flex: 1, minWidth: 0 } : { gap: 12, minWidth: 120 }}>
              <Txt variant="label" color={E.inkFaint}>
                {col.title}
              </Txt>
              {col.links.map((l) => (
                <Pressable key={l.label} onPress={() => router.push(l.href)} accessibilityRole="link">
                  {(state) => (
                    <Txt
                      variant="bodySm"
                      color={(state as { hovered?: boolean }).hovered ? E.coralInk : E.ink}
                      style={{ fontFamily: Font.bodySemi }}>
                      {l.label}
                    </Txt>
                  )}
                </Pressable>
              ))}
            </View>
          ))}
        </View>

        <View style={[styles.newsletter, isDesktop && { flex: 1.2 }]}>
          <Txt variant="label" color={E.inkFaint}>
            The Thursday Drop
          </Txt>
          <Txt variant="bodySm" color={E.inkMuted}>
            One email a week with the best spontaneous plans in your city.
          </Txt>
          {subscribed ? (
            <View style={styles.done}>
              <View style={styles.doneIcon}>
                <Ionicons name="checkmark" size={14} color={E.ink} />
              </View>
              <Txt variant="bodySm" style={{ flex: 1, fontFamily: Font.bodySemi }}>
                You’re on the {city} list. See you Thursday!
              </Txt>
            </View>
          ) : (
            <>
              <View style={[styles.input, focused && styles.inputFocus, emailError && styles.inputError]}>
                <TextInput
                  value={email}
                  onChangeText={(v) => {
                    setEmail(v);
                    if (emailError) setEmailError(false);
                  }}
                  onFocus={() => setFocused(true)}
                  onBlur={() => setFocused(false)}
                  onSubmitEditing={subscribe}
                  placeholder="you@city.com"
                  placeholderTextColor={E.inkFaint}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  style={styles.inputText}
                />
                <Pressable accessibilityLabel="Subscribe" onPress={subscribe} style={styles.send}>
                  <Ionicons name="arrow-forward" size={16} color="#fff" />
                </Pressable>
              </View>
              {emailError && (
                <Txt variant="caption" color={E.coralInk}>
                  That doesn’t look like an email address.
                </Txt>
              )}
            </>
          )}
        </View>
      </Container>

      <View style={styles.bottomBorder}>
        <Container style={[styles.bottom, { paddingHorizontal: gutter }]}>
          <Txt variant="caption" color={E.inkFaint}>
            © 2026 Davaiii · Made for the night owls
          </Txt>
          <View style={styles.bottomLinks}>
            {['Privacy', 'Terms', 'Cookies'].map((l) => (
              <Txt key={l} variant="caption" color={E.inkMuted}>
                {l}
              </Txt>
            ))}
          </View>
        </Container>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 32, backgroundColor: E.card, borderTopWidth: 1, borderTopColor: E.line },
  top: { flexDirection: 'row', gap: 40, paddingVertical: 48 },
  brandCol: { gap: 14 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 32, height: 32, borderRadius: 8 },
  cities: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  cityChip: { borderRadius: Radius.full },
  cityChipHover: { transform: [{ translateY: -1 }], boxShadow: '0 2px 6px rgba(13, 14, 21, 0.1)' },
  linkCols: { flexDirection: 'row', gap: 40 },
  newsletter: { gap: 10 },
  input: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.full,
    borderWidth: 1.5,
    borderColor: E.lineStrong,
    backgroundColor: E.field,
    paddingLeft: 18,
    padding: 4,
    marginTop: 4,
  },
  inputFocus: { borderColor: E.coral, boxShadow: '0 0 0 3px rgba(255, 77, 46, 0.15)' },
  inputError: { borderColor: E.coralFill },
  done: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, marginTop: 4, borderRadius: 16, backgroundColor: E.limeSoft },
  doneIcon: { width: 26, height: 26, borderRadius: 13, backgroundColor: E.lime, alignItems: 'center', justifyContent: 'center' },
  inputText: {
    flex: 1,
    fontFamily: Font.body,
    fontSize: 14,
    color: E.ink,
    paddingVertical: 8,
    outlineStyle: 'none',
  } as object,
  send: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: E.coralFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomBorder: { borderTopWidth: 1, borderTopColor: E.line },
  bottom: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 20,
  },
  bottomLinks: { flexDirection: 'row', gap: 20 },
});
