import { MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppFonts } from '@/constants/fonts';
import { playSound } from '@/services/soundService';
import { useZadStore } from '@/store/useZadStore';

export function DynamicIslandNotice() {
  const insets = useSafeAreaInsets();
  const notice = useZadStore((state) => state.islandNotice);
  const dismissIslandNotice = useZadStore((state) => state.dismissIslandNotice);

  const opacity = useSharedValue(0);
  const translateY = useSharedValue(-18);
  const scale = useSharedValue(0.96);

  const autoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    if (clearTimerRef.current) clearTimeout(clearTimerRef.current);

    if (!notice) {
      opacity.set(0);
      translateY.set(-18);
      scale.set(0.96);
      return;
    }

    // Calm, smooth iOS-style glide down with zero text stretching
    opacity.set(0);
    translateY.set(-16);
    scale.set(0.96);

    opacity.set(
      withTiming(1, { duration: 240, easing: Easing.out(Easing.cubic) })
    );
    translateY.set(
      withTiming(0, { duration: 280, easing: Easing.out(Easing.cubic) })
    );
    scale.set(
      withTiming(1, { duration: 260, easing: Easing.out(Easing.cubic) })
    );

    autoTimerRef.current = setTimeout(() => {
      opacity.set(
        withTiming(0, { duration: 240, easing: Easing.in(Easing.quad) })
      );
      translateY.set(
        withTiming(-12, { duration: 240, easing: Easing.in(Easing.quad) })
      );
      scale.set(
        withTiming(0.97, { duration: 240, easing: Easing.in(Easing.quad) })
      );
      clearTimerRef.current = setTimeout(() => {
        dismissIslandNotice();
      }, 250);
    }, 2800);

    return () => {
      if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
      if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
    };
  }, [notice, dismissIslandNotice, opacity, scale, translateY]);

  const islandAnimStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }, { scale: scale.value }],
  }));

  if (!notice) return null;

  const isLocked = notice.variant === 'locked';
  const isBonus = notice.variant === 'bonus';
  const pillTop =
    Platform.OS === 'ios' ? Math.max(insets.top + 4, 12) : insets.top + 10;

  return (
    <View pointerEvents="box-none" style={[styles.host, { top: pillTop }]}>
      <Animated.View style={[styles.islandOuter, islandAnimStyle]}>
        <Pressable
          accessibilityRole="alert"
          onPress={() => {
            playSound('tap');
            dismissIslandNotice();
          }}
          style={styles.islandCapsule}>
          {/* Left Compact Gold Points or Clock Pill */}
          <View style={styles.leftBadge}>
            {typeof notice.points === 'number' && notice.points > 0 ? (
              <>
                <MaterialCommunityIcons
                  name={isBonus ? 'trophy-award' : 'star-circle'}
                  size={16}
                  color="#DEC074"
                />
                <Text style={styles.pointsNum}>+{notice.points}</Text>
              </>
            ) : (
              <MaterialCommunityIcons
                name="clock-outline"
                size={17}
                color="#DEC074"
              />
            )}
          </View>

          {/* Right Clean Arabic Text */}
          <View style={styles.textCol}>
            <Text style={styles.title} numberOfLines={1}>
              {notice.title}
            </Text>
            <Text style={styles.body} numberOfLines={1}>
              {notice.body}
            </Text>
          </View>

          {!isLocked ? (
            <MaterialCommunityIcons
              name={isBonus ? 'crown' : 'check-decagram'}
              size={18}
              color="#58B598"
            />
          ) : null}
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: 20,
    right: 20,
    zIndex: 100,
    alignItems: 'center',
  },
  islandOuter: {
    width: '100%',
    maxWidth: 332,
    alignItems: 'center',
  },
  islandCapsule: {
    width: '100%',
    minHeight: 48,
    backgroundColor: '#0E1513',
    borderRadius: 26,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    paddingVertical: 8,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.24,
    shadowRadius: 14,
    elevation: 10,
  },
  leftBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(222, 192, 116, 0.14)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  pointsNum: {
    fontFamily: AppFonts.bold,
    fontSize: 13,
    color: '#DEC074',
  },
  textCol: {
    flex: 1,
    alignItems: 'flex-end',
  },
  title: {
    fontFamily: AppFonts.bold,
    fontSize: 13,
    lineHeight: 18,
    color: '#F5F4EE',
    textAlign: 'right',
  },
  body: {
    fontFamily: AppFonts.regular,
    fontSize: 11,
    lineHeight: 16,
    color: '#A7B8B2',
    textAlign: 'right',
  },
});
