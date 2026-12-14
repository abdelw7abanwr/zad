import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Linking,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuroraBackdrop } from '@/components/AuroraBackdrop';
import { formatArabicDate } from '@/components/DateOfBirthPicker';
import { GlassSurface } from '@/components/GlassSurface';
import {
  AdhkarIcon3D,
  Coin3D,
  MushafIcon3D,
  RankBadge3D,
  TrophyBadge3D,
} from '@/components/Icons3D';
import { AppFonts } from '@/constants/fonts';
import { PRAYERS } from '@/constants/prayers';
import { Radius, Spacing, ThemePreference } from '@/constants/theme';
import { useAppTheme } from '@/hooks/use-app-theme';
import { playSound } from '@/services/soundService';
import { useZadStore } from '@/store/useZadStore';
import { PrayerMeta } from '@/types/zad';
import {
  calculateAgeYears,
  formatDayHeaderAr,
  getPrayerAvailability,
  toLocalIsoDate,
} from '@/utils/prayerTimes';

interface RankInfo {
  title: string;
  tier: 'bronze' | 'silver' | 'emerald' | 'gold';
  nextTitle: string | null;
  progress: number;
  remaining: number;
}

function getRankInfo(points: number): RankInfo {
  if (points >= 800) {
    return {
      title: 'المستوى المتقدم',
      tier: 'gold',
      nextTitle: null,
      progress: 1,
      remaining: 0,
    };
  }
  if (points >= 400) {
    return {
      title: 'مستوى الثبات',
      tier: 'emerald',
      nextTitle: 'المستوى المتقدم',
      progress: (points - 400) / 400,
      remaining: 800 - points,
    };
  }
  if (points >= 150) {
    return {
      title: 'مستوى المواظبة',
      tier: 'silver',
      nextTitle: 'مستوى الثبات',
      progress: (points - 150) / 250,
      remaining: 400 - points,
    };
  }
  return {
    title: 'المستوى التأسيسي',
    tier: 'bronze',
    nextTitle: 'مستوى المواظبة',
    progress: points / 150,
    remaining: 150 - points,
  };
}

const THEME_OPTIONS: {
  value: ThemePreference;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { value: 'light', label: 'فاتح', icon: 'sunny-outline' },
  { value: 'dark', label: 'داكن', icon: 'moon-outline' },
  { value: 'system', label: 'تلقائي', icon: 'phone-portrait-outline' },
];

const WELCOME_DIORAMA = require('@/assets/images/welcome-3d-hero.jpg');
const CHEST_3D = require('@/assets/images/chest-3d.jpg');
const APP_ICON_3D = require('@/assets/images/icon.png');

function SectionTitleRow({
  title,
  badge,
  badgeColor,
  textColor,
}: {
  title: string;
  badge?: string;
  badgeColor?: string;
  textColor: string;
}) {
  return (
    <View style={styles.sectionHeader}>
      {badge ? (
        <Text
          style={[
            styles.sectionBadge,
            { color: badgeColor ?? textColor },
          ]}>
          {badge}
        </Text>
      ) : (
        <View />
      )}
      <Text style={[styles.sectionTitle, { color: textColor }]}>{title}</Text>
    </View>
  );
}

export default function ProfileScreen() {
  const { theme, isDark, themePreference, setThemePreference, toggleLightDark } =
    useAppTheme();
  const insets = useSafeAreaInsets();

  const profile = useZadStore((state) => state.profile);
  const totalPoints = useZadStore((state) => state.totalPoints);
  const totalPrayersCount = useZadStore((state) => state.totalPrayersCount);
  const totalAdhkarCount = useZadStore((state) => state.totalAdhkarCount);
  const totalQuranPagesCount = useZadStore(
    (state) => state.totalQuranPagesCount
  );
  const claimedChests = useZadStore((state) => state.claimedChests);
  const currentStreak = useZadStore((state) => state.currentStreak);
  const completedByDate = useZadStore((state) => state.completedByDate);
  const soundEnabled = useZadStore((state) => state.soundEnabled);
  const hapticsEnabled = useZadStore((state) => state.hapticsEnabled);
  const setSoundPreference = useZadStore((state) => state.setSoundPreference);
  const setHapticsPreference = useZadStore(
    (state) => state.setHapticsPreference
  );

  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (!profile) {
      router.replace('/');
    }
  }, [profile]);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  const todayIso = useMemo(() => toLocalIsoDate(now), [now]);
  const todayHeader = useMemo(
    () => formatDayHeaderAr(todayIso, todayIso),
    [todayIso]
  );

  if (!profile) return null;

  const isFemale = profile.gender === 'female';
  const age = calculateAgeYears(profile.birthDate, now);
  const todayDone = completedByDate[todayIso] ?? [];
  const rank = getRankInfo(totalPoints);

  const handleToggleSound = async (next: boolean) => {
    await setSoundPreference(next);
    if (next) {
      playSound('tap');
    }
  };

  const handleToggleHaptics = async (next: boolean) => {
    await setHapticsPreference(next);
    if (next) {
      playSound('tap');
    }
  };

  const renderPrayerRow = ({
    item: prayer,
    index,
  }: {
    item: PrayerMeta;
    index: number;
  }) => {
    const avail = getPrayerAvailability(todayIso, prayer.key, now);
    const done = todayDone.includes(prayer.key);
    const isFirst = index === 0;
    const isLast = index === PRAYERS.length - 1;

    return (
      <View
        style={[
          styles.scheduleRow,
          {
            backgroundColor: isDark
              ? 'rgba(11, 33, 27, 0.94)'
              : 'rgba(255, 252, 245, 0.96)',
            borderColor: isDark
              ? 'rgba(222, 192, 116, 0.22)'
              : 'rgba(184, 146, 62, 0.28)',
            borderTopWidth: isFirst ? 1.4 : 0,
            borderBottomWidth: isLast ? 3.8 : 1,
            borderBottomColor: isLast
              ? isDark
                ? '#04120F'
                : '#D3C7AE'
              : theme.border,
            borderTopLeftRadius: isFirst ? Radius.xl : 0,
            borderTopRightRadius: isFirst ? Radius.xl : 0,
            borderBottomLeftRadius: isLast ? Radius.xl : 0,
            borderBottomRightRadius: isLast ? Radius.xl : 0,
          },
        ]}>
        <View
          style={[
            styles.statusPill,
            {
              backgroundColor: done
                ? theme.primarySoft
                : avail.allowed
                  ? theme.goldSoft
                  : theme.surfaceMuted,
            },
          ]}>
          <Text
            style={[
              styles.statusText,
              {
                color: done
                  ? theme.primary
                  : avail.allowed
                    ? theme.gold
                    : theme.textMuted,
              },
            ]}>
            {done ? 'مكتملة' : avail.allowed ? 'متاحة الآن' : 'لم يحن وقتها'}
          </Text>
        </View>

        <Text style={[styles.scheduleTime, { color: theme.textSecondary }]}>
          {avail.timeLabelAr}
        </Text>

        <View style={styles.scheduleNameGroup}>
          <Text style={[styles.scheduleName, { color: theme.textPrimary }]}>
            {prayer.nameAr}
          </Text>
          <View
            style={[
              styles.prayerRowIconWrap,
              {
                backgroundColor: done ? theme.primarySoft : theme.surfaceMuted,
              },
            ]}>
            <Ionicons
              name={done ? 'checkmark' : prayer.icon}
              size={15}
              color={done ? theme.primary : theme.textSecondary}
            />
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.root}>
      <AuroraBackdrop />

      <View style={styles.safeArea}>
        {/* Royal Andalusian Emerald Top Bar */}
        <View
          style={[
            styles.solidTopBar,
            {
              backgroundColor: theme.headerBg,
              paddingTop: insets.top + 8,
            },
          ]}>
          <View style={styles.topBarInner}>
            <View style={styles.topSideLeft}>
              <View style={styles.headerPointsPill}>
                <Coin3D size={16} />
                <Text style={styles.headerPointsText}>{totalPoints}</Text>
              </View>
            </View>

            <Text style={styles.topBarTitle}>الملف الشخصي</Text>

            <View style={styles.topSideRight}>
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

        <FlatList
          data={PRAYERS}
          keyExtractor={(p) => p.key}
          renderItem={renderPrayerRow}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View style={styles.headerSections}>
              {/* 1. Centered 3D Diorama Identity & Rank Card */}
              <GlassSurface
                variant="surface"
                radius={Radius.xl}
                style={styles.heroCard}>
                <View style={styles.heroBannerWrap}>
                  <Image
                    source={WELCOME_DIORAMA}
                    style={styles.heroBannerImg}
                    contentFit="cover"
                    alt=""
                    accessible={false}
                  />
                  <View
                    style={[StyleSheet.absoluteFill, styles.heroBannerTint]}
                  />

                  {/* Inline Quick Edit Pill on Banner */}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="تعديل البيانات الشخصية"
                    onPress={() => {
                      playSound('tap');
                      router.push('/?edit=1');
                    }}
                    style={styles.bannerEditBtn}>
                    <Ionicons
                      name="create-outline"
                      size={15}
                      color="#FFFFFF"
                    />
                    <Text style={styles.bannerEditText}>تعديل</Text>
                  </Pressable>
                </View>

                <View style={styles.heroBody}>
                  {/* Centered 3D Rank Medallion */}
                  <View
                    style={[
                      styles.rankPedestal,
                      { backgroundColor: isDark ? '#05221B' : '#B9923F' },
                    ]}>
                    <RankBadge3D tier={rank.tier} size={66} />
                  </View>

                  <Text
                    style={[styles.fullName, { color: theme.textPrimary }]}>
                    {profile.fullName}
                  </Text>

                  <View
                    style={[
                      styles.rankPill,
                      {
                        backgroundColor: theme.goldSoft,
                        borderColor: theme.gold,
                      },
                    ]}>
                    <Text style={[styles.rankPillText, { color: theme.gold }]}>
                      {rank.title}
                    </Text>
                  </View>

                  <Text
                    style={[
                      styles.identityMeta,
                      { color: theme.textSecondary },
                    ]}>
                    {isFemale ? 'أنثى' : 'ذكر'}،{' '}
                    {formatArabicDate(profile.birthDate)}
                    {age !== null ? ` (${age} سنة)` : ''}
                  </Text>

                  {/* Rank Progress Bar */}
                  <View style={styles.rankProgressWrap}>
                    <View style={styles.rankProgressLabels}>
                      <Text
                        style={[
                          styles.rankProgressSub,
                          { color: theme.textMuted },
                        ]}>
                        {rank.nextTitle
                          ? `متبقي ${rank.remaining} نقطة`
                          : 'أعلى مستوى'}
                      </Text>
                      <Text
                        style={[
                          styles.rankProgressNext,
                          { color: theme.primary },
                        ]}>
                        {rank.nextTitle
                          ? `الهدف القادم: ${rank.nextTitle}`
                          : 'أحسنت الثبات'}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.rankTrack,
                        { backgroundColor: theme.surfaceMuted },
                      ]}>
                      <View
                        style={[
                          styles.rankFill,
                          {
                            width: `${Math.max(6, Math.round(rank.progress * 100))}%`,
                            backgroundColor:
                              rank.progress >= 1 ? theme.gold : theme.primary,
                          },
                        ]}
                      />
                    </View>
                  </View>

                  {/* Two Clean Summary Strip Tiles (Streak & Completed Days) */}
                  <View style={styles.streakStripRow}>
                    <View
                      style={[
                        styles.streakChip,
                        {
                          backgroundColor: theme.surfaceMuted,
                          borderColor: theme.border,
                        },
                      ]}>
                      <MaterialCommunityIcons
                        name="fire"
                        size={18}
                        color={theme.gold}
                      />
                      <Text
                        style={[
                          styles.streakChipVal,
                          { color: theme.textPrimary },
                        ]}>
                        {currentStreak} يوم
                      </Text>
                      <Text
                        style={[
                          styles.streakChipLbl,
                          { color: theme.textSecondary },
                        ]}>
                        السلسلة الحالية
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.streakChip,
                        {
                          backgroundColor: theme.surfaceMuted,
                          borderColor: theme.border,
                        },
                      ]}>
                      <MaterialCommunityIcons
                        name="check-decagram"
                        size={18}
                        color={theme.primary}
                      />
                      <Text
                        style={[
                          styles.streakChipVal,
                          { color: theme.textPrimary },
                        ]}>
                        {claimedChests.length} يوم
                      </Text>
                      <Text
                        style={[
                          styles.streakChipLbl,
                          { color: theme.textSecondary },
                        ]}>
                        أيام مكتملة (5/5)
                      </Text>
                    </View>
                  </View>
                </View>
              </GlassSurface>

              {/* 2. Spacious 2x2 3D Stats Bento Section */}
              <View style={styles.sectionGroup}>
                <SectionTitleRow
                  title="إحصائيات إنجازك"
                  badge="الإجمالي"
                  badgeColor={theme.primary}
                  textColor={theme.textPrimary}
                />

                <View style={styles.bentoGrid}>
                  <View style={styles.bentoRow}>
                    <GlassSurface
                      variant="surface"
                      radius={Radius.lg}
                      style={styles.bentoStatCard}>
                      <View style={styles.bentoStatTop}>
                        <TrophyBadge3D
                          size={34}
                          claimed={totalPrayersCount > 0}
                        />
                        <Text
                          style={[
                            styles.bentoStatValue,
                            { color: theme.textPrimary },
                          ]}>
                          {totalPrayersCount}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.bentoStatLabel,
                          { color: theme.textSecondary },
                        ]}>
                        الصلوات المكتملة
                      </Text>
                    </GlassSurface>

                    <GlassSurface
                      variant="surface"
                      radius={Radius.lg}
                      style={[
                        styles.bentoStatCard,
                        { borderColor: theme.gold },
                      ]}>
                      <View style={styles.bentoStatTop}>
                        <Coin3D size={34} />
                        <Text
                          style={[
                            styles.bentoStatValue,
                            { color: theme.gold },
                          ]}>
                          {totalPoints}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.bentoStatLabel,
                          { color: theme.textSecondary },
                        ]}>
                        مجموع النقاط
                      </Text>
                    </GlassSurface>
                  </View>

                  <View style={styles.bentoRow}>
                    <GlassSurface
                      variant="surface"
                      radius={Radius.lg}
                      style={styles.bentoStatCard}>
                      <View style={styles.bentoStatTop}>
                        <AdhkarIcon3D size={32} />
                        <Text
                          style={[
                            styles.bentoStatValue,
                            { color: theme.textPrimary },
                          ]}>
                          {totalAdhkarCount}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.bentoStatLabel,
                          { color: theme.textSecondary },
                        ]}>
                        الأذكار المقروءة
                      </Text>
                    </GlassSurface>

                    <GlassSurface
                      variant="surface"
                      radius={Radius.lg}
                      style={styles.bentoStatCard}>
                      <View style={styles.bentoStatTop}>
                        <MushafIcon3D size={32} />
                        <Text
                          style={[
                            styles.bentoStatValue,
                            { color: theme.textPrimary },
                          ]}>
                          {totalQuranPagesCount}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.bentoStatLabel,
                          { color: theme.textSecondary },
                        ]}>
                        صفحات المصحف
                      </Text>
                    </GlassSurface>
                  </View>
                </View>
              </View>

              {/* 3. Today's Prayer Schedule Header */}
              <View style={styles.prayerSectionHeader}>
                <SectionTitleRow
                  title="مواقيت صلوات اليوم"
                  badge={`${todayHeader.shortDateAr} (${todayDone.length}/${PRAYERS.length})`}
                  badgeColor={theme.primary}
                  textColor={theme.textPrimary}
                />
              </View>
            </View>
          }
          ListFooterComponent={
            <View style={styles.footerWrap}>
              {/* 4. Preferences & Settings Section */}
              <View style={styles.sectionGroup}>
                <SectionTitleRow
                  title="التفضيلات والمظهر"
                  textColor={theme.textPrimary}
                />

                <GlassSurface
                  variant="surface"
                  radius={Radius.xl}
                  style={styles.settingsCard}>
                  <View style={styles.themeSettingBlock}>
                    <Text
                      style={[
                        styles.settingTitle,
                        { color: theme.textPrimary },
                      ]}>
                      مظهر التطبيق
                    </Text>
                    <View
                      style={[
                        styles.segmentedBar,
                        { backgroundColor: theme.surfaceMuted },
                      ]}>
                      {THEME_OPTIONS.map((opt) => {
                        const active = opt.value === themePreference;
                        return (
                          <Pressable
                            key={opt.value}
                            accessibilityRole="radio"
                            accessibilityState={{ checked: active }}
                            onPress={() => {
                              playSound('tap');
                              void setThemePreference(opt.value);
                            }}
                            style={[
                              styles.segmentOption,
                              active && { backgroundColor: theme.primary },
                            ]}>
                            <Ionicons
                              name={opt.icon}
                              size={15}
                              color={
                                active
                                  ? theme.textOnPrimary
                                  : theme.textSecondary
                              }
                            />
                            <Text
                              style={[
                                styles.segmentLabel,
                                {
                                  color: active
                                    ? theme.textOnPrimary
                                    : theme.textPrimary,
                                },
                              ]}>
                              {opt.label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>

                  <View
                    style={[styles.divider, { backgroundColor: theme.border }]}
                  />

                  <View style={styles.settingRow}>
                    <Switch
                      value={soundEnabled}
                      onValueChange={(v) => void handleToggleSound(v)}
                      trackColor={{
                        false: theme.borderStrong,
                        true: theme.primary,
                      }}
                      thumbColor="#FFFFFF"
                    />
                    <View style={styles.settingRightGroup}>
                      <View style={styles.settingTextCol}>
                        <Text
                          style={[
                            styles.settingTitle,
                            { color: theme.textPrimary },
                          ]}>
                          الأصوات التفاعلية
                        </Text>
                        <Text
                          style={[
                            styles.settingSub,
                            { color: theme.textSecondary },
                          ]}>
                          أصوات هادئة عند التنقل وإتمام العبادات
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.rowIconBadge,
                          { backgroundColor: theme.primarySoft },
                        ]}>
                        <Ionicons
                          name="volume-medium-outline"
                          size={18}
                          color={theme.primary}
                        />
                      </View>
                    </View>
                  </View>

                  <View
                    style={[styles.divider, { backgroundColor: theme.border }]}
                  />

                  <View style={styles.settingRow}>
                    <Switch
                      value={hapticsEnabled}
                      onValueChange={(v) => void handleToggleHaptics(v)}
                      trackColor={{
                        false: theme.borderStrong,
                        true: theme.primary,
                      }}
                      thumbColor="#FFFFFF"
                    />
                    <View style={styles.settingRightGroup}>
                      <View style={styles.settingTextCol}>
                        <Text
                          style={[
                            styles.settingTitle,
                            { color: theme.textPrimary },
                          ]}>
                          الاهتزاز التفاعلي
                        </Text>
                        <Text
                          style={[
                            styles.settingSub,
                            { color: theme.textSecondary },
                          ]}>
                          اهتزاز لطيف عند الضغط وإتمام الفروض
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.rowIconBadge,
                          { backgroundColor: theme.primarySoft },
                        ]}>
                        <MaterialCommunityIcons
                          name="vibrate"
                          size={18}
                          color={theme.primary}
                        />
                      </View>
                    </View>
                  </View>
                </GlassSurface>
              </View>

              {/* 5. Account, Policies & Legal Section */}
              <View style={styles.sectionGroup}>
                <SectionTitleRow
                  title="الحساب والسياسات"
                  textColor={theme.textPrimary}
                />

                <GlassSurface
                  variant="surface"
                  radius={Radius.xl}
                  style={styles.groupedLinksCard}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="تعديل البيانات الشخصية"
                    onPress={() => {
                      playSound('tap');
                      router.push('/?edit=1');
                    }}
                    style={({ pressed }) => [
                      styles.linkRow,
                      { opacity: pressed ? 0.72 : 1 },
                    ]}>
                    <Ionicons
                      name="chevron-back"
                      size={18}
                      color={theme.textMuted}
                    />
                    <View style={styles.linkRowRight}>
                      <Text
                        style={[
                          styles.linkRowTitle,
                          { color: theme.textPrimary },
                        ]}>
                        تعديل البيانات الشخصية
                      </Text>
                      <View
                        style={[
                          styles.rowIconBadge,
                          { backgroundColor: theme.primarySoft },
                        ]}>
                        <Ionicons
                          name="person-outline"
                          size={18}
                          color={theme.primary}
                        />
                      </View>
                    </View>
                  </Pressable>

                  <View
                    style={[styles.divider, { backgroundColor: theme.border }]}
                  />

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="الشروط والأحكام"
                    onPress={() => {
                      playSound('tap');
                      router.push('/terms');
                    }}
                    style={({ pressed }) => [
                      styles.linkRow,
                      { opacity: pressed ? 0.72 : 1 },
                    ]}>
                    <Ionicons
                      name="chevron-back"
                      size={18}
                      color={theme.textMuted}
                    />
                    <View style={styles.linkRowRight}>
                      <Text
                        style={[
                          styles.linkRowTitle,
                          { color: theme.textPrimary },
                        ]}>
                        الشروط والأحكام
                      </Text>
                      <View
                        style={[
                          styles.rowIconBadge,
                          { backgroundColor: theme.primarySoft },
                        ]}>
                        <MaterialCommunityIcons
                          name="file-document-outline"
                          size={18}
                          color={theme.primary}
                        />
                      </View>
                    </View>
                  </Pressable>

                  <View
                    style={[styles.divider, { backgroundColor: theme.border }]}
                  />

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="سياسة الاستخدام والخصوصية"
                    onPress={() => {
                      playSound('tap');
                      router.push('/usage-policy');
                    }}
                    style={({ pressed }) => [
                      styles.linkRow,
                      { opacity: pressed ? 0.72 : 1 },
                    ]}>
                    <Ionicons
                      name="chevron-back"
                      size={18}
                      color={theme.textMuted}
                    />
                    <View style={styles.linkRowRight}>
                      <Text
                        style={[
                          styles.linkRowTitle,
                          { color: theme.textPrimary },
                        ]}>
                        سياسة الاستخدام والخصوصية
                      </Text>
                      <View
                        style={[
                          styles.rowIconBadge,
                          { backgroundColor: theme.primarySoft },
                        ]}>
                        <MaterialCommunityIcons
                          name="shield-check-outline"
                          size={18}
                          color={theme.primary}
                        />
                      </View>
                    </View>
                  </Pressable>
                </GlassSurface>
              </View>

              {/* 6. Sadaqah Jariyah & Optional Developer Support */}
              <GlassSurface
                variant="surface"
                radius={Radius.xl}
                style={[
                  styles.sadaqahCard,
                  {
                    borderColor: theme.gold,
                    borderBottomColor: isDark ? '#5C4212' : '#B9923F',
                  },
                ]}>
                <View style={styles.sadaqahTopRow}>
                  <View style={styles.sadaqahTextBlock}>
                    <View
                      style={[
                        styles.sadaqahBadge,
                        { backgroundColor: theme.goldSoft },
                      ]}>
                      <MaterialCommunityIcons
                        name="heart-outline"
                        size={14}
                        color={theme.gold}
                      />
                      <Text
                        style={[
                          styles.sadaqahBadgeText,
                          { color: theme.gold },
                        ]}>
                        صدقة جارية
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.sadaqahTitle,
                        { color: theme.textPrimary },
                      ]}>
                      عن روح المطور ووالديه
                    </Text>
                  </View>

                  <View style={styles.sadaqahChestMedallion}>
                    <Image
                      source={CHEST_3D}
                      style={styles.sadaqahChestImg}
                      contentFit="cover"
                      alt="صندوق الصدقة الجارية ثلاثي الأبعاد"
                      accessibilityLabel="صندوق الصدقة الجارية ثلاثي الأبعاد"
                    />
                  </View>
                </View>

                <Text
                  style={[styles.sadaqahDua, { color: theme.textSecondary }]}>
                  اللَّهُمَّ اغْفِرْ لَهُمْ وَارْحَمْهُمْ، وَاجْعَلْ هَذَا الْعَمَلَ
                  خَالِصاً لِوَجْهِكَ الْكَرِيمِ، وَبَارِكْ فِي كُلِّ مَنِ انْتَفَعَ
                  بِهِ أَوْ نَشَرَهُ.
                </Text>

                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel="دعم المطور لاستمرار التطبيق مجاناً"
                  onPress={() => {
                    playSound('tap');
                    void Linking.openURL(
                      'https://donate.stripe.com/5kQ8wRgOZgF90lc4DwfAc00'
                    ).catch(() => {});
                  }}
                  style={({ pressed }) => [
                    styles.supportButton,
                    {
                      backgroundColor: theme.goldSoft,
                      borderColor: theme.gold,
                      opacity: pressed ? 0.84 : 1,
                    },
                  ]}>
                  <MaterialCommunityIcons
                    name="hand-heart-outline"
                    size={19}
                    color={theme.gold}
                  />
                  <Text
                    style={[styles.supportButtonText, { color: theme.gold }]}>
                    ادعم المطور
                  </Text>
                  <Ionicons
                    name="open-outline"
                    size={15}
                    color={theme.gold}
                  />
                </Pressable>
              </GlassSurface>

              {/* 7. Open Source, Free, Ad-Free & Developer Credits */}
              <View style={styles.creditsFooter}>
                <View
                  style={[
                    styles.footerBrandPill,
                    {
                      backgroundColor: isDark
                        ? 'rgba(11, 33, 27, 0.92)'
                        : 'rgba(255, 252, 245, 0.94)',
                      borderColor: theme.border,
                    },
                  ]}>
                  <Image
                    source={APP_ICON_3D}
                    style={styles.footerMiniIcon}
                    contentFit="cover"
                    alt="شعار تطبيق زاد"
                    accessibilityLabel="شعار تطبيق زاد"
                  />
                  <Text
                    style={[
                      styles.openSourceLine,
                      { color: theme.textSecondary },
                    ]}>
                    المشروع مفتوح المصدر، مجاني بالكامل وبدون إعلانات
                  </Text>
                </View>

                <View style={styles.creditsLinksRow}>
                  <Pressable
                    accessibilityRole="link"
                    accessibilityLabel="المستودع المفتوح المصدر على GitHub"
                    onPress={() => {
                      playSound('tap');
                      void Linking.openURL(
                        'https://github.com/abdelw7abanwr/zad'
                      ).catch(() => {});
                    }}
                    style={[
                      styles.creditPill,
                      {
                        backgroundColor: theme.surface,
                        borderColor: theme.border,
                      },
                    ]}>
                    <Ionicons
                      name="logo-github"
                      size={15}
                      color={theme.textSecondary}
                    />
                    <Text
                      style={[
                        styles.creditPillText,
                        { color: theme.textSecondary },
                      ]}>
                      GitHub
                    </Text>
                  </Pressable>

                  <Pressable
                    accessibilityRole="link"
                    accessibilityLabel="الشركة المطورة olovix.com"
                    onPress={() => {
                      playSound('tap');
                      void Linking.openURL('https://olovix.com').catch(() => {});
                    }}
                    style={[
                      styles.creditPill,
                      {
                        backgroundColor: theme.primary,
                        borderColor: '#F2D583',
                      },
                    ]}>
                    <Ionicons
                      name="globe-outline"
                      size={15}
                      color="#F2D583"
                    />
                    <Text style={styles.creditPillTextWhite}>
                      تطوير: olovix.com
                    </Text>
                  </Pressable>
                </View>
              </View>
            </View>
          }
        />
      </View>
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
  },
  topBarInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    maxWidth: 500,
    width: '100%',
    alignSelf: 'center',
    minHeight: 36,
  },
  topSideLeft: {
    width: 82,
    alignItems: 'flex-start',
  },
  topSideRight: {
    width: 82,
    alignItems: 'flex-end',
  },
  topBarTitle: {
    flex: 1,
    fontFamily: AppFonts.bold,
    fontSize: 18,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  headerPointsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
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
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: 124,
    maxWidth: 488,
    width: '100%',
    alignSelf: 'center',
  },
  headerSections: {
    gap: Spacing.xl,
    marginBottom: Spacing.xs,
  },
  sectionGroup: {
    gap: Spacing.sm,
  },
  prayerSectionHeader: {
    marginBottom: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  sectionTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 16,
  },
  sectionBadge: {
    fontFamily: AppFonts.semiBold,
    fontSize: 12,
  },
  heroCard: {
    padding: 0,
  },
  heroBannerWrap: {
    width: '100%',
    height: 112,
    position: 'relative',
    overflow: 'hidden',
  },
  heroBannerImg: {
    width: '100%',
    height: '100%',
  },
  heroBannerTint: {
    backgroundColor: 'rgba(8, 52, 42, 0.2)',
  },
  bannerEditBtn: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(8, 42, 34, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(242, 213, 131, 0.55)',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: Radius.pill,
  },
  bannerEditText: {
    fontFamily: AppFonts.bold,
    fontSize: 12,
    color: '#FFFFFF',
  },
  heroBody: {
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xl,
    gap: Spacing.sm,
  },
  rankPedestal: {
    borderRadius: 36,
    paddingBottom: 5,
    marginTop: -36,
  },
  fullName: {
    fontFamily: AppFonts.extraBold,
    fontSize: 22,
    textAlign: 'center',
    marginTop: 2,
  },
  rankPill: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  rankPillText: {
    fontFamily: AppFonts.bold,
    fontSize: 12,
  },
  identityMeta: {
    fontFamily: AppFonts.regular,
    fontSize: 13,
    textAlign: 'center',
  },
  rankProgressWrap: {
    width: '100%',
    marginTop: 6,
    gap: 6,
  },
  rankProgressLabels: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rankProgressNext: {
    fontFamily: AppFonts.bold,
    fontSize: 12,
  },
  rankProgressSub: {
    fontFamily: AppFonts.medium,
    fontSize: 11,
  },
  rankTrack: {
    width: '100%',
    height: 8,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  rankFill: {
    height: '100%',
    borderRadius: Radius.pill,
  },
  streakStripRow: {
    width: '100%',
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: 6,
  },
  streakChip: {
    flex: 1,
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 10,
    alignItems: 'center',
    gap: 2,
  },
  streakChipVal: {
    fontFamily: AppFonts.bold,
    fontSize: 15,
  },
  streakChipLbl: {
    fontFamily: AppFonts.medium,
    fontSize: 11,
    textAlign: 'center',
  },
  bentoGrid: {
    gap: Spacing.sm,
  },
  bentoRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  bentoStatCard: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    gap: 6,
  },
  bentoStatTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bentoStatValue: {
    fontFamily: AppFonts.extraBold,
    fontSize: 24,
  },
  bentoStatLabel: {
    fontFamily: AppFonts.semiBold,
    fontSize: 13,
    textAlign: 'right',
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: 13,
    borderLeftWidth: 1.4,
    borderRightWidth: 1.4,
  },
  scheduleNameGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
    minWidth: 104,
  },
  prayerRowIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scheduleName: {
    fontFamily: AppFonts.bold,
    fontSize: 15,
  },
  scheduleTime: {
    fontFamily: AppFonts.medium,
    fontSize: 14,
  },
  statusPill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    minWidth: 88,
    alignItems: 'center',
  },
  statusText: {
    fontFamily: AppFonts.semiBold,
    fontSize: 12,
  },
  footerWrap: {
    marginTop: Spacing.xl,
    gap: Spacing.xl,
  },
  settingsCard: {
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  themeSettingBlock: {
    gap: Spacing.sm,
  },
  segmentedBar: {
    flexDirection: 'row-reverse',
    padding: 4,
    borderRadius: Radius.md,
    gap: 4,
  },
  segmentOption: {
    flex: 1,
    minHeight: 40,
    borderRadius: Radius.sm,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  segmentLabel: {
    fontFamily: AppFonts.bold,
    fontSize: 13,
  },
  divider: {
    height: 1,
    width: '100%',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  settingRightGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.md,
  },
  settingTextCol: {
    flex: 1,
    alignItems: 'flex-end',
    gap: 2,
  },
  settingTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 15,
    textAlign: 'right',
  },
  settingSub: {
    fontFamily: AppFonts.regular,
    fontSize: 12,
    textAlign: 'right',
  },
  rowIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupedLinksCard: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: 4,
  },
  linkRow: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
  },
  linkRowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  linkRowTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 15,
    textAlign: 'right',
  },
  sadaqahCard: {
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  sadaqahTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.md,
  },
  sadaqahTextBlock: {
    flex: 1,
    alignItems: 'flex-end',
    gap: 4,
  },
  sadaqahChestMedallion: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2.5,
    borderColor: '#F2D583',
    overflow: 'hidden',
  },
  sadaqahChestImg: {
    width: '100%',
    height: '100%',
  },
  sadaqahBadge: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
  sadaqahBadgeText: {
    fontFamily: AppFonts.bold,
    fontSize: 11,
  },
  sadaqahTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 16,
    textAlign: 'right',
  },
  sadaqahDua: {
    fontFamily: AppFonts.regular,
    fontSize: 13,
    lineHeight: 22,
    textAlign: 'right',
  },
  supportButton: {
    width: '100%',
    minHeight: 48,
    borderRadius: Radius.md,
    borderWidth: 1.4,
    borderBottomWidth: 3.8,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
  },
  supportButtonText: {
    fontFamily: AppFonts.bold,
    fontSize: 15,
  },
  creditsFooter: {
    alignItems: 'center',
    gap: Spacing.sm,
    paddingBottom: Spacing.md,
  },
  footerBrandPill: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    borderWidth: 1.2,
  },
  footerMiniIcon: {
    width: 22,
    height: 22,
    borderRadius: 6,
  },
  openSourceLine: {
    fontFamily: AppFonts.semiBold,
    fontSize: 12,
    textAlign: 'center',
  },
  creditsLinksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    flexWrap: 'wrap',
  },
  creditPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: Radius.pill,
    borderWidth: 1.2,
    borderBottomWidth: 3,
  },
  creditPillText: {
    fontFamily: AppFonts.semiBold,
    fontSize: 12,
  },
  creditPillTextWhite: {
    fontFamily: AppFonts.bold,
    fontSize: 13,
    color: '#FFFFFF',
  },
});
