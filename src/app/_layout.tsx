import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AnimatedSplashOverlay } from '@/components/AnimatedSplashOverlay';
import { DynamicIslandNotice } from '@/components/DynamicIslandNotice';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useZadStore } from '@/store/useZadStore';
import { useAuthSyncStore } from '@/sync/syncEngine';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const { theme, isDark } = useAppTheme();

  const hydrate = useZadStore((state) => state.hydrate);
  const isHydrated = useZadStore((state) => state.isHydrated);
  const initAuthSync = useAuthSyncStore((state) => state.initialize);
  const isAuthSyncReady = useAuthSyncStore((state) => state.initialized);

  const [fontsLoaded, fontError] = useFonts({
    BalooBhaijaan2_400Regular: require('@/assets/fonts/BalooBhaijaan2_400Regular.ttf'),
    BalooBhaijaan2_500Medium: require('@/assets/fonts/BalooBhaijaan2_500Medium.ttf'),
    BalooBhaijaan2_600SemiBold: require('@/assets/fonts/BalooBhaijaan2_600SemiBold.ttf'),
    BalooBhaijaan2_700Bold: require('@/assets/fonts/BalooBhaijaan2_700Bold.ttf'),
    BalooBhaijaan2_800ExtraBold: require('@/assets/fonts/BalooBhaijaan2_800ExtraBold.ttf'),
    UthmanicHafs: require('@/assets/fonts/UthmanicHafs.ttf'),
  });

  useEffect(() => {
    void (async () => {
      await hydrate();
      await initAuthSync();
    })();
  }, [hydrate, initAuthSync]);

  useEffect(() => {
    if ((fontsLoaded || fontError) && isHydrated && isAuthSyncReady) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError, isHydrated, isAuthSyncReady]);

  if ((!fontsLoaded && !fontError) || !isHydrated || !isAuthSyncReady) {
    return null;
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ThemeProvider value={isDark ? DarkTheme : DefaultTheme}>
          <StatusBar style={isDark ? 'light' : 'dark'} />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: theme.background },
              animation: 'fade',
            }}>
            <Stack.Screen name="index" />
            <Stack.Screen
              name="register"
              options={{ animation: 'slide_from_left' }}
            />
            <Stack.Screen
              name="qr-login"
              options={{ animation: 'slide_from_left' }}
            />
            <Stack.Screen
              name="recovery-card"
              options={{ animation: 'fade' }}
            />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="terms" options={{ animation: 'slide_from_left' }} />
            <Stack.Screen
              name="usage-policy"
              options={{ animation: 'slide_from_left' }}
            />
          </Stack>
          <DynamicIslandNotice />
          <AnimatedSplashOverlay />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
