export type Gender = 'male' | 'female';

export interface UserProfile {
  uid?: string;
  fullName: string;
  alias?: string | null;
  gender: Gender;
  birthDate: string; // YYYY-MM-DD
  avatarId?: number; // 1..20 (API accepts 1..50)
  timezone?: string;
  deviceId?: string;
  pushToken?: string | null;
  serverTotalPoints?: number;
  serverLevel?: string | number | null;
  joinedDateIso?: string; // YYYY-MM-DD
}

export interface CustomerResource {
  uid: string;
  name: string;
  alias: string | null;
  date_of_birth: string;
  gender: Gender;
  avatar_id: number | null;
  timezone: string | null;
  device_id: string | null;
  total_points: number;
  level: string | number | null;
  push_token: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface QrPayload {
  uid: string;
  recovery_token: string;
}

export interface RegisterRequest {
  name: string;
  gender: Gender;
  date_of_birth: string;
  alias?: string;
  avatar_id?: number;
  timezone?: string;
  device_id?: string;
  push_token?: string;
}

export interface RegisterResponseData {
  customer: CustomerResource;
  recovery_token: string;
  access_token: string;
  token_type: string;
  qr_payload: QrPayload;
}

export interface LoginRequest {
  uid: string;
  recovery_token: string;
  device_id?: string;
  push_token?: string;
}

export interface LoginResponseData {
  customer?: CustomerResource;
  access_token: string;
  token_type?: string;
}

export interface RotateRecoveryResponseData {
  recovery_token: string;
  qr_payload?: QrPayload;
}

/** Allowed PATCH /me fields ONLY (gender & date_of_birth are strictly forbidden) */
export interface ProfilePatchPayload {
  name?: string;
  alias?: string | null;
  avatar_id?: number;
  timezone?: string;
  push_token?: string | null;
}

export type OutboxMutationType =
  | 'profile.patch'
  | 'auth.logout'
  | 'future.points.event';

export interface OutboxItem {
  id: string;
  type: OutboxMutationType;
  payload: Record<string, unknown>;
  createdAt: string;
  attempts: number;
  lastError?: string;
}

export type SyncStatus =
  | 'idle'
  | 'offline'
  | 'syncing'
  | 'synced'
  | 'failed'
  | 'blocked';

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
