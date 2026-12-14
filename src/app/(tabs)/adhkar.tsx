import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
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
import Svg, { Circle } from 'react-native-svg';

import { AuroraBackdrop } from '@/components/AuroraBackdrop';
import { BurstEvent, CandyBurstOverlay } from '@/components/CandyBurstOverlay';
import { GlassSurface } from '@/components/GlassSurface';
import { AdhkarIcon3D, Coin3D, TrophyBadge3D } from '@/components/Icons3D';
import { AppFonts } from '@/constants/fonts';
import { Radius, Spacing } from '@/constants/theme';
import { useAppTheme } from '@/hooks/use-app-theme';
import {
  AdhkarCategory,
  DhikrItem,
  loadAdhkar,
} from '@/services/adhkarService';
import { toArabicNumber } from '@/services/quranService';
import { playSound } from '@/services/soundService';
import { useZadStore } from '@/store/useZadStore';
import { toLocalIsoDate } from '@/utils/prayerTimes';

interface ToastInfo {
  title: string;
  body: string;
}

const SOURCE_LABELS: Record<'api' | 'cache' | 'fallback', string> = {
  api: 'محدّث من حصن المسلم',
  cache: 'محفوظ محلياً من حصن المسلم',
  fallback: 'أذكار أساسية (دون اتصال)',
};

const RING_SIZE = 92;
const RING_STROKE = 6;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export default function AdhkarScreen() {
  const { theme, isDark } = useAppTheme();
  const { width: windowWidth } = useWindowDimensions();

  const profile = useZadStore((state) => state.profile);
  const totalPoints = useZadStore((state) => state.totalPoints);
  const completedAdhkarByDate = useZadStore(
    (state) => state.completedAdhkarByDate
  );
  const completedAdhkarCategoriesByDate = useZadStore(
    (state) => state.completedAdhkarCategoriesByDate
  );
  const completeDhikr = useZadStore((state) => state.completeDhikr);

  const [categories, setCategories] = useState<AdhkarCategory[]>([]);
  const [source, setSource] = useState<'api' | 'cache' | 'fallback'>('cache');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<AdhkarCategory | null>(
    null
  );
  const [activeCardIndex, setActiveCardIndex] = useState(0);

  const [tapCounts, setTapCounts] = useState<Record<string, number>>({});
  const [burstEvent, setBurstEvent] = useState<BurstEvent | null>(null);
  const [toast, setToast] = useState<ToastInfo | null>(null);

  const deckRef = useRef<ComponentRef<typeof FlatList<DhikrItem>>>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pointsScale = useSharedValue(1);

  const todayIso = toLocalIsoDate(new Date());
  const doneDhikrToday = useMemo(
    () => completedAdhkarByDate[todayIso] ?? [],
    [completedAdhkarByDate, todayIso]
  );
  const doneCategoriesToday = useMemo(
    () => completedAdhkarCategoriesByDate[todayIso] ?? [],
    [completedAdhkarCategoriesByDate, todayIso]
  );

  useEffect(() => {
    if (!profile) {
      router.replace('/');
    }
  }, [profile]);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      const res = await loadAdhkar(false);
      if (!mounted) return;
      setCategories(res.categories);
      setSource(res.source);
      setLoading(false);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const pointsPillStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pointsScale.value }],
  }));

  const triggerPointsBounce = () => {
    pointsScale.set(
      withSequence(
        withSpring(1.16, { damping: 9, stiffness: 260 }),
        withSpring(1, { damping: 12 })
      )
    );
  };

  const showToast = (info: ToastInfo) => {
    setToast(info);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3600);
  };

  const handleRefreshFromApi = async () => {
    playSound('tap');
    setRefreshing(true);
    const res = await loadAdhkar(true);
    setCategories(res.categories);
    setSource(res.source);
    setRefreshing(false);
    if (activeCategory) {
      const updated = res.categories.find((c) => c.id === activeCategory.id);
      if (updated) setActiveCategory(updated);
    }
  };

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return categories;
    return categories.filter((c) => c.title.includes(q));
  }, [categories, searchQuery]);

  const handleDhikrTap = (
    category: AdhkarCategory,
    item: DhikrItem,
    index: number
  ) => {
    const alreadyCompleted = doneDhikrToday.includes(item.id);
    if (alreadyCompleted) {
      playSound('tap');
      if (index + 1 < category.items.length) {
        deckRef.current?.scrollToIndex({ index: index + 1, animated: true });
        setActiveCardIndex(index + 1);
      }
      return;
    }

    const current = tapCounts[item.id] ?? 0;
    const next = current + 1;

    setTapCounts((prev) => ({ ...prev, [item.id]: Math.min(next, item.count) }));

    if (next < item.count) {
      playSound('tap');
      return;
    }

    const result = completeDhikr({
      dateIso: todayIso,
      categoryId: category.id,
      dhikrId: item.id,
      points: item.points,
      allCategoryDhikrIds: category.items.map((x) => x.id),
    });

    if (!result) {
      playSound('tap');
      return;
    }

    triggerPointsBounce();
    if (result.categoryCompleted) {
      playSound('fanfare');
    } else {
      playSound('prayer');
    }

    setBurstEvent((prev) => ({
      id: (prev?.id ?? 0) + 1,
      points: result.pointsEarned + result.bonusEarned,
      comboWord: result.comboWord,
      accentColor: result.categoryCompleted ? theme.gold : theme.primary,
    }));

    showToast({
      title: result.categoryCompleted
        ? `${result.comboWord} (+${result.bonusEarned} نقطة مكافأة)`
        : `${result.comboWord} (+${result.pointsEarned} نقطة)`,
      body: result.encouragement,
    });

    // Smoothly advance to the next Dua card after completion
    if (index + 1 < category.items.length) {
      setTimeout(() => {
        deckRef.current?.scrollToIndex({ index: index + 1, animated: true });
        setActiveCardIndex(index + 1);
      }, 650);
    }
  };

  const handleDeckScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / windowWidth);
    if (activeCategory) {
      const safe = Math.max(0, Math.min(activeCategory.items.length - 1, idx));
      setActiveCardIndex(safe);
    }
  };

  if (!profile) return null;

  const renderCategoryCard = ({ item }: { item: AdhkarCategory }) => {
    const doneInCat = item.items.filter((d) =>
      doneDhikrToday.includes(d.id)
    ).length;
    const isCatComplete =
      doneCategoriesToday.includes(item.id) || doneInCat === item.items.length;
    const progressRatio = item.items.length > 0 ? doneInCat / item.items.length : 0;

    return (
      <Pressable
        onPress={() => {
          playSound('tap');
          setActiveCardIndex(0);
          setActiveCategory(item);
        }}
        style={({ pressed }) => [
          styles.gridCardPressable,
          pressed && { opacity: 0.85 },
        ]}>
        <GlassSurface
          variant="surface"
          radius={Radius.xl}
          style={[
            styles.gridCategoryCard,
            isCatComplete && { borderColor: theme.gold, borderWidth: 1.4 },
          ]}>
          <View style={styles.gridCardTop}>
            {isCatComplete ? (
              <TrophyBadge3D size={38} claimed />
            ) : (
              <AdhkarIcon3D size={38} />
            )}
            <View
              style={[
                styles.gridStatusPill,
                {
                  backgroundColor: isCatComplete
                    ? theme.goldSoft
                    : theme.primarySoft,
                },
              ]}>
              <Text
                style={[
                  styles.gridStatusText,
                  { color: isCatComplete ? theme.gold : theme.primary },
                ]}>
                {isCatComplete
                  ? 'مكتمل'
                  : `${doneInCat}/${item.items.length}`}
              </Text>
            </View>
          </View>

          <Text
            style={[styles.gridCardTitle, { color: theme.textPrimary }]}
            numberOfLines={2}>
            {item.title}
          </Text>

          <View style={styles.gridCardBottom}>
            <View
              style={[
                styles.miniBarTrack,
                { backgroundColor: theme.surfaceMuted },
              ]}>
              <View
                style={[
                  styles.miniBarFill,
                  {
                    width: `${progressRatio * 100}%`,
                    backgroundColor: isCatComplete ? theme.gold : theme.primary,
                  },
                ]}
              />
            </View>
            <View style={styles.gridMetaRow}>
              <Text style={[styles.gridBonusText, { color: theme.gold }]}>
                +{item.bonusPoints} نقطة
              </Text>
              <Text
                style={[styles.gridCountText, { color: theme.textSecondary }]}>
                {item.items.length} كروت
              </Text>
            </View>
          </View>
        </GlassSurface>
      </Pressable>
    );
  };

  const renderDuaCardSlide = ({
    item,
    index,
  }: {
    item: DhikrItem;
    index: number;
  }) => {
    const isDone = doneDhikrToday.includes(item.id);
    const currentTap = isDone ? item.count : (tapCounts[item.id] ?? 0);
    const ratio = Math.min(1, currentTap / item.count);
    const strokeDashoffset = RING_CIRCUMFERENCE * (1 - ratio);
    const totalCards = activeCategory?.items.length ?? 1;

    return (
      <View style={[styles.deckSlide, { width: windowWidth }]}>
        <GlassSurface
          variant="surface"
          radius={Radius.xl}
          tintColor={isDark ? '#141A18' : '#FAF6E9'}
          style={[
            styles.duaDeckCard,
            isDone && { borderColor: theme.gold, borderWidth: 1.5 },
          ]}>
          {/* Top Card Meta */}
          <View
            style={[styles.duaCardHeader, { borderBottomColor: theme.border }]}>
            <View
              style={[
                styles.duaPointsChip,
                {
                  backgroundColor: isDone ? theme.primarySoft : theme.goldSoft,
                },
              ]}>
              <Coin3D size={16} />
              <Text
                style={[
                  styles.duaPointsText,
                  { color: isDone ? theme.primary : theme.gold },
                ]}>
                {isDone ? 'تم احتساب النقاط' : `+${item.points} نقطة`}
              </Text>
            </View>

            <Text style={[styles.cardIndexText, { color: theme.textSecondary }]}>
              كارت {toArabicNumber(index + 1)} من {toArabicNumber(totalCards)}
            </Text>
          </View>

          {/* Scrollable Dua Body */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.duaBodyScroll}>
            <Text style={[styles.duaCardText, { color: theme.textPrimary }]}>
              {item.text}
            </Text>
          </ScrollView>

          {/* Interactive 3D Circular Tasbih Ring Counter */}
          <View style={styles.duaCardFooter}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`احتساب الذكر ${currentTap} من ${item.count}`}
              onPress={() => {
                if (activeCategory) {
                  handleDhikrTap(activeCategory, item, index);
                }
              }}
              style={({ pressed }) => [
                styles.ringTapTarget,
                pressed && { transform: [{ scale: 0.94 }] },
              ]}>
              <Svg width={RING_SIZE} height={RING_SIZE}>
                <Circle
                  cx={RING_SIZE / 2}
                  cy={RING_SIZE / 2}
                  r={RING_RADIUS}
                  stroke={theme.surfaceMuted}
                  strokeWidth={RING_STROKE}
                  fill="none"
                />
                <Circle
                  cx={RING_SIZE / 2}
                  cy={RING_SIZE / 2}
                  r={RING_RADIUS}
                  stroke={isDone ? theme.gold : theme.primary}
                  strokeWidth={RING_STROKE}
                  strokeDasharray={`${RING_CIRCUMFERENCE} ${RING_CIRCUMFERENCE}`}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  fill="none"
                  rotation="-90"
                  origin={`${RING_SIZE / 2}, ${RING_SIZE / 2}`}
                />
              </Svg>
              <View
                style={[
                  styles.ringCenterCircle,
                  {
                    backgroundColor: isDone ? theme.primary : theme.surfaceMuted,
                  },
                ]}>
                {isDone ? (
                  <Ionicons
                    name="checkmark"
                    size={28}
                    color={theme.textOnPrimary}
                  />
                ) : (
                  <>
                    <Text
                      style={[
                        styles.ringCountMain,
                        { color: theme.textPrimary },
                      ]}>
                      {currentTap}
                    </Text>
                    <Text
                      style={[
                        styles.ringCountSub,
                        { color: theme.textSecondary },
                      ]}>
                      من {item.count}
                    </Text>
                  </>
                )}
              </View>
            </Pressable>

            <Text style={[styles.swipeHintText, { color: theme.textMuted }]}>
              {isDone
                ? 'اسحب لليمين للانتقال للكارت التالي'
                : 'اضغط على الدائرة للتسبيح، واسحب للتنقل بين الكروت'}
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
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.flex}>
          {/* Floating Translucent Header */}
          <View style={styles.headerContainer}>
            <GlassSurface
              variant="glass"
              intensity="strong"
              radius={Radius.xl}
              style={styles.headerCard}>
              <View style={styles.headerTopRow}>
                <Animated.View style={pointsPillStyle}>
                  <View
                    style={[
                      styles.pointsChip,
                      {
                        backgroundColor: theme.goldSoft,
                        borderColor: theme.gold,
                      },
                    ]}>
                    <Coin3D size={18} />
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

                {activeCategory ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="العودة إلى كروت الأذكار"
                    onPress={() => {
                      playSound('tap');
                      setActiveCategory(null);
                    }}
                    style={styles.backButton}>
                    <Text
                      style={[styles.backText, { color: theme.textPrimary }]}
                      numberOfLines={1}>
                      {activeCategory.title}
                    </Text>
                    <Ionicons
                      name="arrow-forward"
                      size={20}
                      color={theme.primary}
                    />
                  </Pressable>
                ) : (
                  <View style={styles.titleCol}>
                    <Text
                      style={[
                        styles.screenTitle,
                        { color: theme.textPrimary },
                      ]}>
                      الأذكار والأدعية
                    </Text>
                    <Text
                      style={[
                        styles.sourceText,
                        { color: theme.textSecondary },
                      ]}>
                      {SOURCE_LABELS[source]}
                    </Text>
                  </View>
                )}
              </View>

              {activeCategory ? (
                <View style={styles.activeMetaRow}>
                  <Text style={[styles.activeMeta, { color: theme.gold }]}>
                    مكافأة القسم: +{activeCategory.bonusPoints} نقطة
                  </Text>
                  <Text style={[styles.activeMeta, { color: theme.primary }]}>
                    كارت {activeCardIndex + 1} / {activeCategory.items.length}
                  </Text>
                </View>
              ) : (
                <View style={styles.searchRow}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="تحديث الأذكار من الإنترنت"
                    onPress={() => void handleRefreshFromApi()}
                    disabled={refreshing}
                    style={[
                      styles.refreshBtn,
                      {
                        backgroundColor: theme.surfaceMuted,
                        borderColor: theme.border,
                      },
                    ]}>
                    {refreshing ? (
                      <ActivityIndicator size="small" color={theme.primary} />
                    ) : (
                      <Ionicons
                        name="refresh-outline"
                        size={19}
                        color={theme.primary}
                      />
                    )}
                  </Pressable>

                  <View
                    style={[
                      styles.searchBox,
                      {
                        backgroundColor: theme.surfaceMuted,
                        borderColor: theme.border,
                      },
                    ]}>
                    <TextInput
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                      placeholder="ابحث في كروت الأذكار..."
                      placeholderTextColor={theme.textMuted}
                      textAlign="right"
                      style={[styles.searchInput, { color: theme.textPrimary }]}
                    />
                    <Ionicons
                      name="search"
                      size={16}
                      color={theme.textMuted}
                    />
                  </View>
                </View>
              )}
            </GlassSurface>

            {toast ? (
              <Animated.View
                entering={FadeInUp.duration(200)}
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
                    style={[styles.toastCard, { borderColor: theme.primary }]}>
                    <View style={styles.toastTextWrap}>
                      <Text
                        style={[styles.toastTitle, { color: theme.primary }]}>
                        {toast.title}
                      </Text>
                      <Text
                        style={[
                          styles.toastBody,
                          { color: theme.textPrimary },
                        ]}>
                        {toast.body}
                      </Text>
                    </View>
                    <Coin3D size={24} />
                  </GlassSurface>
                </Pressable>
              </Animated.View>
            ) : null}
          </View>

          {loading ? (
            <View style={styles.loaderWrap}>
              <ActivityIndicator size="large" color={theme.primary} />
              <Text style={[styles.loaderText, { color: theme.textSecondary }]}>
                جاري تحميل كروت الأذكار...
              </Text>
            </View>
          ) : activeCategory ? (
            <FlatList
              ref={deckRef}
              key={`deck-${activeCategory.id}`}
              data={activeCategory.items}
              keyExtractor={(item) => item.id}
              horizontal
              pagingEnabled
              inverted
              showsHorizontalScrollIndicator={false}
              getItemLayout={(_, index) => ({
                length: windowWidth,
                offset: windowWidth * index,
                index,
              })}
              onMomentumScrollEnd={handleDeckScrollEnd}
              renderItem={renderDuaCardSlide}
            />
          ) : (
            <FlatList
              key="categories-grid"
              data={filteredCategories}
              keyExtractor={(item) => item.id}
              numColumns={2}
              columnWrapperStyle={styles.gridRow}
              renderItem={renderCategoryCard}
              contentContainerStyle={styles.gridContent}
              showsVerticalScrollIndicator={false}
              ListHeaderComponent={
                <View style={styles.summaryRow}>
                  <Text
                    style={[
                      styles.summaryInline,
                      { color: theme.textSecondary },
                    ]}>
                    أذكار اليوم: {doneDhikrToday.length}
                  </Text>
                  <Text
                    style={[
                      styles.summaryInline,
                      { color: theme.textSecondary },
                    ]}>
                    أقسام مكتملة: {doneCategoriesToday.length}
                  </Text>
                </View>
              }
              ListEmptyComponent={
                <Text style={[styles.emptyText, { color: theme.textMuted }]}>
                  لا توجد أذكار مطابقة للبحث
                </Text>
              }
            />
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>

      <CandyBurstOverlay event={burstEvent} />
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
  flex: {
    flex: 1,
  },
  headerContainer: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    zIndex: 30,
    maxWidth: 500,
    width: '100%',
    alignSelf: 'center',
  },
  headerCard: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  pointsChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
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
  titleCol: {
    alignItems: 'flex-end',
    flex: 1,
  },
  screenTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 19,
    lineHeight: 25,
  },
  sourceText: {
    fontFamily: AppFonts.regular,
    fontSize: 12,
  },
  backButton: {
    flex: 1,
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
  },
  backText: {
    fontFamily: AppFonts.bold,
    fontSize: 15,
    flex: 1,
    textAlign: 'right',
  },
  activeMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  activeMeta: {
    fontFamily: AppFonts.semiBold,
    fontSize: 12,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  refreshBtn: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    height: 44,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontFamily: AppFonts.medium,
    fontSize: 14,
    paddingVertical: 0,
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
  },
  toastTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 14,
    textAlign: 'right',
  },
  toastBody: {
    fontFamily: AppFonts.regular,
    fontSize: 13,
    textAlign: 'right',
  },
  loaderWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  loaderText: {
    fontFamily: AppFonts.medium,
    fontSize: 15,
  },
  gridContent: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: 120,
    gap: Spacing.md,
    maxWidth: 500,
    width: '100%',
    alignSelf: 'center',
  },
  gridRow: {
    gap: Spacing.md,
  },
  gridCardPressable: {
    flex: 1,
  },
  gridCategoryCard: {
    flex: 1,
    minHeight: 162,
    padding: Spacing.md,
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  gridCardTop: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  gridStatusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
  gridStatusText: {
    fontFamily: AppFonts.bold,
    fontSize: 11,
  },
  gridCardTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'right',
  },
  gridCardBottom: {
    gap: 6,
  },
  miniBarTrack: {
    height: 4,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  miniBarFill: {
    height: '100%',
    borderRadius: Radius.pill,
  },
  gridMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  gridBonusText: {
    fontFamily: AppFonts.semiBold,
    fontSize: 11,
  },
  gridCountText: {
    fontFamily: AppFonts.regular,
    fontSize: 11,
  },
  summaryRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xs,
  },
  summaryInline: {
    fontFamily: AppFonts.semiBold,
    fontSize: 13,
  },
  deckSlide: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Platform.OS === 'ios' ? 104 : 114,
    alignItems: 'center',
    justifyContent: 'center',
  },
  duaDeckCard: {
    flex: 1,
    width: '100%',
    maxWidth: 460,
    padding: Spacing.xl,
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  duaCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  duaPointsChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
  },
  duaPointsText: {
    fontFamily: AppFonts.bold,
    fontSize: 12,
  },
  cardIndexText: {
    fontFamily: AppFonts.semiBold,
    fontSize: 13,
  },
  duaBodyScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: Spacing.sm,
  },
  duaCardText: {
    fontFamily: AppFonts.quran,
    fontSize: 22,
    lineHeight: 44,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  duaCardFooter: {
    alignItems: 'center',
    gap: Spacing.sm,
    paddingTop: Spacing.xs,
  },
  ringTapTarget: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCenterCircle: {
    position: 'absolute',
    width: RING_SIZE - 18,
    height: RING_SIZE - 18,
    borderRadius: (RING_SIZE - 18) / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCountMain: {
    fontFamily: AppFonts.bold,
    fontSize: 22,
    lineHeight: 26,
  },
  ringCountSub: {
    fontFamily: AppFonts.medium,
    fontSize: 11,
  },
  swipeHintText: {
    fontFamily: AppFonts.regular,
    fontSize: 12,
    textAlign: 'center',
  },
  emptyText: {
    fontFamily: AppFonts.medium,
    fontSize: 15,
    textAlign: 'center',
    marginTop: 40,
  },
});
