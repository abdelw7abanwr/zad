import { ARABIC_MONTHS, PRAYERS } from '@/constants/prayers';
import { PrayerKey } from '@/types/zad';

const ARABIC_WEEKDAYS = [
  'الأحد',
  'الإثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
];

export function toLocalIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalIsoDate(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

export function addDaysIso(isoDate: string, deltaDays: number): string {
  const dt = parseLocalIsoDate(isoDate);
  dt.setDate(dt.getDate() + deltaDays);
  return toLocalIsoDate(dt);
}

export function compareIsoDates(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

export function formatDayHeaderAr(dateIso: string, todayIso: string): {
  relativeBadge: string | null;
  weekdayAr: string;
  dateAr: string;
  shortDateAr: string;
} {
  const date = parseLocalIsoDate(dateIso);
  const weekdayAr = ARABIC_WEEKDAYS[date.getDay()] ?? '';
  const dayNum = date.getDate();
  const monthAr = ARABIC_MONTHS[date.getMonth()] ?? '';
  const year = date.getFullYear();

  const yesterdayIso = addDaysIso(todayIso, -1);
  const tomorrowIso = addDaysIso(todayIso, 1);

  let relativeBadge: string | null = null;
  if (dateIso === todayIso) {
    relativeBadge = 'اليوم';
  } else if (dateIso === yesterdayIso) {
    relativeBadge = 'أمس';
  } else if (dateIso === tomorrowIso) {
    relativeBadge = 'غداً';
  }

  return {
    relativeBadge,
    weekdayAr,
    dateAr: `${weekdayAr}، ${dayNum} ${monthAr} ${year}`,
    shortDateAr: `${dayNum} ${monthAr}`,
  };
}

export function calculateAgeYears(birthDateIso: string, now = new Date()): number | null {
  if (!birthDateIso) return null;
  const dob = parseLocalIsoDate(birthDateIso);
  let age = now.getFullYear() - dob.getFullYear();
  const monthDiff = now.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < dob.getDate())) {
    age -= 1;
  }
  return age >= 0 ? age : null;
}

// Astronomical solar prayer times (Egyptian General Authority of Survey angles: Fajr 19.5°, Isha 17.5°)
// Uses Cairo latitude by default and matches the device's local timezone meridian for realistic local times.
function degToRad(d: number) {
  return (d * Math.PI) / 180;
}

function radToDeg(r: number) {
  return (r * 180) / Math.PI;
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function formatArabicClock(hour24: number, minute: number): string {
  const period = hour24 >= 12 ? 'م' : 'ص';
  const h12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const mm = String(minute).padStart(2, '0');
  return `${h12}:${mm} ${period}`;
}

function hoursToHM(decimalHours: number): { hour: number; minute: number } {
  const normalized = ((decimalHours % 24) + 24) % 24;
  let hour = Math.floor(normalized);
  let minute = Math.round((normalized - hour) * 60);
  if (minute === 60) {
    minute = 0;
    hour = (hour + 1) % 24;
  }
  return { hour, minute };
}

export interface PrayerScheduleItem {
  key: PrayerKey;
  hour: number;
  minute: number;
  timestamp: Date;
  timeLabelAr: string;
}

export function getPrayerScheduleForDate(
  dateIso: string
): Record<PrayerKey, PrayerScheduleItem> {
  const baseDate = parseLocalIsoDate(dateIso);
  const startOfYear = new Date(baseDate.getFullYear(), 0, 0);
  const dayOfYear = Math.floor(
    (baseDate.getTime() - startOfYear.getTime()) / (1000 * 60 * 60 * 24)
  );

  const tzOffsetHours = -baseDate.getTimezoneOffset() / 60;
  // Use Cairo (30.0444°N, 31.2357°E) for UTC+2/+3 or infer longitude from device timezone
  const lat = 30.0444;
  const lng = tzOffsetHours === 2 || tzOffsetHours === 3 ? 31.2357 : tzOffsetHours * 15;

  // Approximate solar declination & equation of time
  const gamma = (2 * Math.PI * (dayOfYear - 1)) / 365;
  const declRad =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  const eqTimeMin =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));

  const latRad = degToRad(lat);
  const dhuhrHours = 12 + tzOffsetHours - lng / 15 - eqTimeMin / 60;

  const hourAngleForAltitude = (altDeg: number) => {
    const cosH =
      (Math.sin(degToRad(altDeg)) - Math.sin(latRad) * Math.sin(declRad)) /
      (Math.cos(latRad) * Math.cos(declRad));
    return radToDeg(Math.acos(clamp(cosH, -1, 1))) / 15;
  };

  // Shafi'i / Jumhur Asr altitude: shadow length = 1 + tan(|lat - decl|)
  const asrAltDeg = radToDeg(
    Math.atan(1 / (1 + Math.tan(Math.abs(latRad - declRad))))
  );

  const fajrHours = dhuhrHours - hourAngleForAltitude(-19.5);
  const asrHours = dhuhrHours + hourAngleForAltitude(asrAltDeg);
  const maghribHours = dhuhrHours + hourAngleForAltitude(-0.833);
  const ishaHours = dhuhrHours + hourAngleForAltitude(-17.5);

  const rawMap: Record<PrayerKey, number> = {
    fajr: fajrHours,
    dhuhr: dhuhrHours,
    asr: asrHours,
    maghrib: maghribHours,
    isha: ishaHours,
  };

  const result = {} as Record<PrayerKey, PrayerScheduleItem>;
  for (const key of Object.keys(rawMap) as PrayerKey[]) {
    const { hour, minute } = hoursToHM(rawMap[key]);
    const timestamp = new Date(
      baseDate.getFullYear(),
      baseDate.getMonth(),
      baseDate.getDate(),
      hour,
      minute,
      0,
      0
    );
    result[key] = {
      key,
      hour,
      minute,
      timestamp,
      timeLabelAr: formatArabicClock(hour, minute),
    };
  }

  return result;
}

export function formatRemainingArabic(ms: number): string {
  const totalMinutes = Math.max(1, Math.ceil(ms / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) {
    return `${minutes} دقيقة`;
  }
  if (minutes === 0) {
    return hours === 1 ? 'ساعة واحدة' : hours === 2 ? 'ساعتين' : `${hours} ساعات`;
  }
  const hPart =
    hours === 1 ? 'ساعة' : hours === 2 ? 'ساعتين' : `${hours} ساعات`;
  return `${hPart} و${minutes} دقيقة`;
}

export interface PrayerAvailability {
  allowed: boolean;
  reason: 'available' | 'future_day' | 'future_prayer';
  timeLabelAr: string;
  blockMessageAr?: string;
}

export function getPrayerAvailability(
  dateIso: string,
  prayerKey: PrayerKey,
  now = new Date()
): PrayerAvailability {
  const todayIso = toLocalIsoDate(now);
  const schedule = getPrayerScheduleForDate(dateIso);
  const item = schedule[prayerKey];
  const prayerName =
    PRAYERS.find((p) => p.key === prayerKey)?.nameAr ?? prayerKey;

  const cmp = compareIsoDates(dateIso, todayIso);
  if (cmp > 0) {
    return {
      allowed: false,
      reason: 'future_day',
      timeLabelAr: item.timeLabelAr,
      blockMessageAr: 'لا يمكن تسجيل صلوات يوم لم يأتِ بعد.',
    };
  }

  if (cmp === 0 && now.getTime() < item.timestamp.getTime()) {
    const remaining = formatRemainingArabic(
      item.timestamp.getTime() - now.getTime()
    );
    return {
      allowed: false,
      reason: 'future_prayer',
      timeLabelAr: item.timeLabelAr,
      blockMessageAr: `لم يحن وقت صلاة ${prayerName} بعد، يحين الساعة ${item.timeLabelAr} (بعد ${remaining}).`,
    };
  }

  return {
    allowed: true,
    reason: 'available',
    timeLabelAr: item.timeLabelAr,
  };
}

export function getNextPrayerBannerInfo(now = new Date()): {
  prayerNameAr: string;
  timeLabelAr: string;
  remainingAr: string;
  isTomorrow: boolean;
} {
  const todayIso = toLocalIsoDate(now);
  const todaySchedule = getPrayerScheduleForDate(todayIso);

  for (const prayer of PRAYERS) {
    const item = todaySchedule[prayer.key];
    if (now.getTime() < item.timestamp.getTime()) {
      return {
        prayerNameAr: prayer.nameAr,
        timeLabelAr: item.timeLabelAr,
        remainingAr: formatRemainingArabic(
          item.timestamp.getTime() - now.getTime()
        ),
        isTomorrow: false,
      };
    }
  }

  const tomorrowIso = addDaysIso(todayIso, 1);
  const tomorrowFajr = getPrayerScheduleForDate(tomorrowIso).fajr;
  return {
    prayerNameAr: 'الفجر',
    timeLabelAr: tomorrowFajr.timeLabelAr,
    remainingAr: formatRemainingArabic(
      tomorrowFajr.timestamp.getTime() - now.getTime()
    ),
    isTomorrow: true,
  };
}
