import AsyncStorage from '@react-native-async-storage/async-storage';

import { getFirstName } from '@/constants/prayers';
import { Gender } from '@/types/zad';

export const TOTAL_QURAN_PAGES = 604;
export const QURAN_PAGE_POINTS = 15;
export const QURAN_WIRD_BONUS = 40;
export const WIRD_GOAL_OPTIONS = [2, 4, 5, 10, 20] as const;

export interface MushafWordToken {
  id: string;
  type: 'word' | 'end';
  text: string;
  ayahNumber: number;
}

export type MushafRow =
  | {
      id: string;
      kind: 'surah_header';
      surahNumber: number;
      surahName: string;
      showBismillah: boolean;
    }
  | {
      id: string;
      kind: 'line';
      lineNumber: number;
      tokens: MushafWordToken[];
    };

export interface QuranAyah {
  number: number;
  numberInSurah: number;
  text: string;
  surahNumber: number;
  surahName: string;
  juz: number;
}

export interface QuranPageData {
  pageNumber: number;
  juz: number;
  surahNameShort: string;
  rows: MushafRow[];
  source: 'quran_com' | 'alquran_cloud' | 'cache' | 'fallback';
}

export interface SurahIndexItem {
  number: number;
  name: string;
  startPage: number;
}

export const JUZ_START_PAGES: number[] = [
  1, 22, 42, 62, 82, 102, 121, 142, 162, 182, 201, 222, 242, 262, 282, 302, 322,
  342, 362, 382, 402, 422, 442, 462, 482, 502, 522, 542, 562, 582,
];

export const SURAH_INDEX: SurahIndexItem[] = [
  { number: 1, name: 'الفاتحة', startPage: 1 },
  { number: 2, name: 'البقرة', startPage: 2 },
  { number: 3, name: 'آل عمران', startPage: 50 },
  { number: 4, name: 'النساء', startPage: 77 },
  { number: 5, name: 'المائدة', startPage: 106 },
  { number: 6, name: 'الأنعام', startPage: 128 },
  { number: 7, name: 'الأعراف', startPage: 151 },
  { number: 8, name: 'الأنفال', startPage: 177 },
  { number: 9, name: 'التوبة', startPage: 187 },
  { number: 10, name: 'يونس', startPage: 208 },
  { number: 11, name: 'هود', startPage: 221 },
  { number: 12, name: 'يوسف', startPage: 235 },
  { number: 13, name: 'الرعد', startPage: 249 },
  { number: 14, name: 'إبراهيم', startPage: 255 },
  { number: 15, name: 'الحجر', startPage: 262 },
  { number: 16, name: 'النحل', startPage: 267 },
  { number: 17, name: 'الإسراء', startPage: 282 },
  { number: 18, name: 'الكهف', startPage: 293 },
  { number: 19, name: 'مريم', startPage: 305 },
  { number: 20, name: 'طه', startPage: 312 },
  { number: 21, name: 'الأنبياء', startPage: 322 },
  { number: 22, name: 'الحج', startPage: 332 },
  { number: 23, name: 'المؤمنون', startPage: 342 },
  { number: 24, name: 'النور', startPage: 350 },
  { number: 25, name: 'الفرقان', startPage: 359 },
  { number: 26, name: 'الشعراء', startPage: 367 },
  { number: 27, name: 'النمل', startPage: 377 },
  { number: 28, name: 'القصص', startPage: 385 },
  { number: 29, name: 'العنكبوت', startPage: 396 },
  { number: 30, name: 'الروم', startPage: 404 },
  { number: 31, name: 'لقمان', startPage: 411 },
  { number: 32, name: 'السجدة', startPage: 415 },
  { number: 33, name: 'الأحزاب', startPage: 418 },
  { number: 34, name: 'سبأ', startPage: 428 },
  { number: 35, name: 'فاطر', startPage: 434 },
  { number: 36, name: 'يس', startPage: 440 },
  { number: 37, name: 'الصافات', startPage: 446 },
  { number: 38, name: 'ص', startPage: 453 },
  { number: 39, name: 'الزمر', startPage: 458 },
  { number: 40, name: 'غافر', startPage: 467 },
  { number: 41, name: 'فصلت', startPage: 477 },
  { number: 42, name: 'الشورى', startPage: 483 },
  { number: 43, name: 'الزخرف', startPage: 489 },
  { number: 44, name: 'الدخان', startPage: 496 },
  { number: 45, name: 'الجاثية', startPage: 499 },
  { number: 46, name: 'الأحقاف', startPage: 502 },
  { number: 47, name: 'محمد', startPage: 507 },
  { number: 48, name: 'الفتح', startPage: 511 },
  { number: 49, name: 'الحجرات', startPage: 515 },
  { number: 50, name: 'ق', startPage: 518 },
  { number: 51, name: 'الذاريات', startPage: 520 },
  { number: 52, name: 'الطور', startPage: 523 },
  { number: 53, name: 'النجم', startPage: 526 },
  { number: 54, name: 'القمر', startPage: 528 },
  { number: 55, name: 'الرحمن', startPage: 531 },
  { number: 56, name: 'الواقعة', startPage: 534 },
  { number: 57, name: 'الحديد', startPage: 537 },
  { number: 58, name: 'المجادلة', startPage: 542 },
  { number: 59, name: 'الحشر', startPage: 545 },
  { number: 60, name: 'الممتحنة', startPage: 549 },
  { number: 61, name: 'الصف', startPage: 551 },
  { number: 62, name: 'الجمعة', startPage: 553 },
  { number: 63, name: 'المنافقون', startPage: 554 },
  { number: 64, name: 'التغابن', startPage: 556 },
  { number: 65, name: 'الطلاق', startPage: 558 },
  { number: 66, name: 'التحريم', startPage: 560 },
  { number: 67, name: 'الملك', startPage: 562 },
  { number: 68, name: 'القلم', startPage: 564 },
  { number: 69, name: 'الحاقة', startPage: 566 },
  { number: 70, name: 'المعارج', startPage: 568 },
  { number: 71, name: 'نوح', startPage: 570 },
  { number: 72, name: 'الجن', startPage: 572 },
  { number: 73, name: 'المزمل', startPage: 574 },
  { number: 74, name: 'المدثر', startPage: 575 },
  { number: 75, name: 'القيامة', startPage: 577 },
  { number: 76, name: 'الإنسان', startPage: 578 },
  { number: 77, name: 'المرسلات', startPage: 580 },
  { number: 78, name: 'النبأ', startPage: 582 },
  { number: 79, name: 'النازعات', startPage: 583 },
  { number: 80, name: 'عبس', startPage: 585 },
  { number: 81, name: 'التكوير', startPage: 586 },
  { number: 82, name: 'الانفطار', startPage: 587 },
  { number: 83, name: 'المطففين', startPage: 587 },
  { number: 84, name: 'الانشقاق', startPage: 589 },
  { number: 85, name: 'البروج', startPage: 590 },
  { number: 86, name: 'الطارق', startPage: 591 },
  { number: 87, name: 'الأعلى', startPage: 591 },
  { number: 88, name: 'الغاشية', startPage: 592 },
  { number: 89, name: 'الفجر', startPage: 593 },
  { number: 90, name: 'البلد', startPage: 594 },
  { number: 91, name: 'الشمس', startPage: 595 },
  { number: 92, name: 'الليل', startPage: 595 },
  { number: 93, name: 'الضحى', startPage: 596 },
  { number: 94, name: 'الشرح', startPage: 596 },
  { number: 95, name: 'التين', startPage: 597 },
  { number: 96, name: 'العلق', startPage: 597 },
  { number: 97, name: 'القدر', startPage: 598 },
  { number: 98, name: 'البينة', startPage: 598 },
  { number: 99, name: 'الزلزلة', startPage: 599 },
  { number: 100, name: 'العاديات', startPage: 599 },
  { number: 101, name: 'القارعة', startPage: 600 },
  { number: 102, name: 'التكاثر', startPage: 600 },
  { number: 103, name: 'العصر', startPage: 601 },
  { number: 104, name: 'الهمزة', startPage: 601 },
  { number: 105, name: 'الفيل', startPage: 601 },
  { number: 106, name: 'قريش', startPage: 602 },
  { number: 107, name: 'الماعون', startPage: 602 },
  { number: 108, name: 'الكوثر', startPage: 602 },
  { number: 109, name: 'الكافرون', startPage: 603 },
  { number: 110, name: 'النصر', startPage: 603 },
  { number: 111, name: 'المسد', startPage: 603 },
  { number: 112, name: 'الإخلاص', startPage: 604 },
  { number: 113, name: 'الفلق', startPage: 604 },
  { number: 114, name: 'الناس', startPage: 604 },
];

const SURAH_NAME_BY_NUMBER = new Map<number, string>(
  SURAH_INDEX.map((s) => [s.number, s.name])
);

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toArabicNumber(num: number): string {
  return String(num)
    .split('')
    .map((ch) => {
      const idx = Number(ch);
      return Number.isInteger(idx) ? ARABIC_DIGITS[idx] : ch;
    })
    .join('');
}

const BISMILLAH_PREFIX = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';
const BISMILLAH_ALT = 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ';

export function cleanAyahText(ayah: QuranAyah): string {
  if (
    ayah.numberInSurah === 1 &&
    ayah.surahNumber !== 1 &&
    ayah.surahNumber !== 9
  ) {
    const trimmed = ayah.text.trim();
    if (trimmed.startsWith(BISMILLAH_PREFIX)) {
      return trimmed.slice(BISMILLAH_PREFIX.length).trim();
    }
    if (trimmed.startsWith(BISMILLAH_ALT)) {
      return trimmed.slice(BISMILLAH_ALT.length).trim();
    }
  }
  return ayah.text.trim();
}

function buildRowsFromWords(
  verses: {
    verse_key: string;
    juz_number: number;
    words?: {
      id: number;
      line_number: number;
      char_type_name: string;
      text_uthmani?: string;
      text?: string;
    }[];
  }[]
): { rows: MushafRow[]; juz: number; surahNameShort: string } {
  const rows: MushafRow[] = [];
  const lineMap = new Map<number, MushafWordToken[]>();
  const surahHeaderBeforeLine = new Map<
    number,
    { surahNumber: number; surahName: string; showBismillah: boolean }
  >();

  let firstJuz = 1;
  let firstSurahNum = 1;

  verses.forEach((v, idx) => {
    const [sStr, aStr] = (v.verse_key || '1:1').split(':');
    const surahNumber = Number(sStr) || 1;
    const ayahNumber = Number(aStr) || 1;
    if (idx === 0) {
      firstJuz = v.juz_number || 1;
      firstSurahNum = surahNumber;
    }

    const words = v.words ?? [];
    if (ayahNumber === 1 && words.length > 0) {
      const firstLine = words[0].line_number || 1;
      if (!surahHeaderBeforeLine.has(firstLine)) {
        surahHeaderBeforeLine.set(firstLine, {
          surahNumber,
          surahName: SURAH_NAME_BY_NUMBER.get(surahNumber) ?? `سورة ${surahNumber}`,
          showBismillah: surahNumber !== 1 && surahNumber !== 9,
        });
      }
    }

    for (const w of words) {
      const ln = w.line_number || 1;
      const bucket = lineMap.get(ln) ?? [];
      const isEnd = w.char_type_name === 'end';
      const txt = (w.text_uthmani ?? w.text ?? '').trim();
      if (!isEnd && !txt) continue;
      bucket.push({
        id: `${v.verse_key}_${w.id}`,
        type: isEnd ? 'end' : 'word',
        text: isEnd ? toArabicNumber(ayahNumber) : txt,
        ayahNumber,
      });
      lineMap.set(ln, bucket);
    }
  });

  const sortedLines = Array.from(lineMap.keys()).sort((a, b) => a - b);
  for (const ln of sortedLines) {
    const hdr = surahHeaderBeforeLine.get(ln);
    if (hdr) {
      rows.push({
        id: `hdr_${hdr.surahNumber}_${ln}`,
        kind: 'surah_header',
        surahNumber: hdr.surahNumber,
        surahName: hdr.surahName,
        showBismillah: hdr.showBismillah,
      });
    }
    const tokens = lineMap.get(ln) ?? [];
    if (tokens.length > 0) {
      rows.push({
        id: `line_${ln}`,
        kind: 'line',
        lineNumber: ln,
        tokens,
      });
    }
  }

  return {
    rows,
    juz: firstJuz,
    surahNameShort: SURAH_NAME_BY_NUMBER.get(firstSurahNum) ?? '',
  };
}

function buildRowsFromFallbackAyahs(ayahs: QuranAyah[]): {
  rows: MushafRow[];
  juz: number;
  surahNameShort: string;
} {
  const rows: MushafRow[] = [];
  let lineCounter = 1;
  let currentSurah = -1;

  for (const ayah of ayahs) {
    if (ayah.numberInSurah === 1 && ayah.surahNumber !== currentSurah) {
      currentSurah = ayah.surahNumber;
      rows.push({
        id: `hdr_${ayah.surahNumber}_${lineCounter}`,
        kind: 'surah_header',
        surahNumber: ayah.surahNumber,
        surahName:
          SURAH_NAME_BY_NUMBER.get(ayah.surahNumber) ?? ayah.surahName,
        showBismillah: ayah.surahNumber !== 1 && ayah.surahNumber !== 9,
      });
    }

    const words = cleanAyahText(ayah).split(/\s+/).filter(Boolean);
    const tokens: MushafWordToken[] = words.map((w, i) => ({
      id: `${ayah.number}_${i}`,
      type: 'word',
      text: w,
      ayahNumber: ayah.numberInSurah,
    }));
    tokens.push({
      id: `${ayah.number}_end`,
      type: 'end',
      text: toArabicNumber(ayah.numberInSurah),
      ayahNumber: ayah.numberInSurah,
    });

    // Chunk into ~7-word visual lines so fallback still looks like a real Mushaf page
    for (let i = 0; i < tokens.length; i += 7) {
      rows.push({
        id: `fb_line_${lineCounter++}`,
        kind: 'line',
        lineNumber: lineCounter,
        tokens: tokens.slice(i, i + 7),
      });
    }
  }

  const first = ayahs[0];
  return {
    rows,
    juz: first?.juz ?? 1,
    surahNameShort:
      (first && SURAH_NAME_BY_NUMBER.get(first.surahNumber)) ?? 'الفاتحة',
  };
}

const FALLBACK_PAGE_1_AYAHS: QuranAyah[] = [
  { number: 1, numberInSurah: 1, text: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', surahNumber: 1, surahName: 'الفاتحة', juz: 1 },
  { number: 2, numberInSurah: 2, text: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ', surahNumber: 1, surahName: 'الفاتحة', juz: 1 },
  { number: 3, numberInSurah: 3, text: 'الرَّحْمَٰنِ الرَّحِيمِ', surahNumber: 1, surahName: 'الفاتحة', juz: 1 },
  { number: 4, numberInSurah: 4, text: 'مَالِكِ يَوْمِ الدِّينِ', surahNumber: 1, surahName: 'الفاتحة', juz: 1 },
  { number: 5, numberInSurah: 5, text: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ', surahNumber: 1, surahName: 'الفاتحة', juz: 1 },
  { number: 6, numberInSurah: 6, text: 'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ', surahNumber: 1, surahName: 'الفاتحة', juz: 1 },
  { number: 7, numberInSurah: 7, text: 'صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ', surahNumber: 1, surahName: 'الفاتحة', juz: 1 },
];

function cacheKeyForPage(page: number) {
  return `@zad_mushaf_lines_v2_${page}`;
}

interface QuranComResponse {
  verses?: {
    verse_key: string;
    juz_number: number;
    words?: {
      id: number;
      line_number: number;
      char_type_name: string;
      text_uthmani?: string;
      text?: string;
    }[];
  }[];
}

interface AlQuranApiResponse {
  data?: {
    ayahs?: {
      number: number;
      numberInSurah: number;
      text: string;
      juz: number;
      surah: {
        number: number;
        name: string;
      };
    }[];
  };
}

export async function fetchQuranPage(pageNumber: number): Promise<QuranPageData> {
  const safePage = Math.max(
    1,
    Math.min(TOTAL_QURAN_PAGES, Math.round(pageNumber))
  );
  const key = cacheKeyForPage(safePage);

  try {
    const cached = await AsyncStorage.getItem(key);
    if (cached) {
      const parsed = JSON.parse(cached) as QuranPageData;
      if (parsed && Array.isArray(parsed.rows) && parsed.rows.length > 0) {
        return { ...parsed, source: 'cache' };
      }
    }
  } catch {
    // Fall through to API
  }

  // Primary: Quran.com v4 exact 15-line Madani Mushaf word layout
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const url = `https://api.quran.com/api/v4/verses/by_page/${safePage}?words=true&word_fields=line_number,text_uthmani&fields=text_uthmani&per_page=50`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);

    if (res.ok) {
      const json = (await res.json()) as QuranComResponse;
      const verses = json?.verses ?? [];
      if (verses.length > 0) {
        const built = buildRowsFromWords(verses);
        if (built.rows.length > 0) {
          const pageData: QuranPageData = {
            pageNumber: safePage,
            juz: built.juz,
            surahNameShort: built.surahNameShort,
            rows: built.rows,
            source: 'quran_com',
          };
          await AsyncStorage.setItem(key, JSON.stringify(pageData)).catch(
            () => {}
          );
          return pageData;
        }
      }
    }
  } catch {
    // Fall through to secondary API
  }

  // Secondary: AlQuran Cloud Uthmani page fallback
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(
      `https://api.alquran.cloud/v1/page/${safePage}/quran-uthmani`,
      { signal: controller.signal }
    );
    clearTimeout(timer);

    if (res.ok) {
      const json = (await res.json()) as AlQuranApiResponse;
      const rawAyahs = json?.data?.ayahs ?? [];
      if (rawAyahs.length > 0) {
        const ayahs: QuranAyah[] = rawAyahs.map((a) => ({
          number: a.number,
          numberInSurah: a.numberInSurah,
          text: a.text,
          surahNumber: a.surah.number,
          surahName: a.surah.name,
          juz: a.juz,
        }));
        const built = buildRowsFromFallbackAyahs(ayahs);
        const pageData: QuranPageData = {
          pageNumber: safePage,
          juz: built.juz,
          surahNameShort: built.surahNameShort,
          rows: built.rows,
          source: 'alquran_cloud',
        };
        await AsyncStorage.setItem(key, JSON.stringify(pageData)).catch(
          () => {}
        );
        return pageData;
      }
    }
  } catch {
    // Fall through to bundled fallback
  }

  if (safePage === 1) {
    const built = buildRowsFromFallbackAyahs(FALLBACK_PAGE_1_AYAHS);
    return {
      pageNumber: 1,
      juz: built.juz,
      surahNameShort: built.surahNameShort,
      rows: built.rows,
      source: 'fallback',
    };
  }

  throw new Error('تعذر تحميل الصفحة حالياً، تأكد من الاتصال بالإنترنت.');
}

export function prefetchQuranPage(pageNumber: number) {
  if (pageNumber < 1 || pageNumber > TOTAL_QURAN_PAGES) return;
  void fetchQuranPage(pageNumber).catch(() => {});
}

const QURAN_QUOTES = {
  male: [
    'بكل حرف حسنة والحسنة بعشر أمثالها يا {name}.',
    'بارك الله في وردك اليومي يا {name}.',
    'أحسنت يا {name}، خطوة جديدة في طريق الختمة.',
    'تقبّل الله تلاوتك وثبّتك يا {name}.',
  ],
  female: [
    'بكل حرف حسنة والحسنة بعشر أمثالها يا {name}.',
    'بارك الله في وردكِ اليومي يا {name}.',
    'أحسنتِ يا {name}، خطوة جديدة في طريق الختمة.',
    'تقبّل الله تلاوتكِ وثبّتكِ يا {name}.',
  ],
};

export function getQuranEncouragement(
  fullName: string,
  gender: Gender,
  seed: number
): string {
  const firstName = getFirstName(fullName);
  const pool = QURAN_QUOTES[gender];
  return pool[Math.abs(seed) % pool.length].replace('{name}', firstName);
}
