import { Ionicons } from '@expo/vector-icons';
import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Coin3D } from '@/components/Icons3D';
import { AppFonts } from '@/constants/fonts';
import { useAppTheme } from '@/hooks/use-app-theme';

export interface BurstEvent {
  id: number;
  points: number;
  comboWord: string;
  accentColor: string;
}

interface CandyBurstOverlayProps {
  event: BurstEvent | null;
}

const PARTICLE_COLORS = [
  '#C99522',
  '#3E6F29',
  '#68A850',
  '#E0B54F',
  '#8C6616',
  '#528B38',
];

const PARTICLES = Array.from({ length: 14 }, (_, index) => {
  const angle = (index / 14) * Math.PI * 2;
  const distance = 86 + (index % 3) * 32;
  const size = index % 2 === 0 ? 12 : 8;
  return {
    id: index,
    dx: Math.cos(angle) * distance,
    dy: Math.sin(angle) * distance - 18,
    color: PARTICLE_COLORS[index % PARTICLE_COLORS.length],
    size,
    isStar: index % 2 === 0,
    delay: (index % 3) * 30,
  };
});

function BurstParticle({
  particle,
  triggerId,
}: {
  particle: (typeof PARTICLES)[number];
  triggerId: number;
}) {
  const progress = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    progress.set(0);
    opacity.set(0);

    progress.set(
      withDelay(
        particle.delay,
        withTiming(1, { duration: 920, easing: Easing.out(Easing.cubic) })
      )
    );
    opacity.set(
      withDelay(
        particle.delay,
        withSequence(
          withTiming(1, { duration: 100 }),
          withTiming(0.95, { duration: 480 }),
          withTiming(0, { duration: 340 })
        )
      )
    );
  }, [triggerId, particle.delay, progress, opacity]);

  const animStyle = useAnimatedStyle(() => {
    const p = progress.value;
    const gravity = p * p * 54;
    return {
      opacity: opacity.value,
      transform: [
        { translateX: particle.dx * p },
        { translateY: particle.dy * p + gravity },
        { scale: 0.45 + Math.sin(p * Math.PI) * 0.7 },
        { rotate: `${p * 180}deg` },
      ],
    };
  });

  return (
    <Animated.View style={[styles.particle, animStyle]}>
      {particle.isStar ? (
        <Ionicons name="star" size={particle.size + 3} color={particle.color} />
      ) : (
        <View
          style={{
            width: particle.size,
            height: particle.size,
            borderRadius: particle.size / 2,
            backgroundColor: particle.color,
          }}
        />
      )}
    </Animated.View>
  );
}

export function CandyBurstOverlay({ event }: CandyBurstOverlayProps) {
  const { theme } = useAppTheme();

  const ringScale = useSharedValue(0.3);
  const ringOpacity = useSharedValue(0);
  const stampScale = useSharedValue(0.3);
  const stampTranslateY = useSharedValue(20);
  const stampOpacity = useSharedValue(0);

  useEffect(() => {
    if (!event) return;

    ringScale.set(0.3);
    ringOpacity.set(0.75);
    ringScale.set(
      withTiming(2.3, { duration: 640, easing: Easing.out(Easing.quad) })
    );
    ringOpacity.set(withTiming(0, { duration: 640 }));

    stampScale.set(0.35);
    stampTranslateY.set(24);
    stampOpacity.set(0);

    stampOpacity.set(
      withSequence(
        withTiming(1, { duration: 140 }),
        withTiming(1, { duration: 960 }),
        withTiming(0, { duration: 340 })
      )
    );
    stampScale.set(
      withSequence(
        withSpring(1.12, { damping: 10, stiffness: 220 }),
        withSpring(1, { damping: 12, stiffness: 180 })
      )
    );
    stampTranslateY.set(
      withTiming(-46, { duration: 1440, easing: Easing.out(Easing.cubic) })
    );
  }, [event, ringOpacity, ringScale, stampOpacity, stampScale, stampTranslateY]);

  const ringStyle = useAnimatedStyle(() => ({
    opacity: ringOpacity.value,
    transform: [{ scale: ringScale.value }],
  }));

  const stampStyle = useAnimatedStyle(() => ({
    opacity: stampOpacity.value,
    transform: [
      { translateY: stampTranslateY.value },
      { scale: stampScale.value },
    ],
  }));

  if (!event) return null;

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.overlay]}>
      <View style={styles.centerAnchor}>
        <Animated.View
          style={[
            styles.shockwaveRing,
            { borderColor: theme.gold },
            ringStyle,
          ]}
        />

        {PARTICLES.map((p) => (
          <BurstParticle key={p.id} particle={p} triggerId={event.id} />
        ))}

        <Animated.View style={[styles.stampContainer, stampStyle]}>
          <View
            style={[
              styles.pointsPill,
              {
                backgroundColor: theme.primary,
                borderColor: theme.gold,
              },
            ]}>
            <Coin3D size={22} />
            <Text style={[styles.pointsText, { color: theme.textOnPrimary }]}>
              +{event.points} نقطة
            </Text>
          </View>

          <View
            style={[
              styles.comboWrap,
              {
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.border,
              },
            ]}>
            <Text style={[styles.comboText, { color: theme.textPrimary }]}>
              {event.comboWord}
            </Text>
          </View>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    zIndex: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerAnchor: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  shockwaveRing: {
    position: 'absolute',
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 2.5,
  },
  particle: {
    position: 'absolute',
  },
  stampContainer: {
    alignItems: 'center',
    gap: 8,
  },
  pointsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1.5,
  },
  pointsText: {
    fontFamily: AppFonts.bold,
    fontSize: 20,
  },
  comboWrap: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  comboText: {
    fontFamily: AppFonts.semiBold,
    fontSize: 14,
  },
});
