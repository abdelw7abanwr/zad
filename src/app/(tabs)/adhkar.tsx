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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';

import {
  AdhkarCardBackground,
  AdhkarCardLineArt,
} from '@/components/AdhkarArtwork';
import { BurstEvent, CandyBurstOverlay } from '@/components/CandyBurstOverlay';
import { GlassSurface } from '@/components/GlassSurface';
import { Coin3D } from '@/components/Icons3D';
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

type BentoRow =
  | { id: string; type: 'full'; item: AdhkarCategory }
  | { id: string; type: 'pair'; right: AdhkarCategory; left?: AdhkarCategory };

const RING_SIZE = 92;
const RING_STROKE = 6;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function buildBentoRows(categories: AdhkarCategory[]): BentoRow[] {
  const rows: BentoRow[] = [];
  let i = 0;
  while (i < categories.length) {
    const current = categories[i];
    if (current.fullWidth) {
      rows.push({ id: `row_${current.id}`, type: 'full', item: current });
      i += 1;
    } else {
      const next = categories[i + 1];
      if (next && !next.fullWidth) {
        rows.push({
          id: `row_${current.id}_${next.id}`,
          type: 'pair',
          right: current,
          left: next,
        });
        i += 2;
      } else {
        rows.push({
          id: `row_${current.id}`,
          type: 'pair',
          right: current,
        });
        i += 1;
      }
    }
  }
  return rows;
}

export default function AdhkarScreen() {
  const { theme, isDark } = useAppTheme();
  const { width: windowWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();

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
  const [loading, setLoading] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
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
    toastTimerRef.current = setTimeout(() => setToast(null), 3500);
  };

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return categories;
    return categories.filter((c) => c.title.includes(q));
  }, [categories, searchQuery]);

  const bentoRows = useMemo(
    () => buildBentoRows(filteredCategories),
    [filteredCategories]
  );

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

  const headerBarBg = isDark ? '#142B18' : '#3E6F29';

  const renderVisualTile = (category: AdhkarCategory, wide: boolean) => {
    const doneInCat = category.items.filter((d) =>
      doneDhikrToday.includes(d.id)
    ).length;
    const isCatComplete =
      doneCategoriesToday.includes(category.id) ||
      doneInCat === category.items.length;

    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={category.title}
        onPress={() => {
          playSound('tap');
          setActiveCardIndex(0);
          setActiveCategory(category);
        }}
        style={({ pressed }) => [
          wide ? styles.wideTile : styles.halfTile,
          pressed && { opacity: 0.9, transform: [{ scale: 0.985 }] },
        ]}>
        <AdhkarCardBackground kind={category.artKind} uid={category.id} />
        <AdhkarCardLineArt kind={category.artKind} wide={wide} />

        {/* Subtle progress pill only if started or completed */}
        {doneInCat > 0 || isCatComplete ? (
          <View style={styles.tileProgressBadge}>
            {isCatComplete ? (
              <Ionicons name="checkmark-circle" size={14} color="#FFFFFF" />
            ) : null}
            <Text style={styles.tileProgressText}>
              {isCatComplete
                ? 'مكتمل'
                : `${doneInCat}/${category.items.length}`}
            </Text>
          </View>
        ) : null}

        {/* Clean Bold White Title Bottom-Right matching reference screenshot */}
        <View style={styles.tileTitleWrap}>
          <Text
            style={wide ? styles.wideTileTitle : styles.halfTileTitle}
            numberOfLines={2}>
            {category.title}
          </Text>
        </View>
      </Pressable>
    );
  };

  const renderBentoRow = ({ item: row }: { item: BentoRow }) => {
    if (row.type === 'full') {
      return renderVisualTile(row.item, true);
    }

    return (
      <View style={styles.pairRow}>
        {row.left ? (
          renderVisualTile(row.left, false)
        ) : (
          <View style={styles.halfPlaceholder} />
        )}
        {renderVisualTile(row.right, false)}
      </View>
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

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.duaBodyScroll}>
            <Text style={[styles.duaCardText, { color: theme.textPrimary }]}>
              {item.text}
            </Text>
          </ScrollView>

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
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}>
        {/* Classic Solid Green Top Header Bar matching Reference Screenshot */}
        <View
          style={[
            styles.solidTopBar,
            {
              backgroundColor: headerBarBg,
              paddingTop: insets.top + 8,
            },
          ]}>
          <View style={styles.topBarInner}>
            {/* Left: Compact Points Pill */}
            <Animated.View style={[styles.topSideLeft, pointsPillStyle]}>
              <View style={styles.headerPointsPill}>
                <Coin3D size={16} />
                <Text style={styles.headerPointsText}>{totalPoints}</Text>
              </View>
            </Animated.View>

            {/* Center: Title */}
            <Text style={styles.topBarTitle} numberOfLines={1}>
              {activeCategory ? activeCategory.title : 'الأذكار'}
            </Text>

            {/* Right: Back (in reader) or Search toggle (in grid) */}
            <View style={styles.topSideRight}>
              {activeCategory ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="رجوع إلى قائمة الأذكار"
                  onPress={() => {
                    playSound('tap');
                    setActiveCategory(null);
                  }}
                  style={styles.topIconHit}>
                  <Ionicons name="arrow-forward" size={22} color="#FFFFFF" />
                </Pressable>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="البحث في الأذكار"
                  onPress={() => {
                    playSound('tap');
                    setSearchOpen((prev) => {
                      if (prev) setSearchQuery('');
                      return !prev;
                    });
                  }}
                  style={styles.topIconHit}>
                  <Ionicons
                    name={searchOpen ? 'close' : 'search'}
                    size={21}
                    color="#FFFFFF"
                  />
                </Pressable>
              )}
            </View>
          </View>

          {searchOpen && !activeCategory ? (
            <View style={styles.searchDropWrap}>
              <View style={styles.searchDropInputBox}>
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder="ابحث في أذكار حصن المسلم..."
                  placeholderTextColor="rgba(255,255,255,0.7)"
                  textAlign="right"
                  style={styles.searchDropInput}
                  autoFocus
                />
                <Ionicons
                  name="search"
                  size={16}
                  color="rgba(255,255,255,0.8)"
                />
              </View>
            </View>
          ) : null}
        </View>

        {/* Encouragement Toast */}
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
                style={[styles.toastCard, { borderColor: theme.gold }]}>
                <View style={styles.toastTextWrap}>
                  <Text style={[styles.toastTitle, { color: theme.primary }]}>
                    {toast.title}
                  </Text>
                  <Text
                    style={[styles.toastBody, { color: theme.textPrimary }]}>
                    {toast.body}
                  </Text>
                </View>
                <Coin3D size={24} />
              </GlassSurface>
            </Pressable>
          </Animated.View>
        ) : null}

        {/* Content: Bento Cards Grid OR Swipeable Dua Deck */}
        {loading ? (
          <View style={styles.loaderWrap}>
            <ActivityIndicator size="large" color={theme.primary} />
            <Text style={[styles.loaderText, { color: theme.textSecondary }]}>
              جاري تحميل الأذكار...
            </Text>
          </View>
        ) : activeCategory ? (
          <View style={styles.deckWrapper}>
            <View style={styles.deckSubMeta}>
              <Text style={[styles.deckSubText, { color: theme.gold }]}>
                مكافأة القسم: +{activeCategory.bonusPoints} نقطة
              </Text>
              <Text style={[styles.deckSubText, { color: theme.primary }]}>
                كارت {activeCardIndex + 1} / {activeCategory.items.length}
              </Text>
            </View>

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
          </View>
        ) : (
          <FlatList
            key="bento-adhkar"
            data={bentoRows}
            keyExtractor={(r) => r.id}
            renderItem={renderBentoRow}
            contentContainerStyle={styles.bentoContent}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <Text style={[styles.emptyText, { color: theme.textMuted }]}>
                لا توجد أذكار مطابقة للبحث
              </Text>
            }
          />
        )}
      </KeyboardAvoidingView>

      <CandyBurstOverlay event={burstEvent} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flex: {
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
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchDropWrap: {
    marginTop: 10,
    maxWidth: 500,
    width: '100%',
    alignSelf: 'center',
  },
  searchDropInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    height: 40,
  },
  searchDropInput: {
    flex: 1,
    fontFamily: AppFonts.medium,
    fontSize: 14,
    color: '#FFFFFF',
    paddingVertical: 0,
  },
  toastWrap: {
    position: 'absolute',
    top: 98,
    left: Spacing.md,
    right: Spacing.md,
    zIndex: 50,
    alignItems: 'center',
  },
  toastCard: {
    width: '100%',
    maxWidth: 460,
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
  bentoContent: {
    paddingHorizontal: 8,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 104 : 116,
    gap: 8,
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center',
  },
  wideTile: {
    width: '100%',
    height: 118,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'flex-end',
  },
  pairRow: {
    flexDirection: 'row',
    gap: 8,
  },
  halfTile: {
    flex: 1,
    height: 124,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'flex-end',
  },
  halfPlaceholder: {
    flex: 1,
  },
  tileProgressBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.26)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
  tileProgressText: {
    fontFamily: AppFonts.bold,
    fontSize: 11,
    color: '#FFFFFF',
  },
  tileTitleWrap: {
    paddingHorizontal: 14,
    paddingBottom: 12,
    alignItems: 'flex-end',
  },
  wideTileTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 20,
    color: '#FFFFFF',
    textAlign: 'right',
    textShadowColor: 'rgba(0, 0, 0, 0.22)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  halfTileTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 17,
    color: '#FFFFFF',
    textAlign: 'right',
    textShadowColor: 'rgba(0, 0, 0, 0.24)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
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
  deckWrapper: {
    flex: 1,
  },
  deckSubMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    maxWidth: 488,
    width: '100%',
    alignSelf: 'center',
  },
  deckSubText: {
    fontFamily: AppFonts.semiBold,
    fontSize: 13,
  },
  deckSlide: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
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
