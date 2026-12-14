import { Image } from 'expo-image';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/hooks/use-app-theme';

const MAP_WORLD_LIGHT = require('@/assets/images/map-world-light.jpg');
const MAP_WORLD_DARK = require('@/assets/images/map-world-dark.jpg');

export function AuroraBackdrop() {
  const { theme, isDark } = useAppTheme();

  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: theme.background }]}>
      <Image
        source={isDark ? MAP_WORLD_DARK : MAP_WORLD_LIGHT}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        cachePolicy="memory-disk"
        alt=""
        accessible={false}
      />
      <View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: isDark
              ? 'rgba(7, 22, 18, 0.38)'
              : 'rgba(250, 246, 234, 0.32)',
          },
        ]}
      />
    </View>
  );
}
