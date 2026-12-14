import { Tabs } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import React from 'react';
import { Platform } from 'react-native';

import { GlassTabBar } from '@/components/GlassTabBar';
import { AppFonts } from '@/constants/fonts';
import { useAppTheme } from '@/hooks/use-app-theme';

export default function TabsLayout() {
  const { theme, isDark } = useAppTheme();

  if (Platform.OS === 'ios') {
    return (
      <NativeTabs
        tintColor={theme.primary}
        blurEffect={isDark ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight'}
        minimizeBehavior="onScrollDown"
        labelStyle={{
          default: {
            fontFamily: AppFonts.medium,
            fontSize: 11,
            color: theme.textMuted,
          },
          selected: {
            fontFamily: AppFonts.bold,
            fontSize: 11,
            color: theme.primary,
          },
        }}
        iconColor={{
          default: theme.textMuted,
          selected: theme.primary,
        }}>
        <NativeTabs.Trigger name="map">
          <NativeTabs.Trigger.Icon sf={{ default: 'map', selected: 'map.fill' }} />
          <NativeTabs.Trigger.Label>الخريطة</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>

        <NativeTabs.Trigger name="quran">
          <NativeTabs.Trigger.Icon sf={{ default: 'book', selected: 'book.fill' }} />
          <NativeTabs.Trigger.Label>المصحف</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>

        <NativeTabs.Trigger name="adhkar">
          <NativeTabs.Trigger.Icon
            sf={{ default: 'heart.text.square', selected: 'heart.text.square.fill' }}
          />
          <NativeTabs.Trigger.Label>الأذكار</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>

        <NativeTabs.Trigger name="profile">
          <NativeTabs.Trigger.Icon
            sf={{ default: 'person.crop.circle', selected: 'person.crop.circle.fill' }}
          />
          <NativeTabs.Trigger.Label>حسابي</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      </NativeTabs>
    );
  }

  return (
    <Tabs
      tabBar={(props) => <GlassTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}>
      <Tabs.Screen name="map" options={{ title: 'الخريطة' }} />
      <Tabs.Screen name="quran" options={{ title: 'المصحف' }} />
      <Tabs.Screen name="adhkar" options={{ title: 'الأذكار' }} />
      <Tabs.Screen name="profile" options={{ title: 'الملف الشخصي' }} />
    </Tabs>
  );
}
