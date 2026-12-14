import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassSurface } from '@/components/GlassSurface';
import { AppFonts } from '@/constants/fonts';
import { Radius, Spacing } from '@/constants/theme';
import { useAppTheme } from '@/hooks/use-app-theme';
import { playSound } from '@/services/soundService';

type TabsBarProps = Parameters<
  NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>
>[0];

const TAB_CONFIG: Record<
  string,
  {
    label: string;
    activeIcon: keyof typeof Ionicons.glyphMap;
    inactiveIcon: keyof typeof Ionicons.glyphMap;
  }
> = {
  map: {
    label: 'الخريطة',
    activeIcon: 'compass',
    inactiveIcon: 'compass-outline',
  },
  quran: {
    label: 'المصحف',
    activeIcon: 'book',
    inactiveIcon: 'book-outline',
  },
  adhkar: {
    label: 'الأذكار',
    activeIcon: 'heart',
    inactiveIcon: 'heart-outline',
  },
  profile: {
    label: 'حسابي',
    activeIcon: 'person',
    inactiveIcon: 'person-outline',
  },
};

export function GlassTabBar({ state, emitter, navigateToTab }: TabsBarProps) {
  const insets = useSafeAreaInsets();
  const { theme } = useAppTheme();

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        { paddingBottom: Math.max(insets.bottom, Spacing.md) },
      ]}>
      <GlassSurface
        variant="glass"
        intensity="strong"
        radius={Radius.xl}
        interactive
        style={styles.pillBar}>
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const config = TAB_CONFIG[route.name] ?? {
            label: route.name,
            activeIcon: 'ellipse',
            inactiveIcon: 'ellipse-outline',
          };

          const onPress = () => {
            if (!isFocused) {
              playSound('tab');
            }
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={config.label}
              accessibilityState={{ selected: isFocused }}
              onPress={onPress}
              style={({ pressed }) => [
                styles.tabItem,
                isFocused && { backgroundColor: theme.primarySoft },
                pressed && { opacity: 0.78 },
              ]}>
              <Ionicons
                name={isFocused ? config.activeIcon : config.inactiveIcon}
                size={21}
                color={isFocused ? theme.primary : theme.textMuted}
              />
              <Text
                style={[
                  styles.tabLabel,
                  {
                    color: isFocused ? theme.primary : theme.textMuted,
                    fontFamily: isFocused ? AppFonts.bold : AppFonts.medium,
                  },
                ]}>
                {config.label}
              </Text>
            </Pressable>
          );
        })}
      </GlassSurface>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    zIndex: 40,
  },
  pillBar: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 6,
    gap: Spacing.xs,
    width: '100%',
    maxWidth: 420,
  },
  tabItem: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: 6,
    paddingHorizontal: 4,
    borderRadius: Radius.lg,
  },
  tabLabel: {
    fontSize: 12,
    lineHeight: 16,
  },
});
