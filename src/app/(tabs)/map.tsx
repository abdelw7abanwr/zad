import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  FadeInUp,
  FadeOutUp,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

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

const NODE_VERTICAL_STEP = 108;
const STAGE_TOP_PADDING = 48;
const STAGE_BOTTOM_PADDING = 46;
const CHEST_EXTRA_GAP = 94;

// S-curve horizontal pattern from bottom (Fajr) climbing upward to top (Daily Bonus)
const X_PATTERN_BOTTOM_UP = [0.28, 0.72, 0.28, 0.72, 0.34, 0.5];

function buildSmoothCurvePath(points: { x: number; y: number }[]): string {
  if (points.length < 2) return '';
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const midY = (p0.y + p1.y) / 2;
    d += ` C ${p0.x} ${midY}, ${p1.x} ${midY}, ${p1.x} ${p1.y}`;
  }
  return d;
}

interface ToastState {
  variant: 'encouragement' | 'locked';
  title: string;
  body: string;
}

export default function PrayerMapScreen() {
  const { theme, isDark, toggleLightDark } = useAppTheme();
  const { width: windowWidth } = useWindowDimensions();

  const mapWidth = Math.min(windowWidth - 24, 460);

  const profile = useZadStore((state) => state.profile);
  const completedByDate = useZadStore((state) => state.completedByDate);
  const claimedChests = useZadStore((state) => state.claimedChests);
  const totalPoints = useZadStore((state) => state.totalPoints);
  const togglePrayer = useZadStore((state) => state.togglePrayer);

  const [now, setNow] = useState(() => new Date());
  const [burstEvent, setBurstEvent] = useState<BurstEvent | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [completedDayModal, setCompletedDayModal] = useState<{
    dateLabel: string;
    bonusPoints: number;
  } | null>(null);

  const listRef = useRef<ComponentRef<typeof FlatList<string>>>(null);
  const hasAutoScrolledRef = useRef(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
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

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const todayIso = useMemo(() => toLocalIsoDate(now), [now]);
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

  const pointsPillStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pointsScale.value }],
  }));

  const showToast = (nextToast: ToastState, durationMs = 4000) => {
    setToast(nextToast);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, durationMs);
  };

  const triggerPointsBounce = () => {
    pointsScale.set(
      withSequence(
        withSpring(1.16, { damping: 9, stiffness: 260 }),
        withSpring(1, { damping: 12 })
      )
    );
  };

  const handlePrayerPress = (dateIso: string, prayerKey: PrayerKey) => {
    const result = togglePrayer(dateIso, prayerKey);

    if (result.status === 'blocked') {
      playSound('locked');
      showToast(
        {
          variant: 'locked',
          title:
            result.reason === 'future_day'
              ? 'يوم لم يأتِ بعد'
              : 'لم يحن وقت الصلاة بعد',
          body: result.messageAr,
        },
        3600
      );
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

    setBurstEvent((prev) => ({
      id: (prev?.id ?? 0) + 1,
      points: payload.pointsEarned + payload.bonusEarned,
      comboWord: payload.comboWord,
      accentColor: theme.primary,
    }));

    showToast(
      {
        variant: 'encouragement',
        title: payload.comboWord,
        body: payload.encouragement,
      },
      4200
    );

    if (payload.dayCompleted) {
      const header = formatDayHeaderAr(dateIso, todayIso);
      setTimeout(() => {
        setCompletedDayModal({
          dateLabel: header.dateAr,
          bonusPoints: DAILY_BONUS_POINTS,
        });
      }, 700);
    }
  };

  if (!profile) {
    return null;
  }

  const firstName = getFirstName(profile.fullName);
  const todayDoneCount = completedByDate[todayIso]?.length ?? 0;

  const stageCanvasHeight =
    STAGE_TOP_PADDING +
    CHEST_EXTRA_GAP +
    (PRAYERS.length - 1) * NODE_VERTICAL_STEP +
    STAGE_BOTTOM_PADDING;

  const renderDayStage = ({ item: dateIso }: { item: string }) => {
    const isFutureDay = compareIsoDates(dateIso, todayIso) > 0;
    const isToday = dateIso === todayIso;
    const doneKeys = completedByDate[dateIso] ?? [];
    const chestClaimed = claimedChests.includes(dateIso);
    const dayHeader = formatDayHeaderAr(dateIso, todayIso);

    const bottomY = stageCanvasHeight - STAGE_BOTTOM_PADDING;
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

    return (
      <View style={[styles.stageSection, { width: mapWidth }]}>
        {/* Upward S-Curve Road */}
        <View
          style={[
            styles.mapCanvas,
            { width: mapWidth, height: stageCanvasHeight },
          ]}>
          <Svg
            width={mapWidth}
            height={stageCanvasHeight}
            style={StyleSheet.absoluteFill}>
            <Path
              d={fullRoadPath}
              fill="none"
              stroke={theme.border}
              strokeWidth={14}
              strokeLinecap="round"
            />
            <Path
              d={fullRoadPath}
              fill="none"
              stroke={theme.borderStrong}
              strokeWidth={2}
              strokeDasharray="8 8"
              strokeLinecap="round"
            />
            {litRoadPath ? (
              <Path
                d={litRoadPath}
                fill="none"
                stroke={chestClaimed ? theme.gold : theme.primary}
                strokeWidth={6}
                strokeLinecap="round"
              />
            ) : null}
          </Svg>

          {/* Top of Day: Daily Milestone Reward */}
          <View
            style={[
              styles.chestAnchor,
              {
                left: coordsBottomUp[5].x - 94,
                top: coordsBottomUp[5].y - 28,
              },
            ]}>
            <GlassSurface
              variant="surface"
              radius={Radius.lg}
              style={[
                styles.chestCard,
                chestClaimed && { borderColor: theme.gold },
                isFutureDay && { opacity: 0.65 },
              ]}>
              <TrophyBadge3D size={34} claimed={chestClaimed} />
              <View style={styles.chestTextCol}>
                <Text
                  style={[styles.chestTitle, { color: theme.textPrimary }]}>
                  {chestClaimed ? 'اكتمل اليوم' : 'مكافأة إتمام اليوم'}
                </Text>
                <Text
                  style={[
                    styles.chestBonus,
                    { color: chestClaimed ? theme.gold : theme.textSecondary },
                  ]}>
                  +{DAILY_BONUS_POINTS} نقطة
                </Text>
              </View>
            </GlassSurface>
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
                    left: pt.x - 37,
                    top: pt.y - 37,
                  },
                ]}>
                <PrayerMapNode
                  prayer={prayer}
                  timeLabelAr={avail.timeLabelAr}
                  completed={isCompleted}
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
            isToday && { borderColor: theme.primary, borderWidth: 1.5 },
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
              style={[styles.stageSubtitle, { color: theme.textSecondary }]}>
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

      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* Floating Translucent Apple Material Header */}
        <View style={styles.hudContainer}>
          <GlassSurface
            variant="glass"
            intensity="strong"
            radius={Radius.xl}
            style={styles.hudCard}>
            <View style={styles.hudTopRow}>
              <View style={styles.hudLeftControls}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="الانتقال إلى اليوم الحالي"
                  onPress={() => {
                    playSound('tap');
                    listRef.current?.scrollToEnd({ animated: true });
                  }}
                  style={[
                    styles.iconBtn,
                    {
                      backgroundColor: theme.surfaceMuted,
                      borderColor: theme.border,
                    },
                  ]}>
                  <Ionicons
                    name="today-outline"
                    size={18}
                    color={theme.primary}
                  />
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
                  style={[
                    styles.iconBtn,
                    {
                      backgroundColor: theme.surfaceMuted,
                      borderColor: theme.border,
                    },
                  ]}>
                  <Ionicons
                    name={isDark ? 'sunny-outline' : 'moon-outline'}
                    size={18}
                    color={theme.textPrimary}
                  />
                </Pressable>

                <Animated.View style={pointsPillStyle}>
                  <View
                    style={[
                      styles.pointsChip,
                      {
                        backgroundColor: theme.goldSoft,
                        borderColor: theme.gold,
                      },
                    ]}>
                    <Coin3D size={20} />
                    <Text
                      style={[
                        styles.pointsValue,
                        { color: theme.textPrimary },
                      ]}>
                      {totalPoints}
                    </Text>
                    <Text
                      style={[
                        styles.pointsUnit,
                        { color: theme.textSecondary },
                      ]}>
                      نقطة
                    </Text>
                  </View>
                </Animated.View>
              </View>

              <Pressable
                onPress={() => {
                  playSound('tab');
                  router.push('/(tabs)/profile');
                }}
                style={styles.profileSummary}>
                <Text
                  style={[styles.greetingText, { color: theme.textPrimary }]}
                  numberOfLines={1}>
                  خريطة {firstName}
                </Text>
                <Text
                  style={[styles.subGreeting, { color: theme.textSecondary }]}>
                  الصلاة القادمة: {nextPrayerInfo.prayerNameAr} (
                  {nextPrayerInfo.timeLabelAr})
                </Text>
              </Pressable>
            </View>

            {/* Daily Progress Strip */}
            <View style={styles.progressSection}>
              <View style={styles.progressHeader}>
                <Text
                  style={[styles.progressMeta, { color: theme.textSecondary }]}>
                  المتبقي: {nextPrayerInfo.remainingAr}
                </Text>
                <Text
                  style={[styles.progressMetaBold, { color: theme.primary }]}>
                  فروض اليوم: {todayDoneCount} / {PRAYERS.length}
                </Text>
              </View>
              <View
                style={[
                  styles.progressTrack,
                  { backgroundColor: theme.surfaceMuted },
                ]}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${(todayDoneCount / PRAYERS.length) * 100}%`,
                      backgroundColor: theme.primary,
                    },
                  ]}
                />
              </View>
            </View>
          </GlassSurface>

          {/* Formal Notification Toast */}
          {toast ? (
            <Animated.View
              entering={FadeInUp.duration(220)}
              exiting={FadeOutUp.duration(180)}
              style={styles.toastWrap}>
              <Pressable
                onPress={() => {
                  playSound('tap');
                  setToast(null);
                }}>
                <GlassSurface
                  variant="glass"
                  intensity="strong"
                  radius={Radius.lg}
                  style={[
                    styles.toastCard,
                    {
                      borderColor:
                        toast.variant === 'locked'
                          ? theme.gold
                          : theme.primary,
                    },
                  ]}>
                  <View style={styles.toastTextWrap}>
                    <Text
                      style={[
                        styles.toastTitle,
                        {
                          color:
                            toast.variant === 'locked'
                              ? theme.gold
                              : theme.primary,
                        },
                      ]}>
                      {toast.title}
                    </Text>
                    <Text
                      style={[styles.toastBody, { color: theme.textPrimary }]}>
                      {toast.body}
                    </Text>
                  </View>
                  <Ionicons
                    name={
                      toast.variant === 'locked'
                        ? 'time-outline'
                        : 'checkmark-circle-outline'
                    }
                    size={22}
                    color={
                      toast.variant === 'locked' ? theme.gold : theme.primary
                    }
                  />
                </GlassSurface>
              </Pressable>
            </Animated.View>
          ) : null}
        </View>

        {/* Virtualized Upward Prayer Road */}
        <FlatList
          ref={listRef}
          data={roadDatesTopDown}
          keyExtractor={(dateIso) => dateIso}
          renderItem={renderDayStage}
          onContentSizeChange={() => {
            if (!hasAutoScrolledRef.current) {
              hasAutoScrolledRef.current = true;
              listRef.current?.scrollToEnd({ animated: false });
            }
          }}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View style={styles.roadLabelRow}>
              <Text style={[styles.roadLabelText, { color: theme.textMuted }]}>
                الأيام القادمة تظهر هنا تدريجياً
              </Text>
            </View>
          }
          ListFooterComponent={
            <Pressable
              onPress={() => {
                playSound('tap');
                listRef.current?.scrollToEnd({ animated: true });
              }}
              style={[
                styles.startPill,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                },
              ]}>
              <Ionicons name="arrow-up" size={16} color={theme.primary} />
              <Text style={[styles.startText, { color: theme.textPrimary }]}>
                بداية المسار، اسحب لأعلى لمتابعة الأيام
              </Text>
            </Pressable>
          }
        />
      </SafeAreaView>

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
  hudContainer: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    zIndex: 30,
    maxWidth: 488,
    width: '100%',
    alignSelf: 'center',
  },
  hudCard: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  hudTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  hudLeftControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointsChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: Spacing.md,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  pointsValue: {
    fontFamily: AppFonts.bold,
    fontSize: 16,
  },
  pointsUnit: {
    fontFamily: AppFonts.medium,
    fontSize: 12,
  },
  profileSummary: {
    flex: 1,
    alignItems: 'flex-end',
  },
  greetingText: {
    fontFamily: AppFonts.bold,
    fontSize: 16,
    lineHeight: 22,
  },
  subGreeting: {
    fontFamily: AppFonts.medium,
    fontSize: 12,
  },
  progressSection: {
    gap: 6,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressMeta: {
    fontFamily: AppFonts.medium,
    fontSize: 12,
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
  toastWrap: {
    marginTop: Spacing.sm,
  },
  toastCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    gap: Spacing.md,
    borderWidth: 1,
  },
  toastTextWrap: {
    flex: 1,
    alignItems: 'flex-end',
    gap: 2,
  },
  toastTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 14,
    textAlign: 'right',
  },
  toastBody: {
    fontFamily: AppFonts.regular,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'right',
  },
  scrollContent: {
    alignItems: 'center',
    paddingTop: Spacing.lg,
    paddingBottom: 120,
    paddingHorizontal: Spacing.md,
    gap: Spacing.xl,
  },
  roadLabelRow: {
    paddingVertical: Spacing.xs,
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
    gap: Spacing.sm,
  },
  stageHeader: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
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
    width: 74,
    height: 74,
  },
  chestAnchor: {
    position: 'absolute',
    width: 188,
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
  },
  chestTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 13,
  },
  chestBonus: {
    fontFamily: AppFonts.semiBold,
    fontSize: 12,
  },
});
