import { MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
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

  const scaleX = useSharedValue(0.36);
  const scaleY = useSharedValue(0.62);
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(-14);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!notice) {
      opacity.set(withTiming(0, { duration: 140 }));
      scaleX.set(withTiming(0.42, { duration: 150 }));
      scaleY.set(withTiming(0.68, { duration: 150 }));
      translateY.set(withTiming(-12, { duration: 150 }));
      return;
    }

    if (timerRef.current) clearTimeout(timerRef.current);

    // Reset to compact island center then spring-expand like iPhone Dynamic Island
    scaleX.set(0.36);
    scaleY.set(0.62);
    translateY.set(-10);
    opacity.set(0);

    opacity.set(withTiming(1, { duration: 150 }));
    scaleX.set(withSpring(1, { damping: 15, stiffness: 260 }));
    scaleY.set(withSpring(1, { damping: 16, stiffness: 260 }));
    translateY.set(withSpring(0, { damping: 16, stiffness: 250 }));

    timerRef.current = setTimeout(() => {
      opacity.set(withTiming(0, { duration: 180 }));
      scaleX.set(withTiming(0.45, { duration: 180 }));
      scaleY.set(withTiming(0.7, { duration: 180 }));
      translateY.set(withTiming(-10, { duration: 180 }));
      setTimeout(() => {
        dismissIslandNotice();
      }, 190);
    }, 3400);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [notice, dismissIslandNotice, opacity, scaleX, scaleY, translateY]);

  const islandAnimStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { translateY: translateY.value },
      { scaleX: scaleX.value },
      { scaleY: scaleY.value },
    ],
  }));

  if (!notice) return null;

  const isLocked = notice.variant === 'locked';
  const isBonus = notice.variant === 'bonus';
  const accentColor = isLocked ? '#E0B54F' : '#DEC074';
  const pillTop =
    Platform.OS === 'ios' ? Math.max(insets.top - 8, 10) : insets.top + 8;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.host, { top: pillTop }]}>
      <Animated.View style={[styles.islandOuter, islandAnimStyle]}>
        <Pressable
          accessibilityRole="alert"
          onPress={() => {
            playSound('tap');
            dismissIslandNotice();
          }}
          style={[
            styles.islandCapsule,
            {
              borderColor: isBonus
                ? 'rgba(222, 192, 116, 0.55)'
                : 'rgba(255, 255, 255, 0.16)',
            },
          ]}>
          {/* Left Points / Status Pill */}
          <View
            style={[
              styles.badgePill,
              {
                backgroundColor: isLocked
                  ? 'rgba(224, 181, 79, 0.18)'
                  : 'rgba(47, 168, 137, 0.24)',
              },
            ]}>
            {typeof notice.points === 'number' && notice.points > 0 ? (
              <>
                <MaterialCommunityIcons
                  name={isBonus ? 'trophy-award' : 'star-circle'}
                  size={17}
                  color={accentColor}
                />
                <Text style={[styles.pointsNum, { color: accentColor }]}>
                  +{notice.points}
                </Text>
              </>
            ) : (
              <MaterialCommunityIcons
                name="clock-outline"
                size={18}
                color={accentColor}
              />
            )}
          </View>

          {/* Right Arabic Text */}
          <View style={styles.textCol}>
            <Text style={styles.title} numberOfLines={1}>
              {notice.title}
            </Text>
            <Text style={styles.body} numberOfLines={1}>
              {notice.body}
            </Text>
          </View>

          {/* Subtle Emerald Indicator Dot/Icon */}
          <View
            style={[
              styles.leadingDotWrap,
              {
                backgroundColor: isLocked
                  ? 'rgba(224, 181, 79, 0.20)'
                  : 'rgba(11, 70, 57, 0.85)',
              },
            ]}>
            <MaterialCommunityIcons
              name={
                isLocked
                  ? 'lock-outline'
                  : isBonus
                    ? 'crown'
                    : 'check-decagram'
              }
              size={16}
              color={isLocked ? '#E0B54F' : '#DEC074'}
            />
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 100,
    alignItems: 'center',
  },
  islandOuter: {
    width: '100%',
    maxWidth: 368,
    alignItems: 'center',
  },
  islandCapsule: {
    width: '100%',
    minHeight: 54,
    backgroundColor: '#070B0A',
    borderRadius: 30,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.36,
    shadowRadius: 20,
    elevation: 14,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  pointsNum: {
    fontFamily: AppFonts.bold,
    fontSize: 14,
  },
  textCol: {
    flex: 1,
    alignItems: 'flex-end',
    gap: 1,
  },
  title: {
    fontFamily: AppFonts.bold,
    fontSize: 13,
    color: '#FAF7EE',
    textAlign: 'right',
  },
  body: {
    fontFamily: AppFonts.regular,
    fontSize: 11,
    color: '#B5C5BF',
    textAlign: 'right',
  },
  leadingDotWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
