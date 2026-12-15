import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, {
  ComponentRef,
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassSurface } from '@/components/GlassSurface';
import { Coin3D } from '@/components/Icons3D';
import { AppFonts } from '@/constants/fonts';
import { Radius, Spacing } from '@/constants/theme';
import { useAppTheme } from '@/hooks/use-app-theme';
import {
  getJuzForPage,
  getMushafPageImageUrl,
  getSurahForPage,
  JUZ_START_PAGES,
  QURAN_WIRD_BONUS,
  SURAH_INDEX,
  toArabicNumber,
  TOTAL_QURAN_PAGES,
  WIRD_GOAL_OPTIONS,
} from '@/services/quranService';
import { playSound } from '@/services/soundService';
import { useZadStore } from '@/store/useZadStore';
import { useAuthSyncStore } from '@/sync/syncEngine';
import { toLocalIsoDate } from '@/utils/prayerTimes';

const ALL_PAGES = Array.from({ length: TOTAL_QURAN_PAGES }, (_, i) => i + 1);
const JUZ_ITEMS = JUZ_START_PAGES.map((startPage, idx) => ({
  juzNumber: idx + 1,
  startPage,
}));

interface PageImageState {
  page: number;
  loaded: boolean;
  quality: 'hd' | 'standard';
  failed: boolean;
  attempt: number;
}

const MushafPageSlide = memo(function MushafPageSlide({
  pageNumber,
  pageWidth,
  topInset,
  bottomInset,
  isReadToday,
  isActivePage,
  onToggleControls,
}: {
  pageNumber: number;
  pageWidth: number;
  topInset: number;
  bottomInset: number;
  isReadToday: boolean;
  isActivePage: boolean;
  onToggleControls: () => void;
}) {
  const { theme, isDark } = useAppTheme();

  const [imgState, setImgState] = useState<PageImageState>({
    page: pageNumber,
    loaded: false,
    quality: 'hd',
    failed: false,
    attempt: 0,
  });

  const isSamePage = imgState.page === pageNumber;
  const currentQuality = isSamePage ? imgState.quality : 'hd';
  const isLoaded = isSamePage && imgState.loaded;
  const hasFailed = isSamePage && imgState.failed;
  const attemptKey = isSamePage ? imgState.attempt : 0;

  const surahInfo = useMemo(() => getSurahForPage(pageNumber), [pageNumber]);
  const juzNumber = useMemo(() => getJuzForPage(pageNumber), [pageNumber]);
  const imageUri = useMemo(
    () => getMushafPageImageUrl(pageNumber, currentQuality),
    [pageNumber, currentQuality]
  );

  // Authentic calm parchment (Light) & deep soothing night emerald-black (Dark)
  const paperBg = isDark ? '#081411' : '#FAF6EA';
  const inkTint = isDark ? '#ECE9DE' : '#121B17';
  const marginAccent = isDark ? '#58B598' : '#0B4639';
  const isOddPage = pageNumber % 2 === 1;

  const handleLoad = useCallback(() => {
    setImgState((prev) => ({
      page: pageNumber,
      loaded: true,
      quality: prev.page === pageNumber ? prev.quality : 'hd',
      failed: false,
      attempt: prev.page === pageNumber ? prev.attempt : 0,
    }));
  }, [pageNumber]);

  const handleError = useCallback(() => {
    setImgState((prev) => {
      const same = prev.page === pageNumber;
      const prevQuality = same ? prev.quality : 'hd';
      if (prevQuality === 'hd') {
        return {
          page: pageNumber,
          loaded: false,
          quality: 'standard',
          failed: false,
          attempt: (same ? prev.attempt : 0) + 1,
        };
      }
      return {
        page: pageNumber,
        loaded: false,
        quality: prevQuality,
        failed: true,
        attempt: same ? prev.attempt : 0,
      };
    });
  }, [pageNumber]);

  const handleRetry = useCallback(() => {
    playSound('tap');
    setImgState((prev) => ({
      page: pageNumber,
      loaded: false,
      quality: 'hd',
      failed: false,
      attempt: (prev.page === pageNumber ? prev.attempt : 0) + 1,
    }));
  }, [pageNumber]);

  return (
    <Pressable
      onPress={onToggleControls}
      style={[
        styles.fullPageSlide,
        {
          width: pageWidth,
          backgroundColor: paperBg,
          paddingTop: topInset + 4,
          paddingBottom:
            Platform.OS === 'ios' ? bottomInset + 52 : bottomInset + 72,
        },
      ]}>
      {/* Top Quiet Mushaf Margin: Surah Left, Juz Right */}
      <View style={styles.topMarginRow}>
        <Text
          style={[styles.marginLabel, { color: marginAccent }]}
          numberOfLines={1}>
          {surahInfo.name}
        </Text>

        <View style={styles.juzMarginGroup}>
          {isReadToday ? (
            <Ionicons name="checkmark-circle" size={15} color={marginAccent} />
          ) : null}
          <Text style={[styles.marginLabel, { color: marginAccent }]}>
            الجزء {toArabicNumber(juzNumber)}
          </Text>
        </View>
      </View>

      {/* Authentic King Fahd Complex 15-Line Madani Mushaf Page */}
      <View style={styles.pageImageStage}>
        {hasFailed ? (
          <View style={styles.centerStateBox}>
            <Ionicons
              name="cloud-offline-outline"
              size={34}
              color={theme.textMuted}
            />
            <Text style={[styles.stateText, { color: theme.textSecondary }]}>
              تعذر تحميل صفحة {toArabicNumber(pageNumber)}، تحقق من الاتصال بالإنترنت.
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="إعادة تحميل الصفحة"
              onPress={handleRetry}
              style={[styles.retryBtn, { backgroundColor: theme.primary }]}>
              <Text style={[styles.retryText, { color: theme.textOnPrimary }]}>
                إعادة المحاولة
              </Text>
            </Pressable>
          </View>
        ) : (
          <>
            <Image
              source={{
                uri: imageUri,
                cacheKey: `mushaf_${currentQuality}_${pageNumber}`,
              }}
              style={styles.mushafPageImage}
              contentFit="contain"
              cachePolicy="memory-disk"
              priority={isActivePage ? 'high' : 'normal'}
              recyclingKey={`mushaf_${pageNumber}_${currentQuality}_${attemptKey}`}
              tintColor={inkTint}
              transition={120}
              onLoad={handleLoad}
              onError={handleError}
              accessibilityLabel={`صفحة ${toArabicNumber(pageNumber)} من المصحف الشريف، سورة ${surahInfo.name}`}
            />

            {!isLoaded ? (
              <View
                style={[StyleSheet.absoluteFill, styles.loadingOverlay]}
                pointerEvents="none">
                <ActivityIndicator size="large" color={marginAccent} />
                <Text style={[styles.loadingHint, { color: theme.textMuted }]}>
                  صفحة {toArabicNumber(pageNumber)}
                </Text>
              </View>
            ) : null}
          </>
        )}
      </View>

      {/* Quiet Bottom Corner Page Numeral (Right on Odd, Left on Even) */}
      <View
        style={[
          styles.bottomMarginRow,
          { justifyContent: isOddPage ? 'flex-end' : 'flex-start' },
        ]}>
        <Text style={[styles.pageNumCorner, { color: marginAccent }]}>
          {toArabicNumber(pageNumber)}
        </Text>
      </View>
    </Pressable>
  );
});

export default function QuranScreen() {
  const { theme, isDark, toggleLightDark } = useAppTheme();
  const { width: windowWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const profile = useZadStore((state) => state.profile);
  const totalPoints = useZadStore((state) => state.totalPoints);
  const currentQuranPage = useZadStore((state) => state.currentQuranPage);
  const dailyWirdGoal = useZadStore((state) => state.dailyWirdGoal);
  const completedQuranPagesByDate = useZadStore(
    (state) => state.completedQuranPagesByDate
  );
  const completedWirdDates = useZadStore((state) => state.completedWirdDates);
  const setCurrentQuranPage = useZadStore((state) => state.setCurrentQuranPage);
  const setDailyWirdGoal = useZadStore((state) => state.setDailyWirdGoal);
  const completeQuranPage = useZadStore((state) => state.completeQuranPage);
  const showIslandNotice = useZadStore((state) => state.showIslandNotice);

  const [controlsVisible, setControlsVisible] = useState(false);
  const [indexModalVisible, setIndexModalVisible] = useState(false);
  const [wirdModalVisible, setWirdModalVisible] = useState(false);
  const [indexTab, setIndexTab] = useState<'surahs' | 'juz'>('surahs');
  const [surahSearch, setSurahSearch] = useState('');
  const [pageJumpInput, setPageJumpInput] = useState('');

  const pagerRef = useRef<ComponentRef<typeof FlatList<number>>>(null);
  const lastTrackedPageRef = useRef(currentQuranPage);

  const todayIso = toLocalIsoDate(new Date());
  const pagesDoneToday = useMemo(
    () => completedQuranPagesByDate[todayIso] ?? [],
    [completedQuranPagesByDate, todayIso]
  );
  const isWirdDoneToday =
    completedWirdDates.includes(todayIso) ||
    pagesDoneToday.length >= dailyWirdGoal;

  const activeSurah = useMemo(
    () => getSurahForPage(currentQuranPage),
    [currentQuranPage]
  );
  const activeJuz = useMemo(
    () => getJuzForPage(currentQuranPage),
    [currentQuranPage]
  );

  useEffect(() => {
    if (!profile) {
      router.replace('/');
    }
  }, [profile]);

  // Prefetch surrounding Mushaf pages into memory + disk cache for instant flipping
  useEffect(() => {
    const candidates = [
      currentQuranPage - 1,
      currentQuranPage + 1,
      currentQuranPage + 2,
      currentQuranPage + 3,
    ].filter((p) => p >= 1 && p <= TOTAL_QURAN_PAGES);

    const urls = candidates.map((p) => getMushafPageImageUrl(p, 'hd'));
    if (urls.length > 0) {
      void Image.prefetch(urls, 'memory-disk').catch(() => {});
    }
  }, [currentQuranPage]);

  const awardPageAutomatically = useCallback(
    (pageToCredit: number) => {
      const result = completeQuranPage(todayIso, pageToCredit);
      if (!result) return;

      if (result.wirdCompleted) {
        playSound('fanfare');
      } else {
        playSound('prayer');
      }

      const totalAwarded = result.pointsEarned + result.bonusEarned;
      void useAuthSyncStore.getState().queuePointsEvent({
        source: 'quran',
        points: totalAwarded,
        dateIso: todayIso,
        refId: `${todayIso}:p${pageToCredit}`,
      });

      showIslandNotice({
        variant: result.wirdCompleted ? 'bonus' : 'points',
        points: totalAwarded,
        title: result.wirdCompleted
          ? 'اكتمل الورد اليومي'
          : `صفحة ${toArabicNumber(pageToCredit)}`,
        body: result.encouragement,
      });
    },
    [completeQuranPage, showIslandNotice, todayIso]
  );

  useEffect(() => {
    if (pagesDoneToday.includes(currentQuranPage)) return;
    const timer = setTimeout(() => {
      awardPageAutomatically(currentQuranPage);
    }, 14000);
    return () => clearTimeout(timer);
  }, [currentQuranPage, pagesDoneToday, awardPageAutomatically]);

  const handleMomentumScrollEnd = (
    e: NativeSyntheticEvent<NativeScrollEvent>
  ) => {
    const offsetX = e.nativeEvent.contentOffset.x;
    const pageIndex = Math.round(offsetX / windowWidth);
    const nextPage = Math.max(1, Math.min(TOTAL_QURAN_PAGES, pageIndex + 1));
    const prevPage = lastTrackedPageRef.current;

    if (nextPage !== prevPage) {
      lastTrackedPageRef.current = nextPage;
      void setCurrentQuranPage(nextPage);

      if (nextPage === prevPage + 1) {
        awardPageAutomatically(prevPage);
      } else {
        playSound('tap');
      }
    }
  };

  const jumpToPage = useCallback(
    (targetPage: number, animated = false) => {
      const safe = Math.max(1, Math.min(TOTAL_QURAN_PAGES, targetPage));
      lastTrackedPageRef.current = safe;
      void setCurrentQuranPage(safe);
      pagerRef.current?.scrollToIndex({
        index: safe - 1,
        animated,
      });
    },
    [setCurrentQuranPage]
  );

  const handleToggleControls = useCallback(() => {
    setControlsVisible((v) => !v);
  }, []);

  const handleDirectPageJump = () => {
    const parsed = Number.parseInt(pageJumpInput.trim(), 10);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > TOTAL_QURAN_PAGES) {
      return;
    }
    playSound('tap');
    jumpToPage(parsed, false);
    setPageJumpInput('');
    setIndexModalVisible(false);
    setControlsVisible(false);
  };

  const filteredSurahs = useMemo(() => {
    const q = surahSearch.trim();
    if (!q) return SURAH_INDEX;
    return SURAH_INDEX.filter(
      (s) => s.name.includes(q) || String(s.number) === q
    );
  }, [surahSearch]);

  if (!profile) return null;

  return (
    <View
      style={[
        styles.root,
        { backgroundColor: isDark ? '#081411' : '#FAF6EA' },
      ]}>
      {/* Full-Bleed Swipeable RTL Authentic Madani Mushaf */}
      <FlatList
        ref={pagerRef}
        data={ALL_PAGES}
        keyExtractor={(p) => String(p)}
        horizontal
        pagingEnabled
        inverted
        showsHorizontalScrollIndicator={false}
        initialScrollIndex={Math.max(0, currentQuranPage - 1)}
        getItemLayout={(_, index) => ({
          length: windowWidth,
          offset: windowWidth * index,
          index,
        })}
        windowSize={3}
        initialNumToRender={1}
        maxToRenderPerBatch={2}
        onMomentumScrollEnd={handleMomentumScrollEnd}
        renderItem={({ item: pageNum }) => (
          <MushafPageSlide
            pageNumber={pageNum}
            pageWidth={windowWidth}
            topInset={insets.top}
            bottomInset={insets.bottom}
            isReadToday={pagesDoneToday.includes(pageNum)}
            isActivePage={pageNum === currentQuranPage}
            onToggleControls={handleToggleControls}
          />
        )}
      />

      {/* Tap-to-Reveal Translucent Top Reading Bar */}
      {controlsVisible ? (
        <Animated.View
          entering={FadeIn.duration(180)}
          exiting={FadeOut.duration(150)}
          style={[styles.overlayBarWrap, { top: insets.top + 8 }]}>
          <GlassSurface
            variant="glass"
            intensity="strong"
            radius={Radius.lg}
            style={styles.overlayBar}>
            <View style={styles.pointsChip}>
              <Coin3D size={18} />
              <Text style={[styles.pointsValue, { color: theme.textPrimary }]}>
                {totalPoints}
              </Text>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="تعديل هدف الورد اليومي"
              onPress={() => {
                playSound('tap');
                setWirdModalVisible(true);
              }}
              style={[
                styles.wirdBtn,
                {
                  backgroundColor: isWirdDoneToday
                    ? theme.goldSoft
                    : theme.primarySoft,
                },
              ]}>
              <Text
                style={[
                  styles.wirdBtnText,
                  { color: isWirdDoneToday ? theme.gold : theme.primary },
                ]}>
                الورد {pagesDoneToday.length}/{dailyWirdGoal}
              </Text>
            </Pressable>

            <View style={styles.overlayActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={isDark ? 'الوضع الفاتح' : 'الوضع الداكن'}
                onPress={() => {
                  playSound('tap');
                  void toggleLightDark();
                }}
                style={[
                  styles.iconBtn,
                  { backgroundColor: theme.surfaceMuted },
                ]}>
                <Ionicons
                  name={isDark ? 'sunny-outline' : 'moon-outline'}
                  size={18}
                  color={theme.textPrimary}
                />
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="فهرس السور والأجزاء"
                onPress={() => {
                  playSound('tap');
                  setIndexModalVisible(true);
                }}
                style={[
                  styles.indexPillBtn,
                  { backgroundColor: theme.primarySoft },
                ]}>
                <Ionicons name="list" size={17} color={theme.primary} />
                <Text
                  style={[styles.indexPillText, { color: theme.primary }]}>
                  الفهرس
                </Text>
              </Pressable>
            </View>
          </GlassSurface>
        </Animated.View>
      ) : null}

      {/* Tap-to-Reveal Bottom Quick Page Info & Stepper */}
      {controlsVisible ? (
        <Animated.View
          entering={FadeIn.duration(180)}
          exiting={FadeOut.duration(150)}
          style={[
            styles.bottomBarWrap,
            {
              bottom:
                Platform.OS === 'ios' ? insets.bottom + 62 : insets.bottom + 80,
            },
          ]}>
          <GlassSurface
            variant="glass"
            intensity="strong"
            radius={Radius.pill}
            style={styles.bottomBar}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="الصفحة التالية"
              disabled={currentQuranPage >= TOTAL_QURAN_PAGES}
              onPress={() => {
                if (currentQuranPage < TOTAL_QURAN_PAGES) {
                  awardPageAutomatically(currentQuranPage);
                  jumpToPage(currentQuranPage + 1, true);
                }
              }}
              style={[
                styles.stepBtn,
                {
                  backgroundColor: theme.surfaceMuted,
                  opacity: currentQuranPage >= TOTAL_QURAN_PAGES ? 0.35 : 1,
                },
              ]}>
              <Ionicons
                name="chevron-back"
                size={18}
                color={theme.textPrimary}
              />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="فتح الفهرس والانتقال السريع"
              onPress={() => {
                playSound('tap');
                setIndexModalVisible(true);
              }}
              style={styles.bottomMetaCenter}>
              <Text
                style={[styles.bottomMetaPrimary, { color: theme.textPrimary }]}
                numberOfLines={1}>
                سورة {activeSurah.name} • الجزء {toArabicNumber(activeJuz)}
              </Text>
              <Text
                style={[styles.bottomMetaSub, { color: theme.textSecondary }]}>
                صفحة {toArabicNumber(currentQuranPage)} من{' '}
                {toArabicNumber(TOTAL_QURAN_PAGES)}
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="الصفحة السابقة"
              disabled={currentQuranPage <= 1}
              onPress={() => {
                if (currentQuranPage > 1) {
                  playSound('tap');
                  jumpToPage(currentQuranPage - 1, true);
                }
              }}
              style={[
                styles.stepBtn,
                {
                  backgroundColor: theme.surfaceMuted,
                  opacity: currentQuranPage <= 1 ? 0.35 : 1,
                },
              ]}>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={theme.textPrimary}
              />
            </Pressable>
          </GlassSurface>
        </Animated.View>
      ) : null}

      {/* Surah, Juz & Direct Page Jump Index Modal */}
      <Modal
        visible={indexModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIndexModalVisible(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => {
              playSound('tap');
              setIndexModalVisible(false);
            }}
          />
          <GlassSurface
            variant="glass"
            intensity="strong"
            radius={Radius.xl}
            style={styles.indexSheet}>
            <View style={styles.modalHeader}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="إغلاق الفهرس"
                onPress={() => {
                  playSound('tap');
                  setIndexModalVisible(false);
                }}
                style={[
                  styles.closeBtn,
                  { backgroundColor: theme.surfaceMuted },
                ]}>
                <Ionicons name="close" size={20} color={theme.textSecondary} />
              </Pressable>
              <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>
                فهرس المصحف
              </Text>
            </View>

            {/* Quick Page Jump Row */}
            <View style={styles.pageJumpRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="الانتقال إلى رقم الصفحة"
                onPress={handleDirectPageJump}
                style={[styles.pageJumpBtn, { backgroundColor: theme.primary }]}>
                <Text
                  style={[
                    styles.pageJumpBtnText,
                    { color: theme.textOnPrimary },
                  ]}>
                  انتقال
                </Text>
              </Pressable>
              <View
                style={[
                  styles.pageJumpInputWrap,
                  {
                    backgroundColor: theme.surfaceMuted,
                    borderColor: theme.border,
                  },
                ]}>
                <TextInput
                  value={pageJumpInput}
                  onChangeText={setPageJumpInput}
                  onSubmitEditing={handleDirectPageJump}
                  keyboardType="number-pad"
                  returnKeyType="go"
                  maxLength={3}
                  placeholder={`رقم الصفحة (1 - ${TOTAL_QURAN_PAGES})`}
                  placeholderTextColor={theme.textMuted}
                  textAlign="right"
                  style={[
                    styles.modalSearchInput,
                    { color: theme.textPrimary },
                  ]}
                />
                <Ionicons
                  name="book-outline"
                  size={16}
                  color={theme.textMuted}
                />
              </View>
            </View>

            <View
              style={[
                styles.segmentRow,
                { backgroundColor: theme.surfaceMuted },
              ]}>
              <Pressable
                onPress={() => {
                  playSound('tap');
                  setIndexTab('juz');
                }}
                style={[
                  styles.segmentBtn,
                  indexTab === 'juz' && { backgroundColor: theme.primary },
                ]}>
                <Text
                  style={[
                    styles.segmentText,
                    {
                      color:
                        indexTab === 'juz'
                          ? theme.textOnPrimary
                          : theme.textPrimary,
                    },
                  ]}>
                  الأجزاء (30)
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  playSound('tap');
                  setIndexTab('surahs');
                }}
                style={[
                  styles.segmentBtn,
                  indexTab === 'surahs' && { backgroundColor: theme.primary },
                ]}>
                <Text
                  style={[
                    styles.segmentText,
                    {
                      color:
                        indexTab === 'surahs'
                          ? theme.textOnPrimary
                          : theme.textPrimary,
                    },
                  ]}>
                  السور (114)
                </Text>
              </Pressable>
            </View>

            {indexTab === 'surahs' ? (
              <>
                <View
                  style={[
                    styles.modalSearchBox,
                    {
                      backgroundColor: theme.surfaceMuted,
                      borderColor: theme.border,
                    },
                  ]}>
                  <TextInput
                    value={surahSearch}
                    onChangeText={setSurahSearch}
                    placeholder="ابحث باسم السورة..."
                    placeholderTextColor={theme.textMuted}
                    textAlign="right"
                    style={[
                      styles.modalSearchInput,
                      { color: theme.textPrimary },
                    ]}
                  />
                  <Ionicons name="search" size={16} color={theme.textMuted} />
                </View>

                <FlatList
                  data={filteredSurahs}
                  keyExtractor={(item) => String(item.number)}
                  style={styles.indexList}
                  showsVerticalScrollIndicator={false}
                  renderItem={({ item }) => (
                    <Pressable
                      onPress={() => {
                        playSound('tap');
                        jumpToPage(item.startPage, false);
                        setIndexModalVisible(false);
                        setControlsVisible(false);
                      }}
                      style={[
                        styles.surahRow,
                        { borderBottomColor: theme.border },
                      ]}>
                      <Text
                        style={[
                          styles.surahPageTag,
                          { color: theme.textSecondary },
                        ]}>
                        ص {item.startPage}
                      </Text>
                      <View style={styles.surahRowRight}>
                        <Text
                          style={[
                            styles.surahRowName,
                            { color: theme.textPrimary },
                          ]}>
                          سورة {item.name}
                        </Text>
                        <Text
                          style={[
                            styles.surahNumPlain,
                            { color: theme.primary },
                          ]}>
                          {item.number}
                        </Text>
                      </View>
                    </Pressable>
                  )}
                />
              </>
            ) : (
              <FlatList
                data={JUZ_ITEMS}
                keyExtractor={(item) => String(item.juzNumber)}
                numColumns={3}
                style={styles.indexList}
                columnWrapperStyle={styles.juzRowGap}
                contentContainerStyle={styles.juzListContent}
                showsVerticalScrollIndicator={false}
                renderItem={({ item }) => (
                  <Pressable
                    onPress={() => {
                      playSound('tap');
                      jumpToPage(item.startPage, false);
                      setIndexModalVisible(false);
                      setControlsVisible(false);
                    }}
                    style={[
                      styles.juzCell,
                      {
                        backgroundColor: theme.surfaceMuted,
                        borderColor: theme.border,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.juzCellTitle,
                        { color: theme.textPrimary },
                      ]}>
                      الجزء {item.juzNumber}
                    </Text>
                    <Text
                      style={[
                        styles.juzCellPage,
                        { color: theme.textSecondary },
                      ]}>
                      ص {item.startPage}
                    </Text>
                  </Pressable>
                )}
              />
            )}
          </GlassSurface>
        </KeyboardAvoidingView>
      </Modal>

      {/* Daily Wird Goal Modal */}
      <Modal
        visible={wirdModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setWirdModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => {
              playSound('tap');
              setWirdModalVisible(false);
            }}
          />
          <GlassSurface
            variant="glass"
            intensity="strong"
            radius={Radius.xl}
            style={styles.wirdSheet}>
            <View style={styles.modalHeader}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="إغلاق"
                onPress={() => {
                  playSound('tap');
                  setWirdModalVisible(false);
                }}
                style={[
                  styles.closeBtn,
                  { backgroundColor: theme.surfaceMuted },
                ]}>
                <Ionicons name="close" size={20} color={theme.textSecondary} />
              </Pressable>
              <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>
                هدف الورد اليومي
              </Text>
            </View>

            <Text style={[styles.wirdDesc, { color: theme.textSecondary }]}>
              تُحتسب +15 نقطة تلقائياً عند تقليب كل صفحة، مع +{QURAN_WIRD_BONUS}{' '}
              نقطة مكافأة عند إتمام وردك اليومي:
            </Text>

            <View style={styles.wirdOptionsGrid}>
              {WIRD_GOAL_OPTIONS.map((goal) => {
                const active = goal === dailyWirdGoal;
                return (
                  <Pressable
                    key={goal}
                    onPress={() => {
                      playSound('tap');
                      void setDailyWirdGoal(goal);
                      setWirdModalVisible(false);
                    }}
                    style={[
                      styles.wirdOptionPill,
                      {
                        backgroundColor: active
                          ? theme.primary
                          : theme.surfaceMuted,
                        borderColor: active ? theme.primary : theme.border,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.wirdOptionNum,
                        {
                          color: active
                            ? theme.textOnPrimary
                            : theme.textPrimary,
                        },
                      ]}>
                      {goal} صفحات
                    </Text>
                    <Text
                      style={[
                        styles.wirdOptionSub,
                        {
                          color: active
                            ? theme.textOnPrimary
                            : theme.textSecondary,
                        },
                      ]}>
                      يومياً
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </GlassSurface>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  fullPageSlide: {
    flex: 1,
    justifyContent: 'space-between',
  },
  topMarginRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 6,
  },
  juzMarginGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  marginLabel: {
    fontFamily: AppFonts.semiBold,
    fontSize: 15,
  },
  pageImageStage: {
    flex: 1,
    width: '100%',
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mushafPageImage: {
    width: '100%',
    height: '100%',
  },
  loadingOverlay: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  loadingHint: {
    fontFamily: AppFonts.medium,
    fontSize: 13,
  },
  bottomMarginRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 4,
    paddingBottom: 2,
  },
  pageNumCorner: {
    fontFamily: AppFonts.semiBold,
    fontSize: 15,
  },
  centerStateBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    gap: Spacing.md,
  },
  stateText: {
    fontFamily: AppFonts.medium,
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 24,
  },
  retryBtn: {
    minHeight: 44,
    paddingHorizontal: Spacing.xl,
    borderRadius: Radius.md,
    justifyContent: 'center',
  },
  retryText: {
    fontFamily: AppFonts.bold,
    fontSize: 14,
  },
  overlayBarWrap: {
    position: 'absolute',
    left: Spacing.md,
    right: Spacing.md,
    alignItems: 'center',
    zIndex: 40,
  },
  overlayBar: {
    width: '100%',
    maxWidth: 460,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.xs,
  },
  pointsChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  pointsValue: {
    fontFamily: AppFonts.bold,
    fontSize: 14,
  },
  wirdBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  wirdBtnText: {
    fontFamily: AppFonts.bold,
    fontSize: 12,
  },
  overlayActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  indexPillBtn: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: Radius.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  indexPillText: {
    fontFamily: AppFonts.bold,
    fontSize: 13,
  },
  bottomBarWrap: {
    position: 'absolute',
    left: Spacing.md,
    right: Spacing.md,
    alignItems: 'center',
    zIndex: 40,
  },
  bottomBar: {
    width: '100%',
    maxWidth: 380,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: Spacing.sm,
  },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomMetaCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomMetaPrimary: {
    fontFamily: AppFonts.bold,
    fontSize: 13,
  },
  bottomMetaSub: {
    fontFamily: AppFonts.medium,
    fontSize: 11,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 15, 16, 0.56)',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
  },
  indexSheet: {
    padding: Spacing.xl,
    maxHeight: '82%',
    gap: Spacing.md,
  },
  wirdSheet: {
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 19,
  },
  pageJumpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  pageJumpInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    height: 44,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  pageJumpBtn: {
    height: 44,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageJumpBtnText: {
    fontFamily: AppFonts.bold,
    fontSize: 14,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    borderRadius: Radius.md,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentText: {
    fontFamily: AppFonts.bold,
    fontSize: 14,
  },
  modalSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    height: 44,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  modalSearchInput: {
    flex: 1,
    fontFamily: AppFonts.medium,
    fontSize: 14,
    paddingVertical: 0,
  },
  indexList: {
    maxHeight: 330,
  },
  surahRow: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  surahPageTag: {
    fontFamily: AppFonts.medium,
    fontSize: 13,
  },
  surahRowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  surahRowName: {
    fontFamily: AppFonts.semiBold,
    fontSize: 15,
  },
  surahNumPlain: {
    fontFamily: AppFonts.bold,
    fontSize: 13,
    minWidth: 26,
    textAlign: 'center',
  },
  juzRowGap: {
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  juzListContent: {
    paddingVertical: 4,
  },
  juzCell: {
    flex: 1,
    minHeight: 54,
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  juzCellTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 13,
  },
  juzCellPage: {
    fontFamily: AppFonts.medium,
    fontSize: 11,
  },
  wirdDesc: {
    fontFamily: AppFonts.regular,
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'right',
  },
  wirdOptionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    justifyContent: 'center',
  },
  wirdOptionPill: {
    width: '30%',
    minHeight: 62,
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  wirdOptionNum: {
    fontFamily: AppFonts.bold,
    fontSize: 15,
  },
  wirdOptionSub: {
    fontFamily: AppFonts.medium,
    fontSize: 12,
  },
});
