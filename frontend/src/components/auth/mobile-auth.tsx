import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { type ComponentRef, type ReactNode, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar, type IconName } from '@/components/landing/ui';
import { E, Font, Radius } from '@/constants/electric';
import { Pressable, Text, TextInput } from '@/i18n/ui';

export type AuthMode = 'sign-in' | 'sign-up';
export type AuthField = 'name' | 'email' | 'password';
export type AuthError = { text: string; field?: AuthField };

type Props = {
  mode: AuthMode;
  user: { name: string; email: string } | null;
  name: string;
  email: string;
  password: string;
  onName: (v: string) => void;
  onEmail: (v: string) => void;
  onPassword: (v: string) => void;
  error: AuthError | null;
  submitting: boolean;
  onSubmit: () => void;
  onSignOut: () => void;
};

const close = () => (router.canGoBack() ? router.back() : router.replace('/you'));

/** Phone layout of sign in / create account: brand panel, a switch between the two, one short form. */
export function MobileAuth(props: Props) {
  const { mode, user, error, submitting } = props;
  const insets = useSafeAreaInsets();
  const isSignUp = mode === 'sign-up';

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.page, { paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.panel}>
          <View style={styles.panelTop}>
            <View style={styles.spark}>
              <Ionicons name="sparkles" size={18} color={E.onLime} />
            </View>
            <Pressable onPress={close} style={styles.close} hitSlop={8} accessibilityRole="button" accessibilityLabel="Close">
              <Ionicons name="close" size={20} color={E.ink} />
            </Pressable>
          </View>
          <Text style={styles.panelTitle}>Life is better{'\n'}<Text style={{ color: E.coralInk }}>together.</Text></Text>
        </View>

        {user ? (
          <View style={styles.body}>
            <View style={styles.account}>
              <Avatar name={user.name} size={48} />
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <Text accessibilityRole="header" style={styles.accountTitle}>
                  You’re signed in
                </Text>
                <Text raw style={styles.subtitle} numberOfLines={1}>
                  {user.email}
                </Text>
              </View>
            </View>
            <FormError error={error} />
            <SubmitButton label="Go to profile" onPress={() => router.replace('/you')} />
            <Pressable onPress={props.onSignOut} disabled={submitting} accessibilityRole="button" style={styles.secondary}>
              <Text style={styles.secondaryText}>{submitting ? 'Signing out…' : 'Sign out'}</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.body}>
            <View style={styles.switch}>
              <SwitchTab label="Sign up" on={isSignUp} href="/sign-up" disabled={submitting} />
              <SwitchTab label="Sign in" on={!isSignUp} href="/sign-in" disabled={submitting} />
            </View>
            <View style={{ gap: 4 }}>
              <Text accessibilityRole="header" style={styles.title}>
                {isSignUp ? 'Come on in.' : 'Welcome back.'}
              </Text>
              <Text style={styles.subtitle}>
                {isSignUp ? 'Create an account and find your kind of people.' : 'Sign in and get back to the good stuff.'}
              </Text>
            </View>
            <AuthForm {...props} />
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function AuthForm({ mode, name, email, password, onName, onEmail, onPassword, error, submitting, onSubmit }: Props) {
  const isSignUp = mode === 'sign-up';
  const [show, setShow] = useState(false);
  const emailRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const errorFor = (f: AuthField) => (error?.field === f ? error.text : undefined);

  return (
    <View style={{ gap: 14 }}>
      {isSignUp && (
        <Field label="Name" icon="person-outline" error={errorFor('name')}>
          <TextInput
            accessibilityLabel="Name"
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => emailRef.current?.focus()}
            value={name}
            onChangeText={onName}
            editable={!submitting}
            placeholder="What should we call you?"
            placeholderTextColor={E.inkFaint}
            style={styles.input}
          />
        </Field>
      )}
      <Field label="Email address" icon="mail-outline" error={errorFor('email')}>
        <TextInput
          ref={emailRef}
          accessibilityLabel="Email address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="username"
          keyboardType="email-address"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordRef.current?.focus()}
          value={email}
          onChangeText={onEmail}
          editable={!submitting}
          placeholder="you@example.com"
          placeholderTextColor={E.inkFaint}
          style={styles.input}
        />
      </Field>
      <Field label="Password" icon="lock-closed-outline" error={errorFor('password')}>
        <TextInput
          ref={passwordRef}
          accessibilityLabel="Password"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete={isSignUp ? 'new-password' : 'current-password'}
          textContentType={isSignUp ? 'newPassword' : 'password'}
          secureTextEntry={!show}
          returnKeyType="go"
          onSubmitEditing={onSubmit}
          value={password}
          onChangeText={onPassword}
          editable={!submitting}
          placeholder="At least 8 characters"
          placeholderTextColor={E.inkFaint}
          style={styles.input}
        />
        <Pressable
          onPress={() => setShow((v) => !v)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={show ? 'Hide password' : 'Show password'}
          style={styles.eye}>
          <Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={20} color={E.inkMuted} />
        </Pressable>
      </Field>

      {!error?.field && <FormError error={error} />}
      <SubmitButton
        label={isSignUp ? (submitting ? 'Creating account…' : 'Create account') : submitting ? 'Signing in…' : 'Sign in'}
        busy={submitting}
        onPress={onSubmit}
      />
    </View>
  );
}

function SwitchTab({ label, on, href, disabled }: { label: string; on: boolean; href: '/sign-in' | '/sign-up'; disabled: boolean }) {
  return (
    <Pressable
      // Replace, so Close always returns to where you came from.
      onPress={() => !on && router.replace(href)}
      disabled={disabled}
      accessibilityRole="tab"
      accessibilityState={{ selected: on }}
      style={[styles.switchTab, on && styles.switchOn]}>
      <Text style={[styles.switchText, on && { color: E.ink }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

function Field({ label, icon, error, children }: { label: string; icon: IconName; error?: string; children: ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.box, !!error && { borderColor: E.coralFill }]}>
        <Ionicons name={icon} size={18} color={error ? E.coralFill : E.inkFaint} />
        {children}
      </View>
      {!!error && (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      )}
    </View>
  );
}

function FormError({ error }: { error: AuthError | null }) {
  if (!error) return null;
  return (
    <View style={styles.formError}>
      <Ionicons name="alert-circle" size={18} color={E.coralInk} />
      <Text accessibilityLiveRegion="polite" style={[styles.error, { flex: 1 }]}>
        {error.text}
      </Text>
    </View>
  );
}

function SubmitButton({ label, busy = false, onPress }: { label: string; busy?: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={busy}
      accessibilityRole="button"
      accessibilityState={{ busy, disabled: busy }}
      style={({ pressed }) => [styles.submit, (pressed || busy) && { opacity: 0.8 }]}>
      {busy && <ActivityIndicator size="small" color="#fff" />}
      <Text style={styles.submitText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: E.canvas },
  page: { flexGrow: 1, width: '100%', maxWidth: 520, alignSelf: 'center', padding: 12, gap: 20 },
  panel: { padding: 18, gap: 22, borderRadius: 28, backgroundColor: E.peach },
  panelTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  spark: { width: 40, height: 40, borderRadius: 14, backgroundColor: E.lime, alignItems: 'center', justifyContent: 'center' },
  close: { width: 40, height: 40, borderRadius: 20, backgroundColor: E.card, alignItems: 'center', justifyContent: 'center' },
  // No negative letterSpacing: iOS clips the wide display font with it.
  panelTitle: { fontFamily: Font.display, fontSize: 32, lineHeight: 40, color: E.ink },

  body: { paddingHorizontal: 8, gap: 20 },
  switch: { flexDirection: 'row', padding: 4, gap: 4, borderRadius: Radius.full, backgroundColor: E.lavender },
  switchTab: { flex: 1, height: 42, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center' },
  switchOn: { backgroundColor: E.card },
  switchText: { fontFamily: Font.bodyBold, fontSize: 14, color: E.inkMuted },
  title: { fontFamily: Font.display, fontSize: 26, lineHeight: 34, color: E.ink },
  subtitle: { fontFamily: Font.body, fontSize: 14, lineHeight: 21, color: E.inkMuted },

  label: { fontFamily: Font.bodyBold, fontSize: 13, color: E.ink },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 54,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: E.lineStrong,
    backgroundColor: E.card,
  },
  // 16px: phone browsers zoom the page when focusing anything smaller.
  input: { flex: 1, minWidth: 0, height: '100%', fontFamily: Font.body, fontSize: 16, color: E.ink, outlineStyle: 'none' } as object,
  eye: { width: 32, height: 44, alignItems: 'center', justifyContent: 'center' },
  error: { fontFamily: Font.bodySemi, fontSize: 13, lineHeight: 19, color: E.coralInk },
  formError: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 14, backgroundColor: E.coralSoft },
  submit: {
    height: 54,
    marginTop: 4,
    borderRadius: Radius.full,
    backgroundColor: E.coralFill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  submitText: { fontFamily: Font.bodyHeavy, fontSize: 16, color: '#fff' },
  account: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  accountTitle: { fontFamily: Font.displayBold, fontSize: 19, lineHeight: 25, color: E.ink },
  secondary: { height: 48, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontFamily: Font.bodyBold, fontSize: 14, color: E.inkMuted },
});
