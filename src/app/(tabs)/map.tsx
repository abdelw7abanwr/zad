import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, {
  ComponentRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  FadeOutDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { BurstEvent, CandyBurstOverlay } from '@/components/CandyBurstOverlay';
import { DayCompleteModal } from '@/components/DayCompleteModal';
import { Coin3D } from '@/components/Icons3D';
import { NodeLockState, PrayerMapNode } from '@/components/PrayerMapNode';
import { AppFonts } from '@/constants/fonts';
import { getFirstName, PRAYERS } from '@/constants/prayers';
import { Radius, Spacing } from '@/constants/theme';
import { useAppTheme } from '@/hooks/use-app-theme';
import { playSound } from '@/services/soundService';
import { DAILY_BONUS_POINTS, useZadStore } from '@/store/useZadStore';
import { useAuthSyncStore } from '@/sync/syncEngine';
import { PrayerKey } from '@/types/zad';
import {
  addDaysIso,
  compareIsoDates,
  formatDayHeaderAr,
  getNextPrayerBannerInfo,
  getPrayerAvailability,
  toLocalIsoDate,
} from '@/utils/prayerTimes';

const MAP_WORLD_LIGHT = require('@/assets/images/map-world-light.jpg');
const MAP_WORLD_DARK = require('@/assets/images/map-world-dark.jpg');
const CHEST_3D_IMAGE = require('@/assets/images/chest-3d.jpg');

const NODE_VERTICAL_STEP = 102;
const STAGE_TOP_PADDING = 52;
const STAGE_BOTTOM_PADDING = 42;
const CHEST_EXTRA_GAP = 90;
const STAGE_CANVAS_HEIGHT =
  STAGE_TOP_PADDING +
  CHEST_EXTRA_GAP +
  (PRAYERS.length - 1) * NODE_VERTICAL_STEP +
  STAGE_BOTTOM_PADDING;
const STAGE_HEADER_HEIGHT = 76;
const STAGE_ROW_GAP = 8;
const STAGE_BOTTOM_MARGIN = 18;
const STAGE_ITEM_HEIGHT =
  STAGE_CANVAS_HEIGHT + STAGE_ROW_GAP + STAGE_HEADER_HEIGHT + STAGE_BOTTOM_MARGIN;
const LIST_HEADER_HEIGHT = 48;

// Winding S-curve centered cleanly inside the uncluttered 3D sunlit/moonlit valley corridor
const X_PATTERN_BOTTOM_UP = [0.32, 0.68, 0.32, 0.68, 0.37, 0.5];

function buildSmoothCurvePath(
  points: { x: number; y: number }[],
  offsetY = 0
): string {
  if (points.length < 2) return '';
  let d = `M ${points[0].x} ${points[0].y + offsetY}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const midY = (p0.y + p1.y) / 2 + offsetY;
    d += ` C ${p0.x} ${midY}, ${p1.x} ${midY}, ${p1.x} ${p1.y + offsetY}`;
  }
  return d;
}

function AnimatedProgressBar({
  progress,
  trackColor,
  fillColor,
  goldColor,
  completed,
}: {
  progress: number;
  trackColor: string;
  fillColor: string;
  goldColor: string;
  completed: boolean;
}) {
  const animWidth = useSharedValue(progress);

  useEffect(() => {
    animWidth.set(withSpring(progress, { damping: 16, stiffness: 160 }));
  }, [progress, animWidth]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${Math.max(0, Math.min(100, animWidth.value * 100))}%`,
  }));

  return (
    <View style={[styles.progressTrack, { backgroundColor: trackColor }]}>
      <Animated.View
        style={[
          styles.progressFill,
          { backgroundColor: completed ? goldColor : fillColor },
          fillStyle,
        ]}
      />
    </View>
  );
}

function Animated3DChestBanner({
  chestClaimed,
  isFutureDay,
  isToday,
  doneCount,
}: {
  chestClaimed: boolean;
  isFutureDay: boolean;
  isToday: boolean;
  doneCount: number;
}) {
  const { theme, isDark } = useAppTheme();
  const floatY = useSharedValue(0);
  const glowScale = useSharedValue(1);

  useEffect(() => {
    if (chestClaimed || isToday) {
      floatY.set(
        withRepeat(
          withSequence(
            withTiming(-4.5, {
              duration: 1550,
              easing: Easing.inOut(Easing.sin),
            }),
            withTiming(2, {
              duration: 1550,
              easing: Easing.inOut(Easing.sin),
            })
          ),
          -1,
          true
        )
      );
      if (chestClaimed) {
        glowScale.set(
          withRepeat(
            withSequence(
              withTiming(1.06, { duration: 1200 }),
              withTiming(1, { duration: 1200 })
            ),
            -1,
            true
          )
        );
      }
    } else {
      floatY.set(withTiming(0, { duration: 220 }));
      glowScale.set(1);
    }
  }, [chestClaimed, isToday, floatY, glowScale]);

  const cardAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: floatY.value }, { scale: glowScale.value }],
  }));

  const cardBg = isDark
    ? 'rgba(9, 31, 26, 0.94)'
    : 'rgba(255, 251, 242, 0.96)';
  const cardLedge = chestClaimed
    ? '#B58424'
    : isDark
      ? '#04120F'
      : '#D0C4A9';

  return (
    <Animated.View style={cardAnimStyle}>
      <View
        style={[
          styles.chestPlaque3D,
          {
            backgroundColor: cardBg,
            borderColor: chestClaimed
              ? '#E8C266'
              : isToday
                ? theme.primary
                : theme.border,
            borderBottomColor: cardLedge,
            opacity: isFutureDay ? 0.72 : 1,
          },
        ]}>
        {/* 3D Rendered Emerald & Gold Treasure Chest Medallion */}
        <View
          style={[
            styles.chestMedallionRing,
            {
              borderColor: chestClaimed ? '#F5D67B' : '#C5A252',
              opacity: isFutureDay ? 0.6 : 1,
            },
          ]}>
          <Image
            source={CHEST_3D_IMAGE}
            style={styles.chestThumb}
            contentFit="cover"
            alt="صندوق مكافأة إتمام اليوم"
            accessibilityLabel="صندوق مكافأة إتمام اليوم"
          />
        </View>

        <View style={styles.chestTextCol}>
          <Text style={[styles.chestTitle, { color: theme.textPrimary }]}>
            {chestClaimed ? 'اكتمل كنز اليوم' : 'صندوق مكافأة اليوم'}
          </Text>
          <View style={styles.chestSubRow}>
            <Text
              style={[
                styles.chestBonus,
                { color: chestClaimed ? theme.gold : theme.primary },
              ]}>
              +{DAILY_BONUS_POINTS} نقطة
            </Text>
            <View style={styles.miniSegmentsRow}>
              {PRAYERS.map((p, idx) => (
                <View
                  key={p.key}
                  style={[
                    styles.miniSegment,
                    {
                      backgroundColor:
                        idx < doneCount
                          ? chestClaimed
                            ? '#E6BC57'
                            : theme.primary
                          : theme.border,
                    },
                  ]}
                />
              ))}
            </View>
          </View>
        </View>
      </View>
    </Animated.View>
  );
}

export default function PrayerMapScreen() {
  const { theme, isDark, toggleLightDark } = useAppTheme();
  const { width: windowWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const stageContentWidth = Math.min(windowWidth, 460);

  const profile = useZadStore((state) => state.profile);
  const completedByDate = useZadStore((state) => state.completedByDate);
  const claimedChests = useZadStore((state) => state.claimedChests);
  const totalPoints = useZadStore((state) => state.totalPoints);
  const togglePrayer = useZadStore((state) => state.togglePrayer);
  const showIslandNotice = useZadStore((state) => state.showIslandNotice);

  const [now, setNow] = useState(() => new Date());
  const [burstEvent, setBurstEvent] = useState<BurstEvent | null>(null);
  const [showBackToToday, setShowBackToToday] = useState(false);
  const [listViewportHeight, setListViewportHeight] = useState(600);
  const [completedDayModal, setCompletedDayModal] = useState<{
    dateLabel: string;
    bonusPoints: number;
  } | null>(null);

  const listRef = useRef<ComponentRef<typeof FlatList<string>>>(null);
  const hasCenteredTodayRef = useRef(false);
  const pointsScale = useSharedValue(1);

  useEffect(() => {
    if (!profile) {
      router.replace('/');
    }
  }, [profile]);

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(new Date());
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const todayIso = useMemo(() => toLocalIsoDate(now), [now]);
  const todayHeader = useMemo(
    () => formatDayHeaderAr(todayIso, todayIso),
    [todayIso]
  );
  const nextPrayerInfo = useMemo(() => getNextPrayerBannerInfo(now), [now]);

  // Earliest date at the BOTTOM, climbing UPWARD to upcoming dates
  const roadDatesTopDown = useMemo(() => {
    const joined = profile?.joinedDateIso ?? todayIso;
    const minAllowedStart = addDaysIso(todayIso, -10);
    const startIso =
      compareIsoDates(joined, todayIso) <= 0
        ? compareIsoDates(joined, minAllowedStart) < 0
          ? minAllowedStart
          : joined
        : todayIso;

    const endIso = addDaysIso(todayIso, 5);
    const datesAsc: string[] = [];
    let cursor = startIso;
    while (compareIsoDates(cursor, endIso) <= 0) {
      datesAsc.push(cursor);
      cursor = addDaysIso(cursor, 1);
    }

    return datesAsc.reverse();
  }, [profile?.joinedDateIso, todayIso]);

  const todayIndex = useMemo(() => {
    const idx = roadDatesTopDown.indexOf(todayIso);
    return idx >= 0 ? idx : 0;
  }, [roadDatesTopDown, todayIso]);

  const todayOffset = LIST_HEADER_HEIGHT + todayIndex * STAGE_ITEM_HEIGHT;
  const todayFocusedOffset = Math.max(
    0,
    todayOffset + Math.max(0, STAGE_ITEM_HEIGHT - listViewportHeight + 16)
  );

  const scrollToToday = useCallback(
    (animated: boolean) => {
      listRef.current?.scrollToOffset({
        offset: todayFocusedOffset,
        animated,
      });
    },
    [todayFocusedOffset]
  );

  const handleScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = e.nativeEvent.contentOffset.y;
      const farFromToday =
        Math.abs(y - todayFocusedOffset) > STAGE_ITEM_HEIGHT * 0.6;
      setShowBackToToday((prev) => (prev !== farFromToday ? farFromToday : prev));
    },
    [todayFocusedOffset]
  );

  const pointsPillStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pointsScale.value }],
  }));

  const triggerPointsBounce = () => {
    pointsScale.set(
      withSequence(
        withSpring(1.2, { damping: 7, stiffness: 270 }),
        withSpring(1, { damping: 11 })
      )
    );
  };

  const handlePrayerPress = (dateIso: string, prayerKey: PrayerKey) => {
    const result = togglePrayer(dateIso, prayerKey);

    if (result.status === 'blocked') {
      playSound('locked');
      showIslandNotice({
        variant: 'locked',
        title:
          result.reason === 'future_day'
            ? 'يوم لم يأتِ بعد'
            : 'لم يحن وقت الصلاة بعد',
        body: result.messageAr,
      });
      return;
    }

    if (result.status === 'unchecked') {
      playSound('undo');
      return;
    }

    const { payload } = result;
    triggerPointsBounce();

    if (payload.dayCompleted) {
      playSound('fanfare');
    } else {
      playSound('prayer');
    }

    const totalAwarded = payload.pointsEarned + payload.bonusEarned;
    void useAuthSyncStore.getState().queuePointsEvent({
      source: 'prayer',
      points: totalAwarded,
      dateIso,
      refId: `${dateIso}:${prayerKey}`,
    });

    setBurstEvent((prev) => ({
      id: (prev?.id ?? 0) + 1,
      points: totalAwarded,
      comboWord: payload.comboWord,
      accentColor: theme.primary,
    }));

    showIslandNotice({
      variant: payload.dayCompleted ? 'bonus' : 'points',
      points: totalAwarded,
      title: payload.comboWord,
      body: payload.encouragement,
    });

    if (payload.dayCompleted) {
      const header = formatDayHeaderAr(dateIso, todayIso);
      setTimeout(() => {
        setCompletedDayModal({
          dateLabel: header.dateAr,
          bonusPoints: DAILY_BONUS_POINTS,
        });
      }, 720);
    }
  };

  if (!profile) {
    return null;
  }

  const firstName = getFirstName(profile.fullName);
  const todayDoneCount = completedByDate[todayIso]?.length ?? 0;
  const worldBgSource = isDark ? MAP_WORLD_DARK : MAP_WORLD_LIGHT;
  const worldBaseColor = isDark ? '#08241E' : '#8EB768';

  const renderDayStage = ({ item: dateIso }: { item: string }) => {
    const isFutureDay = compareIsoDates(dateIso, todayIso) > 0;
    const isToday = dateIso === todayIso;
    const doneKeys = completedByDate[dateIso] ?? [];
    const chestClaimed = claimedChests.includes(dateIso);
    const dayHeader = formatDayHeaderAr(dateIso, todayIso);

    const bottomY = STAGE_CANVAS_HEIGHT - STAGE_BOTTOM_PADDING;
    const coordsBottomUp = [
      ...PRAYERS.map((_, i) => ({
        x: stageContentWidth * X_PATTERN_BOTTOM_UP[i],
        y: bottomY - i * NODE_VERTICAL_STEP,
      })),
      {
        x: stageContentWidth * X_PATTERN_BOTTOM_UP[5],
        y: bottomY - (PRAYERS.length - 1) * NODE_VERTICAL_STEP - CHEST_EXTRA_GAP,
      },
    ];

    // Identify the first actionable prayer on TODAY for the bouncing 3D level pin
    let currentFocusKey: PrayerKey | null = null;
    if (isToday) {
      for (const prayer of PRAYERS) {
        const avail = getPrayerAvailability(dateIso, prayer.key, now);
        if (avail.allowed && !doneKeys.includes(prayer.key)) {
          currentFocusKey = prayer.key;
          break;
        }
      }
    }

    const roadShadowPath = buildSmoothCurvePath(coordsBottomUp, 8);
    const roadCurbPath = buildSmoothCurvePath(coordsBottomUp, 4);
    const roadTopPath = buildSmoothCurvePath(coordsBottomUp, 0);
    const roadHighlightPath = buildSmoothCurvePath(coordsBottomUp, -2);

    const litCount = chestClaimed
      ? coordsBottomUp.length
      : doneKeys.length > 0
        ? Math.min(coordsBottomUp.length, doneKeys.length + 1)
        : 0;
    const litRoadPath =
      litCount >= 2
        ? buildSmoothCurvePath(coordsBottomUp.slice(0, litCount), 0)
        : '';

    // 3D Raised Paved Stone & Gold Road Palette
    const roadShadowStroke = isDark
      ? 'rgba(0, 0, 0, 0.52)'
      : 'rgba(26, 48, 28, 0.28)';
    const roadCurbStroke = isDark ? '#0B3028' : '#CBB88F';
    const roadTopStroke = isDark ? '#1A4E42' : '#F6EBD0';
    const roadHighlightStroke = isDark
      ? 'rgba(130, 214, 190, 0.24)'
      : 'rgba(255, 253, 245, 0.72)';
    const roadPebbleDash = isDark
      ? 'rgba(235, 204, 128, 0.42)'
      : 'rgba(184, 146, 62, 0.48)';
    const litCoreColor = chestClaimed ? '#E9BF58' : '#18886A';
    const litGlowColor = chestClaimed
      ? 'rgba(245, 208, 108, 0.45)'
      : 'rgba(47, 196, 152, 0.38)';

    const gateBg = isDark
      ? 'rgba(9, 31, 26, 0.94)'
      : 'rgba(255, 252, 244, 0.96)';
    const gateLedge = isToday
      ? '#08362B'
      : isDark
        ? '#04120F'
        : '#CBBFA6';

    return (
      <View
        style={[
          styles.stageTileFullBleed,
          { width: windowWidth, height: STAGE_ITEM_HEIGHT },
        ]}>
        {/* Full-Bleed 3D Painted Isometric World Diorama Backdrop */}
        <Image
          source={worldBgSource}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          cachePolicy="memory-disk"
          alt=""
          accessible={false}
        />

        {/* Subtle future-day mist tint so upcoming days look playfully veiled */}
        {isFutureDay ? (
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: isDark
                  ? 'rgba(4, 18, 15, 0.28)'
                  : 'rgba(250, 246, 234, 0.24)',
              },
            ]}
          />
        ) : null}

        {/* Centered Interactive 3D Map Column */}
        <View style={[styles.stageSection, { width: stageContentWidth }]}>
          <View
            style={[
              styles.mapCanvas,
              { width: stageContentWidth, height: STAGE_CANVAS_HEIGHT },
            ]}>
            {/* Multi-Layered 3D Extruded Paved Stone & Gold Road */}
            <Svg
              width={stageContentWidth}
              height={STAGE_CANVAS_HEIGHT}
              style={StyleSheet.absoluteFill}>
              {/* 1. Deep Ground Drop Shadow */}
              <Path
                d={roadShadowPath}
                fill="none"
                stroke={roadShadowStroke}
                strokeWidth={30}
                strokeLinecap="round"
              />
              {/* 2. 3D Extruded Stone Curb / Side Wall */}
              <Path
                d={roadCurbPath}
                fill="none"
                stroke={roadCurbStroke}
                strokeWidth={28}
                strokeLinecap="round"
              />
              {/* 3. Raised Paved Road Surface */}
              <Path
                d={roadTopPath}
                fill="none"
                stroke={roadTopStroke}
                strokeWidth={23}
                strokeLinecap="round"
              />
              {/* 4. Sunlit Top Bevel Highlight */}
              <Path
                d={roadHighlightPath}
                fill="none"
                stroke={roadHighlightStroke}
                strokeWidth={12}
                strokeLinecap="round"
              />
              {/* 5. Golden Stepping-Stone Dots along Trail */}
              <Path
                d={roadTopPath}
                fill="none"
                stroke={roadPebbleDash}
                strokeWidth={4}
                strokeDasharray="1 15"
                strokeLinecap="round"
              />
              {/* 6. Completed Glowing Progress Ribbon */}
              {litRoadPath ? (
                <>
                  <Path
                    d={litRoadPath}
                    fill="none"
                    stroke={litGlowColor}
                    strokeWidth={18}
                    strokeLinecap="round"
                  />
                  <Path
                    d={litRoadPath}
                    fill="none"
                    stroke={litCoreColor}
                    strokeWidth={9}
                    strokeLinecap="round"
                  />
                  <Path
                    d={litRoadPath}
                    fill="none"
                    stroke="rgba(255, 250, 230, 0.55)"
                    strokeWidth={2.5}
                    strokeDasharray="2 12"
                    strokeLinecap="round"
                  />
                </>
              ) : null}
              {/* Elevated Stepping-Stone Base Pads under each Prayer Node */}
              {coordsBottomUp.slice(0, 5).map((pt, i) => (
                <Circle
                  key={i}
                  cx={pt.x}
                  cy={pt.y + 4}
                  r={18}
                  fill={
                    doneKeys.includes(PRAYERS[i].key)
                      ? litGlowColor
                      : roadCurbStroke
                  }
                  opacity={0.75}
                />
              ))}
            </Svg>

            {/* Top of Day: Floating 3D Emerald & Gold Treasure Chest */}
            <View
              style={[
                styles.chestAnchor,
                {
                  left: coordsBottomUp[5].x - 114,
                  top: coordsBottomUp[5].y - 34,
                },
              ]}>
              <Animated3DChestBanner
                chestClaimed={chestClaimed}
                isFutureDay={isFutureDay}
                isToday={isToday}
                doneCount={doneKeys.length}
              />
            </View>

            {/* 5 Chunky 3D Glossy Prayer Medallions */}
            {PRAYERS.map((prayer, index) => {
              const pt = coordsBottomUp[index];
              const isCompleted = doneKeys.includes(prayer.key);
              const avail = getPrayerAvailability(dateIso, prayer.key, now);
              const lockState: NodeLockState = avail.allowed
                ? 'none'
                : avail.reason === 'future_day'
                  ? 'future_day'
                  : 'future_prayer';
              const labelSide =
                X_PATTERN_BOTTOM_UP[index] < 0.5 ? 'right' : 'left';

              return (
                <View
                  key={prayer.key}
                  style={[
                    styles.positionedNode,
                    {
                      left: pt.x - 41,
                      top: pt.y - 43,
                    },
                  ]}>
                  <PrayerMapNode
                    prayer={prayer}
                    timeLabelAr={avail.timeLabelAr}
                    completed={isCompleted}
                    isCurrentFocus={prayer.key === currentFocusKey}
                    lockState={lockState}
                    labelSide={labelSide}
                    onPress={() => handlePrayerPress(dateIso, prayer.key)}
                  />
                </View>
              );
            })}
          </View>

          {/* 3D Carved Date Gate Plaque at the Start (Bottom) of Each Day */}
          <View style={styles.gatePadding}>
            <View
              style={[
                styles.stageGate3D,
                {
                  backgroundColor: gateBg,
                  borderColor: isToday
                    ? theme.primary
                    : chestClaimed
                      ? theme.gold
                      : theme.border,
                  borderBottomColor: gateLedge,
                  opacity: isFutureDay ? 0.85 : 1,
                },
              ]}>
              <View
                style={[
                  styles.stageCountBadge,
                  {
                    backgroundColor: chestClaimed
                      ? theme.goldSoft
                      : isFutureDay
                        ? theme.surfaceMuted
                        : theme.primarySoft,
                  },
                ]}>
                <Text
                  style={[
                    styles.stageCountText,
                    {
                      color: chestClaimed
                        ? theme.gold
                        : isFutureDay
                          ? theme.textMuted
                          : theme.primary,
                    },
                  ]}>
                  {chestClaimed
                    ? 'مكتمل'
                    : isFutureDay
                      ? 'قادم'
                      : `${doneKeys.length} / ${PRAYERS.length}`}
                </Text>
              </View>

              <View style={styles.stageTitleCol}>
                <View style={styles.dateTitleRow}>
                  {dayHeader.relativeBadge ? (
                    <View
                      style={[
                        styles.relativeChip,
                        {
                          backgroundColor: isToday
                            ? theme.primary
                            : theme.surfaceMuted,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.relativeChipText,
                          {
                            color: isToday
                              ? theme.textOnPrimary
                              : theme.textSecondary,
                          },
                        ]}>
                        {dayHeader.relativeBadge}
                      </Text>
                    </View>
                  ) : null}
                  <Text
                    style={[styles.stageTitle, { color: theme.textPrimary }]}>
                    {dayHeader.shortDateAr}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.stageSubtitle,
                    { color: theme.textSecondary },
                  ]}
                  numberOfLines={1}>
                  {dayHeader.dateAr}
                </Text>
              </View>
            </View>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: worldBaseColor }]}>
      <View style={styles.safeArea}>
        {/* Royal Andalusian Emerald Top Header Bar */}
        <View
          style={[
            styles.solidTopBar,
            {
              backgroundColor: theme.headerBg,
              paddingTop: insets.top + 8,
            },
          ]}>
          <View style={styles.topBarInner}>
            <Animated.View style={[styles.topSideLeft, pointsPillStyle]}>
              <View style={styles.headerPointsPill}>
                <Coin3D size={16} />
                <Text style={styles.headerPointsText}>{totalPoints}</Text>
              </View>
            </Animated.View>

            <View style={styles.topTitleCenter}>
              <Text style={styles.topBarTitle} numberOfLines={1}>
                خريطة {firstName}
              </Text>
              <Text style={styles.topBarDateSub} numberOfLines={1}>
                {todayHeader.dateAr}
              </Text>
            </View>

            <View style={styles.topSideRight}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="الانتقال إلى اليوم الحالي"
                onPress={() => {
                  playSound('tap');
                  scrollToToday(true);
                }}
                style={styles.topIconHit}>
                <Ionicons name="today-outline" size={20} color="#DEC074" />
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  isDark ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الداكن'
                }
                onPress={() => {
                  playSound('tap');
                  void toggleLightDark();
                }}
                style={styles.topIconHit}>
                <Ionicons
                  name={isDark ? 'sunny-outline' : 'moon-outline'}
                  size={20}
                  color="#FFFFFF"
                />
              </Pressable>
            </View>
          </View>
        </View>

        {/* Animated Sub-header Strip for Next Prayer & Today Progress */}
        <View
          style={[
            styles.subStrip,
            {
              backgroundColor: theme.surface,
              borderBottomColor: theme.border,
            },
          ]}>
          <View style={styles.subStripInner}>
            <View style={styles.progressHeader}>
              <Text
                style={[styles.progressMeta, { color: theme.textSecondary }]}
                numberOfLines={1}>
                القادم: {nextPrayerInfo.prayerNameAr} ({nextPrayerInfo.timeLabelAr}) بعد {nextPrayerInfo.remainingAr}
              </Text>
              <Text
                style={[
                  styles.progressMetaBold,
                  {
                    color:
                      todayDoneCount >= PRAYERS.length
                        ? theme.gold
                        : theme.primary,
                  },
                ]}>
                اليوم {todayDoneCount}/{PRAYERS.length}
              </Text>
            </View>
            <AnimatedProgressBar
              progress={todayDoneCount / PRAYERS.length}
              trackColor={theme.surfaceMuted}
              fillColor={theme.primary}
              goldColor={theme.gold}
              completed={todayDoneCount >= PRAYERS.length}
            />
          </View>
        </View>

        {/* Full-Bleed 3D Isometric World Prayer Journey — Opens Directly on Today */}
        <FlatList
          ref={listRef}
          data={roadDatesTopDown}
          keyExtractor={(dateIso) => dateIso}
          renderItem={renderDayStage}
          initialScrollIndex={todayIndex}
          getItemLayout={(_, index) => ({
            length: STAGE_ITEM_HEIGHT,
            offset: LIST_HEADER_HEIGHT + index * STAGE_ITEM_HEIGHT,
            index,
          })}
          onLayout={(e) => {
            const h = e.nativeEvent.layout.height;
            if (h > 0 && Math.abs(h - listViewportHeight) > 4) {
              setListViewportHeight(h);
            }
            if (!hasCenteredTodayRef.current && h > 0) {
              hasCenteredTodayRef.current = true;
              const target = Math.max(
                0,
                todayOffset + Math.max(0, STAGE_ITEM_HEIGHT - h + 16)
              );
              requestAnimationFrame(() => {
                listRef.current?.scrollToOffset({
                  offset: target,
                  animated: false,
                });
              });
            }
          }}
          onScrollToIndexFailed={() => {
            setTimeout(() => scrollToToday(false), 120);
          }}
          onScroll={handleScroll}
          scrollEventThrottle={64}
          windowSize={5}
          initialNumToRender={3}
          maxToRenderPerBatch={2}
          contentContainerStyle={[
            styles.scrollContent,
            { backgroundColor: worldBaseColor },
          ]}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View
              style={[
                styles.roadLabelRow,
                { backgroundColor: worldBaseColor },
              ]}>
              <Ionicons
                name="chevron-up-outline"
                size={15}
                color={isDark ? '#A7CFC3' : '#1D3B26'}
              />
              <Text
                style={[
                  styles.roadLabelText,
                  { color: isDark ? '#A7CFC3' : '#1D3B26' },
                ]}>
                الأيام القادمة تظهر هنا تدريجياً
              </Text>
            </View>
          }
          ListFooterComponent={
            <View
              style={[
                styles.footerBand,
                { backgroundColor: worldBaseColor },
              ]}>
              <Pressable
                onPress={() => {
                  playSound('tap');
                  scrollToToday(true);
                }}
                style={[
                  styles.startPill3D,
                  {
                    backgroundColor: isDark
                      ? 'rgba(9, 31, 26, 0.94)'
                      : 'rgba(255, 252, 245, 0.96)',
                    borderColor: theme.gold,
                    borderBottomColor: isDark ? '#04120F' : '#C6B38E',
                  },
                ]}>
                <Ionicons name="today-outline" size={16} color={theme.primary} />
                <Text style={[styles.startText, { color: theme.textPrimary }]}>
                  بداية المسار، اضغط للعودة إلى اليوم
                </Text>
              </Pressable>
            </View>
          }
        />

        {/* Floating 3D "Back to Today" Pill when scrolled away */}
        {showBackToToday ? (
          <Animated.View
            entering={FadeInDown.duration(220)}
            exiting={FadeOutDown.duration(180)}
            style={[
              styles.floatingTodayWrap,
              {
                bottom:
                  Platform.OS === 'ios'
                    ? insets.bottom + 66
                    : insets.bottom + 84,
              },
            ]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="العودة إلى تاريخ اليوم الحالي"
              onPress={() => {
                playSound('tap');
                scrollToToday(true);
              }}
              style={[
                styles.floatingTodayBtn3D,
                {
                  backgroundColor: theme.primary,
                  borderColor: '#F3D686',
                  borderBottomColor: '#05221B',
                },
              ]}>
              <Ionicons name="today" size={16} color="#F3D686" />
              <Text style={styles.floatingTodayText}>العودة لليوم</Text>
            </Pressable>
          </Animated.View>
        ) : null}
      </View>

      <CandyBurstOverlay event={burstEvent} />

      <DayCompleteModal
        visible={Boolean(completedDayModal)}
        stageTitle={completedDayModal?.dateLabel ?? ''}
        bonusPoints={completedDayModal?.bonusPoints ?? DAILY_BONUS_POINTS}
        fullName={profile.fullName}
        gender={profile.gender}
        hasNextStage
        onClose={() => setCompletedDayModal(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  solidTopBar: {
    paddingHorizontal: Spacing.md,
    paddingBottom: 12,
    zIndex: 30,
  },
  topBarInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    maxWidth: 500,
    width: '100%',
    alignSelf: 'center',
    minHeight: 40,
  },
  topSideLeft: {
    width: 82,
    alignItems: 'flex-start',
  },
  topTitleCenter: {
    flex: 1,
    alignItems: 'center',
  },
  topSideRight: {
    width: 82,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 2,
  },
  topBarTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 17,
    color: '#FFFFFF',
    textAlign: 'center',
    lineHeight: 22,
  },
  topBarDateSub: {
    fontFamily: AppFonts.medium,
    fontSize: 11,
    color: '#DEC074',
    textAlign: 'center',
    lineHeight: 15,
  },
  headerPointsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.22)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  headerPointsText: {
    fontFamily: AppFonts.bold,
    fontSize: 13,
    color: '#FFFFFF',
  },
  topIconHit: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subStrip: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 10,
    zIndex: 25,
  },
  subStripInner: {
    maxWidth: 488,
    width: '100%',
    alignSelf: 'center',
    gap: 6,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  progressMeta: {
    fontFamily: AppFonts.medium,
    fontSize: 12,
    flex: 1,
  },
  progressMetaBold: {
    fontFamily: AppFonts.bold,
    fontSize: 12,
  },
  progressTrack: {
    height: 7,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: Radius.pill,
  },
  scrollContent: {
    paddingBottom: 112,
  },
  roadLabelRow: {
    height: LIST_HEADER_HEIGHT,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  roadLabelText: {
    fontFamily: AppFonts.bold,
    fontSize: 13,
    textAlign: 'center',
  },
  footerBand: {
    paddingVertical: Spacing.lg,
    alignItems: 'center',
  },
  startPill3D: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: Radius.pill,
    borderWidth: 1.4,
    borderBottomWidth: 3.5,
  },
  startText: {
    fontFamily: AppFonts.bold,
    fontSize: 13,
  },
  stageTileFullBleed: {
    position: 'relative',
    alignItems: 'center',
    overflow: 'hidden',
  },
  stageSection: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingBottom: STAGE_BOTTOM_MARGIN,
    gap: STAGE_ROW_GAP,
  },
  gatePadding: {
    width: '100%',
    paddingHorizontal: Spacing.lg,
  },
  stageGate3D: {
    width: '100%',
    height: STAGE_HEADER_HEIGHT,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderBottomWidth: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
  },
  stageCountBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  stageCountText: {
    fontFamily: AppFonts.bold,
    fontSize: 13,
  },
  stageTitleCol: {
    alignItems: 'flex-end',
    gap: 2,
  },
  dateTitleRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  relativeChip: {
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  relativeChipText: {
    fontFamily: AppFonts.bold,
    fontSize: 11,
  },
  stageTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 16,
    lineHeight: 22,
  },
  stageSubtitle: {
    fontFamily: AppFonts.regular,
    fontSize: 12,
  },
  mapCanvas: {
    position: 'relative',
  },
  positionedNode: {
    position: 'absolute',
    width: 82,
    height: 86,
  },
  chestAnchor: {
    position: 'absolute',
    width: 228,
  },
  chestPlaque3D: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radius.xl,
    borderWidth: 1.5,
    borderBottomWidth: 4,
    gap: Spacing.sm,
  },
  chestMedallionRing: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2.5,
    overflow: 'hidden',
  },
  chestThumb: {
    width: '100%',
    height: '100%',
  },
  chestTextCol: {
    alignItems: 'flex-end',
    gap: 2,
  },
  chestTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 13,
  },
  chestSubRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
  },
  chestBonus: {
    fontFamily: AppFonts.bold,
    fontSize: 12,
  },
  miniSegmentsRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 3,
  },
  miniSegment: {
    width: 10,
    height: 4,
    borderRadius: 2,
  },
  floatingTodayWrap: {
    position: 'absolute',
    alignSelf: 'center',
    zIndex: 35,
  },
  floatingTodayBtn3D: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    borderBottomWidth: 3.5,
  },
  floatingTodayText: {
    fontFamily: AppFonts.bold,
    fontSize: 13,
    color: '#FFFFFF',
  },
});
