import React, { useEffect } from 'react';
import { Appearance, View, Text, ActivityIndicator } from 'react-native';
import { ClerkProvider, ClerkLoaded, ClerkLoading } from '@clerk/expo';
import { tokenCache } from '@clerk/expo/token-cache';
import { publishableKeyFromHost } from '@clerk/shared/keys';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { Feather } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { setBaseUrl } from '@workspace/api-client-react';
import { useColors } from '@/hooks/useColors';
import { initExchangeRate } from '@/utils/currency';

// Sebs Signals is dark-only — override any device light-mode preference
Appearance.setColorScheme?.('dark');

// Point the API client at our dev/prod server
const domain = process.env.EXPO_PUBLIC_DOMAIN || '';
if (domain) {
  setBaseUrl(`https://${domain}`);
}

const publishableKey =
  publishableKeyFromHost(
    domain,
    process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY || '',
  ) || '';

const proxyUrl = process.env.EXPO_PUBLIC_CLERK_PROXY_URL || undefined;

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

function RootLayoutNav() {
  const colors = useColors();
  return (
    <Stack
      screenOptions={{
        headerBackTitle: 'Back',
        headerStyle: { backgroundColor: colors.card },
        headerTintColor: colors.foreground,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen
        name="strategy/new"
        options={{
          title: 'New Strategy',
          presentation: 'modal',
          headerStyle: { backgroundColor: colors.card },
          headerTintColor: colors.foreground,
        }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    ...Feather.font,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SystemUI.setBackgroundColorAsync('#0D0D0D');
      SplashScreen.hideAsync();
      initExchangeRate();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  if (!publishableKey) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: '#0D0D0D',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
        }}
      >
        <Text
          style={{
            color: '#F7F7F7',
            fontSize: 16,
            fontFamily: 'Inter_600SemiBold',
            textAlign: 'center',
          }}
        >
          Authentication is not configured for this build.
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <ClerkProvider
          publishableKey={publishableKey}
          tokenCache={tokenCache}
          proxyUrl={proxyUrl}
        >
          <ClerkLoading>
            <View
              style={{
                flex: 1,
                backgroundColor: '#0D0D0D',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ActivityIndicator size="large" color="#E82126" />
            </View>
          </ClerkLoading>
          <ClerkLoaded>
            <QueryClientProvider client={queryClient}>
              <GestureHandlerRootView style={{ flex: 1 }}>
                <KeyboardProvider>
                  <RootLayoutNav />
                </KeyboardProvider>
              </GestureHandlerRootView>
            </QueryClientProvider>
          </ClerkLoaded>
        </ClerkProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
