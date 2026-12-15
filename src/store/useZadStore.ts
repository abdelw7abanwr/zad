import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import {
  getComboWord,
  getEncouragementMessage,
  PRAYERS,
} from '@/constants/prayers';
import { ThemePreference } from '@/constants/theme';
import {
  ADHKAR_CATEGORY_BONUS,
  getDhikrEncouragement,
} from '@/services/adhkarService';
import {
  getQuranEncouragement,
  QURAN_PAGE_POINTS,
  QURAN_WIRD_BONUS,
  TOTAL_QURAN_PAGES,
} from '@/services/quranService';
import { setHapticsEnabled, setSoundEnabled } from '@/services/soundService';
import { PrayerKey, TogglePrayerResult, UserProfile } from '@/types/zad';
import {
  addDaysIso,
  getPrayerAvailability,
  toLocalIsoDate,
} from '@/utils/prayerTimes';

const STORAGE_KEY = '@zad_app_state_v2';
export const DAILY_BONUS_POINTS = 50;

export interface DhikrCompleteResult {
  pointsEarned: number;
  bonusEarned: number;
  categoryCompleted: boolean;
  comboWord: string;
  encouragement: string;
}

export interface QuranPageCompleteResult {
  pointsEarned: number;
  bonusEarned: number;
  wirdCompleted: boolean;
  pagesReadToday: number;
  dailyWirdGoal: number;
  comboWord: string;
  encouragement: string;
}

export interface IslandNotice {
  id: number;
  title: string;
  body: string;
  points?: number;
  variant: 'points' | 'bonus' | 'locked';
}

interface PersistedState {
  profile: UserProfile | null;
  completedByDate: Record<string, PrayerKey[]>;
  claimedChests: string[];
  completedAdhkarByDate: Record<string, string[]>;
  completedAdhkarCategoriesByDate: Record<string, string[]>;
  adhkarPointsTotal: number;
  currentQuranPage: number;
  dailyWirdGoal: number;
  completedQuranPagesByDate: Record<string, number[]>;
  completedWirdDates: string[];
  quranPointsTotal: number;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  themePreference: ThemePreference;
}

interface ZadStore extends PersistedState {
  isHydrated: boolean;
  totalPoints: number;
  totalPrayersCount: number;
  totalAdhkarCount: number;
  totalQuranPagesCount: number;
  currentStreak: number;
  islandNotice: IslandNotice | null;
  hydrate: () => Promise<void>;
  saveProfile: (profile: UserProfile) => Promise<void>;
  clearProfile: () => Promise<void>;
  setSoundPreference: (enabled: boolean) => Promise<void>;
  setHapticsPreference: (enabled: boolean) => Promise<void>;
  setThemePreference: (pref: ThemePreference) => Promise<void>;
  showIslandNotice: (notice: Omit<IslandNotice, 'id'>) => void;
  dismissIslandNotice: () => void;
  setCurrentQuranPage: (page: number) => Promise<void>;
  setDailyWirdGoal: (goal: number) => Promise<void>;
  togglePrayer: (dateIso: string, prayerKey: PrayerKey) => TogglePrayerResult;
  completeDhikr: (params: {
    dateIso: string;
    categoryId: string;
    dhikrId: string;
    points: number;
    allCategoryDhikrIds: string[];
  }) => DhikrCompleteResult | null;
  completeQuranPage: (
    dateIso: string,
    pageNumber: number
  ) => QuranPageCompleteResult | null;
  resetAllProgress: () => Promise<void>;
}

function computeStats(
  completedByDate: Record<string, PrayerKey[]>,
  claimedChests: string[],
  completedAdhkarByDate: Record<string, string[]>,
  adhkarPointsTotal: number,
  completedQuranPagesByDate: Record<string, number[]>,
  quranPointsTotal: number
) {
  const prayerPointsMap = new Map<PrayerKey, number>(
    PRAYERS.map((p) => [p.key, p.points])
  );
  let totalPoints = adhkarPointsTotal + quranPointsTotal;
  let totalPrayersCount = 0;

  for (const prayers of Object.values(completedByDate)) {
    for (const key of prayers) {
      totalPoints += prayerPointsMap.get(key) ?? 0;
      totalPrayersCount += 1;
    }
  }

  totalPoints += claimedChests.length * DAILY_BONUS_POINTS;

  let totalAdhkarCount = 0;
  for (const items of Object.values(completedAdhkarByDate)) {
    totalAdhkarCount += items.length;
  }

  let totalQuranPagesCount = 0;
  for (const pages of Object.values(completedQuranPagesByDate)) {
    totalQuranPagesCount += pages.length;
  }

  const chestSet = new Set(claimedChests);
  const todayIso = toLocalIsoDate(new Date());
  let streak = 0;
  let cursor = chestSet.has(todayIso) ? todayIso : addDaysIso(todayIso, -1);
  while (chestSet.has(cursor)) {
    streak += 1;
    cursor = addDaysIso(cursor, -1);
  }

  return {
    totalPoints,
    totalPrayersCount,
    totalAdhkarCount,
    totalQuranPagesCount,
    currentStreak: streak,
  };
}

function extractPersisted(state: ZadStore): PersistedState {
  return {
    profile: state.profile,
    completedByDate: state.completedByDate,
    claimedChests: state.claimedChests,
    completedAdhkarByDate: state.completedAdhkarByDate,
    completedAdhkarCategoriesByDate: state.completedAdhkarCategoriesByDate,
    adhkarPointsTotal: state.adhkarPointsTotal,
    currentQuranPage: state.currentQuranPage,
    dailyWirdGoal: state.dailyWirdGoal,
    completedQuranPagesByDate: state.completedQuranPagesByDate,
    completedWirdDates: state.completedWirdDates,
    quranPointsTotal: state.quranPointsTotal,
    soundEnabled: state.soundEnabled,
    hapticsEnabled: state.hapticsEnabled,
    themePreference: state.themePreference,
  };
}

async function persistState(state: PersistedState) {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage failures gracefully
  }
}

function hashSeed(str: string): number {
  let acc = 0;
  for (let i = 0; i < str.length; i++) {
    acc += str.charCodeAt(i);
  }
  return acc;
}

export const useZadStore = create<ZadStore>((set, get) => ({
  profile: null,
  completedByDate: {},
  claimedChests: [],
  completedAdhkarByDate: {},
  completedAdhkarCategoriesByDate: {},
  adhkarPointsTotal: 0,
  currentQuranPage: 1,
  dailyWirdGoal: 4,
  completedQuranPagesByDate: {},
  completedWirdDates: [],
  quranPointsTotal: 0,
  soundEnabled: true,
  hapticsEnabled: true,
  themePreference: 'system',
  isHydrated: false,
  totalPoints: 0,
  totalPrayersCount: 0,
  totalAdhkarCount: 0,
  totalQuranPagesCount: 0,
  currentStreak: 0,
  islandNotice: null,

  hydrate: async () => {
    if (get().isHydrated) return;
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedState>;
        const completedByDate = parsed.completedByDate ?? {};
        const claimedChests = parsed.claimedChests ?? [];
        const completedAdhkarByDate = parsed.completedAdhkarByDate ?? {};
        const completedAdhkarCategoriesByDate =
          parsed.completedAdhkarCategoriesByDate ?? {};
        const adhkarPointsTotal = parsed.adhkarPointsTotal ?? 0;
        const currentQuranPage = parsed.currentQuranPage ?? 1;
        const dailyWirdGoal = parsed.dailyWirdGoal ?? 4;
        const completedQuranPagesByDate =
          parsed.completedQuranPagesByDate ?? {};
        const completedWirdDates = parsed.completedWirdDates ?? [];
        const quranPointsTotal = parsed.quranPointsTotal ?? 0;
        const soundEnabled = parsed.soundEnabled ?? true;
        const hapticsEnabled = parsed.hapticsEnabled ?? true;
        const themePreference: ThemePreference =
          parsed.themePreference === 'light' ||
          parsed.themePreference === 'dark' ||
          parsed.themePreference === 'system'
            ? parsed.themePreference
            : 'system';
        setSoundEnabled(soundEnabled);
        setHapticsEnabled(hapticsEnabled);

        set({
          profile: parsed.profile ?? null,
          completedByDate,
          claimedChests,
          completedAdhkarByDate,
          completedAdhkarCategoriesByDate,
          adhkarPointsTotal,
          currentQuranPage,
          dailyWirdGoal,
          completedQuranPagesByDate,
          completedWirdDates,
          quranPointsTotal,
          soundEnabled,
          hapticsEnabled,
          themePreference,
          ...computeStats(
            completedByDate,
            claimedChests,
            completedAdhkarByDate,
            adhkarPointsTotal,
            completedQuranPagesByDate,
            quranPointsTotal
          ),
          isHydrated: true,
        });
        return;
      }

      const legacyRaw = await AsyncStorage.getItem('@zad_app_state_v1');
      if (legacyRaw) {
        const legacy = JSON.parse(legacyRaw) as { profile?: UserProfile | null };
        if (legacy.profile) {
          const migratedProfile: UserProfile = {
            ...legacy.profile,
            joinedDateIso:
              legacy.profile.joinedDateIso ?? toLocalIsoDate(new Date()),
          };
          set({
            profile: migratedProfile,
            isHydrated: true,
          });
          await persistState(extractPersisted(get()));
          return;
        }
      }
    } catch {
      // Fall through to defaults
    }
    setSoundEnabled(true);
    setHapticsEnabled(true);
    set({ isHydrated: true });
  },

  saveProfile: async (profile: UserProfile) => {
    const existingJoined = get().profile?.joinedDateIso;
    const cleaned: UserProfile = {
      ...profile,
      fullName: profile.fullName.trim().replace(/\s+/g, ' '),
      joinedDateIso:
        profile.joinedDateIso ?? existingJoined ?? toLocalIsoDate(new Date()),
    };
    set({ profile: cleaned });
    await persistState(extractPersisted(get()));
  },

  clearProfile: async () => {
    set({ profile: null });
    await persistState(extractPersisted(get()));
  },

  setSoundPreference: async (enabled: boolean) => {
    setSoundEnabled(enabled);
    set({ soundEnabled: enabled });
    await persistState(extractPersisted(get()));
  },

  setHapticsPreference: async (enabled: boolean) => {
    setHapticsEnabled(enabled);
    set({ hapticsEnabled: enabled });
    await persistState(extractPersisted(get()));
  },

  setThemePreference: async (pref: ThemePreference) => {
    set({ themePreference: pref });
    await persistState(extractPersisted(get()));
  },

  showIslandNotice: (notice) => {
    const prevId = get().islandNotice?.id ?? 0;
    set({
      islandNotice: {
        ...notice,
        id: prevId + 1,
      },
    });
  },

  dismissIslandNotice: () => {
    set({ islandNotice: null });
  },

  setCurrentQuranPage: async (page: number) => {
    const safePage = Math.max(1, Math.min(TOTAL_QURAN_PAGES, Math.round(page)));
    set({ currentQuranPage: safePage });
    await persistState(extractPersisted(get()));
  },

  setDailyWirdGoal: async (goal: number) => {
    const safeGoal = Math.max(1, Math.min(30, Math.round(goal)));
    set({ dailyWirdGoal: safeGoal });
    await persistState(extractPersisted(get()));
  },

  togglePrayer: (dateIso: string, prayerKey: PrayerKey): TogglePrayerResult => {
    const availability = getPrayerAvailability(dateIso, prayerKey, new Date());
    if (!availability.allowed) {
      return {
        status: 'blocked',
        reason:
          availability.reason === 'future_day' ? 'future_day' : 'future_prayer',
        messageAr:
          availability.blockMessageAr ?? 'لا يمكن تسجيل هذا الفرض الآن.',
      };
    }

    const state = get();
    const current = state.completedByDate[dateIso] ?? [];
    const alreadyDone = current.includes(prayerKey);
    const prayerMeta = PRAYERS.find((p) => p.key === prayerKey);
    if (!prayerMeta) {
      return {
        status: 'blocked',
        reason: 'future_prayer',
        messageAr: 'تعذر العثور على الفرض',
      };
    }

    if (alreadyDone) {
      const updated = current.filter((k) => k !== prayerKey);
      const nextCompleted = {
        ...state.completedByDate,
        [dateIso]: updated,
      };
      const nextChests = state.claimedChests.filter((d) => d !== dateIso);

      set({
        completedByDate: nextCompleted,
        claimedChests: nextChests,
        ...computeStats(
          nextCompleted,
          nextChests,
          state.completedAdhkarByDate,
          state.adhkarPointsTotal,
          state.completedQuranPagesByDate,
          state.quranPointsTotal
        ),
      });
      void persistState(extractPersisted(get()));
      return { status: 'unchecked' };
    }

    const updated = [...current, prayerKey];
    const nextCompleted = {
      ...state.completedByDate,
      [dateIso]: updated,
    };

    const dayJustCompleted =
      updated.length === PRAYERS.length && !state.claimedChests.includes(dateIso);
    const nextChests = dayJustCompleted
      ? [...state.claimedChests, dateIso]
      : state.claimedChests;

    set({
      completedByDate: nextCompleted,
      claimedChests: nextChests,
      ...computeStats(
        nextCompleted,
        nextChests,
        state.completedAdhkarByDate,
        state.adhkarPointsTotal,
        state.completedQuranPagesByDate,
        state.quranPointsTotal
      ),
    });
    void persistState(extractPersisted(get()));

    const gender = state.profile?.gender ?? 'male';
    const fullName = state.profile?.fullName ?? 'صديقي';
    const comboCount = updated.length;

    return {
      status: 'completed',
      payload: {
        dateIso,
        prayerKey,
        prayerNameAr: prayerMeta.nameAr,
        pointsEarned: prayerMeta.points,
        bonusEarned: dayJustCompleted ? DAILY_BONUS_POINTS : 0,
        comboCount,
        comboWord: getComboWord(comboCount, gender),
        encouragement: getEncouragementMessage(
          prayerKey,
          fullName,
          gender,
          hashSeed(dateIso) + comboCount
        ),
        dayCompleted: dayJustCompleted,
        accentColor: prayerMeta.accent,
      },
    };
  },

  completeDhikr: ({
    dateIso,
    categoryId,
    dhikrId,
    points,
    allCategoryDhikrIds,
  }) => {
    const state = get();
    const doneToday = state.completedAdhkarByDate[dateIso] ?? [];
    if (doneToday.includes(dhikrId)) {
      return null;
    }

    const nextDoneToday = [...doneToday, dhikrId];
    const nextAdhkarByDate = {
      ...state.completedAdhkarByDate,
      [dateIso]: nextDoneToday,
    };

    const doneCategoriesToday =
      state.completedAdhkarCategoriesByDate[dateIso] ?? [];
    const allInCategoryDone =
      allCategoryDhikrIds.length > 0 &&
      allCategoryDhikrIds.every((id) => nextDoneToday.includes(id));

    const categoryJustCompleted =
      allInCategoryDone && !doneCategoriesToday.includes(categoryId);

    const nextCategoriesByDate = categoryJustCompleted
      ? {
          ...state.completedAdhkarCategoriesByDate,
          [dateIso]: [...doneCategoriesToday, categoryId],
        }
      : state.completedAdhkarCategoriesByDate;

    const bonusEarned = categoryJustCompleted ? ADHKAR_CATEGORY_BONUS : 0;
    const nextAdhkarPoints = state.adhkarPointsTotal + points + bonusEarned;

    set({
      completedAdhkarByDate: nextAdhkarByDate,
      completedAdhkarCategoriesByDate: nextCategoriesByDate,
      adhkarPointsTotal: nextAdhkarPoints,
      ...computeStats(
        state.completedByDate,
        state.claimedChests,
        nextAdhkarByDate,
        nextAdhkarPoints,
        state.completedQuranPagesByDate,
        state.quranPointsTotal
      ),
    });

    void persistState(extractPersisted(get()));

    const gender = state.profile?.gender ?? 'male';
    const fullName = state.profile?.fullName ?? 'صديقي';
    const isFemale = gender === 'female';

    const comboWord = categoryJustCompleted
      ? isFemale
        ? 'أتممتِ القسم بالكامل'
        : 'أتممت القسم بالكامل'
      : nextDoneToday.length % 3 === 0
        ? 'استمرار موفق'
        : 'ذِكر مبارك';

    return {
      pointsEarned: points,
      bonusEarned,
      categoryCompleted: categoryJustCompleted,
      comboWord,
      encouragement: getDhikrEncouragement(
        fullName,
        gender,
        hashSeed(dhikrId) + nextDoneToday.length
      ),
    };
  },

  completeQuranPage: (dateIso: string, pageNumber: number) => {
    const state = get();
    const pagesToday = state.completedQuranPagesByDate[dateIso] ?? [];
    if (pagesToday.includes(pageNumber)) {
      return null;
    }

    const nextPagesToday = [...pagesToday, pageNumber];
    const nextQuranByDate = {
      ...state.completedQuranPagesByDate,
      [dateIso]: nextPagesToday,
    };

    const wirdJustCompleted =
      nextPagesToday.length >= state.dailyWirdGoal &&
      !state.completedWirdDates.includes(dateIso);

    const nextWirdDates = wirdJustCompleted
      ? [...state.completedWirdDates, dateIso]
      : state.completedWirdDates;

    const bonusEarned = wirdJustCompleted ? QURAN_WIRD_BONUS : 0;
    const nextQuranPoints =
      state.quranPointsTotal + QURAN_PAGE_POINTS + bonusEarned;

    set({
      completedQuranPagesByDate: nextQuranByDate,
      completedWirdDates: nextWirdDates,
      quranPointsTotal: nextQuranPoints,
      ...computeStats(
        state.completedByDate,
        state.claimedChests,
        state.completedAdhkarByDate,
        state.adhkarPointsTotal,
        nextQuranByDate,
        nextQuranPoints
      ),
    });

    void persistState(extractPersisted(get()));

    const gender = state.profile?.gender ?? 'male';
    const fullName = state.profile?.fullName ?? 'صديقي';
    const isFemale = gender === 'female';

    const comboWord = wirdJustCompleted
      ? isFemale
        ? 'أتممتِ الورد اليومي'
        : 'أتممت الورد اليومي'
      : nextPagesToday.length >= 2
        ? isFemale
          ? 'تلاوة موفقة، استمري'
          : 'تلاوة موفقة، استمر'
        : 'صفحة مباركة';

    return {
      pointsEarned: QURAN_PAGE_POINTS,
      bonusEarned,
      wirdCompleted: wirdJustCompleted,
      pagesReadToday: nextPagesToday.length,
      dailyWirdGoal: state.dailyWirdGoal,
      comboWord,
      encouragement: getQuranEncouragement(
        fullName,
        gender,
        pageNumber + nextPagesToday.length
      ),
    };
  },

  resetAllProgress: async () => {
    set({
      completedByDate: {},
      claimedChests: [],
      completedAdhkarByDate: {},
      completedAdhkarCategoriesByDate: {},
      adhkarPointsTotal: 0,
      currentQuranPage: 1,
      completedQuranPagesByDate: {},
      completedWirdDates: [],
      quranPointsTotal: 0,
      totalPoints: 0,
      totalPrayersCount: 0,
      totalAdhkarCount: 0,
      totalQuranPagesCount: 0,
      currentStreak: 0,
    });
    await persistState(extractPersisted(get()));
  },
}));
