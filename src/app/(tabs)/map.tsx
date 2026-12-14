import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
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

import { AuroraBackdrop } from '@/components/AuroraBackdrop';
import { BurstEvent, CandyBurstOverlay } from '@/components/CandyBurstOverlay';
import { DayCompleteModal } from '@/components/DayCompleteModal';
import { GlassSurface } from '@/components/GlassSurface';
import { Coin3D, TrophyBadge3D } from '@/components/Icons3D';
import { NodeLockState, PrayerMapNode } from '@/components/PrayerMapNode';
import { AppFonts } from '@/constants/fonts';
import { getFirstName, PRAYERS } from '@/constants/prayers';
import { Radius, Spacing } from '@/constants/theme';
import { useAppTheme } from '@/hooks/use-app-theme';
import { playSound } from '@/services/soundService';
import { DAILY_BONUS_POINTS, useZadStore } from '@/store/useZadStore';
import { PrayerKey } from '@/types/zad';
import {
  addDaysIso,
  compareIsoDates,
  formatDayHeaderAr,
  getNextPrayerBannerInfo,
  getPrayerAvailability,
  toLocalIsoDate,
} from '@/utils/prayerTimes';

const NODE_VERTICAL_STEP = 96;
const STAGE_TOP_PADDING = 44;
const STAGE_BOTTOM_PADDING = 36;
const CHEST_EXTRA_GAP = 86;
const STAGE_CANVAS_HEIGHT =
  STAGE_TOP_PADDING +
  CHEST_EXTRA_GAP +
  (PRAYERS.length - 1) * NODE_VERTICAL_STEP +
  STAGE_BOTTOM_PADDING;
const STAGE_HEADER_HEIGHT = 72;
const STAGE_ROW_GAP = 8;
const STAGE_BOTTOM_MARGIN = 24;
const STAGE_ITEM_HEIGHT =
  STAGE_CANVAS_HEIGHT + STAGE_ROW_GAP + STAGE_HEADER_HEIGHT + STAGE_BOTTOM_MARGIN;
const LIST_HEADER_HEIGHT = 52;

// S-curve horizontal pattern from bottom (Fajr) climbing upward to top (Daily Bonus)
const X_PATTERN_BOTTOM_UP = [0.27, 0.73, 0.27, 0.73, 0.31, 0.5];

const LANDMARK_ICONS: (keyof typeof MaterialCommunityIcons.glyphMap)[] = [
  'mosque-outline',
  'compass-outline',
  'star-four-points-outline',
  'weather-night',
];

function buildSmoothCurvePath(points: { x: number; y: number }[]): string {
  if (points.length < 2) return '';
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const midY = (p0.y + p1.y) / 2;
    d += ` C ${p0.x} ${midY}, ${p1.x} ${midY}, ${p1.x} ${p1.y}`;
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

function AnimatedMilestoneCard({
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
  const { theme } = useAppTheme();
  const floatY = useSharedValue(0);

  useEffect(() => {
    if (chestClaimed || isToday) {
      floatY.set(
        withRepeat(
          withSequence(
            withTiming(-3.5, { duration: 1700, easing: Easing.inOut(Easing.sin) }),
            withTiming(2, { duration: 1700, easing: Easing.inOut(Easing.sin) })
          ),
          -1,
          true
        )
      );
    } else {
      floatY.set(withTiming(0, { duration: 250 }));
    }
  }, [chestClaimed, isToday, floatY]);

  const cardAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: floatY.value }],
  }));

  return (
    <Animated.View style={cardAnimStyle}>
      <GlassSurface
        variant="surface"
        radius={Radius.lg}
        style={[
          styles.chestCard,
          chestClaimed && {
            borderColor: theme.gold,
            borderWidth: 1.5,
          },
          isToday &&
            !chestClaimed && {
              borderColor: theme.primary,
              borderWidth: 1.2,
            },
          isFutureDay && { opacity: 0.65 },
        ]}>
        <TrophyBadge3D size={36} claimed={chestClaimed} />
        <View style={styles.chestTextCol}>
          <Text style={[styles.chestTitle, { color: theme.textPrimary }]}>
            {chestClaimed ? 'اكتمل اليوم' : 'مكافأة إتمام اليوم'}
          </Text>
          <View style={styles.chestSubRow}>
            <Text
              style={[
                styles.chestBonus,
                { color: chestClaimed ? theme.gold : theme.textSecondary },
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
                            ? theme.gold
                            : theme.primary
                          : theme.border,
                    },
                  ]}
                />
              ))}
            </View>
          </View>
        </View>
      </GlassSurface>
    </Animated.View>
  );
}

export default function PrayerMapScreen() {
  const { theme, isDark, toggleLightDark } = useAppTheme();
  const { width: windowWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const mapWidth = Math.min(windowWidth - 24, 460);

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
    todayOffset + Math.max(0, STAGE_ITEM_HEIGHT - listViewportHeight + 18)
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
        withSpring(1.18, { damping: 8, stiffness: 260 }),
        withSpring(1, { damping: 12 })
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

  const renderDayStage = ({
    item: dateIso,
    index: stageIdx,
  }: {
    item: string;
    index: number;
  }) => {
    const isFutureDay = compareIsoDates(dateIso, todayIso) > 0;
    const isToday = dateIso === todayIso;
    const doneKeys = completedByDate[dateIso] ?? [];
    const chestClaimed = claimedChests.includes(dateIso);
    const dayHeader = formatDayHeaderAr(dateIso, todayIso);

    const bottomY = STAGE_CANVAS_HEIGHT - STAGE_BOTTOM_PADDING;
    const coordsBottomUp = [
      ...PRAYERS.map((_, i) => ({
        x: mapWidth * X_PATTERN_BOTTOM_UP[i],
        y: bottomY - i * NODE_VERTICAL_STEP,
      })),
      {
        x: mapWidth * X_PATTERN_BOTTOM_UP[5],
        y: bottomY - (PRAYERS.length - 1) * NODE_VERTICAL_STEP - CHEST_EXTRA_GAP,
      },
    ];

    // Identify the first available & uncompleted prayer on TODAY for the pulsing beacon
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

    const fullRoadPath = buildSmoothCurvePath(coordsBottomUp);
    const litCount = chestClaimed
      ? coordsBottomUp.length
      : doneKeys.length > 0
        ? Math.min(coordsBottomUp.length, doneKeys.length + 1)
        : 0;
    const litRoadPath =
      litCount >= 2
        ? buildSmoothCurvePath(coordsBottomUp.slice(0, litCount))
        : '';

    const roadBedOuter = isDark
      ? 'rgba(12, 34, 28, 0.95)'
      : 'rgba(11, 70, 57, 0.11)';
    const roadBedInner = isDark ? '#122A24' : '#EAE4D3';
    const roadCenterDash = isDark
      ? 'rgba(222, 192, 116, 0.34)'
      : 'rgba(184, 146, 62, 0.42)';
    const litStrokeColor = chestClaimed ? theme.gold : theme.primary;
    const litGlowColor = chestClaimed
      ? 'rgba(222, 192, 116, 0.34)'
      : isDark
        ? 'rgba(47, 168, 137, 0.34)'
        : 'rgba(11, 70, 57, 0.24)';

    const landmarkA = LANDMARK_ICONS[stageIdx % LANDMARK_ICONS.length];
    const landmarkB = LANDMARK_ICONS[(stageIdx + 2) % LANDMARK_ICONS.length];

    return (
      <View
        style={[
          styles.stageSection,
          { width: mapWidth, height: STAGE_ITEM_HEIGHT },
        ]}>
        {/* Upward Animated S-Curve Journey Road */}
        <View
          style={[
            styles.mapCanvas,
            { width: mapWidth, height: STAGE_CANVAS_HEIGHT },
          ]}>
          {/* Subtle Scenic Courtyard Landmark Medallions */}
          <View
            pointerEvents="none"
            style={[
              styles.landmarkBadge,
              {
                left: mapWidth * 0.08,
                top: STAGE_TOP_PADDING + 124,
                backgroundColor: theme.surfaceMuted,
                borderColor: theme.border,
              },
            ]}>
            <MaterialCommunityIcons
              name={landmarkA}
              size={22}
              color={theme.primary}
            />
          </View>
          <View
            pointerEvents="none"
            style={[
              styles.landmarkBadge,
              {
                right: mapWidth * 0.08,
                top: STAGE_TOP_PADDING + 314,
                backgroundColor: theme.surfaceMuted,
                borderColor: theme.border,
              },
            ]}>
            <MaterialCommunityIcons
              name={landmarkB}
              size={22}
              color={theme.gold}
            />
          </View>

          {/* Layered 3D Ribbon Road SVG */}
          <Svg
            width={mapWidth}
            height={STAGE_CANVAS_HEIGHT}
            style={StyleSheet.absoluteFill}>
            {/* Road Outer Rim */}
            <Path
              d={fullRoadPath}
              fill="none"
              stroke={roadBedOuter}
              strokeWidth={24}
              strokeLinecap="round"
            />
            {/* Road Surface Track */}
            <Path
              d={fullRoadPath}
              fill="none"
              stroke={roadBedInner}
              strokeWidth={16}
              strokeLinecap="round"
            />
            {/* Dashed Golden Guide Centerline */}
            <Path
              d={fullRoadPath}
              fill="none"
              stroke={roadCenterDash}
              strokeWidth={2}
              strokeDasharray="7 9"
              strokeLinecap="round"
            />
            {/* Completed Progress Glow & Core Ribbon */}
            {litRoadPath ? (
              <>
                <Path
                  d={litRoadPath}
                  fill="none"
                  stroke={litGlowColor}
                  strokeWidth={16}
                  strokeLinecap="round"
                />
                <Path
                  d={litRoadPath}
                  fill="none"
                  stroke={litStrokeColor}
                  strokeWidth={7}
                  strokeLinecap="round"
                />
              </>
            ) : null}
            {/* Waypoint Anchor Stones under each node */}
            {coordsBottomUp.slice(0, 5).map((pt, i) => (
              <Circle
                key={i}
                cx={pt.x}
                cy={pt.y}
                r={12}
                fill={
                  doneKeys.includes(PRAYERS[i].key)
                    ? litStrokeColor
                    : roadBedInner
                }
                opacity={0.4}
              />
            ))}
          </Svg>

          {/* Top of Day: Animated Daily Milestone Reward */}
          <View
            style={[
              styles.chestAnchor,
              {
                left: coordsBottomUp[5].x - 104,
                top: coordsBottomUp[5].y - 32,
              },
            ]}>
            <AnimatedMilestoneCard
              chestClaimed={chestClaimed}
              isFutureDay={isFutureDay}
              isToday={isToday}
              doneCount={doneKeys.length}
            />
          </View>

          {/* 5 Prayer Nodes climbing bottom-to-top */}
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
                    left: pt.x - 38,
                    top: pt.y - 39,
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

        {/* Date Header Anchor at the Start (Bottom) of Each Day */}
        <GlassSurface
          variant="surface"
          radius={Radius.lg}
          style={[
            styles.stageHeader,
            isToday && {
              borderColor: theme.primary,
              borderWidth: 1.8,
            },
            isFutureDay && { opacity: 0.72 },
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
              <Text style={[styles.stageTitle, { color: theme.textPrimary }]}>
                {dayHeader.shortDateAr}
              </Text>
            </View>
            <Text
              style={[styles.stageSubtitle, { color: theme.textSecondary }]}
              numberOfLines={1}>
              {dayHeader.dateAr}
            </Text>
          </View>
        </GlassSurface>
      </View>
    );
  };

  return (
    <View style={styles.root}>
      <AuroraBackdrop />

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
                القادم: {nextPrayerInfo.prayerNameAr} ({nextPrayerInfo.timeLabelAr}) • بعد {nextPrayerInfo.remainingAr}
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

        {/* Virtualized Upward Prayer Road — Opens Directly on Today */}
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
                todayOffset + Math.max(0, STAGE_ITEM_HEIGHT - h + 18)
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
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View style={styles.roadLabelRow}>
              <Ionicons
                name="chevron-up-outline"
                size={15}
                color={theme.textMuted}
              />
              <Text style={[styles.roadLabelText, { color: theme.textMuted }]}>
                الأيام القادمة تظهر هنا تدريجياً
              </Text>
            </View>
          }
          ListFooterComponent={
            <Pressable
              onPress={() => {
                playSound('tap');
                scrollToToday(true);
              }}
              style={[
                styles.startPill,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                },
              ]}>
              <Ionicons name="today-outline" size={16} color={theme.primary} />
              <Text style={[styles.startText, { color: theme.textPrimary }]}>
                بداية المسار • اضغط للعودة إلى اليوم
              </Text>
            </Pressable>
          }
        />

        {/* Floating "Back to Today" Pill when scrolled away */}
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
                styles.floatingTodayBtn,
                {
                  backgroundColor: theme.primary,
                  borderColor: theme.gold,
                },
              ]}>
              <Ionicons name="today" size={16} color="#DEC074" />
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
    height: 6,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: Radius.pill,
  },
  scrollContent: {
    alignItems: 'center',
    paddingBottom: 120,
    paddingHorizontal: Spacing.md,
  },
  roadLabelRow: {
    height: LIST_HEADER_HEIGHT,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  roadLabelText: {
    fontFamily: AppFonts.medium,
    fontSize: 13,
    textAlign: 'center',
  },
  startPill: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  startText: {
    fontFamily: AppFonts.semiBold,
    fontSize: 13,
  },
  stageSection: {
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingBottom: STAGE_BOTTOM_MARGIN,
    gap: STAGE_ROW_GAP,
  },
  stageHeader: {
    width: '100%',
    height: STAGE_HEADER_HEIGHT,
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
  landmarkBadge: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.36,
  },
  positionedNode: {
    position: 'absolute',
    width: 76,
    height: 78,
  },
  chestAnchor: {
    position: 'absolute',
    width: 208,
  },
  chestCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    gap: Spacing.sm,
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
    fontFamily: AppFonts.semiBold,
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
  floatingTodayBtn: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radius.pill,
    borderWidth: 1.4,
  },
  floatingTodayText: {
    fontFamily: AppFonts.bold,
    fontSize: 13,
    color: '#FFFFFF',
  },
});
