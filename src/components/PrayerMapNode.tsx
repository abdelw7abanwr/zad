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

const PRAYER_3D_PALETTES: Record<
  PrayerKey,
  {
    face: string;
    innerRing: string;
    rim: string;
    sideWall: string;
    gloss: string;
  }
> = {
  fajr: {
    face: '#187B69',
    innerRing: '#229682',
    rim: '#F2D583',
    sideWall: '#093B32',
    gloss: 'rgba(182, 248, 236, 0.34)',
  },
  dhuhr: {
    face: '#0E5D4B',
    innerRing: '#177B64',
    rim: '#F2D583',
    sideWall: '#062C23',
    gloss: 'rgba(176, 244, 222, 0.32)',
  },
  asr: {
    face: '#1D6E59',
    innerRing: '#298A71',
    rim: '#F3D686',
    sideWall: '#0B352A',
    gloss: 'rgba(248, 228, 168, 0.32)',
  },
  maghrib: {
    face: '#B5792A',
    innerRing: '#CE8F3A',
    rim: '#FCE4A2',
    sideWall: '#5E3B0F',
    gloss: 'rgba(255, 239, 194, 0.38)',
  },
  isha: {
    face: '#144F5A',
    innerRing: '#1D6A78',
    rim: '#E9CA76',
    sideWall: '#07242A',
    gloss: 'rgba(176, 234, 244, 0.3)',
  },
};

const COMPLETED_3D = {
  face: '#0F6A53',
  innerRing: '#19866A',
  rim: '#F5D67B',
  sideWall: '#063327',
  gloss: 'rgba(252, 234, 174, 0.36)',
};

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
            withSpring(1.36, { damping: 6, stiffness: 270 }),
            withSpring(1, { damping: 10, stiffness: 200 })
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
  const { theme, isDark } = useAppTheme();

  const isLocked = lockState !== 'none';
  const scale = useSharedValue(1);
  const pressDepth = useSharedValue(0);
  const shakeX = useSharedValue(0);
  const floatY = useSharedValue(0);
  const pinBounceY = useSharedValue(0);
  const pulseProgress = useSharedValue(0);

  // Living 3D Candy-Crush beacon & bouncing level pin on the active prayer
  useEffect(() => {
    if (isCurrentFocus && !completed && !isLocked) {
      floatY.set(
        withRepeat(
          withSequence(
            withTiming(-3.5, {
              duration: 1250,
              easing: Easing.inOut(Easing.sin),
            }),
            withTiming(1.5, {
              duration: 1250,
              easing: Easing.inOut(Easing.sin),
            })
          ),
          -1,
          true
        )
      );
      pinBounceY.set(
        withRepeat(
          withSequence(
            withTiming(-7, { duration: 680, easing: Easing.inOut(Easing.quad) }),
            withTiming(0, { duration: 680, easing: Easing.inOut(Easing.quad) })
          ),
          -1,
          true
        )
      );
      pulseProgress.set(0);
      pulseProgress.set(
        withRepeat(
          withTiming(1, { duration: 1800, easing: Easing.out(Easing.cubic) }),
          -1,
          false
        )
      );
    } else {
      floatY.set(withTiming(0, { duration: 220 }));
      pinBounceY.set(withTiming(0, { duration: 220 }));
      pulseProgress.set(0);
    }
  }, [isCurrentFocus, completed, isLocked, floatY, pinBounceY, pulseProgress]);

  useEffect(() => {
    if (completed) {
      scale.set(
        withSequence(
          withSpring(1.2, { damping: 7, stiffness: 260 }),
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

  const pinAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: pinBounceY.value }],
  }));

  const haloRingStyle = useAnimatedStyle(() => {
    const p = pulseProgress.value;
    return {
      opacity: isCurrentFocus && !completed && !isLocked ? (1 - p) * 0.65 : 0,
      transform: [{ scale: 0.94 + p * 0.68 }],
    };
  });

  const handlePressIn = () => {
    if (!isLocked) {
      pressDepth.set(withTiming(6, { duration: 65 }));
    }
  };

  const handlePressOut = () => {
    pressDepth.set(withSpring(0, { damping: 10, stiffness: 280 }));
  };

  const handlePress = () => {
    if (isLocked) {
      shakeX.set(
        withSequence(
          withTiming(-7, { duration: 46 }),
          withTiming(7, { duration: 46 }),
          withTiming(-5, { duration: 42 }),
          withTiming(5, { duration: 42 }),
          withTiming(0, { duration: 42 })
        )
      );
      onPress();
      return;
    }

    scale.set(
      withSequence(
        withTiming(0.87, { duration: 55 }),
        withSpring(1.14, { damping: 7, stiffness: 270 }),
        withSpring(1, { damping: 11 })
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

  const basePalette = PRAYER_3D_PALETTES[prayer.key];
  const activeStyle = completed ? COMPLETED_3D : basePalette;

  const faceColor = isLocked
    ? isDark
      ? '#1E332D'
      : '#DDE5DF'
    : activeStyle.face;
  const innerRingColor = isLocked
    ? isDark
      ? '#274038'
      : '#E8EFEA'
    : activeStyle.innerRing;
  const sideWallColor = isLocked
    ? isDark
      ? '#0D1916'
      : '#A9B7AE'
    : activeStyle.sideWall;
  const rimColor = isLocked
    ? isDark
      ? '#39554C'
      : '#C2CEC6'
    : isCurrentFocus
      ? '#FFE799'
      : activeStyle.rim;
  const glossColor = isLocked
    ? 'rgba(255, 255, 255, 0.22)'
    : activeStyle.gloss;

  const plaqueBg = isDark
    ? 'rgba(10, 31, 26, 0.94)'
    : 'rgba(255, 252, 245, 0.96)';
  const plaqueLedge = isDark
    ? '#04120F'
    : completed
      ? '#C69D42'
      : isCurrentFocus
        ? '#0B4639'
        : '#D2C8B2';
  const plaqueBorder = completed
    ? theme.gold
    : isCurrentFocus && !isLocked
      ? theme.primary
      : isDark
        ? 'rgba(222, 192, 116, 0.28)'
        : 'rgba(184, 146, 62, 0.35)';

  const statusText = completed
    ? 'مكتملة'
    : lockState === 'future_prayer'
      ? 'لم يحن وقتها'
      : lockState === 'future_day'
        ? 'يوم قادم'
        : isCurrentFocus
          ? `الآن • +${prayer.points}`
          : `+${prayer.points} نقطة`;

  return (
    <View style={styles.wrapper}>
      {/* Bouncing 3D Candy-Crush Level Pointer for Current Prayer */}
      {isCurrentFocus && !completed && !isLocked ? (
        <Animated.View style={[styles.pointerWrap, pinAnimStyle]}>
          <View
            style={[
              styles.pointerPill,
              {
                backgroundColor: '#D6A83E',
                borderColor: '#FFF5D1',
              },
            ]}>
            <Text style={styles.pointerText}>الآن</Text>
          </View>
          <View style={styles.pointerArrow} />
        </Animated.View>
      ) : null}

      {/* Chunky Golden 3-Star Crown on Completed Node */}
      {completed ? (
        <View style={styles.starsRow}>
          <AnimatedStar
            size={14}
            color="#F5CA53"
            delay={40}
            completed={completed}
            offsetY={3}
          />
          <AnimatedStar
            size={19}
            color="#FFD966"
            delay={110}
            completed={completed}
          />
          <AnimatedStar
            size={14}
            color="#F5CA53"
            delay={180}
            completed={completed}
            offsetY={3}
          />
        </View>
      ) : null}

      <View style={styles.nodeRow}>
        {/* Tactile 3D Info Plaque */}
        <View
          style={[
            styles.labelAnchor,
            labelSide === 'left' ? styles.labelLeft : styles.labelRight,
          ]}>
          <View
            style={[
              styles.plaque3D,
              {
                backgroundColor: plaqueBg,
                borderColor: plaqueBorder,
                borderBottomColor: plaqueLedge,
                opacity: isLocked ? 0.86 : 1,
              },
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
          </View>
        </View>

        {/* Chunky 3D Glossy Stepping-Stone Medallion */}
        <Pressable
          onPress={handlePress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          accessibilityRole="button"
          accessibilityLabel={`صلاة ${prayer.nameAr} الساعة ${timeLabelAr} ${statusText}`}>
          <Animated.View style={[styles.orbContainer, orbAnimStyle]}>
            {/* Ground Contact Shadow on 3D Terrain */}
            <View
              pointerEvents="none"
              style={[
                styles.groundShadow,
                {
                  backgroundColor: isDark
                    ? 'rgba(0, 0, 0, 0.55)'
                    : 'rgba(12, 42, 32, 0.28)',
                },
              ]}
            />

            {/* Expanding Golden Ripple Ring on Active Focus */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.pulseHalo,
                {
                  borderColor: '#F5D67B',
                  backgroundColor: 'rgba(245, 214, 123, 0.22)',
                },
                haloRingStyle,
              ]}
            />

            {/* Extruded 3D Cylindrical Pedestal */}
            <View
              style={[
                styles.pedestalBase,
                { backgroundColor: sideWallColor },
              ]}>
              <Animated.View style={[styles.capWrap, capPressStyle]}>
                <View
                  style={[
                    styles.outerRim,
                    {
                      backgroundColor: faceColor,
                      borderColor: rimColor,
                      borderWidth: isCurrentFocus && !completed ? 3.5 : 3,
                    },
                  ]}>
                  {/* Inner Sculpted Dome Highlight Ring */}
                  <View
                    pointerEvents="none"
                    style={[
                      styles.innerDome,
                      { borderColor: innerRingColor },
                    ]}
                  />
                  {/* Glossy Curved Specular Shine */}
                  <View
                    pointerEvents="none"
                    style={[styles.topSpecular, { backgroundColor: glossColor }]}
                  />
                  {/* Lower Rim Bounce Light */}
                  <View pointerEvents="none" style={styles.bottomBounce} />

                  <PrayerGlyph3D
                    prayerKey={prayer.key}
                    state={glyphState}
                    size={32}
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
  pointerWrap: {
    position: 'absolute',
    top: -33,
    alignItems: 'center',
    zIndex: 10,
  },
  pointerPill: {
    paddingHorizontal: 11,
    paddingVertical: 2,
    borderRadius: Radius.pill,
    borderWidth: 1.8,
  },
  pointerText: {
    fontFamily: AppFonts.extraBold,
    fontSize: 11,
    color: '#1C1404',
    lineHeight: 15,
  },
  pointerArrow: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 6,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#D6A83E',
    marginTop: -1,
  },
  starsRow: {
    position: 'absolute',
    top: -22,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
    zIndex: 8,
  },
  nodeRow: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelAnchor: {
    position: 'absolute',
    width: 122,
    zIndex: 4,
  },
  labelLeft: {
    right: 88,
  },
  labelRight: {
    left: 88,
  },
  plaque3D: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radius.md,
    borderWidth: 1.3,
    borderBottomWidth: 3.5,
    alignItems: 'center',
    gap: 1,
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
    fontFamily: AppFonts.bold,
    fontSize: 11,
    lineHeight: 15,
  },
  orbContainer: {
    width: 82,
    height: 86,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groundShadow: {
    position: 'absolute',
    bottom: -2,
    width: 78,
    height: 20,
    borderRadius: 10,
  },
  pulseHalo: {
    position: 'absolute',
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 2.5,
  },
  pedestalBase: {
    width: 78,
    height: 82,
    borderRadius: 39,
    paddingBottom: 9,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  capWrap: {
    width: 78,
    height: 74,
  },
  outerRim: {
    width: 78,
    height: 74,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  innerDome: {
    position: 'absolute',
    top: 4,
    left: 4,
    right: 4,
    bottom: 4,
    borderRadius: 34,
    borderWidth: 1.5,
    opacity: 0.7,
  },
  topSpecular: {
    position: 'absolute',
    top: 5,
    width: 46,
    height: 16,
    borderRadius: 12,
  },
  bottomBounce: {
    position: 'absolute',
    bottom: 4,
    width: 34,
    height: 7,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
});
