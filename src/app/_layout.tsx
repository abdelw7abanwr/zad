import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DynamicIslandNotice } from '@/components/DynamicIslandNotice';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useZadStore } from '@/store/useZadStore';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const { theme, isDark } = useAppTheme();

  const hydrate = useZadStore((state) => state.hydrate);
  const isHydrated = useZadStore((state) => state.isHydrated);

  const [fontsLoaded, fontError] = useFonts({
    BalooBhaijaan2_400Regular: require('@/assets/fonts/BalooBhaijaan2_400Regular.ttf'),
    BalooBhaijaan2_500Medium: require('@/assets/fonts/BalooBhaijaan2_500Medium.ttf'),
    BalooBhaijaan2_600SemiBold: require('@/assets/fonts/BalooBhaijaan2_600SemiBold.ttf'),
    BalooBhaijaan2_700Bold: require('@/assets/fonts/BalooBhaijaan2_700Bold.ttf'),
    BalooBhaijaan2_800ExtraBold: require('@/assets/fonts/BalooBhaijaan2_800ExtraBold.ttf'),
    ScheherazadeNew_400Regular: require('@/assets/fonts/ScheherazadeNew_400Regular.ttf'),
    ScheherazadeNew_700Bold: require('@/assets/fonts/ScheherazadeNew_700Bold.ttf'),
  });

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    if ((fontsLoaded || fontError) && isHydrated) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError, isHydrated]);

  if ((!fontsLoaded && !fontError) || !isHydrated) {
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
            <Stack.Screen name="(tabs)" />
          </Stack>
          <DynamicIslandNotice />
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
