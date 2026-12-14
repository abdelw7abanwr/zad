import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { PrayerKey } from '@/types/zad';

interface SizeProps {
  size?: number;
}

/** Points Gold Medal Icon (MaterialCommunityIcons) */
export function Coin3D({ size = 22 }: SizeProps) {
  return (
    <MaterialCommunityIcons
      name="star-circle"
      size={size}
      color="#E0AE32"
    />
  );
}

/** Tiered Rank Shield Badge (MaterialCommunityIcons) */
export function RankBadge3D({
  tier,
  size = 52,
}: {
  tier: 'bronze' | 'silver' | 'emerald' | 'gold';
  size?: number;
}) {
  const styleMap = {
    bronze: { bg: '#EFE3D5', border: '#B67B47', icon: '#8C5828', glyph: 'medal' as const },
    silver: { bg: '#E8EEF0', border: '#8FA0A6', icon: '#52636B', glyph: 'shield-star' as const },
    emerald: { bg: '#E1F0DC', border: '#3E6F29', icon: '#3E6F29', glyph: 'shield-star' as const },
    gold: { bg: '#FAF0D2', border: '#C99522', icon: '#B5841B', glyph: 'crown' as const },
  }[tier];

  return (
    <View
      style={[
        styles.badgeCircle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: styleMap.bg,
          borderColor: styleMap.border,
        },
      ]}>
      <MaterialCommunityIcons
        name={styleMap.glyph}
        size={Math.round(size * 0.56)}
        color={styleMap.icon}
      />
    </View>
  );
}

/** Trophy Reward Badge (MaterialCommunityIcons) */
export function TrophyBadge3D({
  size = 40,
  claimed = true,
}: {
  size?: number;
  claimed?: boolean;
}) {
  return (
    <View
      style={[
        styles.badgeCircle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: claimed ? '#FAF0D2' : 'rgba(128, 140, 128, 0.16)',
          borderColor: claimed ? '#C99522' : 'rgba(128, 140, 128, 0.35)',
        },
      ]}>
      <MaterialCommunityIcons
        name={claimed ? 'trophy-award' : 'trophy-outline'}
        size={Math.round(size * 0.56)}
        color={claimed ? '#B5841B' : '#7D8B7B'}
      />
    </View>
  );
}

/** Quran Book Icon (MaterialCommunityIcons) */
export function MushafIcon3D({ size = 28 }: SizeProps) {
  return (
    <MaterialCommunityIcons
      name="book-open-page-variant"
      size={size}
      color="#3E6F29"
    />
  );
}

/** Adhkar Praying Hands Icon (MaterialCommunityIcons) */
export function AdhkarIcon3D({ size = 28 }: SizeProps) {
  return (
    <MaterialCommunityIcons
      name="hands-pray"
      size={size}
      color="#3E6F29"
    />
  );
}

const PRAYER_GLYPHS: Record<
  PrayerKey,
  keyof typeof MaterialCommunityIcons.glyphMap
> = {
  fajr: 'weather-sunset-up',
  dhuhr: 'weather-sunny',
  asr: 'weather-partly-cloudy',
  maghrib: 'weather-sunset-down',
  isha: 'weather-night',
};

/** Prayer State Icon (MaterialCommunityIcons) */
export function PrayerGlyph3D({
  prayerKey,
  state,
  size = 30,
}: {
  prayerKey: PrayerKey;
  state: 'available' | 'completed' | 'future_prayer' | 'future_day';
  size?: number;
}) {
  if (state === 'completed') {
    return (
      <MaterialCommunityIcons
        name="check-decagram"
        size={size}
        color="#F8E29E"
      />
    );
  }
  if (state === 'future_day') {
    return (
      <MaterialCommunityIcons
        name="lock-outline"
        size={Math.round(size * 0.86)}
        color="#7C8A7A"
      />
    );
  }
  if (state === 'future_prayer') {
    return (
      <MaterialCommunityIcons
        name="clock-outline"
        size={Math.round(size * 0.88)}
        color="#7C8A7A"
      />
    );
  }

  return (
    <MaterialCommunityIcons
      name={PRAYER_GLYPHS[prayerKey]}
      size={size}
      color="#FFFFFF"
    />
  );
}

const styles = StyleSheet.create({
  badgeCircle: {
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
