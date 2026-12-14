import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

export type AdhkarArtKind =
  | 'morning'
  | 'evening'
  | 'after_prayer'
  | 'sleep'
  | 'mosque'
  | 'waking'
  | 'quranic_duas'
  | 'prophetic_duas'
  | 'extra_teal'
  | 'extra_emerald'
  | 'extra_amber'
  | 'extra_blue';

export const ADHKAR_CARD_GRADIENTS: Record<AdhkarArtKind, [string, string]> = {
  morning: ['#26ADF3', '#0B559C'],
  evening: ['#682A9E', '#250D4A'],
  after_prayer: ['#24B54A', '#0E6024'],
  sleep: ['#BD2698', '#5B0C49'],
  mosque: ['#EE811C', '#9E3C07'],
  waking: ['#1AB8D6', '#0A5975'],
  quranic_duas: ['#EAB90D', '#8C5F04'],
  prophetic_duas: ['#67C416', '#286C05'],
  extra_teal: ['#19A99D', '#0B5550'],
  extra_emerald: ['#1F9960', '#0C4D30'],
  extra_amber: ['#D98A1A', '#7C4706'],
  extra_blue: ['#2482C7', '#0D406B'],
};

const ICON_BY_KIND: Record<
  AdhkarArtKind,
  keyof typeof MaterialCommunityIcons.glyphMap
> = {
  morning: 'weather-sunny',
  evening: 'weather-night',
  after_prayer: 'hands-pray',
  sleep: 'moon-waning-crescent',
  mosque: 'mosque-outline',
  waking: 'weather-sunset-up',
  quranic_duas: 'book-open-page-variant-outline',
  prophetic_duas: 'octagram-outline',
  extra_teal: 'decagram-outline',
  extra_emerald: 'hands-pray',
  extra_amber: 'book-open-variant',
  extra_blue: 'octagram-outline',
};

export function AdhkarCardBackground({
  kind,
  uid,
}: {
  kind: AdhkarArtKind;
  uid: string;
}) {
  const [startColor, endColor] = ADHKAR_CARD_GRADIENTS[kind];
  const gradId = `adhkar_bg_${uid}`;

  return (
    <Svg
      width="100%"
      height="100%"
      preserveAspectRatio="none"
      style={StyleSheet.absoluteFill}>
      <Defs>
        {/* unslop-anything-ignore slop-gradient */}
        <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={startColor} />
          <Stop offset="100%" stopColor={endColor} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${gradId})`} />
    </Svg>
  );
}

export function AdhkarCardLineArt({
  kind,
  wide = false,
}: {
  kind: AdhkarArtKind;
  wide?: boolean;
}) {
  return (
    <View pointerEvents="none" style={styles.artAnchor}>
      <MaterialCommunityIcons
        name={ICON_BY_KIND[kind]}
        size={wide ? 92 : 76}
        color="rgba(255, 255, 255, 0.36)"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  artAnchor: {
    position: 'absolute',
    left: 14,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
});
