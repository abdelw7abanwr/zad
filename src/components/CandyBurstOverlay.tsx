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
  '#DEC074',
  '#0B4639',
  '#2FA889',
  '#E8C66D',
  '#B8923E',
  '#19705C',
];

const PARTICLES = Array.from({ length: 18 }, (_, index) => {
  const angle = (index / 18) * Math.PI * 2;
  const distance = 92 + (index % 4) * 28;
  const size = index % 3 === 0 ? 13 : index % 2 === 0 ? 10 : 7;
  return {
    id: index,
    dx: Math.cos(angle) * distance,
    dy: Math.sin(angle) * distance - 24,
    color: PARTICLE_COLORS[index % PARTICLE_COLORS.length],
    size,
    shape: index % 3 === 0 ? 'star' : index % 3 === 1 ? 'diamond' : 'dot',
    delay: (index % 4) * 26,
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
        withTiming(1, { duration: 960, easing: Easing.out(Easing.cubic) })
      )
    );
    opacity.set(
      withDelay(
        particle.delay,
        withSequence(
          withTiming(1, { duration: 90 }),
          withTiming(0.95, { duration: 500 }),
          withTiming(0, { duration: 370 })
        )
      )
    );
  }, [triggerId, particle.delay, progress, opacity]);

  const animStyle = useAnimatedStyle(() => {
    const p = progress.value;
    const gravity = p * p * 58;
    return {
      opacity: opacity.value,
      transform: [
        { translateX: particle.dx * p },
        { translateY: particle.dy * p + gravity },
        { scale: 0.4 + Math.sin(p * Math.PI) * 0.78 },
        { rotate: `${p * 220}deg` },
      ],
    };
  });

  return (
    <Animated.View style={[styles.particle, animStyle]}>
      {particle.shape === 'star' ? (
        <Ionicons name="star" size={particle.size + 3} color={particle.color} />
      ) : particle.shape === 'diamond' ? (
        <View
          style={{
            width: particle.size,
            height: particle.size,
            borderRadius: 2,
            backgroundColor: particle.color,
            transform: [{ rotate: '45deg' }],
          }}
        />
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

  const ring1Scale = useSharedValue(0.3);
  const ring1Opacity = useSharedValue(0);
  const ring2Scale = useSharedValue(0.3);
  const ring2Opacity = useSharedValue(0);
  const stampScale = useSharedValue(0.3);
  const stampTranslateY = useSharedValue(22);
  const stampOpacity = useSharedValue(0);

  useEffect(() => {
    if (!event) return;

    ring1Scale.set(0.3);
    ring1Opacity.set(0.8);
    ring1Scale.set(
      withTiming(2.45, { duration: 640, easing: Easing.out(Easing.quad) })
    );
    ring1Opacity.set(withTiming(0, { duration: 640 }));

    ring2Scale.set(0.3);
    ring2Opacity.set(0);
    ring2Scale.set(
      withDelay(
        110,
        withTiming(2.85, { duration: 720, easing: Easing.out(Easing.quad) })
      )
    );
    ring2Opacity.set(
      withDelay(
        110,
        withSequence(
          withTiming(0.55, { duration: 60 }),
          withTiming(0, { duration: 660 })
        )
      )
    );

    stampScale.set(0.32);
    stampTranslateY.set(24);
    stampOpacity.set(0);

    stampOpacity.set(
      withSequence(
        withTiming(1, { duration: 130 }),
        withTiming(1, { duration: 980 }),
        withTiming(0, { duration: 340 })
      )
    );
    stampScale.set(
      withSequence(
        withSpring(1.16, { damping: 9, stiffness: 240 }),
        withSpring(1, { damping: 12, stiffness: 180 })
      )
    );
    stampTranslateY.set(
      withTiming(-52, { duration: 1450, easing: Easing.out(Easing.cubic) })
    );
  }, [
    event,
    ring1Opacity,
    ring1Scale,
    ring2Opacity,
    ring2Scale,
    stampOpacity,
    stampScale,
    stampTranslateY,
  ]);

  const ring1Style = useAnimatedStyle(() => ({
    opacity: ring1Opacity.value,
    transform: [{ scale: ring1Scale.value }],
  }));

  const ring2Style = useAnimatedStyle(() => ({
    opacity: ring2Opacity.value,
    transform: [{ scale: ring2Scale.value }],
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
            ring1Style,
          ]}
        />
        <Animated.View
          style={[
            styles.shockwaveRing,
            { borderColor: theme.primary },
            ring2Style,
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
    width: 90,
    height: 90,
    borderRadius: 45,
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
