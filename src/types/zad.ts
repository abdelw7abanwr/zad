export type Gender = 'male' | 'female';

export interface UserProfile {
  fullName: string;
  gender: Gender;
  birthDate: string; // YYYY-MM-DD
  joinedDateIso?: string; // YYYY-MM-DD
}

export type PrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface PrayerMeta {
  key: PrayerKey;
  nameAr: string;
  timeHintAr: string;
  points: number;
  icon:
    | 'sunny-outline'
    | 'partly-sunny-outline'
    | 'cloudy-night-outline'
    | 'moon-outline'
    | 'star-outline';
  accent: string;
  secondary: string;
  glow: string;
}

export interface JourneyStage {
  id: number;
  titleAr: string;
  subtitleAr: string;
  bonusPoints: number;
}

export interface CelebrationPayload {
  dateIso: string;
  prayerKey: PrayerKey;
  prayerNameAr: string;
  pointsEarned: number;
  bonusEarned: number;
  comboCount: number;
  comboWord: string;
  encouragement: string;
  dayCompleted: boolean;
  accentColor: string;
}

export type TogglePrayerResult =
  | { status: 'completed'; payload: CelebrationPayload }
  | { status: 'unchecked' }
  | { status: 'blocked'; reason: 'future_day' | 'future_prayer'; messageAr: string };
