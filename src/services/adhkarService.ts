import AsyncStorage from '@react-native-async-storage/async-storage';

import { Gender } from '@/types/zad';
import { getFirstName } from '@/constants/prayers';

export interface DhikrItem {
  id: string;
  text: string;
  count: number;
  points: number;
}

export interface AdhkarCategory {
  id: string;
  title: string;
  items: DhikrItem[];
  bonusPoints: number;
}

export interface AdhkarLoadResult {
  categories: AdhkarCategory[];
  source: 'api' | 'cache' | 'fallback';
}

export const ADHKAR_API_URL =
  'https://raw.githubusercontent.com/rn0x/Adhkar-json/main/adhkar.json';

const CACHE_KEY = '@zad_adhkar_api_cache_v1';
export const ADHKAR_CATEGORY_BONUS = 25;

export function getPointsForDhikrCount(count: number): number {
  if (count >= 33) return 15;
  if (count >= 4) return 10;
  return 5;
}

interface RawDhikrItem {
  id?: number | string;
  text?: string;
  count?: number | string;
}

interface RawCategory {
  id?: number | string;
  category?: string;
  array?: RawDhikrItem[];
}

const PRIORITY_KEYWORDS = [
  'الصباح',
  'المساء',
  'النوم',
  'السلام من الصلاة',
  'الاستيقاظ',
  'المسجد',
  'الأذان',
  'الخروج من المنزل',
];

function getCategoryPriority(title: string): number {
  for (let i = 0; i < PRIORITY_KEYWORDS.length; i++) {
    if (title.includes(PRIORITY_KEYWORDS[i])) {
      return i;
    }
  }
  return 999;
}

function normalizeCategories(raw: unknown): AdhkarCategory[] {
  if (!Array.isArray(raw)) return [];

  const parsed: AdhkarCategory[] = [];
  raw.forEach((entry, catIdx) => {
    const obj = entry as RawCategory;
    const title = typeof obj?.category === 'string' ? obj.category.trim() : '';
    const rawItems = Array.isArray(obj?.array) ? obj.array : [];
    if (!title || rawItems.length === 0) return;

    const catId = String(obj.id ?? catIdx + 1);
    const items: DhikrItem[] = [];

    rawItems.forEach((it, itemIdx) => {
      const text = typeof it?.text === 'string' ? it.text.trim() : '';
      if (!text) return;
      const numericCount = Number(it?.count);
      const count =
        Number.isFinite(numericCount) && numericCount > 0
          ? Math.min(100, Math.round(numericCount))
          : 1;
      items.push({
        id: `${catId}_${String(it?.id ?? itemIdx + 1)}`,
        text,
        count,
        points: getPointsForDhikrCount(count),
      });
    });

    if (items.length > 0) {
      parsed.push({
        id: catId,
        title,
        items,
        bonusPoints: ADHKAR_CATEGORY_BONUS,
      });
    }
  });

  return parsed.sort((a, b) => {
    const pa = getCategoryPriority(a.title);
    const pb = getCategoryPriority(b.title);
    if (pa !== pb) return pa - pb;
    return 0;
  });
}

export const FALLBACK_ADHKAR: AdhkarCategory[] = [
  {
    id: 'fallback_morning',
    title: 'أذكار الصباح والمساء',
    bonusPoints: ADHKAR_CATEGORY_BONUS,
    items: [
      {
        id: 'fm_1',
        text: 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ.',
        count: 1,
        points: 5,
      },
      {
        id: 'fm_2',
        text: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ.',
        count: 1,
        points: 5,
      },
      {
        id: 'fm_3',
        text: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ.',
        count: 3,
        points: 5,
      },
      {
        id: 'fm_4',
        text: 'رَضِيتُ بِاللَّهِ رَبَّاً، وَبِالْإِسْلَامِ دِينَاً، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيَّاً.',
        count: 3,
        points: 5,
      },
      {
        id: 'fm_5',
        text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ.',
        count: 33,
        points: 15,
      },
    ],
  },
  {
    id: 'fallback_after_prayer',
    title: 'الأذكار بعد السلام من الصلاة',
    bonusPoints: ADHKAR_CATEGORY_BONUS,
    items: [
      {
        id: 'fp_1',
        text: 'أَسْتَغْفِرُ اللَّهَ (ثَلَاثاً) اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ.',
        count: 1,
        points: 5,
      },
      {
        id: 'fp_2',
        text: 'سُبْحَانَ اللَّهِ.',
        count: 33,
        points: 15,
      },
      {
        id: 'fp_3',
        text: 'الْحَمْدُ لِلَّهِ.',
        count: 33,
        points: 15,
      },
      {
        id: 'fp_4',
        text: 'اللَّهُ أَكْبَرُ.',
        count: 33,
        points: 15,
      },
    ],
  },
  {
    id: 'fallback_sleep',
    title: 'أذكار النوم',
    bonusPoints: ADHKAR_CATEGORY_BONUS,
    items: [
      {
        id: 'fs_1',
        text: 'بِاسْمِكَ رَبِّي وَضَعْتُ جَنْبِي، وَبِكَ أَرْفَعُهُ، فَإِنْ أَمْسَكْتَ نَفْسِي فَارْحَمْهَا، وَإِنْ أَرْسَلْتَهَا فَاحْفَظْهَا بِمَا تَحْفَظُ بِهِ عِبَادَكَ الصَّالِحِينَ.',
        count: 1,
        points: 5,
      },
      {
        id: 'fs_2',
        text: 'اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَبْعَثُ عِبَادَكَ.',
        count: 3,
        points: 5,
      },
      {
        id: 'fs_3',
        text: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا.',
        count: 1,
        points: 5,
      },
    ],
  },
];

export async function loadAdhkar(forceRefresh = false): Promise<AdhkarLoadResult> {
  if (!forceRefresh) {
    try {
      const cached = await AsyncStorage.getItem(CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as AdhkarCategory[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return { categories: parsed, source: 'cache' };
        }
      }
    } catch {
      // Fall through to network fetch
    }
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);
    const response = await fetch(ADHKAR_API_URL, {
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (response.ok) {
      const json: unknown = await response.json();
      const categories = normalizeCategories(json);
      if (categories.length > 0) {
        await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(categories)).catch(
          () => {}
        );
        return { categories, source: 'api' };
      }
    }
  } catch {
    // Fallback to cache or bundled dataset
  }

  try {
    const cached = await AsyncStorage.getItem(CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached) as AdhkarCategory[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return { categories: parsed, source: 'cache' };
      }
    }
  } catch {
    // Ignore
  }

  return { categories: FALLBACK_ADHKAR, source: 'fallback' };
}

const DHIKR_ENCOURAGEMENTS = {
  male: [
    'ألا بذكر الله تطمئن القلوب يا {name}.',
    'بارك الله في لسانك الذاكر يا {name}.',
    'زادك الله نوراً وسكينة يا {name}.',
    'تقبّل الله ذكرك وثبّتك على الطاعة يا {name}.',
  ],
  female: [
    'ألا بذكر الله تطمئن القلوب يا {name}.',
    'بارك الله في لسانكِ الذاكر يا {name}.',
    'زادكِ الله نوراً وسكينة يا {name}.',
    'تقبّل الله ذكركِ وثبّتكِ على الطاعة يا {name}.',
  ],
};

export function getDhikrEncouragement(
  fullName: string,
  gender: Gender,
  seed: number
): string {
  const firstName = getFirstName(fullName);
  const pool = DHIKR_ENCOURAGEMENTS[gender];
  return pool[Math.abs(seed) % pool.length].replace('{name}', firstName);
}
