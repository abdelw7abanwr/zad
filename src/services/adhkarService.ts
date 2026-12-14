import AsyncStorage from '@react-native-async-storage/async-storage';

import { AdhkarArtKind } from '@/components/AdhkarArtwork';
import { getFirstName } from '@/constants/prayers';
import { Gender } from '@/types/zad';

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
  artKind: AdhkarArtKind;
  fullWidth?: boolean;
}

export interface AdhkarLoadResult {
  categories: AdhkarCategory[];
  source: 'api' | 'cache' | 'fallback';
}

export const ADHKAR_API_URL =
  'https://raw.githubusercontent.com/rn0x/Adhkar-json/main/adhkar.json';

const CACHE_KEY = '@zad_adhkar_api_cache_v2';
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

const QURANIC_DUAS_ITEMS: DhikrItem[] = [
  {
    id: 'qd_1',
    text: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ.',
    count: 3,
    points: 5,
  },
  {
    id: 'qd_2',
    text: 'رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً إِنَّكَ أَنتَ الْوَهَّابُ.',
    count: 3,
    points: 5,
  },
  {
    id: 'qd_3',
    text: 'رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي وَاحْلُلْ عُقْدَةً مِّن لِّسَانِي يَفْقَهُوا قَوْلِي.',
    count: 1,
    points: 5,
  },
  {
    id: 'qd_4',
    text: 'رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا.',
    count: 3,
    points: 5,
  },
  {
    id: 'qd_5',
    text: 'لَا إِلَهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ.',
    count: 7,
    points: 10,
  },
  {
    id: 'qd_6',
    text: 'رَبِّ اجْعَلْنِي مُقِيمَ الصَّلَاةِ وَمِن ذُرِّيَّتِي رَبَّنَا وَتَقَبَّلْ دُعَاءِ.',
    count: 3,
    points: 5,
  },
];

const PROPHETIC_DUAS_ITEMS: DhikrItem[] = [
  {
    id: 'pd_1',
    text: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْهُدَى وَالتُّقَى وَالْعَفَافَ وَالْغِنَى.',
    count: 3,
    points: 5,
  },
  {
    id: 'pd_2',
    text: 'يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ.',
    count: 3,
    points: 5,
  },
  {
    id: 'pd_3',
    text: 'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ.',
    count: 3,
    points: 5,
  },
  {
    id: 'pd_4',
    text: 'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي.',
    count: 7,
    points: 10,
  },
  {
    id: 'pd_5',
    text: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْماً نَافِعاً، وَرِزْقاً طَيِّباً، وَعَمَلاً مُتَقَبَّلاً.',
    count: 1,
    points: 5,
  },
];

const FALLBACK_MORNING: DhikrItem[] = [
  {
    id: 'fm_1',
    text: 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ.',
    count: 1,
    points: 5,
  },
  {
    id: 'fm_2',
    text: 'اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ وَإِلَيْكَ النُّشُورُ.',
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
];

const FALLBACK_EVENING: DhikrItem[] = [
  {
    id: 'fe_1',
    text: 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ.',
    count: 1,
    points: 5,
  },
  {
    id: 'fe_2',
    text: 'اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ وَإِلَيْكَ الْمَصِيرُ.',
    count: 1,
    points: 5,
  },
  {
    id: 'fe_3',
    text: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ.',
    count: 3,
    points: 5,
  },
  {
    id: 'fe_4',
    text: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ.',
    count: 1,
    points: 5,
  },
];

const FALLBACK_AFTER_PRAYER: DhikrItem[] = [
  {
    id: 'fp_1',
    text: 'أَسْتَغْفِرُ اللَّهَ (ثَلَاثاً) اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ.',
    count: 1,
    points: 5,
  },
  { id: 'fp_2', text: 'سُبْحَانَ اللَّهِ.', count: 33, points: 15 },
  { id: 'fp_3', text: 'الْحَمْدُ لِلَّهِ.', count: 33, points: 15 },
  { id: 'fp_4', text: 'اللَّهُ أَكْبَرُ.', count: 33, points: 15 },
];

const FALLBACK_SLEEP: DhikrItem[] = [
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
];

const FALLBACK_MOSQUE: DhikrItem[] = [
  {
    id: 'fms_1',
    text: 'اللَّهُمَّ اجْعَلْ فِي قَلْبِي نُوراً، وَفِي لِسَانِي نُوراً، وَاجْعَلْ فِي سَمْعِي نُوراً، وَاجْعَلْ فِي بَصَرِي نُوراً.',
    count: 1,
    points: 5,
  },
  {
    id: 'fms_2',
    text: 'بِسْمِ اللَّهِ، وَالصَّلَاةُ وَالسَّلَامُ عَلَى رَسُولِ اللَّهِ، اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ.',
    count: 1,
    points: 5,
  },
  {
    id: 'fms_3',
    text: 'بِسْمِ اللَّهِ، وَالصَّلَاةُ وَالسَّلَامُ عَلَى رَسُولِ اللَّهِ، اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ.',
    count: 1,
    points: 5,
  },
];

const FALLBACK_WAKING: DhikrItem[] = [
  {
    id: 'fw_1',
    text: 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ.',
    count: 1,
    points: 5,
  },
  {
    id: 'fw_2',
    text: 'الْحَمْدُ لِلَّهِ الَّذِي عَافَانِي فِي جَسَدِي، وَرَدَّ عَلَيَّ رُوحِي، وَأَذِنَ لِي بِذِكْرِهِ.',
    count: 1,
    points: 5,
  },
];

const EXTRA_KINDS: AdhkarArtKind[] = [
  'extra_teal',
  'extra_emerald',
  'extra_amber',
  'extra_blue',
];

function cloneItemsWithPrefix(items: DhikrItem[], prefix: string): DhikrItem[] {
  return items.map((it, i) => ({
    ...it,
    id: `${prefix}_${i + 1}`,
  }));
}

function buildCuratedAndApiCategories(raw: unknown): AdhkarCategory[] {
  const apiCats: { id: string; title: string; items: DhikrItem[] }[] = [];

  if (Array.isArray(raw)) {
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
        apiCats.push({ id: catId, title, items });
      }
    });
  }

  const usedApiIds = new Set<string>();
  const findApiMatch = (keywords: string[]) => {
    const found = apiCats.find(
      (c) => !usedApiIds.has(c.id) && keywords.some((kw) => c.title.includes(kw))
    );
    if (found) usedApiIds.add(found.id);
    return found;
  };

  const morningEveningMatch = findApiMatch(['الصباح والمساء', 'أذكار الصباح']);
  const afterPrayerMatch = findApiMatch(['بعد السلام من الصلاة', 'بعد الصلاة']);
  const sleepMatch = findApiMatch(['أذكار النوم']);
  const mosqueMatch = findApiMatch(['المسجد']);
  const wakingMatch = findApiMatch(['الاستيقاظ']);

  const featured: AdhkarCategory[] = [
    {
      id: 'cat_morning',
      title: 'أذكار الصباح',
      artKind: 'morning',
      fullWidth: true,
      bonusPoints: ADHKAR_CATEGORY_BONUS,
      items: morningEveningMatch
        ? cloneItemsWithPrefix(morningEveningMatch.items, 'morning')
        : FALLBACK_MORNING,
    },
    {
      id: 'cat_evening',
      title: 'أذكار المساء',
      artKind: 'evening',
      fullWidth: true,
      bonusPoints: ADHKAR_CATEGORY_BONUS,
      items: morningEveningMatch
        ? cloneItemsWithPrefix(morningEveningMatch.items, 'evening')
        : FALLBACK_EVENING,
    },
    {
      id: 'cat_after_prayer',
      title: 'بعد الصلاة',
      artKind: 'after_prayer',
      bonusPoints: ADHKAR_CATEGORY_BONUS,
      items: afterPrayerMatch ? afterPrayerMatch.items : FALLBACK_AFTER_PRAYER,
    },
    {
      id: 'cat_sleep',
      title: 'أذكار النوم',
      artKind: 'sleep',
      bonusPoints: ADHKAR_CATEGORY_BONUS,
      items: sleepMatch ? sleepMatch.items : FALLBACK_SLEEP,
    },
    {
      id: 'cat_mosque',
      title: 'أذكار المسجد',
      artKind: 'mosque',
      bonusPoints: ADHKAR_CATEGORY_BONUS,
      items: mosqueMatch ? mosqueMatch.items : FALLBACK_MOSQUE,
    },
    {
      id: 'cat_waking',
      title: 'الاستيقاظ',
      artKind: 'waking',
      bonusPoints: ADHKAR_CATEGORY_BONUS,
      items: wakingMatch ? wakingMatch.items : FALLBACK_WAKING,
    },
    {
      id: 'cat_quranic_duas',
      title: 'أدعية قرآنية',
      artKind: 'quranic_duas',
      bonusPoints: ADHKAR_CATEGORY_BONUS,
      items: QURANIC_DUAS_ITEMS,
    },
    {
      id: 'cat_prophetic_duas',
      title: 'أدعية مأثورة',
      artKind: 'prophetic_duas',
      bonusPoints: ADHKAR_CATEGORY_BONUS,
      items: PROPHETIC_DUAS_ITEMS,
    },
  ];

  const remaining: AdhkarCategory[] = apiCats
    .filter((c) => !usedApiIds.has(c.id))
    .map((c, idx) => ({
      id: `api_${c.id}`,
      title: c.title,
      items: c.items,
      bonusPoints: ADHKAR_CATEGORY_BONUS,
      artKind: EXTRA_KINDS[idx % EXTRA_KINDS.length],
    }));

  return [...featured, ...remaining];
}

export const FALLBACK_ADHKAR: AdhkarCategory[] = buildCuratedAndApiCategories([]);

export async function loadAdhkar(forceRefresh = false): Promise<AdhkarLoadResult> {
  if (!forceRefresh) {
    try {
      const cached = await AsyncStorage.getItem(CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as AdhkarCategory[];
        if (Array.isArray(parsed) && parsed.length >= 8 && parsed[0]?.artKind) {
          return { categories: parsed, source: 'cache' };
        }
      }
    } catch {
      // Fall through to network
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
      const categories = buildCuratedAndApiCategories(json);
      if (categories.length > 0) {
        await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(categories)).catch(
          () => {}
        );
        return { categories, source: 'api' };
      }
    }
  } catch {
    // Fallback to cache or bundled
  }

  try {
    const cached = await AsyncStorage.getItem(CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached) as AdhkarCategory[];
      if (Array.isArray(parsed) && parsed.length >= 8) {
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
