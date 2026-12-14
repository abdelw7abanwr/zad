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
      (intensity === 'subtle'
        ? theme.surfaceMuted
        : isDark
          ? 'rgba(11, 33, 27, 0.94)'
          : 'rgba(255, 252, 245, 0.96)');
    const borderCol = isDark
      ? 'rgba(222, 192, 116, 0.22)'
      : 'rgba(184, 146, 62, 0.28)';
    const ledgeCol = isDark ? '#04120F' : '#D3C7AE';

    return (
      <View
        style={[
          styles.surfaceBase,
          {
            borderRadius: radius,
            backgroundColor: bg,
            borderColor: borderCol,
            borderBottomColor: ledgeCol,
            shadowColor: theme.shadowColor,
            shadowOpacity: isDark ? 0.3 : 0.1,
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
          borderBottomColor: isDark ? '#04120F' : '#CFC3AA',
          shadowColor: theme.shadowColor,
          shadowOpacity: isDark ? 0.32 : 0.12,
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
    borderWidth: 1.4,
    borderBottomWidth: 3.8,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    elevation: 4,
  },
  glassBase: {
    borderWidth: 1.3,
    borderBottomWidth: 3.2,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 16,
    elevation: 5,
  },
});
