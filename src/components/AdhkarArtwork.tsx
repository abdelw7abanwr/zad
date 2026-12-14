import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';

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
  const stroke = 'rgba(255, 255, 255, 0.52)';
  const size = wide ? 118 : 104;

  return (
    <View pointerEvents="none" style={styles.artAnchor}>
      {kind === 'morning' ? (
        <Svg width={size} height={size} viewBox="0 0 120 120">
          <Circle cx="58" cy="60" r="24" fill="none" stroke={stroke} strokeWidth="2.8" />
          <Circle cx="58" cy="60" r="19" fill="none" stroke={stroke} strokeWidth="1.6" />
          <Line x1="58" y1="16" x2="58" y2="29" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />
          <Line x1="58" y1="91" x2="58" y2="104" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />
          <Line x1="14" y1="60" x2="27" y2="60" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />
          <Line x1="89" y1="60" x2="102" y2="60" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />
          <Line x1="27" y1="29" x2="36" y2="38" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />
          <Line x1="80" y1="82" x2="89" y2="91" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />
          <Line x1="89" y1="29" x2="80" y2="38" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />
          <Line x1="36" y1="82" x2="27" y2="91" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />
          <Line x1="41" y1="21" x2="45" y2="31" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <Line x1="75" y1="21" x2="71" y2="31" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <Line x1="41" y1="99" x2="45" y2="89" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <Line x1="75" y1="99" x2="71" y2="89" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
        </Svg>
      ) : kind === 'evening' ? (
        <Svg width={156} height={106} viewBox="0 0 160 110">
          <Path
            d="M78 22 A24 24 0 1 0 100 58 A18.5 18.5 0 1 1 78 22 Z"
            fill="none"
            stroke={stroke}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <Line x1="18" y1="74" x2="142" y2="74" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
          <Line x1="30" y1="83" x2="130" y2="83" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          <Line x1="44" y1="92" x2="112" y2="92" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <Line x1="26" y1="42" x2="42" y2="42" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          <Line x1="34" y1="54" x2="54" y2="54" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <Line x1="102" y1="60" x2="122" y2="60" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
        </Svg>
      ) : kind === 'after_prayer' ? (
        <Svg width={104} height={118} viewBox="0 0 104 120">
          {/* Standing praying silhouette in clean line-art */}
          <Path
            d="M35 16 L46 11 L58 17 L55 24 L37 24 Z"
            fill="none"
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <Circle cx="44" cy="31" r="10.5" fill="none" stroke={stroke} strokeWidth="2.4" />
          <Path
            d="M36 42 C28 48 25 60 25 76 L22 116 H56 L58 76 C58 64 62 56 54 46"
            fill="none"
            stroke={stroke}
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path
            d="M39 50 L49 62 L62 62 C66 62 66 71 60 71 H44 L36 62"
            fill="none"
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      ) : kind === 'sleep' ? (
        <Svg width={116} height={108} viewBox="0 0 120 110">
          <Path
            d="M52 16 A34 34 0 1 0 86 78 A26 26 0 1 1 52 16 Z"
            fill="none"
            stroke={stroke}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <Path
            d="M84 20 L86.5 26 L92.5 28.5 L86.5 31 L84 37 L81.5 31 L75.5 28.5 L81.5 26 Z"
            fill={stroke}
          />
          <Path
            d="M70 40 L71.8 44.5 L76.3 46.3 L71.8 48.1 L70 52.6 L68.2 48.1 L63.7 46.3 L68.2 44.5 Z"
            fill={stroke}
          />
          <Path
            d="M94 48 L95.5 51.5 L99 53 L95.5 54.5 L94 58 L92.5 54.5 L89 53 L92.5 51.5 Z"
            fill={stroke}
          />
        </Svg>
      ) : kind === 'mosque' ? (
        <Svg width={126} height={116} viewBox="0 0 130 120">
          {/* Minaret left */}
          <Path
            d="M16 114 V38 L22 24 L28 38 V114"
            fill="none"
            stroke={stroke}
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <Line x1="13" y1="44" x2="31" y2="44" stroke={stroke} strokeWidth="2.3" />
          <Line x1="22" y1="14" x2="22" y2="24" stroke={stroke} strokeWidth="2.2" />
          {/* Main dome */}
          <Path
            d="M36 68 C36 42 54 34 68 24 C82 34 100 42 100 68 Z"
            fill="none"
            stroke={stroke}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <Line x1="68" y1="13" x2="68" y2="24" stroke={stroke} strokeWidth="2.2" />
          {/* Base & Arch doorway */}
          <Rect x="34" y="68" width="68" height="46" fill="none" stroke={stroke} strokeWidth="2.4" />
          <Path
            d="M52 114 V94 C52 84 60 78 68 74 C76 78 84 84 84 94 V114"
            fill="none"
            stroke={stroke}
            strokeWidth="2.4"
          />
        </Svg>
      ) : kind === 'waking' ? (
        <Svg width={132} height={106} viewBox="0 0 136 110">
          <Path
            d="M36 66 A28 28 0 0 1 92 66"
            fill="none"
            stroke={stroke}
            strokeWidth="2.6"
          />
          <Path
            d="M44 66 A20 20 0 0 1 84 66"
            fill="none"
            stroke={stroke}
            strokeWidth="1.8"
          />
          <Line x1="64" y1="20" x2="64" y2="32" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
          <Line x1="36" y1="30" x2="44" y2="39" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
          <Line x1="92" y1="30" x2="84" y2="39" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
          <Line x1="20" y1="50" x2="31" y2="54" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          <Line x1="108" y1="50" x2="97" y2="54" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          <Line x1="10" y1="68" x2="118" y2="68" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />
          <Line x1="20" y1="78" x2="104" y2="78" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          <Line x1="34" y1="88" x2="88" y2="88" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
        </Svg>
      ) : kind === 'quranic_duas' ? (
        <Svg width={124} height={112} viewBox="0 0 128 116">
          {/* Open Mushaf on Rehal stand */}
          <Path
            d="M14 28 C30 22 48 24 64 34 C80 24 98 22 114 28 L104 68 C88 62 74 64 64 72 C54 64 40 62 24 68 Z"
            fill="none"
            stroke={stroke}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <Line x1="64" y1="34" x2="64" y2="72" stroke={stroke} strokeWidth="2.2" />
          <Line x1="26" y1="40" x2="54" y2="44" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <Line x1="28" y1="50" x2="54" y2="54" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <Line x1="102" y1="40" x2="74" y2="44" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <Line x1="100" y1="50" x2="74" y2="54" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          {/* Crossed wooden Rehal legs */}
          <Path
            d="M36 68 L84 108 M92 68 L44 108"
            stroke={stroke}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </Svg>
      ) : (
        /* Prophetic Duas & Extra categories: Double-lined Rub el Hizb 8-pointed star */
        <Svg width={108} height={108} viewBox="0 0 112 112">
          <Rect
            x="24"
            y="24"
            width="64"
            height="64"
            rx="4"
            fill="none"
            stroke={stroke}
            strokeWidth="2.6"
          />
          <Rect
            x="24"
            y="24"
            width="64"
            height="64"
            rx="4"
            transform="rotate(45 56 56)"
            fill="none"
            stroke={stroke}
            strokeWidth="2.6"
          />
          <Rect
            x="33"
            y="33"
            width="46"
            height="46"
            rx="3"
            fill="none"
            stroke={stroke}
            strokeWidth="1.8"
          />
          <Rect
            x="33"
            y="33"
            width="46"
            height="46"
            rx="3"
            transform="rotate(45 56 56)"
            fill="none"
            stroke={stroke}
            strokeWidth="1.8"
          />
        </Svg>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  artAnchor: {
    position: 'absolute',
    left: 6,
    top: 4,
    bottom: 0,
    justifyContent: 'center',
  },
});
