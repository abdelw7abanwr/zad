import { Image } from 'expo-image';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppFonts } from '@/constants/fonts';
import { useAppTheme } from '@/hooks/use-app-theme';

const MAP_WORLD_DARK = require('@/assets/images/map-world-dark.jpg');
const MAP_WORLD_LIGHT = require('@/assets/images/map-world-light.jpg');
const APP_ICON_3D = require('@/assets/images/icon.png');

export function AnimatedSplashOverlay() {
  const { isDark } = useAppTheme();
  const insets = useSafeAreaInsets();

  const [mounted, setMounted] = useState(true);
  const [exiting, setExiting] = useState(false);

  const rootOpacity = useSharedValue(1);
  const iconScale = useSharedValue(0.74);
  const iconOpacity = useSharedValue(0);
  const haloScale = useSharedValue(0.9);
  const textOpacity = useSharedValue(0);
  const textTranslateY = useSharedValue(16);

  useEffect(() => {
    iconOpacity.set(withTiming(1, { duration: 360 }));
    iconScale.set(withSpring(1, { damping: 12, stiffness: 170 }));

    haloScale.set(
      withRepeat(
        withSequence(
          withTiming(1.16, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.94, { duration: 1100, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );

    textOpacity.set(withDelay(220, withTiming(1, { duration: 420 })));
    textTranslateY.set(
      withDelay(
        220,
        withTiming(0, { duration: 420, easing: Easing.out(Easing.cubic) })
      )
    );

    const fadeTimer = setTimeout(() => {
      setExiting(true);
      rootOpacity.set(
        withTiming(0, { duration: 420, easing: Easing.inOut(Easing.quad) })
      );
    }, 1550);

    const removeTimer = setTimeout(() => {
      setMounted(false);
    }, 2020);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(removeTimer);
    };
  }, [
    haloScale,
    iconOpacity,
    iconScale,
    rootOpacity,
    textOpacity,
    textTranslateY,
  ]);

  const rootStyle = useAnimatedStyle(() => ({
    opacity: rootOpacity.value,
  }));

  const iconStyle = useAnimatedStyle(() => ({
    opacity: iconOpacity.value,
    transform: [{ scale: iconScale.value }],
  }));

  const haloStyle = useAnimatedStyle(() => ({
    transform: [{ scale: haloScale.value }],
  }));

  const textStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
    transform: [{ translateY: textTranslateY.value }],
  }));

  if (!mounted) return null;

  return (
    <Animated.View
      pointerEvents={exiting ? 'none' : 'auto'}
      style={[StyleSheet.absoluteFill, styles.container, rootStyle]}>
      <Image
        source={isDark ? MAP_WORLD_DARK : MAP_WORLD_LIGHT}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        alt=""
        accessible={false}
      />
      <View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: isDark
              ? 'rgba(5, 24, 19, 0.78)'
              : 'rgba(8, 48, 39, 0.72)',
          },
        ]}
      />

      <View style={styles.centerBlock}>
        <View style={styles.iconStage}>
          <Animated.View style={[styles.goldenHalo, haloStyle]} />
          <Animated.View style={[styles.iconPedestal, iconStyle]}>
            <View style={styles.iconGoldFrame}>
              <Image
                source={APP_ICON_3D}
                style={styles.iconImage}
                contentFit="cover"
                alt="شعار تطبيق زاد"
                accessibilityLabel="شعار تطبيق زاد"
              />
            </View>
          </Animated.View>
        </View>

        <Animated.View style={[styles.brandCopy, textStyle]}>
          <Text style={styles.brandTitle}>زاد</Text>
          <Text style={styles.brandSubtitle}>
            رفيقك اليومي للصلاة والمصحف والأذكار
          </Text>
        </Animated.View>
      </View>

      <Animated.View
        style={[
          styles.footerWrap,
          { bottom: insets.bottom + 28 },
          textStyle,
        ]}>
        <Text style={styles.footerSadaqah}>
          صدقة جارية عن روح المطور ووالديه
        </Text>
        <Text style={styles.footerBrand}>olovix.com</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    zIndex: 120,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#083A2E',
  },
  centerBlock: {
    alignItems: 'center',
    gap: 20,
    paddingHorizontal: 28,
  },
  iconStage: {
    width: 164,
    height: 164,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goldenHalo: {
    position: 'absolute',
    width: 158,
    height: 158,
    borderRadius: 79,
    backgroundColor: 'rgba(242, 213, 131, 0.16)',
    borderWidth: 1.5,
    borderColor: 'rgba(242, 213, 131, 0.35)',
  },
  iconPedestal: {
    width: 128,
    height: 134,
    borderRadius: 34,
    backgroundColor: '#6E4F19',
    paddingBottom: 7,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  iconGoldFrame: {
    width: 128,
    height: 128,
    borderRadius: 33,
    borderWidth: 3,
    borderColor: '#F2D583',
    overflow: 'hidden',
    backgroundColor: '#0B4639',
  },
  iconImage: {
    width: '100%',
    height: '100%',
  },
  brandCopy: {
    alignItems: 'center',
    gap: 4,
  },
  brandTitle: {
    fontFamily: AppFonts.extraBold,
    fontSize: 40,
    lineHeight: 52,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  brandSubtitle: {
    fontFamily: AppFonts.semiBold,
    fontSize: 15,
    lineHeight: 24,
    color: '#F2E5C4',
    textAlign: 'center',
  },
  footerWrap: {
    position: 'absolute',
    alignItems: 'center',
    gap: 4,
  },
  footerSadaqah: {
    fontFamily: AppFonts.medium,
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.78)',
  },
  footerBrand: {
    fontFamily: AppFonts.bold,
    fontSize: 13,
    color: '#F2D583',
    letterSpacing: 0.6,
  },
});
