import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import React from 'react';
import { Platform, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { Radius } from '@/constants/theme';
import { useAppTheme } from '@/hooks/use-app-theme';

interface GlassSurfaceProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  variant?: 'surface' | 'glass';
  intensity?: 'subtle' | 'regular' | 'strong';
  radius?: number;
  interactive?: boolean;
  tintColor?: string;
}

export function GlassSurface({
  children,
  style,
  variant = 'surface',
  intensity = 'regular',
  radius = Radius.lg,
  interactive = false,
  tintColor,
}: GlassSurfaceProps) {
  const { theme, isDark } = useAppTheme();

  if (variant === 'surface') {
    const bg =
      tintColor ??
      (intensity === 'subtle' ? theme.surfaceMuted : theme.surface);
    return (
      <View
        style={[
          styles.surfaceBase,
          {
            borderRadius: radius,
            backgroundColor: bg,
            borderColor: theme.border,
            shadowColor: theme.shadowColor,
            shadowOpacity: isDark ? 0.22 : 0.05,
          },
          style,
        ]}>
        {children}
      </View>
    );
  }

  const canUseNativeLiquidGlass =
    Platform.OS === 'ios' && isLiquidGlassAvailable();

  const fillColor =
    tintColor ??
    (intensity === 'strong'
      ? theme.glassFillStrong
      : intensity === 'subtle'
        ? theme.glassFillSubtle
        : theme.glassFill);

  const webGlassStyle: ViewStyle | undefined =
    Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(20px) saturate(140%)',
          WebkitBackdropFilter: 'blur(20px) saturate(140%)',
        } as unknown as ViewStyle)
      : undefined;

  if (canUseNativeLiquidGlass) {
    return (
      <GlassView
        glassEffectStyle={intensity === 'subtle' ? 'clear' : 'regular'}
        colorScheme={isDark ? 'dark' : 'light'}
        isInteractive={interactive}
        tintColor={tintColor}
        style={[
          styles.glassBase,
          {
            borderRadius: radius,
            borderColor: theme.glassBorder,
            shadowColor: theme.shadowColor,
          },
          style,
        ]}>
        {children}
      </GlassView>
    );
  }

  return (
    <View
      style={[
        styles.glassBase,
        {
          borderRadius: radius,
          backgroundColor: fillColor,
          borderColor: theme.glassBorder,
          shadowColor: theme.shadowColor,
          shadowOpacity: isDark ? 0.28 : 0.07,
        },
        webGlassStyle,
        style,
      ]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  surfaceBase: {
    borderWidth: 1,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    elevation: 2,
  },
  glassBase: {
    borderWidth: 1,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 16,
    elevation: 4,
  },
});
