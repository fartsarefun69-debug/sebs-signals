import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { type Href, Link, useRouter } from 'expo-router';
import { useAuth, useSignUp, useSSO } from '@clerk/expo';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';

WebBrowser.maybeCompleteAuthSession();

function useWarmUpBrowser() {
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    void WebBrowser.warmUpAsync();
    return () => {
      void WebBrowser.coolDownAsync();
    };
  }, []);
}

export default function SignUpScreen() {
  useWarmUpBrowser();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isSignedIn } = useAuth();
  const { signUp, errors, fetchStatus } = useSignUp();
  const { startSSOFlow } = useSSO();

  const [emailAddress, setEmailAddress] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [oauthError, setOauthError] = useState('');
  const [oauthLoading, setOauthLoading] = useState(false);

  const navigateHome = useCallback(
    ({ session, decorateUrl }: { session?: { currentTask?: unknown } | null; decorateUrl: (url: string) => string }) => {
      if (session?.currentTask) return;
      const url = decorateUrl('/');
      if (url.startsWith('http') && typeof window !== 'undefined') {
        window.location.href = url;
      } else {
        router.replace(url as Href);
      }
    },
    [router],
  );

  const handleSubmit = async () => {
    setOauthError('');
    const { error } = await signUp.password({
      emailAddress: emailAddress.trim(),
      password,
    });
    if (error) return;
    await signUp.verifications.sendEmailCode();
  };

  const handleVerify = async () => {
    await signUp.verifications.verifyEmailCode({ code: code.trim() });
    if (signUp.status === 'complete') {
      await signUp.finalize({ navigate: navigateHome });
    }
  };

  const handleGoogleSignUp = useCallback(async () => {
    setOauthError('');
    setOauthLoading(true);
    try {
      const { createdSessionId, setActive } = await startSSOFlow({
        strategy: 'oauth_google',
        redirectUrl: AuthSession.makeRedirectUri({ scheme: 'sebs-signals' }),
      });

      if (createdSessionId && setActive) {
        await setActive({
          session: createdSessionId,
          navigate: async ({ session, decorateUrl }) => {
            if (session?.currentTask) return;
            router.replace(decorateUrl('/') as Href);
          },
        });
      }
    } catch (err: unknown) {
      setOauthError(err instanceof Error ? err.message : 'Google sign-up failed');
    } finally {
      setOauthLoading(false);
    }
  }, [router, startSSOFlow]);

  if (signUp.status === 'complete' || isSignedIn) {
    return null;
  }

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: {
      flexGrow: 1,
      justifyContent: 'center',
      paddingHorizontal: 20,
      paddingTop: Platform.OS === 'web' ? 67 : insets.top + 24,
      paddingBottom: Platform.OS === 'web' ? 34 : insets.bottom + 24,
    },
    brandRow: { alignItems: 'center', marginBottom: 24 },
    logo: { fontSize: 22, fontFamily: 'Inter_700Bold', color: colors.foreground, letterSpacing: 3 },
    logoAccent: { color: colors.primary },
    subtitle: { fontSize: 13, fontFamily: 'Inter_400Regular', color: colors.mutedForeground, marginTop: 6, textAlign: 'center' },
    card: {
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 20,
    },
    title: { fontSize: 20, fontFamily: 'Inter_700Bold', color: colors.foreground, marginBottom: 6 },
    roleHint: {
      fontSize: 12,
      fontFamily: 'Inter_400Regular',
      color: colors.mutedForeground,
      marginBottom: 16,
      lineHeight: 18,
    },
    label: {
      fontSize: 11,
      fontFamily: 'Inter_600SemiBold',
      color: colors.mutedForeground,
      letterSpacing: 1,
      textTransform: 'uppercase',
      marginBottom: 6,
    },
    input: {
      backgroundColor: colors.input,
      borderRadius: colors.radius,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: 15,
      fontFamily: 'Inter_500Medium',
      color: colors.foreground,
      marginBottom: 14,
    },
    error: { fontSize: 12, fontFamily: 'Inter_500Medium', color: colors.primary, marginTop: -8, marginBottom: 12 },
    button: {
      backgroundColor: colors.primary,
      borderRadius: colors.radius,
      paddingVertical: 14,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      gap: 8,
    },
    buttonDisabled: { opacity: 0.5 },
    buttonText: { fontSize: 15, fontFamily: 'Inter_700Bold', color: '#FFFFFF' },
    divider: { flexDirection: 'row', alignItems: 'center', marginVertical: 16, gap: 10 },
    dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
    dividerText: { fontSize: 12, fontFamily: 'Inter_500Medium', color: colors.mutedForeground },
    secondaryBtn: {
      backgroundColor: colors.input,
      borderRadius: colors.radius,
      borderWidth: 1,
      borderColor: colors.border,
      paddingVertical: 13,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      gap: 8,
    },
    secondaryBtnText: { fontSize: 14, fontFamily: 'Inter_600SemiBold', color: colors.foreground },
    linkRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 20, gap: 6 },
    linkPrompt: { fontSize: 13, fontFamily: 'Inter_400Regular', color: colors.mutedForeground },
    linkText: { fontSize: 13, fontFamily: 'Inter_700Bold', color: colors.primary },
  });

  if (
    signUp.status === 'missing_requirements' &&
    signUp.unverifiedFields.includes('email_address') &&
    signUp.missingFields.length === 0
  ) {
    return (
      <ScrollView style={s.container} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <View style={s.brandRow}>
          <Text style={s.logo}>SEBS<Text style={s.logoAccent}>·</Text>SIGNALS</Text>
          <Text style={s.subtitle}>Check your email for a 6-digit verification code</Text>
        </View>
        <View style={s.card}>
          <Text style={s.title}>Verify Your Email</Text>
          <Text style={s.label}>Verification Code</Text>
          <TextInput
            style={s.input}
            value={code}
            onChangeText={setCode}
            placeholder="Enter code"
            placeholderTextColor={colors.mutedForeground}
            keyboardType="numeric"
          />
          {errors.fields.code && <Text style={s.error}>{errors.fields.code.message}</Text>}
          <Pressable
            style={[s.button, fetchStatus === 'fetching' && s.buttonDisabled]}
            onPress={handleVerify}
            disabled={fetchStatus === 'fetching'}
          >
            <Text style={s.buttonText}>Verify Account</Text>
          </Pressable>
          <Pressable
            style={[s.secondaryBtn, { marginTop: 10 }]}
            onPress={() => signUp.verifications.sendEmailCode()}
          >
            <Text style={s.secondaryBtnText}>Resend code</Text>
          </Pressable>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <View style={s.brandRow}>
        <Text style={s.logo}>SEBS<Text style={s.logoAccent}>·</Text>SIGNALS</Text>
        <Text style={s.subtitle}>Public registration creates a Standard account</Text>
      </View>

      <View style={s.card}>
        <Text style={s.title}>Create Standard Account</Text>
        <Text style={s.roleHint}>
          Standard accounts get view-only access to the live Dashboard and Markets in GBP.
        </Text>

        <Text style={s.label}>Email address</Text>
        <TextInput
          style={s.input}
          autoCapitalize="none"
          keyboardType="email-address"
          value={emailAddress}
          onChangeText={setEmailAddress}
          placeholder="you@example.com"
          placeholderTextColor={colors.mutedForeground}
        />
        {errors.fields.emailAddress && <Text style={s.error}>{errors.fields.emailAddress.message}</Text>}

        <Text style={s.label}>Password</Text>
        <TextInput
          style={s.input}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          placeholder="Create a password"
          placeholderTextColor={colors.mutedForeground}
        />
        {errors.fields.password && <Text style={s.error}>{errors.fields.password.message}</Text>}
        {oauthError !== '' && <Text style={s.error}>{oauthError}</Text>}

        <Pressable
          style={[s.button, (!emailAddress || !password || fetchStatus === 'fetching') && s.buttonDisabled]}
          onPress={handleSubmit}
          disabled={!emailAddress || !password || fetchStatus === 'fetching'}
        >
          {fetchStatus === 'fetching' ? (
            <ActivityIndicator color="#FFF" size="small" />
          ) : (
            <Feather name="user-plus" size={16} color="#FFF" />
          )}
          <Text style={s.buttonText}>Sign Up</Text>
        </Pressable>

        <View style={s.divider}>
          <View style={s.dividerLine} />
          <Text style={s.dividerText}>OR</Text>
          <View style={s.dividerLine} />
        </View>

        <Pressable
          style={[s.secondaryBtn, oauthLoading && s.buttonDisabled]}
          onPress={handleGoogleSignUp}
          disabled={oauthLoading}
        >
          <Feather name="globe" size={16} color={colors.foreground} />
          <Text style={s.secondaryBtnText}>Sign up with Google</Text>
        </Pressable>

        <View style={s.linkRow}>
          <Text style={s.linkPrompt}>Already have an account?</Text>
          <Link href={'/(auth)/sign-in' as Href}>
            <Text style={s.linkText}>Log in</Text>
          </Link>
        </View>

        {/* Required for Clerk bot sign-up protection */}
        <View nativeID="clerk-captcha" />
      </View>
    </ScrollView>
  );
}
