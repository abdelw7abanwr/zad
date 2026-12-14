import { Gender, JourneyStage, PrayerKey, PrayerMeta } from '@/types/zad';

export const PRAYERS: PrayerMeta[] = [
  {
    key: 'fajr',
    nameAr: 'الفجر',
    timeHintAr: 'بداية اليوم',
    points: 30,
    icon: 'star-outline',
    accent: '#3E6F29',
    secondary: '#528B38',
    glow: 'rgba(62, 111, 41, 0.20)',
  },
  {
    key: 'dhuhr',
    nameAr: 'الظهر',
    timeHintAr: 'منتصف النهار',
    points: 20,
    icon: 'sunny-outline',
    accent: '#3E6F29',
    secondary: '#528B38',
    glow: 'rgba(62, 111, 41, 0.20)',
  },
  {
    key: 'asr',
    nameAr: 'العصر',
    timeHintAr: 'آخر النهار',
    points: 25,
    icon: 'partly-sunny-outline',
    accent: '#3E6F29',
    secondary: '#528B38',
    glow: 'rgba(62, 111, 41, 0.20)',
  },
  {
    key: 'maghrib',
    nameAr: 'المغرب',
    timeHintAr: 'غروب الشمس',
    points: 20,
    icon: 'cloudy-night-outline',
    accent: '#3E6F29',
    secondary: '#528B38',
    glow: 'rgba(62, 111, 41, 0.20)',
  },
  {
    key: 'isha',
    nameAr: 'العشاء',
    timeHintAr: 'ختام اليوم',
    points: 25,
    icon: 'moon-outline',
    accent: '#3E6F29',
    secondary: '#528B38',
    glow: 'rgba(62, 111, 41, 0.20)',
  },
];

export const JOURNEY_STAGES: JourneyStage[] = [
  { id: 1, titleAr: 'اليوم الأول', subtitleAr: 'بداية الطريق', bonusPoints: 50 },
  { id: 2, titleAr: 'اليوم الثاني', subtitleAr: 'ثبات واستمرار', bonusPoints: 50 },
  { id: 3, titleAr: 'اليوم الثالث', subtitleAr: 'نور على نور', bonusPoints: 50 },
  { id: 4, titleAr: 'اليوم الرابع', subtitleAr: 'همة عالية', bonusPoints: 50 },
  { id: 5, titleAr: 'اليوم الخامس', subtitleAr: 'سكينة القلب', bonusPoints: 50 },
  { id: 6, titleAr: 'اليوم السادس', subtitleAr: 'قمة العزيمة', bonusPoints: 50 },
  { id: 7, titleAr: 'اليوم السابع', subtitleAr: 'إتمام الأسبوع', bonusPoints: 100 },
];

export function getFirstName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  return parts[0] || fullName.trim();
}

export function getComboWord(comboCount: number, gender: Gender): string {
  const isFemale = gender === 'female';
  switch (comboCount) {
    case 1:
      return 'بداية موفقة';
    case 2:
      return isFemale ? 'ممتازة، استمري' : 'ممتاز، استمر';
    case 3:
      return isFemale ? 'أداء رائع' : 'أداء رائع';
    case 4:
      return 'بقي فرض واحد اليوم';
    default:
      return isFemale ? 'أتممتِ صلوات اليوم' : 'أتممت صلوات اليوم';
  }
}

const PRAYER_QUOTES: Record<PrayerKey, { male: string[]; female: string[] }> = {
  fajr: {
    male: [
      'الفجر بركة يومك يا {name}، بداية موفقة.',
      'أحسنت يا {name}، من صلى الفجر فهو في ذمة الله.',
      'بارك الله في بكورك يا {name} وثبّتك على طاعته.',
    ],
    female: [
      'الفجر بركة يومكِ يا {name}، بداية موفقة.',
      'أحسنتِ يا {name}، من صلى الفجر فهو في ذمة الله.',
      'بارك الله في بكوركِ يا {name} وثبّتكِ على طاعته.',
    ],
  },
  dhuhr: {
    male: [
      'بارك الله فيك يا {name}، الظهر سكينة للقلب وسط اليوم.',
      'خطوة ثابتة يا {name}، تقبّل الله طاعتك.',
      'أحسنت يا {name}، المحافظة على الصلاة في وقتها رفعة.',
    ],
    female: [
      'بارك الله فيكِ يا {name}، الظهر سكينة للقلب وسط اليوم.',
      'خطوة ثابتة يا {name}، تقبّل الله طاعتكِ.',
      'أحسنتِ يا {name}، المحافظة على الصلاة في وقتها رفعة.',
    ],
  },
  asr: {
    male: [
      'ما شاء الله يا {name}، المحافظة على العصر من أعظم البركات.',
      'تقبّل الله منك يا {name}، استمر على هذا الثبات.',
      'أحسنت يا {name}، خطوة جديدة في سجل التزامك.',
    ],
    female: [
      'ما شاء الله يا {name}، المحافظة على العصر من أعظم البركات.',
      'تقبّل الله منكِ يا {name}، استمري على هذا الثبات.',
      'أحسنتِ يا {name}، خطوة جديدة في سجل التزامكِ.',
    ],
  },
  maghrib: {
    male: [
      'أحسنت يا {name}، تقبّل الله صلاتك في وقتها.',
      'بارك الله فيك يا {name}، لم يبقَ إلا فرض واحد اليوم.',
      'ثباتك اليوم يبعث على الاعتزاز يا {name}.',
    ],
    female: [
      'أحسنتِ يا {name}، تقبّل الله صلاتكِ في وقتها.',
      'بارك الله فيكِ يا {name}، لم يبقَ إلا فرض واحد اليوم.',
      'ثباتكِ اليوم يبعث على الاعتزاز يا {name}.',
    ],
  },
  isha: {
    male: [
      'ختام طيب ليومك يا {name}، تقبّل الله منك.',
      'بارك الله فيك يا {name}، طمأنينة الليل تبدأ بصلاة العشاء.',
      'أحسنت يا {name}، إنجاز مبارك يضاف لرصيدك في زاد.',
    ],
    female: [
      'ختام طيب ليومكِ يا {name}، تقبّل الله منكِ.',
      'بارك الله فيكِ يا {name}، طمأنينة الليل تبدأ بصلاة العشاء.',
      'أحسنتِ يا {name}، إنجاز مبارك يضاف لرصيدكِ في زاد.',
    ],
  },
};

export function getEncouragementMessage(
  prayerKey: PrayerKey,
  fullName: string,
  gender: Gender,
  seed: number
): string {
  const firstName = getFirstName(fullName);
  const pool = PRAYER_QUOTES[prayerKey][gender];
  const template = pool[Math.abs(seed) % pool.length];
  return template.replace('{name}', firstName);
}

export const ARABIC_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];
