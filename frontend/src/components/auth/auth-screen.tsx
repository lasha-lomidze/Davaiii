import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { E, Font } from '@/constants/electric';
import { useTabBarSpace } from '@/hooks/use-tab-bar-space';
import { Pressable, Text, TextInput } from '@/i18n/ui';

type AuthMode = 'sign-in' | 'sign-up';

export function AuthScreen({ mode }: { mode: AuthMode }) {
  const tabBarSpace = useTabBarSpace();
  const isSignUp = mode === 'sign-up';
  const { width } = useWindowDimensions();
  const compact = width < 760;
  // Keep "Welcome" / "together" on one line in the narrow columns.
  const tight = compact ? width < 360 : width < 960;
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');

  function submit() {
    if (isSignUp && !name.trim()) {
      setMessage('Please enter your name.');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setMessage('Please enter a valid email address.');
    } else if (password.length < 8) {
      setMessage('Please enter a password with at least 8 characters.');
    } else {
      setMessage('Demo only — no account was created and no sign-in was performed.');
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.page,
          compact && styles.pageCompact,
          Platform.OS !== 'web' && { paddingBottom: tabBarSpace + 24 },
        ]}>
        <View style={[styles.card, compact && styles.cardCompact]}>
          {!compact && (
            <View style={styles.story}>
              <View style={styles.storyTop}>
                <View style={styles.storyIcon}>
                  <Ionicons name="sparkles" size={18} color={E.onLime} />
                </View>
                <Text style={styles.storyLabel}>GOOD PEOPLE. GOOD PLANS.</Text>
              </View>
              <View style={styles.storyCopy}>
                <Text style={[styles.storyTitle, tight && styles.storyTitleTight]}>Life is better{'\n'}<Text style={styles.storyAccent}>together.</Text></Text>
                <Text style={styles.storyDescription}>
                  Find your people, make a plan, and see where the night takes you.
                </Text>
              </View>
              <View style={styles.storyBottom}>
                <View style={styles.storyBadge}>
                  <Ionicons name="heart" size={15} color={E.coralFill} />
                  <Text style={styles.storyBadgeText}>Made for real connection</Text>
                </View>
                <Text style={styles.storyFootnote}>A little more spontaneity, please.</Text>
              </View>
            </View>
          )}

          <View style={[styles.form, compact && styles.formCompact]}>
            <View style={styles.eyebrow}>
              <View style={styles.eyebrowDot} />
              <Text style={styles.eyebrowText}>YOUR NEXT GOOD PLAN STARTS HERE</Text>
            </View>
            <Text accessibilityRole="header" style={[styles.title, compact && styles.titleCompact, tight && styles.titleTight]}>
              {isSignUp ? 'Come on in.' : 'Welcome back.'}
            </Text>
            <Text style={styles.subtitle}>
              {isSignUp
                ? 'Create an account and find your kind of people.'
                : 'Sign in and get back to the good stuff.'}
            </Text>

            <View style={styles.fields}>
              {isSignUp && (
                <View style={styles.field}>
                  <Text style={styles.label}>Name</Text>
                  <TextInput
                    accessibilityLabel="Name"
                    autoComplete="name"
                    value={name}
                    onChangeText={setName}
                    placeholder="What should we call you?"
                    placeholderTextColor={E.inkFaint}
                    style={styles.input}
                  />
                </View>
              )}
              <View style={styles.field}>
                <Text style={styles.label}>Email address</Text>
                <TextInput
                  accessibilityLabel="Email address"
                  autoCapitalize="none"
                  autoComplete="email"
                  keyboardType="email-address"
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@example.com"
                  placeholderTextColor={E.inkFaint}
                  style={styles.input}
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Password</Text>
                <View style={styles.passwordBox}>
                  <TextInput
                    accessibilityLabel="Password"
                    autoCapitalize="none"
                    autoComplete={isSignUp ? 'new-password' : 'current-password'}
                    secureTextEntry={!showPassword}
                    value={password}
                    onChangeText={setPassword}
                    placeholder="At least 8 characters"
                    placeholderTextColor={E.inkFaint}
                    style={styles.passwordInput}
                  />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                    onPress={() => setShowPassword(!showPassword)}
                    hitSlop={8}
                    style={styles.passwordToggle}>
                    <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={E.inkMuted} />
                  </Pressable>
                </View>
              </View>
            </View>

            {!!message && <Text accessibilityLiveRegion="polite" style={styles.message}>{message}</Text>}
            <Pressable accessibilityRole="button" onPress={submit} style={styles.submit}>
              <Text style={styles.submitText}>{isSignUp ? 'Create account' : 'Sign in'}</Text>
              <Ionicons name="arrow-forward" size={19} color="#fff" />
            </Pressable>
            <Text style={styles.switchText}>
              {isSignUp ? 'Already have an account? ' : 'New around here? '}
              {isSignUp ? (
                <Link href="/sign-in"><Text style={styles.switchLink}>Sign in</Text></Link>
              ) : (
                <Link href="/sign-up"><Text style={styles.switchLink}>Create an account</Text></Link>
              )}
            </Text>
            <View style={styles.demoNote}>
              <Ionicons name="information-circle-outline" size={16} color={E.inkMuted} />
              <Text style={styles.demoText}>Just a preview. Authentication is not connected.</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: E.canvas },
  page: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  pageCompact: { paddingHorizontal: 16, paddingVertical: 24 },
  card: {
    flexDirection: 'row',
    width: '100%',
    maxWidth: 980,
    backgroundColor: E.card,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: E.lineStrong,
    overflow: 'hidden',
  },
  cardCompact: { maxWidth: 480, borderRadius: 24 },
  story: {
    flex: 1,
    minHeight: 610,
    padding: 40,
    justifyContent: 'space-between',
    backgroundColor: E.peach,
  },
  storyTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  storyIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: E.lime, alignItems: 'center', justifyContent: 'center' },
  storyLabel: { fontFamily: Font.bodyHeavy, fontSize: 10, letterSpacing: 1.1, color: E.ink },
  storyCopy: { gap: 18 },
  storyTitleTight: { fontSize: 36, lineHeight: 42 },
  storyTitle: { fontFamily: Font.display, fontSize: 44, lineHeight: 50, letterSpacing: -1.6, color: E.ink },
  storyAccent: { color: E.coralInk },
  storyDescription: { maxWidth: 310, fontFamily: Font.body, fontSize: 15, lineHeight: 25, color: E.inkMuted },
  storyBottom: { alignItems: 'flex-start', gap: 14 },
  storyBadge: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: E.card, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 99 },
  storyBadgeText: { fontFamily: Font.bodyBold, fontSize: 12, color: E.ink },
  storyFootnote: { fontFamily: Font.body, fontSize: 12, color: E.inkMuted },
  form: { flex: 1, justifyContent: 'center', padding: 48 },
  formCompact: { padding: 24 },
  eyebrow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 18 },
  eyebrowDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: E.coral },
  eyebrowText: { fontFamily: Font.bodyHeavy, fontSize: 10, letterSpacing: 0.9, color: E.coralInk, flexShrink: 1 },
  title: { fontFamily: Font.display, fontSize: 38, lineHeight: 46, letterSpacing: -1.2, color: E.ink },
  titleCompact: { fontSize: 32, lineHeight: 39 },
  titleTight: { fontSize: 28, lineHeight: 35 },
  subtitle: { marginTop: 8, fontFamily: Font.body, fontSize: 14, lineHeight: 22, color: E.inkMuted },
  fields: { gap: 16, marginTop: 28 },
  field: { gap: 8 },
  label: { fontFamily: Font.bodyBold, fontSize: 12, color: E.ink },
  input: { height: 50, borderWidth: 1, borderColor: E.lineStrong, borderRadius: 12, paddingHorizontal: 14, color: E.ink, fontFamily: Font.body, fontSize: 14, backgroundColor: E.card },
  passwordBox: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: E.lineStrong, borderRadius: 12, backgroundColor: E.card },
  passwordInput: { flex: 1, height: 48, paddingHorizontal: 14, color: E.ink, fontFamily: Font.body, fontSize: 14 },
  passwordToggle: { paddingHorizontal: 14, paddingVertical: 12 },
  message: { marginTop: 14, fontFamily: Font.bodySemi, fontSize: 12, lineHeight: 18, color: E.coralInk },
  submit: { marginTop: 24, height: 52, borderRadius: 12, backgroundColor: E.coralFill, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10 },
  submitText: { color: '#fff', fontFamily: Font.bodyHeavy, fontSize: 14 },
  switchText: { marginTop: 22, textAlign: 'center', fontFamily: Font.body, fontSize: 13, lineHeight: 21, color: E.inkMuted },
  switchLink: { color: E.coralInk, fontFamily: Font.bodyBold },
  demoNote: { marginTop: 28, paddingTop: 18, borderTopWidth: 1, borderTopColor: E.line, flexDirection: 'row', alignItems: 'center', gap: 8 },
  demoText: { flex: 1, fontFamily: Font.body, fontSize: 11, lineHeight: 17, color: E.inkMuted },
});
