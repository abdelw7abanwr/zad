import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const KEYS = {
  accessToken: 'zad_sec_access_token_v1',
  recoveryToken: 'zad_sec_recovery_token_v1',
  uid: 'zad_sec_uid_v1',
  deviceId: 'zad_sec_device_id_v1',
  pushToken: 'zad_sec_push_token_v1',
} as const;

const memoryFallback = new Map<string, string>();

async function readSecret(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
    } catch {
      // Fallback to in-memory map
    }
    return memoryFallback.get(key) ?? null;
  }

  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return memoryFallback.get(key) ?? null;
  }
}

async function writeSecret(key: string, value: string): Promise<void> {
  memoryFallback.set(key, value);
  if (Platform.OS === 'web') {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
    } catch {
      // Ignore web storage restrictions
    }
    return;
  }

  try {
    await SecureStore.setItemAsync(key, value, {
      keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
    });
  } catch {
    // Keep memory fallback
  }
}

async function deleteSecret(key: string): Promise<void> {
  memoryFallback.delete(key);
  if (Platform.OS === 'web') {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
      }
    } catch {
      // Ignore
    }
    return;
  }

  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    // Ignore
  }
}

function generateStableDeviceId(): string {
  const bytes = new Uint8Array(12);
  if (
    typeof globalThis.crypto !== 'undefined' &&
    typeof globalThis.crypto.getRandomValues === 'function'
  ) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join(
    ''
  );
  return `zad-${Platform.OS}-${hex}`;
}

export async function getOrCreateDeviceId(): Promise<string> {
  const existing = await readSecret(KEYS.deviceId);
  if (existing && existing.length >= 8) {
    return existing;
  }
  const fresh = generateStableDeviceId();
  await writeSecret(KEYS.deviceId, fresh);
  return fresh;
}

export async function getAccessToken(): Promise<string | null> {
  return readSecret(KEYS.accessToken);
}

export async function setAccessToken(token: string): Promise<void> {
  await writeSecret(KEYS.accessToken, token);
}

export async function clearAccessToken(): Promise<void> {
  await deleteSecret(KEYS.accessToken);
}

export async function getUid(): Promise<string | null> {
  return readSecret(KEYS.uid);
}

export async function setUid(uid: string): Promise<void> {
  await writeSecret(KEYS.uid, uid);
}

export async function getRecoveryToken(): Promise<string | null> {
  return readSecret(KEYS.recoveryToken);
}

export async function setRecoveryToken(recoveryToken: string): Promise<void> {
  await writeSecret(KEYS.recoveryToken, recoveryToken);
}

export async function clearRecoveryToken(): Promise<void> {
  await deleteSecret(KEYS.recoveryToken);
}

export async function getPushToken(): Promise<string | null> {
  return readSecret(KEYS.pushToken);
}

export async function setPushToken(token: string): Promise<void> {
  await writeSecret(KEYS.pushToken, token);
}

export async function clearAuthCredentials(): Promise<void> {
  await Promise.all([
    deleteSecret(KEYS.accessToken),
    deleteSecret(KEYS.recoveryToken),
    deleteSecret(KEYS.uid),
  ]);
}
