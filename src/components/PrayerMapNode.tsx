import { Ionicons } from '@expo/vector-icons';
import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { GlassSurface } from '@/components/GlassSurface';
import { PrayerGlyph3D } from '@/components/Icons3D';
import { AppFonts } from '@/constants/fonts';
import { Radius } from '@/constants/theme';
import { useAppTheme } from '@/hooks/use-app-theme';
import { PrayerKey, PrayerMeta } from '@/types/zad';

export type NodeLockState = 'none' | 'future_prayer' | 'future_day';

interface PrayerMapNodeProps {
  prayer: PrayerMeta;
  timeLabelAr: string;
  completed: boolean;
  isCurrentFocus?: boolean;
  lockState: NodeLockState;
  labelSide: 'left' | 'right';
  onPress: () => void;
}

const PRAYER_PALETTES: Record<
  PrayerKey,
  { surface: string; sheen: string; ledge: string }
> = {
  fajr: { surface: '#146658', sheen: 'rgba(130, 232, 212, 0.22)', ledge: '#072A24' },
  dhuhr: { surface: '#0B4639', sheen: 'rgba(120, 224, 194, 0.22)', ledge: '#06261F' },
  asr: { surface: '#155D4D', sheen: 'rgba(235, 206, 134, 0.22)', ledge: '#072720' },
  maghrib: { surface: '#9B6B28', sheen: 'rgba(255, 226, 160, 0.26)', ledge: '#4E310D' },
  isha: { surface: '#0F434B', sheen: 'rgba(146, 218, 228, 0.2)', ledge: '#051A1E' },
};

const COMPLETED_SURFACE = '#0D5545';
const COMPLETED_SHEEN = 'rgba(244, 216, 136, 0.24)';
const COMPLETED_LEDGE = '#06271F';

function AnimatedStar({
  size,
  color,
  delay,
  completed,
  offsetY = 0,
}: {
  size: number;
  color: string;
  delay: number;
  completed: boolean;
  offsetY?: number;
}) {
  const starScale = useSharedValue(completed ? 1 : 0);

  useEffect(() => {
    if (completed) {
      starScale.set(0);
      starScale.set(
        withDelay(
          delay,
          withSequence(
            withSpring(1.32, { damping: 7, stiffness: 260 }),
            withSpring(1, { damping: 11, stiffness: 200 })
          )
        )
      );
    } else {
      starScale.set(0);
    }
  }, [completed, delay, starScale]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: offsetY }, { scale: starScale.value }],
    opacity: starScale.value,
  }));

  return (
    <Animated.View style={animStyle}>
      <Ionicons name="star" size={size} color={color} />
    </Animated.View>
  );
}

export function PrayerMapNode({
  prayer,
  timeLabelAr,
  completed,
  isCurrentFocus = false,
  lockState,
  labelSide,
  onPress,
}: PrayerMapNodeProps) {
  const { theme } = useAppTheme();

  const isLocked = lockState !== 'none';
  const scale = useSharedValue(1);
  const pressDepth = useSharedValue(0);
  const shakeX = useSharedValue(0);
  const floatY = useSharedValue(0);
  const pulseProgress = useSharedValue(0);

  // Subtle living beacon on the current actionable prayer
  useEffect(() => {
    if (isCurrentFocus && !completed && !isLocked) {
      floatY.set(
        withRepeat(
          withSequence(
            withTiming(-4, { duration: 1350, easing: Easing.inOut(Easing.sin) }),
            withTiming(2, { duration: 1350, easing: Easing.inOut(Easing.sin) })
          ),
          -1,
          true
        )
      );
      pulseProgress.set(0);
      pulseProgress.set(
        withRepeat(
          withTiming(1, { duration: 1900, easing: Easing.out(Easing.cubic) }),
          -1,
          false
        )
      );
    } else {
      floatY.set(withTiming(0, { duration: 240 }));
      pulseProgress.set(0);
    }
  }, [isCurrentFocus, completed, isLocked, floatY, pulseProgress]);

  useEffect(() => {
    if (completed) {
      scale.set(
        withSequence(
          withSpring(1.18, { damping: 8, stiffness: 250 }),
          withSpring(1, { damping: 11, stiffness: 180 })
        )
      );
    }
  }, [completed, scale]);

  const orbAnimStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: shakeX.value },
      { translateY: floatY.value },
      { scale: scale.value },
    ],
  }));

  const capPressStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: pressDepth.value }],
  }));

  const haloRingStyle = useAnimatedStyle(() => {
    const p = pulseProgress.value;
    return {
      opacity: isCurrentFocus && !completed && !isLocked ? (1 - p) * 0.55 : 0,
      transform: [{ scale: 0.92 + p * 0.62 }],
    };
  });

  const handlePressIn = () => {
    if (!isLocked) {
      pressDepth.set(withTiming(3.5, { duration: 75 }));
    }
  };

  const handlePressOut = () => {
    pressDepth.set(withSpring(0, { damping: 12, stiffness: 280 }));
  };

  const handlePress = () => {
    if (isLocked) {
      shakeX.set(
        withSequence(
          withTiming(-7, { duration: 48 }),
          withTiming(7, { duration: 48 }),
          withTiming(-5, { duration: 44 }),
          withTiming(5, { duration: 44 }),
          withTiming(0, { duration: 44 })
        )
      );
      onPress();
      return;
    }

    scale.set(
      withSequence(
        withTiming(0.88, { duration: 60 }),
        withSpring(1.12, { damping: 8, stiffness: 260 }),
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

  const palette = PRAYER_PALETTES[prayer.key];
  const orbSurface = isLocked
    ? theme.surfaceMuted
    : completed
      ? COMPLETED_SURFACE
      : palette.surface;

  const sheenColor = isLocked
    ? 'rgba(255, 255, 255, 0.14)'
    : completed
      ? COMPLETED_SHEEN
      : palette.sheen;

  const ledgeColor = isLocked
    ? theme.border
    : completed
      ? COMPLETED_LEDGE
      : palette.ledge;

  const ringBorderColor = isLocked
    ? theme.borderStrong
    : completed
      ? theme.gold
      : isCurrentFocus
        ? '#F3D785'
        : theme.gold;

  const statusText = completed
    ? 'مكتملة'
    : lockState === 'future_prayer'
      ? 'لم يحن وقتها'
      : lockState === 'future_day'
        ? 'يوم قادم'
        : isCurrentFocus
          ? `متاحة الآن • +${prayer.points}`
          : `+${prayer.points} نقطة`;

  return (
    <View style={styles.wrapper}>
      {/* Active Prayer Floating Callout Tag */}
      {isCurrentFocus && !completed && !isLocked ? (
        <View
          style={[
            styles.nowBadge,
            {
              backgroundColor: theme.gold,
              borderColor: theme.surface,
            },
          ]}>
          <Text style={styles.nowBadgeText}>الآن</Text>
        </View>
      ) : null}

      {/* Staggered Golden Stars on Completion */}
      {completed ? (
        <View style={styles.starsRow}>
          <AnimatedStar
            size={12}
            color={theme.gold}
            delay={40}
            completed={completed}
            offsetY={2}
          />
          <AnimatedStar
            size={16}
            color={theme.gold}
            delay={120}
            completed={completed}
          />
          <AnimatedStar
            size={12}
            color={theme.gold}
            delay={200}
            completed={completed}
            offsetY={2}
          />
        </View>
      ) : null}

      <View style={styles.nodeRow}>
        {/* Side Label Card */}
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
              completed && { borderColor: theme.gold, borderWidth: 1.2 },
              isCurrentFocus &&
                !completed &&
                !isLocked && {
                  borderColor: theme.primary,
                  borderWidth: 1.5,
                },
              isLocked && { opacity: 0.74 },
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
              ]}
              numberOfLines={1}>
              {statusText}
            </Text>
          </GlassSurface>
        </View>

        {/* Interactive 3D Medallion Node */}
        <Pressable
          onPress={handlePress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          accessibilityRole="button"
          accessibilityLabel={`صلاة ${prayer.nameAr} الساعة ${timeLabelAr} ${statusText}`}>
          <Animated.View style={[styles.orbContainer, orbAnimStyle]}>
            {/* Pulsing Radar Halo for Active Focus Prayer */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.pulseHalo,
                { borderColor: theme.gold, backgroundColor: theme.goldSoft },
                haloRingStyle,
              ]}
            />

            {/* 3D Pedestal Base */}
            <View
              style={[
                styles.medallionDepth,
                {
                  backgroundColor: ledgeColor,
                },
              ]}>
              <Animated.View style={[styles.capWrap, capPressStyle]}>
                <View
                  style={[
                    styles.outerRing,
                    {
                      backgroundColor: orbSurface,
                      borderColor: ringBorderColor,
                      borderWidth: isCurrentFocus && !completed ? 2.6 : 2,
                    },
                  ]}>
                  <View
                    pointerEvents="none"
                    style={[
                      styles.topSpecular,
                      { backgroundColor: sheenColor },
                    ]}
                  />
                  <PrayerGlyph3D
                    prayerKey={prayer.key}
                    state={glyphState}
                    size={30}
                  />
                </View>
              </Animated.View>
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
  nowBadge: {
    position: 'absolute',
    top: -22,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    zIndex: 8,
  },
  nowBadgeText: {
    fontFamily: AppFonts.bold,
    fontSize: 11,
    color: '#FFFFFF',
  },
  starsRow: {
    position: 'absolute',
    top: -19,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
    zIndex: 6,
  },
  nodeRow: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelAnchor: {
    position: 'absolute',
    width: 132,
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
    fontSize: 11,
    lineHeight: 16,
  },
  orbContainer: {
    width: 76,
    height: 78,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseHalo: {
    position: 'absolute',
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 2,
  },
  medallionDepth: {
    width: 74,
    height: 78,
    borderRadius: 37,
    paddingBottom: 5,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  capWrap: {
    width: 74,
    height: 73,
  },
  outerRing: {
    width: 74,
    height: 73,
    borderRadius: 37,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  topSpecular: {
    position: 'absolute',
    top: 4,
    width: 42,
    height: 13,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },
});
