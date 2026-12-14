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

import { GlassSurface } from '@/components/GlassSurface';
import { AppFonts } from '@/constants/fonts';
import { Radius } from '@/constants/theme';
import { useAppTheme } from '@/hooks/use-app-theme';

const MAP_WORLD_DARK = require('@/assets/images/map-world-dark.jpg');
const MAP_WORLD_LIGHT = require('@/assets/images/map-world-light.jpg');
const APP_ICON_3D = require('@/assets/images/icon.png');

const SPLASH_DURATION_MS = 10000;
const SPLASH_FADE_MS = 450;

const LOADING_MESSAGES = [
  'جاري تجهيز خريطة صلواتك اليومية...',
  'تحديث مواقيت الصلاة حسب توقيتك...',
  'تجهيز المصحف الشريف وأذكار حصن المسلم...',
  'أهلاً بك في رحلتك اليومية مع زاد',
];

export function AnimatedSplashOverlay() {
  const { isDark } = useAppTheme();
  const insets = useSafeAreaInsets();

  const [mounted, setMounted] = useState(true);
  const [exiting, setExiting] = useState(false);
  const [percent, setPercent] = useState(0);

  const rootOpacity = useSharedValue(1);
  const iconScale = useSharedValue(0.76);
  const iconOpacity = useSharedValue(0);
  const haloScale = useSharedValue(0.92);
  const textOpacity = useSharedValue(0);
  const textTranslateY = useSharedValue(16);
  const barProgress = useSharedValue(0);
  const shimmerX = useSharedValue(-120);

  useEffect(() => {
    iconOpacity.set(withTiming(1, { duration: 420 }));
    iconScale.set(withSpring(1, { damping: 12, stiffness: 165 }));

    haloScale.set(
      withRepeat(
        withSequence(
          withTiming(1.16, {
            duration: 1300,
            easing: Easing.inOut(Easing.sin),
          }),
          withTiming(0.94, {
            duration: 1300,
            easing: Easing.inOut(Easing.sin),
          })
        ),
        -1,
        true
      )
    );

    textOpacity.set(withDelay(240, withTiming(1, { duration: 450 })));
    textTranslateY.set(
      withDelay(
        240,
        withTiming(0, { duration: 450, easing: Easing.out(Easing.cubic) })
      )
    );

    // Smooth 10-second Liquid Glass progress fill
    barProgress.set(
      withTiming(1, {
        duration: SPLASH_DURATION_MS,
        easing: Easing.linear,
      })
    );

    // Subtle Apple Liquid Glass specular light sweep across the capsule
    shimmerX.set(
      withRepeat(
        withTiming(280, {
          duration: 1850,
          easing: Easing.inOut(Easing.quad),
        }),
        -1,
        false
      )
    );

    const stepMs = 100;
    let elapsed = 0;
    const pctInterval = setInterval(() => {
      elapsed += stepMs;
      const nextPct = Math.min(
        100,
        Math.round((elapsed / SPLASH_DURATION_MS) * 100)
      );
      setPercent(nextPct);
      if (elapsed >= SPLASH_DURATION_MS) {
        clearInterval(pctInterval);
      }
    }, stepMs);

    const fadeTimer = setTimeout(() => {
      setExiting(true);
      rootOpacity.set(
        withTiming(0, {
          duration: SPLASH_FADE_MS,
          easing: Easing.inOut(Easing.quad),
        })
      );
    }, SPLASH_DURATION_MS);

    const removeTimer = setTimeout(() => {
      setMounted(false);
    }, SPLASH_DURATION_MS + SPLASH_FADE_MS + 60);

    return () => {
      clearInterval(pctInterval);
      clearTimeout(fadeTimer);
      clearTimeout(removeTimer);
    };
  }, [
    barProgress,
    haloScale,
    iconOpacity,
    iconScale,
    rootOpacity,
    shimmerX,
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

  const fillStyle = useAnimatedStyle(() => ({
    width: `${Math.max(4, barProgress.value * 100)}%`,
  }));

  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shimmerX.value }],
  }));

  if (!mounted) return null;

  const messageIndex = Math.min(
    LOADING_MESSAGES.length - 1,
    Math.floor((percent / 100) * LOADING_MESSAGES.length)
  );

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
              ? 'rgba(5, 24, 19, 0.76)'
              : 'rgba(8, 48, 39, 0.68)',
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

        {/* Apple Liquid Glass Progress Capsule */}
        <Animated.View style={[styles.glassProgressSection, textStyle]}>
          <GlassSurface
            variant="glass"
            intensity="regular"
            radius={Radius.xl}
            tintColor="rgba(255, 255, 255, 0.14)"
            style={styles.glassOuterCard}>
            <View style={styles.progressLabelRow}>
              <Text style={styles.percentText}>{percent}%</Text>
              <Text style={styles.loadingStatusText} numberOfLines={1}>
                {LOADING_MESSAGES[messageIndex]}
              </Text>
            </View>

            <View style={styles.liquidTrack}>
              <View pointerEvents="none" style={styles.liquidTrackTopRim} />
              <Animated.View style={[styles.liquidFill, fillStyle]}>
                <View pointerEvents="none" style={styles.liquidFillSpecular} />
                <Animated.View
                  pointerEvents="none"
                  style={[styles.liquidShimmer, shimmerStyle]}
                />
              </Animated.View>
            </View>
          </GlassSurface>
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
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
    gap: 20,
    paddingHorizontal: 24,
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
  glassProgressSection: {
    width: '100%',
    marginTop: 8,
  },
  glassOuterCard: {
    width: '100%',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 10,
    borderColor: 'rgba(255, 255, 255, 0.34)',
    borderBottomColor: 'rgba(255, 255, 255, 0.18)',
  },
  progressLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  loadingStatusText: {
    flex: 1,
    fontFamily: AppFonts.medium,
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.92)',
    textAlign: 'right',
  },
  percentText: {
    fontFamily: AppFonts.bold,
    fontSize: 13,
    color: '#F5D67B',
    minWidth: 38,
    textAlign: 'left',
  },
  liquidTrack: {
    width: '100%',
    height: 14,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.36)',
    overflow: 'hidden',
    justifyContent: 'center',
    padding: 2,
  },
  liquidTrackTopRim: {
    position: 'absolute',
    top: 1,
    left: 8,
    right: 8,
    height: 3,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.24)',
  },
  liquidFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: 'rgba(242, 213, 131, 0.92)',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  liquidFillSpecular: {
    position: 'absolute',
    top: 1,
    left: 4,
    right: 4,
    height: 4,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.56)',
  },
  liquidShimmer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 64,
    backgroundColor: 'rgba(255, 255, 255, 0.36)',
    borderRadius: 999,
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
