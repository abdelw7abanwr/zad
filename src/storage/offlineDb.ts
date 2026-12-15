import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  CustomerResource,
  OutboxItem,
  OutboxMutationType,
} from '@/types/zad';

const CACHE_KEYS = {
  customer: '@zad_offline_customer_v1',
  outbox: '@zad_offline_outbox_v1',
  meta: '@zad_offline_sync_meta_v1',
} as const;

export interface OfflineSyncMeta {
  lastSyncedAt: string | null;
  accountBlocked: boolean;
  blockedMessage: string | null;
  hasLocalRecoveryBackup: boolean;
}

const DEFAULT_META: OfflineSyncMeta = {
  lastSyncedAt: null,
  accountBlocked: false,
  blockedMessage: null,
  hasLocalRecoveryBackup: false,
};

export function generateOperationId(): string {
  const bytes = new Uint8Array(16);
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
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join(
    ''
  );
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export async function loadCachedCustomer(): Promise<CustomerResource | null> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEYS.customer);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CustomerResource;
    return parsed && typeof parsed.uid === 'string' ? parsed : null;
  } catch {
    return null;
  }
}

export async function saveCachedCustomer(
  customer: CustomerResource | null
): Promise<void> {
  try {
    if (!customer) {
      await AsyncStorage.removeItem(CACHE_KEYS.customer);
      return;
    }
    await AsyncStorage.setItem(CACHE_KEYS.customer, JSON.stringify(customer));
  } catch {
    // Ignore storage failures gracefully
  }
}

export async function loadOutbox(): Promise<OutboxItem[]> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEYS.outbox);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as OutboxItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveOutbox(items: OutboxItem[]): Promise<void> {
  try {
    await AsyncStorage.setItem(CACHE_KEYS.outbox, JSON.stringify(items));
  } catch {
    // Ignore storage failures gracefully
  }
}

export async function enqueueOutboxMutation(
  type: OutboxMutationType,
  payload: Record<string, unknown>
): Promise<OutboxItem[]> {
  const existing = await loadOutbox();
  const nextItem: OutboxItem = {
    id: generateOperationId(),
    type,
    payload,
    createdAt: new Date().toISOString(),
    attempts: 0,
  };
  const next = [...existing, nextItem];
  await saveOutbox(next);
  return next;
}

export async function loadSyncMeta(): Promise<OfflineSyncMeta> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEYS.meta);
    if (!raw) return DEFAULT_META;
    const parsed = JSON.parse(raw) as Partial<OfflineSyncMeta>;
    return {
      lastSyncedAt: parsed.lastSyncedAt ?? null,
      accountBlocked: Boolean(parsed.accountBlocked),
      blockedMessage: parsed.blockedMessage ?? null,
      hasLocalRecoveryBackup: Boolean(parsed.hasLocalRecoveryBackup),
    };
  } catch {
    return DEFAULT_META;
  }
}

export async function saveSyncMeta(meta: OfflineSyncMeta): Promise<void> {
  try {
    await AsyncStorage.setItem(CACHE_KEYS.meta, JSON.stringify(meta));
  } catch {
    // Ignore
  }
}

export async function clearAllOfflineCache(): Promise<void> {
  await Promise.all([
    AsyncStorage.removeItem(CACHE_KEYS.customer),
    AsyncStorage.removeItem(CACHE_KEYS.outbox),
    AsyncStorage.removeItem(CACHE_KEYS.meta),
  ]);
}
