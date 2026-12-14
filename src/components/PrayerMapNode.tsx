import { Ionicons } from '@expo/vector-icons';
import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { GlassSurface } from '@/components/GlassSurface';
import { PrayerGlyph3D } from '@/components/Icons3D';
import { AppFonts } from '@/constants/fonts';
import { Radius } from '@/constants/theme';
import { useAppTheme } from '@/hooks/use-app-theme';
import { PrayerMeta } from '@/types/zad';

export type NodeLockState = 'none' | 'future_prayer' | 'future_day';

interface PrayerMapNodeProps {
  prayer: PrayerMeta;
  timeLabelAr: string;
  completed: boolean;
  lockState: NodeLockState;
  labelSide: 'left' | 'right';
  onPress: () => void;
}

export function PrayerMapNode({
  prayer,
  timeLabelAr,
  completed,
  lockState,
  labelSide,
  onPress,
}: PrayerMapNodeProps) {
  const { theme } = useAppTheme();

  const isLocked = lockState !== 'none';
  const scale = useSharedValue(1);
  const shakeX = useSharedValue(0);

  useEffect(() => {
    if (completed) {
      scale.set(
        withSequence(
          withSpring(1.16, { damping: 9, stiffness: 240 }),
          withSpring(1, { damping: 12, stiffness: 180 })
        )
      );
    }
  }, [completed, scale]);

  const orbAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }, { scale: scale.value }],
  }));

  const handlePress = () => {
    if (isLocked) {
      shakeX.set(
        withSequence(
          withTiming(-6, { duration: 50 }),
          withTiming(6, { duration: 50 }),
          withTiming(-4, { duration: 45 }),
          withTiming(4, { duration: 45 }),
          withTiming(0, { duration: 45 })
        )
      );
      onPress();
      return;
    }

    scale.set(
      withSequence(
        withTiming(0.88, { duration: 65 }),
        withSpring(1.1, { damping: 9, stiffness: 240 }),
        withSpring(1, { damping: 12 })
      )
    );
    onPress();
  };

  const glyphState =
    lockState === 'future_day'
      ? 'future_day'
      : lockState === 'future_prayer'
        ? 'future_prayer'
        : completed
          ? 'completed'
          : 'available';

  const orbBg = isLocked ? theme.surfaceMuted : theme.primary;
  const orbBorder = isLocked
    ? theme.borderStrong
    : completed
      ? theme.gold
      : theme.gold;

  const statusText = completed
    ? 'مكتملة'
    : lockState === 'future_prayer'
      ? 'لم يحن وقتها'
      : lockState === 'future_day'
        ? 'يوم قادم'
        : `+${prayer.points} نقطة`;

  return (
    <View style={styles.wrapper}>
      {completed ? (
        <View style={styles.starsRow}>
          <Ionicons
            name="star"
            size={11}
            color={theme.gold}
            style={styles.starLeft}
          />
          <Ionicons name="star" size={14} color={theme.gold} />
          <Ionicons
            name="star"
            size={11}
            color={theme.gold}
            style={styles.starRight}
          />
        </View>
      ) : null}

      <View style={styles.nodeRow}>
        <View
          style={[
            styles.labelAnchor,
            labelSide === 'left' ? styles.labelLeft : styles.labelRight,
          ]}>
          <GlassSurface
            variant="surface"
            radius={Radius.md}
            style={[
              styles.labelCard,
              completed && { borderColor: theme.gold },
              isLocked && { opacity: 0.78 },
            ]}>
            <Text style={[styles.prayerName, { color: theme.textPrimary }]}>
              {prayer.nameAr}
            </Text>
            <Text style={[styles.timeText, { color: theme.textSecondary }]}>
              {timeLabelAr}
            </Text>
            <Text
              style={[
                styles.statusText,
                {
                  color: completed
                    ? theme.primary
                    : isLocked
                      ? theme.textMuted
                      : theme.gold,
                },
              ]}>
              {statusText}
            </Text>
          </GlassSurface>
        </View>

        <Pressable
          onPress={handlePress}
          accessibilityRole="button"
          accessibilityLabel={`صلاة ${prayer.nameAr} الساعة ${timeLabelAr} ${statusText}`}>
          <Animated.View style={[styles.orbContainer, orbAnimStyle]}>
            <View
              style={[
                styles.medallionDepth,
                {
                  backgroundColor: isLocked
                    ? theme.border
                    : theme.isDark
                      ? '#102413'
                      : '#274919',
                },
              ]}>
              <View
                style={[
                  styles.outerRing,
                  {
                    backgroundColor: orbBg,
                    borderColor: orbBorder,
                  },
                ]}>
                <View pointerEvents="none" style={styles.topSpecular} />
                <PrayerGlyph3D
                  prayerKey={prayer.key}
                  state={glyphState}
                  size={30}
                />
              </View>
            </View>
          </Animated.View>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  starsRow: {
    position: 'absolute',
    top: -17,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
    zIndex: 5,
  },
  starLeft: {
    transform: [{ translateY: 2 }],
  },
  starRight: {
    transform: [{ translateY: 2 }],
  },
  nodeRow: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelAnchor: {
    position: 'absolute',
    width: 124,
    zIndex: 4,
  },
  labelLeft: {
    right: 84,
  },
  labelRight: {
    left: 84,
  },
  labelCard: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    alignItems: 'center',
    gap: 2,
  },
  prayerName: {
    fontFamily: AppFonts.bold,
    fontSize: 15,
    lineHeight: 20,
  },
  timeText: {
    fontFamily: AppFonts.medium,
    fontSize: 12,
    lineHeight: 16,
  },
  statusText: {
    fontFamily: AppFonts.semiBold,
    fontSize: 12,
    lineHeight: 16,
  },
  orbContainer: {
    width: 74,
    height: 76,
    alignItems: 'center',
    justifyContent: 'center',
  },
  medallionDepth: {
    width: 72,
    height: 75,
    borderRadius: 36,
    paddingBottom: 4,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  outerRing: {
    width: 72,
    height: 71,
    borderRadius: 36,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  topSpecular: {
    position: 'absolute',
    top: 3,
    width: 40,
    height: 12,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
});
