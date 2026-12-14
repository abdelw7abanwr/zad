import React from 'react';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient,
  Path,
  Polygon,
  Rect,
  Stop,
} from 'react-native-svg';

import { PrayerKey } from '@/types/zad';

interface SizeProps {
  size?: number;
}

/** 3D Sculpted Antique Gold Points Coin */
export function Coin3D({ size = 24 }: SizeProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Defs>
        <LinearGradient id="coinRim" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#F8E3A8" />
          <Stop offset="45%" stopColor="#D4AF63" />
          <Stop offset="100%" stopColor="#8A6421" />
        </LinearGradient>
        <LinearGradient id="coinFace" x1="0.2" y1="0" x2="0.8" y2="1">
          <Stop offset="0%" stopColor="#F4D78B" />
          <Stop offset="55%" stopColor="#C89F49" />
          <Stop offset="100%" stopColor="#9A7228" />
        </LinearGradient>
        <LinearGradient id="coinSheen" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
          <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Ellipse cx="24" cy="43" rx="15" ry="3" fill="#000000" opacity="0.16" />
      <Circle cx="24" cy="24" r="20" fill="url(#coinRim)" />
      <Circle cx="24" cy="23.5" r="16.5" fill="url(#coinFace)" />
      <Circle
        cx="24"
        cy="23.5"
        r="14"
        fill="none"
        stroke="#FBE9B8"
        strokeWidth="1.2"
        opacity="0.7"
      />
      <Path
        d="M24 12.5 L26.9 19.3 L34.2 19.9 L28.6 24.7 L30.3 31.8 L24 28 L17.7 31.8 L19.4 24.7 L13.8 19.9 L21.1 19.3 Z"
        fill="#FFF5D6"
        stroke="#8F6922"
        strokeWidth="0.9"
      />
      <Ellipse cx="24" cy="14" rx="10" ry="4.5" fill="url(#coinSheen)" />
    </Svg>
  );
}

/** 3D Sculpted Emerald & Gold Octagonal Rank Badge (Bronze / Silver / Emerald / Gold) */
export function RankBadge3D({
  tier,
  size = 56,
}: {
  tier: 'bronze' | 'silver' | 'emerald' | 'gold';
  size?: number;
}) {
  const palette = {
    bronze: { top: '#E8BC8E', mid: '#B67B47', bot: '#754822', core: '#5C381A', star: '#FBE3C6' },
    silver: { top: '#F1F5F7', mid: '#B3BFC4', bot: '#6A777D', core: '#424E54', star: '#FFFFFF' },
    emerald: { top: '#53C4A4', mid: '#147A5F', bot: '#083B2E', core: '#0B4B3B', star: '#F5DA95' },
    gold: { top: '#FAE4A6', mid: '#D4AF63', bot: '#8A6421', core: '#0B4B3B', star: '#FFF2C7' },
  }[tier];

  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Defs>
        <LinearGradient id={`rbRim_${tier}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor={palette.top} />
          <Stop offset="50%" stopColor={palette.mid} />
          <Stop offset="100%" stopColor={palette.bot} />
        </LinearGradient>
        <LinearGradient id={`rbCore_${tier}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={palette.mid} />
          <Stop offset="100%" stopColor={palette.core} />
        </LinearGradient>
        <LinearGradient id={`rbShine_${tier}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
          <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Ellipse cx="32" cy="59" rx="18" ry="3.5" fill="#000000" opacity="0.2" />
      {/* 8-pointed Rub el Hizb 3D sculptural outer body */}
      <Rect
        x="13"
        y="13"
        width="38"
        height="38"
        rx="5"
        fill={`url(#rbRim_${tier})`}
      />
      <Rect
        x="13"
        y="13"
        width="38"
        height="38"
        rx="5"
        transform="rotate(45 32 32)"
        fill={`url(#rbRim_${tier})`}
      />
      {/* Inner recessed 3D face */}
      <Circle cx="32" cy="32" r="18" fill={`url(#rbCore_${tier})`} />
      <Circle
        cx="32"
        cy="32"
        r="16.5"
        fill="none"
        stroke={palette.top}
        strokeWidth="1.2"
        opacity="0.8"
      />
      <Path
        d="M32 20 L35 27.5 L43 28.2 L36.8 33.4 L38.8 41.2 L32 37 L25.2 41.2 L27.2 33.4 L21 28.2 L29 27.5 Z"
        fill={palette.star}
      />
      <Ellipse cx="32" cy="21" rx="11" ry="5" fill={`url(#rbShine_${tier})`} />
    </Svg>
  );
}

/** 3D Sculpted Trophy Medallion */
export function TrophyBadge3D({ size = 44, claimed = true }: { size?: number; claimed?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 56 56">
      <Defs>
        <LinearGradient id="trGold" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor={claimed ? '#FCE8AE' : '#D5DCE0'} />
          <Stop offset="50%" stopColor={claimed ? '#D4AF63' : '#96A3A8'} />
          <Stop offset="100%" stopColor={claimed ? '#8C6622' : '#5E6B70'} />
        </LinearGradient>
        <LinearGradient id="trBase" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#1B7A62" />
          <Stop offset="100%" stopColor="#08382B" />
        </LinearGradient>
      </Defs>
      <Ellipse cx="28" cy="51" rx="16" ry="3" fill="#000000" opacity="0.18" />
      <Circle cx="28" cy="27" r="22" fill="url(#trBase)" />
      <Circle cx="28" cy="27" r="20.5" fill="none" stroke="url(#trGold)" strokeWidth="2.4" />
      {/* Cup body */}
      <Path
        d="M19 16 H37 V24 C37 29.5 33 33.5 28 33.5 C23 33.5 19 29.5 19 24 Z"
        fill="url(#trGold)"
      />
      {/* Handles */}
      <Path
        d="M19 18 H15.5 C15.5 23 17 25.5 19.8 26"
        fill="none"
        stroke="url(#trGold)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <Path
        d="M37 18 H40.5 C40.5 23 39 25.5 36.2 26"
        fill="none"
        stroke="url(#trGold)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Stem & Pedestal */}
      <Rect x="25.5" y="33" width="5" height="5" fill="url(#trGold)" />
      <Rect x="20.5" y="37.5" width="15" height="3.5" rx="1.75" fill="url(#trGold)" />
    </Svg>
  );
}

/** 3D Sculpted Open Mushaf Book Icon */
export function MushafIcon3D({ size = 34 }: SizeProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Defs>
        <LinearGradient id="muCover" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#269275" />
          <Stop offset="100%" stopColor="#093D30" />
        </LinearGradient>
        <LinearGradient id="muPage" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#FFFDF7" />
          <Stop offset="100%" stopColor="#E6DEC8" />
        </LinearGradient>
        <LinearGradient id="muGold" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#F5DC9B" />
          <Stop offset="100%" stopColor="#9E762A" />
        </LinearGradient>
      </Defs>
      <Ellipse cx="24" cy="42" rx="17" ry="3" fill="#000000" opacity="0.16" />
      {/* Book cover base */}
      <Rect x="6" y="13" width="36" height="25" rx="4" fill="url(#muCover)" />
      {/* Left & Right open parchment pages */}
      <Path
        d="M9 14 C14 12.5 20 13 24 16 V35 C20 32.5 14 32 9 33.5 Z"
        fill="url(#muPage)"
      />
      <Path
        d="M39 14 C34 12.5 28 13 24 16 V35 C28 32.5 34 32 39 33.5 Z"
        fill="url(#muPage)"
      />
      {/* Gold center spine & lines */}
      <Rect x="23.2" y="15.5" width="1.6" height="19.5" fill="url(#muGold)" />
      <Rect x="12" y="19" width="8" height="1.6" rx="0.8" fill="#B6A888" />
      <Rect x="12" y="23" width="8" height="1.6" rx="0.8" fill="#B6A888" />
      <Rect x="12" y="27" width="6" height="1.6" rx="0.8" fill="#B6A888" />
      <Rect x="28" y="19" width="8" height="1.6" rx="0.8" fill="#B6A888" />
      <Rect x="28" y="23" width="8" height="1.6" rx="0.8" fill="#B6A888" />
      <Rect x="28" y="27" width="6" height="1.6" rx="0.8" fill="#B6A888" />
    </Svg>
  );
}

/** 3D Sculpted Tasbih / Adhkar Medallion Icon */
export function AdhkarIcon3D({ size = 34 }: SizeProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Defs>
        <LinearGradient id="adBase" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#2DA182" />
          <Stop offset="100%" stopColor="#0A4536" />
        </LinearGradient>
        <LinearGradient id="adBead" x1="0.2" y1="0" x2="0.8" y2="1">
          <Stop offset="0%" stopColor="#F9E3A6" />
          <Stop offset="55%" stopColor="#D1A95A" />
          <Stop offset="100%" stopColor="#896320" />
        </LinearGradient>
      </Defs>
      <Ellipse cx="24" cy="43" rx="14" ry="2.8" fill="#000000" opacity="0.16" />
      <Circle cx="24" cy="23" r="19" fill="url(#adBase)" />
      <Circle cx="24" cy="23" r="17.2" fill="none" stroke="url(#adBead)" strokeWidth="1.5" />
      {/* Sculpted 3D Tasbih bead ring */}
      <Circle cx="24" cy="12" r="3" fill="url(#adBead)" />
      <Circle cx="32" cy="15.5" r="2.7" fill="url(#adBead)" />
      <Circle cx="35" cy="23.5" r="2.7" fill="url(#adBead)" />
      <Circle cx="31.5" cy="31" r="2.7" fill="url(#adBead)" />
      <Circle cx="24" cy="34.5" r="3.2" fill="url(#adBead)" />
      <Circle cx="16.5" cy="31" r="2.7" fill="url(#adBead)" />
      <Circle cx="13" cy="23.5" r="2.7" fill="url(#adBead)" />
      <Circle cx="16" cy="15.5" r="2.7" fill="url(#adBead)" />
      {/* Center crescent */}
      <Path
        d="M26 18.2 A5.4 5.4 0 1 0 26 27.8 A4.2 4.2 0 1 1 26 18.2 Z"
        fill="#FFF3D1"
      />
    </Svg>
  );
}

/** 3D Sculpted Prayer State Medallion Icon */
export function PrayerGlyph3D({
  prayerKey,
  state,
  size = 42,
}: {
  prayerKey: PrayerKey;
  state: 'available' | 'completed' | 'future_prayer' | 'future_day';
  size?: number;
}) {
  if (state === 'completed') {
    return (
      <Svg width={size} height={size} viewBox="0 0 48 48">
        <Defs>
          <LinearGradient id="doneGold" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor="#FBE7AE" />
            <Stop offset="50%" stopColor="#D4AF63" />
            <Stop offset="100%" stopColor="#8F6A23" />
          </LinearGradient>
        </Defs>
        <Path
          d="M14 25 L21 32 L35 16"
          fill="none"
          stroke="url(#doneGold)"
          strokeWidth="4.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  }

  if (state === 'future_day') {
    return (
      <Svg width={size} height={size} viewBox="0 0 48 48">
        <Defs>
          <LinearGradient id="lockMetal" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor="#CFD7DA" />
            <Stop offset="100%" stopColor="#7C8A8E" />
          </LinearGradient>
        </Defs>
        <Path
          d="M17 21 V16 A7 7 0 0 1 31 16 V21"
          fill="none"
          stroke="url(#lockMetal)"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <Rect x="13" y="21" width="22" height="16" rx="4" fill="url(#lockMetal)" />
        <Circle cx="24" cy="28" r="2.2" fill="#465256" />
        <Rect x="23" y="29" width="2" height="4" rx="1" fill="#465256" />
      </Svg>
    );
  }

  if (state === 'future_prayer') {
    return (
      <Svg width={size} height={size} viewBox="0 0 48 48">
        <Defs>
          <LinearGradient id="clockBrass" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor="#D7DFDF" />
            <Stop offset="100%" stopColor="#83918E" />
          </LinearGradient>
        </Defs>
        <Circle
          cx="24"
          cy="24"
          r="13"
          fill="none"
          stroke="url(#clockBrass)"
          strokeWidth="3"
        />
        <Path
          d="M24 16 V24 L29.5 27.5"
          fill="none"
          stroke="url(#clockBrass)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  }

  // Available 3D gold-and-emerald prayer glyphs
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Defs>
        <LinearGradient id="prGold" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#FCE7AD" />
          <Stop offset="55%" stopColor="#D4AF63" />
          <Stop offset="100%" stopColor="#946D24" />
        </LinearGradient>
      </Defs>
      {prayerKey === 'fajr' ? (
        <>
          <Path d="M10 31 H38" stroke="url(#prGold)" strokeWidth="2.8" strokeLinecap="round" />
          <Path d="M15 31 A9 9 0 0 1 33 31 Z" fill="url(#prGold)" />
          <Path d="M24 12 V17 M14.5 17.5 L17.5 20.5 M33.5 17.5 L30.5 20.5" stroke="url(#prGold)" strokeWidth="2.6" strokeLinecap="round" />
        </>
      ) : prayerKey === 'dhuhr' ? (
        <>
          <Circle cx="24" cy="24" r="8.5" fill="url(#prGold)" />
          <Path
            d="M24 9 V12.5 M24 35.5 V39 M9 24 H12.5 M35.5 24 H39 M13.4 13.4 L15.8 15.8 M32.2 32.2 L34.6 34.6 M34.6 13.4 L32.2 15.8 M15.8 32.2 L13.4 34.6"
            stroke="url(#prGold)"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </>
      ) : prayerKey === 'asr' ? (
        <>
          <Circle cx="28" cy="20" r="7" fill="url(#prGold)" />
          <Path
            d="M15 33 H32 A5.5 5.5 0 0 0 32 22 A7 7 0 0 0 18.5 23.5 A4.8 4.8 0 0 0 15 33 Z"
            fill="#E7F2EE"
            stroke="#0E5A47"
            strokeWidth="1.2"
          />
        </>
      ) : prayerKey === 'maghrib' ? (
        <>
          <Path d="M10 31 H38" stroke="url(#prGold)" strokeWidth="2.8" strokeLinecap="round" />
          <Path d="M16 31 A8 8 0 0 1 32 31 Z" fill="url(#prGold)" />
          <Path
            d="M34 14 A4.5 4.5 0 1 0 34 22 A3.5 3.5 0 1 1 34 14 Z"
            fill="#F8E4AD"
          />
        </>
      ) : (
        <>
          <Path
            d="M27.5 12.5 A11.5 11.5 0 1 0 35.5 31.5 A9.2 9.2 0 1 1 27.5 12.5 Z"
            fill="url(#prGold)"
          />
          <Polygon
            points="33,15 34.2,17.8 37.2,18 34.9,19.9 35.6,22.8 33,21.2 30.4,22.8 31.1,19.9 28.8,18 31.8,17.8"
            fill="#FCEAB8"
          />
        </>
      )}
    </Svg>
  );
}
