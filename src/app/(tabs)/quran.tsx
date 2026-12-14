import { Ionicons } from '@expo/vector-icons';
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
import Animated, {
  FadeIn,
  FadeInUp,
  FadeOut,
  FadeOutUp,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassSurface } from '@/components/GlassSurface';
import { Coin3D } from '@/components/Icons3D';
import { AppFonts } from '@/constants/fonts';
import { Radius, Spacing } from '@/constants/theme';
import { useAppTheme } from '@/hooks/use-app-theme';
import {
  fetchQuranPage,
  JUZ_START_PAGES,
  MushafRow,
  prefetchQuranPage,
  QURAN_WIRD_BONUS,
  QuranPageData,
  SURAH_INDEX,
  toArabicNumber,
  TOTAL_QURAN_PAGES,
  WIRD_GOAL_OPTIONS,
} from '@/services/quranService';
import { playSound } from '@/services/soundService';
import { useZadStore } from '@/store/useZadStore';
import { toLocalIsoDate } from '@/utils/prayerTimes';

interface ToastInfo {
  title: string;
  body: string;
}

const ALL_PAGES = Array.from({ length: TOTAL_QURAN_PAGES }, (_, i) => i + 1);
const JUZ_ITEMS = JUZ_START_PAGES.map((startPage, idx) => ({
  juzNumber: idx + 1,
  startPage,
}));

const MushafPageSlide = memo(function MushafPageSlide({
  pageNumber,
  pageWidth,
  pageHeight,
  topInset,
  bottomInset,
  isReadToday,
  onToggleControls,
}: {
  pageNumber: number;
  pageWidth: number;
  pageHeight: number;
  topInset: number;
  bottomInset: number;
  isReadToday: boolean;
  onToggleControls: () => void;
}) {
  const { theme, isDark } = useAppTheme();
  const [data, setData] = useState<QuranPageData | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      try {
        const res = await fetchQuranPage(pageNumber);
        if (!mounted) return;
        setData(res);
        setErrorMsg(null);
      } catch (err) {
        if (!mounted) return;
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'تعذر تحميل الصفحة، تحقق من الاتصال بالإنترنت.'
        );
      }
    })();
    return () => {
      mounted = false;
    };
  }, [pageNumber, retryCount]);

  // Authentic Ayah / Madani Mushaf warm cream paper & olive-sage green palette
  const paperBg = isDark ? '#121512' : '#FAF5E4';
  const inkColor = isDark ? '#EEEAD9' : '#121311';
  const marginAccent = isDark ? '#7EB46E' : '#4A7B3F';
  const verseBadgeBg = isDark ? '#1E3120' : '#D5E7CE';
  const verseBadgeBorder = isDark ? '#548048' : '#7BA76C';
  const surahBandBg = isDark ? '#19261B' : '#EFE9D4';

  // Responsive calligraphic font size scaled cleanly to screen width & height
  const contentWidth = Math.min(pageWidth - 28, 460);
  const availableBodyHeight = Math.max(
    420,
    pageHeight - topInset - bottomInset - 150
  );
  const computedLineHeight = Math.max(
    30,
    Math.min(44, Math.floor(availableBodyHeight / 15.6))
  );
  const wordFontSize = Math.max(
    18,
    Math.min(24, Math.round(contentWidth / 17.5))
  );

  const renderMushafRow = ({ item }: { item: MushafRow }) => {
    if (item.kind === 'surah_header') {
      return (
        <View style={styles.surahHeaderWrap}>
          <View
            style={[
              styles.surahHeaderBand,
              {
                backgroundColor: surahBandBg,
                borderColor: verseBadgeBorder,
              },
            ]}>
            <Text style={[styles.surahHeaderText, { color: marginAccent }]}>
              سورة {item.surahName}
            </Text>
          </View>
          {item.showBismillah ? (
            <Text style={[styles.bismillahLine, { color: inkColor }]}>
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </Text>
          ) : null}
        </View>
      );
    }

    const isShortCenteredLine =
      pageNumber <= 2 || item.tokens.length <= 4;

    return (
      <View
        style={[
          styles.mushafLine,
          {
            minHeight: computedLineHeight,
            justifyContent: isShortCenteredLine ? 'center' : 'space-between',
            gap: isShortCenteredLine ? 8 : 2,
          },
        ]}>
        {item.tokens.map((tok) =>
          tok.type === 'end' ? (
            <View
              key={tok.id}
              style={[
                styles.ayahBadge,
                {
                  backgroundColor: verseBadgeBg,
                  borderColor: verseBadgeBorder,
                },
              ]}>
              <Text style={[styles.ayahBadgeText, { color: marginAccent }]}>
                {tok.text}
              </Text>
            </View>
          ) : (
            <Text
              key={tok.id}
              style={[
                styles.mushafWord,
                {
                  color: inkColor,
                  fontSize: wordFontSize,
                  lineHeight: computedLineHeight,
                },
              ]}>
              {tok.text}
            </Text>
          )
        )}
      </View>
    );
  };

  const isOddPage = pageNumber % 2 === 1;

  return (
    <Pressable
      onPress={onToggleControls}
      style={[
        styles.fullPageSlide,
        {
          width: pageWidth,
          backgroundColor: paperBg,
          paddingTop: topInset + 6,
          paddingBottom: Platform.OS === 'ios' ? bottomInset + 54 : bottomInset + 72,
        },
      ]}>
      <View style={[styles.pageInnerColumn, { width: contentWidth }]}>
        {/* Top Quiet Mushaf Margin: Surah Left, Juz Right */}
        <View style={styles.topMarginRow}>
          <Text
            style={[styles.marginLabel, { color: marginAccent }]}
            numberOfLines={1}>
            {data?.surahNameShort ?? ''}
          </Text>

          <View style={styles.juzMarginGroup}>
            {isReadToday ? (
              <Ionicons name="checkmark-circle" size={14} color={marginAccent} />
            ) : null}
            <Text style={[styles.marginLabel, { color: marginAccent }]}>
              الجزء {toArabicNumber(data?.juz ?? 1)}
            </Text>
          </View>
        </View>

        {/* Authentic 15-Line Madani Mushaf Text Area */}
        {!data && !errorMsg ? (
          <View style={styles.centerStateBox}>
            <ActivityIndicator size="large" color={marginAccent} />
            <Text style={[styles.stateText, { color: theme.textSecondary }]}>
              جاري تحميل صفحة {toArabicNumber(pageNumber)}...
            </Text>
          </View>
        ) : errorMsg ? (
          <View style={styles.centerStateBox}>
            <Ionicons
              name="cloud-offline-outline"
              size={30}
              color={theme.textMuted}
            />
            <Text style={[styles.stateText, { color: theme.textSecondary }]}>
              {errorMsg}
            </Text>
            <Pressable
              onPress={() => {
                playSound('tap');
                setErrorMsg(null);
                setRetryCount((c) => c + 1);
              }}
              style={[styles.retryBtn, { backgroundColor: theme.primary }]}>
              <Text style={[styles.retryText, { color: theme.textOnPrimary }]}>
                إعادة المحاولة
              </Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={data?.rows ?? []}
            keyExtractor={(r) => r.id}
            renderItem={renderMushafRow}
            scrollEnabled={true}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.linesListContent}
          />
        )}

        {/* Quiet Bottom Corner Page Numeral (Right on odd pages like page ٣, Left on even) */}
        <View
          style={[
            styles.bottomMarginRow,
            { justifyContent: isOddPage ? 'flex-end' : 'flex-start' },
          ]}>
          <Text style={[styles.pageNumCorner, { color: marginAccent }]}>
            {toArabicNumber(pageNumber)}
          </Text>
        </View>
      </View>
    </Pressable>
  );
});

export default function QuranScreen() {
  const { theme, isDark, toggleLightDark } = useAppTheme();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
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

  const [controlsVisible, setControlsVisible] = useState(false);
  const [indexModalVisible, setIndexModalVisible] = useState(false);
  const [wirdModalVisible, setWirdModalVisible] = useState(false);
  const [indexTab, setIndexTab] = useState<'surahs' | 'juz'>('surahs');
  const [surahSearch, setSurahSearch] = useState('');
  const [toast, setToast] = useState<ToastInfo | null>(null);

  const pagerRef = useRef<ComponentRef<typeof FlatList<number>>>(null);
  const lastTrackedPageRef = useRef(currentQuranPage);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const todayIso = toLocalIsoDate(new Date());
  const pagesDoneToday = useMemo(
    () => completedQuranPagesByDate[todayIso] ?? [],
    [completedQuranPagesByDate, todayIso]
  );
  const isWirdDoneToday =
    completedWirdDates.includes(todayIso) ||
    pagesDoneToday.length >= dailyWirdGoal;

  useEffect(() => {
    if (!profile) {
      router.replace('/');
    }
  }, [profile]);

  useEffect(() => {
    prefetchQuranPage(currentQuranPage + 1);
    prefetchQuranPage(currentQuranPage + 2);
    prefetchQuranPage(currentQuranPage - 1);
  }, [currentQuranPage]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((info: ToastInfo) => {
    setToast(info);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  }, []);

  const awardPageAutomatically = useCallback(
    (pageToCredit: number) => {
      const result = completeQuranPage(todayIso, pageToCredit);
      if (!result) return;

      if (result.wirdCompleted) {
        playSound('fanfare');
      } else {
        playSound('prayer');
      }

      showToast({
        title: result.wirdCompleted
          ? `اكتمل الورد اليومي (+${result.pointsEarned + result.bonusEarned} نقطة)`
          : `صفحة ${toArabicNumber(pageToCredit)} (+${result.pointsEarned} نقطة)`,
        body: result.encouragement,
      });
    },
    [completeQuranPage, showToast, todayIso]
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

  const jumpToPage = (targetPage: number) => {
    const safe = Math.max(1, Math.min(TOTAL_QURAN_PAGES, targetPage));
    lastTrackedPageRef.current = safe;
    void setCurrentQuranPage(safe);
    pagerRef.current?.scrollToIndex({
      index: safe - 1,
      animated: false,
    });
  };

  const handleToggleControls = useCallback(() => {
    setControlsVisible((v) => !v);
  }, []);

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
        { backgroundColor: isDark ? '#121512' : '#FAF5E4' },
      ]}>
      {/* Pure Full-Bleed Swipeable Mushaf Pages */}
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
            pageHeight={windowHeight}
            topInset={insets.top}
            bottomInset={insets.bottom}
            isReadToday={pagesDoneToday.includes(pageNum)}
            onToggleControls={handleToggleControls}
          />
        )}
      />

      {/* Tap-to-Reveal Translucent Apple Reading Bar (Hidden by Default for Pure Mushaf Look) */}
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
                الورد {pagesDoneToday.length} / {dailyWirdGoal}
              </Text>
            </Pressable>

            <View style={styles.overlayActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  isDark ? 'الوضع الفاتح' : 'الوضع الداكن'
                }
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
                  styles.iconBtn,
                  { backgroundColor: theme.surfaceMuted },
                ]}>
                <Ionicons name="list" size={19} color={theme.primary} />
              </Pressable>
            </View>
          </GlassSurface>
        </Animated.View>
      ) : null}

      {/* Brief Non-Intrusive Automatic Points Toast */}
      {toast ? (
        <Animated.View
          entering={FadeInUp.duration(200)}
          exiting={FadeOutUp.duration(180)}
          style={[styles.toastWrap, { top: insets.top + (controlsVisible ? 74 : 14) }]}>
          <GlassSurface
            variant="glass"
            intensity="strong"
            radius={Radius.md}
            style={[styles.toastCard, { borderColor: theme.gold }]}>
            <View style={styles.toastTextCol}>
              <Text style={[styles.toastTitle, { color: theme.primary }]}>
                {toast.title}
              </Text>
              <Text
                style={[styles.toastBody, { color: theme.textSecondary }]}
                numberOfLines={1}>
                {toast.body}
              </Text>
            </View>
            <Coin3D size={22} />
          </GlassSurface>
        </Animated.View>
      ) : null}

      {/* Surah & Juz Index Modal */}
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
                        jumpToPage(item.startPage);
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
                      jumpToPage(item.startPage);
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
    alignItems: 'center',
  },
  pageInnerColumn: {
    flex: 1,
    justifyContent: 'space-between',
  },
  topMarginRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    marginBottom: 4,
  },
  juzMarginGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  marginLabel: {
    fontFamily: AppFonts.medium,
    fontSize: 15,
  },
  linesListContent: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: 4,
  },
  surahHeaderWrap: {
    alignItems: 'center',
    gap: 6,
    marginVertical: 6,
  },
  surahHeaderBand: {
    width: '100%',
    paddingVertical: 6,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
  },
  surahHeaderText: {
    fontFamily: AppFonts.bold,
    fontSize: 16,
  },
  bismillahLine: {
    fontFamily: AppFonts.quran,
    fontSize: 21,
    textAlign: 'center',
  },
  mushafLine: {
    width: '100%',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  mushafWord: {
    fontFamily: AppFonts.quran,
    textAlign: 'center',
  },
  ayahBadge: {
    minWidth: 23,
    height: 23,
    paddingHorizontal: 4,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ayahBadgeText: {
    fontFamily: AppFonts.medium,
    fontSize: 11,
    lineHeight: 15,
  },
  bottomMarginRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 6,
  },
  pageNumCorner: {
    fontFamily: AppFonts.medium,
    fontSize: 15,
  },
  centerStateBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  stateText: {
    fontFamily: AppFonts.medium,
    fontSize: 15,
    textAlign: 'center',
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
    gap: Spacing.sm,
  },
  pointsChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  pointsValue: {
    fontFamily: AppFonts.bold,
    fontSize: 15,
  },
  wirdBtn: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 7,
    borderRadius: Radius.pill,
  },
  wirdBtnText: {
    fontFamily: AppFonts.bold,
    fontSize: 13,
  },
  overlayActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toastWrap: {
    position: 'absolute',
    left: Spacing.lg,
    right: Spacing.lg,
    alignItems: 'center',
    zIndex: 50,
  },
  toastCard: {
    width: '100%',
    maxWidth: 420,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    gap: Spacing.sm,
    borderWidth: 1,
  },
  toastTextCol: {
    flex: 1,
    alignItems: 'flex-end',
  },
  toastTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 13,
    textAlign: 'right',
  },
  toastBody: {
    fontFamily: AppFonts.regular,
    fontSize: 12,
    textAlign: 'right',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 15, 16, 0.56)',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
  },
  indexSheet: {
    padding: Spacing.xl,
    maxHeight: '80%',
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
    maxHeight: 360,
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
