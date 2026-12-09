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
import { useSignIn, useSSO } from '@clerk/expo';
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

type AuthMode = 'password' | 'email_code';

export default function SignInScreen() {
  useWarmUpBrowser();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { signIn, errors, fetchStatus } = useSignIn();
  const { startSSOFlow } = useSSO();

  const [mode, setMode] = useState<AuthMode>('password');
  const [emailAddress, setEmailAddress] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [emailCodeSent, setEmailCodeSent] = useState(false);
  const [formError, setFormError] = useState('');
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

  const handlePasswordSubmit = async () => {
    setFormError('');
    const { error } = await signIn.password({
      emailAddress: emailAddress.trim(),
      password,
    });
    if (error) return;

    if (signIn.status === 'complete') {
      await signIn.finalize({ navigate: navigateHome });
    } else if (signIn.status === 'needs_client_trust') {
      const emailCodeFactor = signIn.supportedSecondFactors.find(
        (factor) => factor.strategy === 'email_code',
      );
      if (emailCodeFactor) {
        await signIn.mfa.sendEmailCode();
      }
    }
  };

  const handleSendEmailCode = async () => {
    setFormError('');
    const { error: createError } = await signIn.create({
      identifier: emailAddress.trim(),
    });
    if (createError) {
      setFormError(createError.longMessage || createError.message || 'Could not start sign-in');
      return;
    }

    const { error: sendError } = await signIn.emailCode.sendCode();
    if (sendError) {
      setFormError(sendError.longMessage || sendError.message || 'Could not send verification code');
      return;
    }

    setEmailCodeSent(true);
  };

  const handleVerifyEmailCode = async () => {
    setFormError('');
    const { error } = await signIn.emailCode.verifyCode({
      code: code.trim(),
    });
    if (error) {
      setFormError(error.longMessage || error.message || 'Invalid verification code');
      return;
    }
    if (signIn.status === 'complete') {
      await signIn.finalize({ navigate: navigateHome });
    }
  };

  const handleVerifyMfa = async () => {
    setFormError('');
    await signIn.mfa.verifyEmailCode({ code: code.trim() });
    if (signIn.status === 'complete') {
      await signIn.finalize({ navigate: navigateHome });
    }
  };

  const handleReset = async () => {
    setFormError('');
    setCode('');
    setEmailCodeSent(false);
    await signIn.reset();
  };

  const handleGoogleSignIn = useCallback(async () => {
    setFormError('');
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
      setFormError(err instanceof Error ? err.message : 'Google sign-in failed');
    } finally {
      setOauthLoading(false);
    }
  }, [router, startSSOFlow]);

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: {
      flexGrow: 1,
      justifyContent: 'center',
      paddingHorizontal: 20,
      paddingTop: Platform.OS === 'web' ? 67 : insets.top + 24,
      paddingBottom: Platform.OS === 'web' ? 34 : insets.bottom + 24,
    },
    brandRow: { alignItems: 'center', marginBottom: 28 },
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
    title: { fontSize: 20, fontFamily: 'Inter_700Bold', color: colors.foreground, marginBottom: 14 },
    modeRow: {
      flexDirection: 'row',
      backgroundColor: colors.input,
      borderRadius: colors.radius,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 3,
      marginBottom: 16,
    },
    modeTab: {
      flex: 1,
      paddingVertical: 8,
      alignItems: 'center',
      borderRadius: Math.max(2, colors.radius - 2),
    },
    modeTabActive: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
    },
    modeTabText: { fontSize: 12, fontFamily: 'Inter_600SemiBold', color: colors.mutedForeground },
    modeTabTextActive: { color: colors.foreground },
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

  if (emailCodeSent || signIn.status === 'needs_client_trust') {
    const isMfa = signIn.status === 'needs_client_trust' && !emailCodeSent;
    return (
      <ScrollView style={s.container} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <View style={s.brandRow}>
          <Text style={s.logo}>SEBS<Text style={s.logoAccent}>·</Text>SIGNALS</Text>
          <Text style={s.subtitle}>Enter the 6-digit code sent to {emailAddress.trim() || 'your email'}</Text>
        </View>
        <View style={s.card}>
          <Text style={s.title}>Verify Sign In</Text>
          <Text style={s.label}>Verification Code</Text>
          <TextInput
            style={s.input}
            value={code}
            onChangeText={setCode}
            placeholder="6-digit code"
            placeholderTextColor={colors.mutedForeground}
            keyboardType="numeric"
          />
          {errors.fields.code && <Text style={s.error}>{errors.fields.code.message}</Text>}
          {formError !== '' && <Text style={s.error}>{formError}</Text>}
          <Pressable
            style={[s.button, (!code.trim() || fetchStatus === 'fetching') && s.buttonDisabled]}
            onPress={isMfa ? handleVerifyMfa : handleVerifyEmailCode}
            disabled={!code.trim() || fetchStatus === 'fetching'}
          >
            {fetchStatus === 'fetching' && <ActivityIndicator color="#FFF" size="small" />}
            <Text style={s.buttonText}>Verify &amp; Continue</Text>
          </Pressable>
          <Pressable
            style={[s.secondaryBtn, { marginTop: 10 }]}
            onPress={() => (isMfa ? signIn.mfa.sendEmailCode() : signIn.emailCode.sendCode())}
          >
            <Text style={s.secondaryBtnText}>Resend code</Text>
          </Pressable>
          <Pressable style={[s.secondaryBtn, { marginTop: 8 }]} onPress={handleReset}>
            <Text style={s.secondaryBtnText}>Start over</Text>
          </Pressable>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <View style={s.brandRow}>
        <Text style={s.logo}>SEBS<Text style={s.logoAccent}>·</Text>SIGNALS</Text>
        <Text style={s.subtitle}>Sign in to access your trading terminal</Text>
      </View>

      <View style={s.card}>
        <Text style={s.title}>Log In</Text>

        <View style={s.modeRow}>
          <Pressable
            style={[s.modeTab, mode === 'password' && s.modeTabActive]}
            onPress={() => {
              setMode('password');
              setFormError('');
            }}
          >
            <Text style={[s.modeTabText, mode === 'password' && s.modeTabTextActive]}>
              Password
            </Text>
          </Pressable>
          <Pressable
            style={[s.modeTab, mode === 'email_code' && s.modeTabActive]}
            onPress={() => {
              setMode('email_code');
              setFormError('');
            }}
          >
            <Text style={[s.modeTabText, mode === 'email_code' && s.modeTabTextActive]}>
              Email Code
            </Text>
          </Pressable>
        </View>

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
        {errors.fields.identifier && <Text style={s.error}>{errors.fields.identifier.message}</Text>}

        {mode === 'password' && (
          <>
            <Text style={s.label}>Password</Text>
            <TextInput
              style={s.input}
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              placeholder="Enter password"
              placeholderTextColor={colors.mutedForeground}
            />
            {errors.fields.password && <Text style={s.error}>{errors.fields.password.message}</Text>}
          </>
        )}

        {formError !== '' && <Text style={s.error}>{formError}</Text>}

        {mode === 'password' ? (
          <Pressable
            style={[s.button, (!emailAddress || !password || fetchStatus === 'fetching') && s.buttonDisabled]}
            onPress={handlePasswordSubmit}
            disabled={!emailAddress || !password || fetchStatus === 'fetching'}
          >
            {fetchStatus === 'fetching' ? (
              <ActivityIndicator color="#FFF" size="small" />
            ) : (
              <Feather name="log-in" size={16} color="#FFF" />
            )}
            <Text style={s.buttonText}>Continue</Text>
          </Pressable>
        ) : (
          <Pressable
            style={[s.button, (!emailAddress || fetchStatus === 'fetching') && s.buttonDisabled]}
            onPress={handleSendEmailCode}
            disabled={!emailAddress || fetchStatus === 'fetching'}
          >
            {fetchStatus === 'fetching' ? (
              <ActivityIndicator color="#FFF" size="small" />
            ) : (
              <Feather name="mail" size={16} color="#FFF" />
            )}
            <Text style={s.buttonText}>Send Sign-In Code</Text>
          </Pressable>
        )}

        <View style={s.divider}>
          <View style={s.dividerLine} />
          <Text style={s.dividerText}>OR</Text>
          <View style={s.dividerLine} />
        </View>

        <Pressable
          style={[s.secondaryBtn, oauthLoading && s.buttonDisabled]}
          onPress={handleGoogleSignIn}
          disabled={oauthLoading}
        >
          <Feather name="globe" size={16} color={colors.foreground} />
          <Text style={s.secondaryBtnText}>Continue with Google</Text>
        </Pressable>

        <View style={s.linkRow}>
          <Text style={s.linkPrompt}>Need a standard account?</Text>
          <Link href={'/(auth)/sign-up' as Href}>
            <Text style={s.linkText}>Sign up</Text>
          </Link>
        </View>
      </View>
    </ScrollView>
  );
}
