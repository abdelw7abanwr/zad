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

function getRankInfo(points: number): {
  title: string;
  tier: 'bronze' | 'silver' | 'emerald' | 'gold';
} {
  if (points >= 800) return { title: 'المستوى المتقدم', tier: 'gold' };
  if (points >= 400) return { title: 'مستوى الثبات', tier: 'emerald' };
  if (points >= 150) return { title: 'مستوى المواظبة', tier: 'silver' };
  return { title: 'المستوى التأسيسي', tier: 'bronze' };
}

const THEME_OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: 'light', label: 'فاتح' },
  { value: 'dark', label: 'داكن' },
  { value: 'system', label: 'تلقائي' },
];

const WELCOME_DIORAMA = require('@/assets/images/welcome-3d-hero.jpg');
const CHEST_3D = require('@/assets/images/chest-3d.jpg');
const APP_ICON_3D = require('@/assets/images/icon.png');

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
            borderTopLeftRadius: isFirst ? Radius.lg : 0,
            borderTopRightRadius: isFirst ? Radius.lg : 0,
            borderBottomLeftRadius: isLast ? Radius.lg : 0,
            borderBottomRightRadius: isLast ? Radius.lg : 0,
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
          <Ionicons name={prayer.icon} size={18} color={theme.primary} />
        </View>
      </View>
    );
  };

  return (
    <View style={styles.root}>
      <AuroraBackdrop />

      <View style={styles.safeArea}>
        {/* Unified Olive-Green Top Header Bar */}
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

              {/* 3D Diorama Identity Hero Card */}
              <GlassSurface
                variant="surface"
                radius={Radius.xl}
                style={styles.heroCard}>
                {/* 3D Miniature Andalusian Banner Strip */}
                <View style={styles.heroDioramaStrip}>
                  <Image
                    source={WELCOME_DIORAMA}
                    style={styles.heroDioramaImg}
                    contentFit="cover"
                    alt=""
                    accessible={false}
                  />
                  <View style={[StyleSheet.absoluteFill, styles.heroDioramaTint]} />
                </View>

                <View style={styles.heroInnerPad}>
                  <View style={styles.identityTop}>
                    <View style={styles.rankBadgeBox}>
                      <View
                        style={[
                          styles.rankPedestal3D,
                          { backgroundColor: isDark ? '#05221B' : '#B9923F' },
                        ]}>
                        <RankBadge3D tier={rank.tier} size={56} />
                      </View>
                      <Text style={[styles.rankText, { color: theme.gold }]}>
                        {rank.title}
                      </Text>
                    </View>

                    <View style={styles.identityTextCol}>
                      <Text
                        style={[styles.fullName, { color: theme.textPrimary }]}>
                        {profile.fullName}
                      </Text>
                      <Text
                        style={[
                          styles.identitySub,
                          { color: theme.textSecondary },
                        ]}>
                        {isFemale ? 'أنثى' : 'ذكر'}،{' '}
                        {formatArabicDate(profile.birthDate)}
                        {age !== null ? ` (${age} سنة)` : ''}
                      </Text>
                    </View>
                  </View>

                  {/* 4 Chunky 3D Sculpted Metric Pedestals */}
                  <View style={styles.metricsGrid3D}>
                    <View
                      style={[
                        styles.metricCard3D,
                        {
                          backgroundColor: theme.surfaceMuted,
                          borderColor: theme.gold,
                          borderBottomColor: isDark ? '#5C4212' : '#C9A44C',
                        },
                      ]}>
                      <Coin3D size={28} />
                      <Text style={[styles.metricNum, { color: theme.gold }]}>
                        {totalPoints}
                      </Text>
                      <Text
                        style={[
                          styles.metricLabel,
                          { color: theme.textSecondary },
                        ]}>
                        النقاط
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.metricCard3D,
                        {
                          backgroundColor: theme.surfaceMuted,
                          borderColor: theme.border,
                          borderBottomColor: isDark ? '#04120F' : '#CFC3AA',
                        },
                      ]}>
                      <TrophyBadge3D
                        size={28}
                        claimed={totalPrayersCount > 0}
                      />
                      <Text
                        style={[
                          styles.metricNum,
                          { color: theme.textPrimary },
                        ]}>
                        {totalPrayersCount}
                      </Text>
                      <Text
                        style={[
                          styles.metricLabel,
                          { color: theme.textSecondary },
                        ]}>
                        الصلوات
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.metricCard3D,
                        {
                          backgroundColor: theme.surfaceMuted,
                          borderColor: theme.border,
                          borderBottomColor: isDark ? '#04120F' : '#CFC3AA',
                        },
                      ]}>
                      <MushafIcon3D size={28} />
                      <Text
                        style={[
                          styles.metricNum,
                          { color: theme.textPrimary },
                        ]}>
                        {totalQuranPagesCount}
                      </Text>
                      <Text
                        style={[
                          styles.metricLabel,
                          { color: theme.textSecondary },
                        ]}>
                        القرآن
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.metricCard3D,
                        {
                          backgroundColor: theme.surfaceMuted,
                          borderColor: theme.border,
                          borderBottomColor: isDark ? '#04120F' : '#CFC3AA',
                        },
                      ]}>
                      <AdhkarIcon3D size={28} />
                      <Text
                        style={[
                          styles.metricNum,
                          { color: theme.textPrimary },
                        ]}>
                        {totalAdhkarCount}
                      </Text>
                      <Text
                        style={[
                          styles.metricLabel,
                          { color: theme.textSecondary },
                        ]}>
                        الأذكار
                      </Text>
                    </View>
                  </View>

                  <Text
                    style={[styles.streakSummary, { color: theme.textMuted }]}>
                    الأيام المكتملة (5/5): {claimedChests.length} | السلسلة
                    الحالية: {currentStreak} يوم
                  </Text>
                </View>
              </GlassSurface>

              {/* Appearance & Sound Settings */}
              <GlassSurface
                variant="surface"
                radius={Radius.xl}
                style={styles.settingsCard}>
                <View style={styles.themeSettingBlock}>
                  <Text
                    style={[styles.settingTitle, { color: theme.textPrimary }]}>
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
                      أصوات هادئة عند التنقل وإتمام الصلوات والأذكار
                    </Text>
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
                      تشغيل أو إيقاف الاهتزاز عند الضغط وإتمام العبادات
                    </Text>
                  </View>
                </View>
              </GlassSurface>

              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionDate, { color: theme.primary }]}>
                  {todayHeader.shortDateAr}
                </Text>
                <Text
                  style={[styles.sectionTitle, { color: theme.textPrimary }]}>
                  مواقيت صلوات اليوم
                </Text>
              </View>
            </View>
          }
          ListFooterComponent={
            <View style={styles.footerWrap}>
              <Pressable
                onPress={() => {
                  playSound('tap');
                  router.push('/?edit=1');
                }}
                style={({ pressed }) => [
                  styles.editButton,
                  {
                    backgroundColor: theme.primary,
                    borderColor: '#F2D583',
                    borderBottomColor: '#05221B',
                    opacity: pressed ? 0.88 : 1,
                  },
                ]}>
                <Ionicons
                  name="create-outline"
                  size={19}
                  color={theme.textOnPrimary}
                />
                <Text
                  style={[
                    styles.editButtonText,
                    { color: theme.textOnPrimary },
                  ]}>
                  تعديل البيانات الشخصية
                </Text>
              </Pressable>

              {/* Legal & Policy Links Card */}
              <GlassSurface
                variant="surface"
                radius={Radius.xl}
                style={styles.legalCard}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="الشروط والأحكام"
                  onPress={() => {
                    playSound('tap');
                    router.push('/terms');
                  }}
                  style={({ pressed }) => [
                    styles.legalRow,
                    { opacity: pressed ? 0.72 : 1 },
                  ]}>
                  <Ionicons
                    name="chevron-back"
                    size={18}
                    color={theme.textMuted}
                  />
                  <View style={styles.legalRowRight}>
                    <Text
                      style={[
                        styles.legalRowTitle,
                        { color: theme.textPrimary },
                      ]}>
                      الشروط والأحكام
                    </Text>
                    <View
                      style={[
                        styles.legalIconBox,
                        { backgroundColor: theme.primarySoft },
                      ]}>
                      <MaterialCommunityIcons
                        name="file-document-outline"
                        size={19}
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
                    styles.legalRow,
                    { opacity: pressed ? 0.72 : 1 },
                  ]}>
                  <Ionicons
                    name="chevron-back"
                    size={18}
                    color={theme.textMuted}
                  />
                  <View style={styles.legalRowRight}>
                    <Text
                      style={[
                        styles.legalRowTitle,
                        { color: theme.textPrimary },
                      ]}>
                      سياسة الاستخدام والخصوصية
                    </Text>
                    <View
                      style={[
                        styles.legalIconBox,
                        { backgroundColor: theme.primarySoft },
                      ]}>
                      <MaterialCommunityIcons
                        name="shield-check-outline"
                        size={19}
                        color={theme.primary}
                      />
                    </View>
                  </View>
                </Pressable>
              </GlassSurface>

              {/* Sadaqah Jariyah Dedication Card with 3D Treasure Chest */}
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
                <View style={styles.sadaqahChestMedallion}>
                  <Image
                    source={CHEST_3D}
                    style={styles.sadaqahChestImg}
                    contentFit="cover"
                    alt="صندوق الصدقة الجارية ثلاثي الأبعاد"
                    accessibilityLabel="صندوق الصدقة الجارية ثلاثي الأبعاد"
                  />
                </View>

                <View
                  style={[
                    styles.sadaqahBadge,
                    { backgroundColor: theme.goldSoft },
                  ]}>
                  <MaterialCommunityIcons
                    name="heart-outline"
                    size={16}
                    color={theme.gold}
                  />
                  <Text style={[styles.sadaqahBadgeText, { color: theme.gold }]}>
                    صدقة جارية
                  </Text>
                </View>

                <Text
                  style={[styles.sadaqahTitle, { color: theme.textPrimary }]}>
                  هذا المشروع صدقة جارية عن روح المطور ووالديه
                </Text>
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

              {/* Open Source, Free, Ad-Free & Developer Credit Footer */}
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
                        backgroundColor: theme.primarySoft,
                        borderColor: theme.primary,
                      },
                    ]}>
                    <Ionicons
                      name="globe-outline"
                      size={15}
                      color={theme.primary}
                    />
                    <Text
                      style={[
                        styles.creditPillTextBold,
                        { color: theme.primary },
                      ]}>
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
    gap: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  heroCard: {
    padding: 0,
  },
  heroDioramaStrip: {
    width: '100%',
    height: 98,
    position: 'relative',
    overflow: 'hidden',
  },
  heroDioramaImg: {
    width: '100%',
    height: '100%',
  },
  heroDioramaTint: {
    backgroundColor: 'rgba(8, 52, 42, 0.16)',
  },
  heroInnerPad: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xl,
    paddingTop: Spacing.sm,
    gap: Spacing.md,
  },
  identityTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    marginTop: -30,
  },
  identityTextCol: {
    flex: 1,
    alignItems: 'flex-end',
    gap: 2,
    paddingTop: 28,
  },
  fullName: {
    fontFamily: AppFonts.bold,
    fontSize: 20,
    textAlign: 'right',
  },
  identitySub: {
    fontFamily: AppFonts.regular,
    fontSize: 13,
    textAlign: 'right',
  },
  rankBadgeBox: {
    alignItems: 'center',
    gap: 4,
  },
  rankPedestal3D: {
    borderRadius: 30,
    paddingBottom: 4,
  },
  rankText: {
    fontFamily: AppFonts.bold,
    fontSize: 11,
  },
  divider: {
    height: 1,
    width: '100%',
  },
  metricsGrid3D: {
    flexDirection: 'row-reverse',
    gap: 8,
  },
  metricCard3D: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: Radius.md,
    borderWidth: 1.3,
    borderBottomWidth: 3.5,
    gap: 3,
  },
  metricNum: {
    fontFamily: AppFonts.bold,
    fontSize: 18,
  },
  metricLabel: {
    fontFamily: AppFonts.medium,
    fontSize: 11,
    textAlign: 'center',
  },
  streakSummary: {
    fontFamily: AppFonts.medium,
    fontSize: 12,
    textAlign: 'center',
  },
  settingsCard: {
    padding: Spacing.xl,
    gap: Spacing.lg,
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentLabel: {
    fontFamily: AppFonts.bold,
    fontSize: 14,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xs,
  },
  sectionTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 16,
  },
  sectionDate: {
    fontFamily: AppFonts.semiBold,
    fontSize: 13,
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: 13,
    borderLeftWidth: 1,
    borderRightWidth: 1,
  },
  scheduleNameGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
    width: 86,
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
    marginTop: Spacing.lg,
    gap: Spacing.lg,
  },
  editButton: {
    minHeight: 52,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1.4,
    borderBottomWidth: 4,
  },
  editButtonText: {
    fontFamily: AppFonts.bold,
    fontSize: 15,
  },
  legalCard: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.xs,
  },
  legalRow: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
  },
  legalRowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  legalIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: 'rgba(184, 146, 62, 0.36)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  legalRowTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 15,
    textAlign: 'right',
  },
  sadaqahCard: {
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.sm,
  },
  sadaqahChestMedallion: {
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: 2.5,
    borderColor: '#F2D583',
    overflow: 'hidden',
    marginBottom: 2,
  },
  sadaqahChestImg: {
    width: '100%',
    height: '100%',
  },
  sadaqahBadge: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: 5,
    borderRadius: Radius.pill,
  },
  sadaqahBadgeText: {
    fontFamily: AppFonts.bold,
    fontSize: 12,
  },
  sadaqahTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 15,
    textAlign: 'center',
  },
  sadaqahDua: {
    fontFamily: AppFonts.regular,
    fontSize: 13,
    lineHeight: 22,
    textAlign: 'center',
  },
  supportButton: {
    marginTop: Spacing.sm,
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
    paddingTop: Spacing.xs,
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
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    borderWidth: 1.2,
    borderBottomWidth: 3,
  },
  creditPillText: {
    fontFamily: AppFonts.semiBold,
    fontSize: 12,
  },
  creditPillTextBold: {
    fontFamily: AppFonts.bold,
    fontSize: 13,
  },
});
