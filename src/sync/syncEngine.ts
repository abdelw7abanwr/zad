import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import { create } from 'zustand';

import {
  CustomerApiError,
  fetchMe,
  getDeviceTimezone,
  loginWithQr,
  logoutCustomer,
  patchMe,
  registerCustomer,
  rotateRecoveryToken,
  sanitizeProfilePatch,
} from '@/api/customerApi';
import {
  clearAllOfflineCache,
  enqueueOutboxMutation,
  loadCachedCustomer,
  loadOutbox,
  loadSyncMeta,
  OfflineSyncMeta,
  saveCachedCustomer,
  saveOutbox,
  saveSyncMeta,
} from '@/storage/offlineDb';
import {
  clearAccessToken,
  clearAuthCredentials,
  clearRecoveryToken,
  getAccessToken,
  getOrCreateDeviceId,
  getPushToken,
  getRecoveryToken,
  getUid,
  setAccessToken,
  setRecoveryToken,
  setUid,
} from '@/storage/secureCredentials';
import { useZadStore } from '@/store/useZadStore';
import {
  CustomerResource,
  Gender,
  OutboxItem,
  ProfilePatchPayload,
  QrPayload,
  SyncStatus,
  UserProfile,
} from '@/types/zad';

export interface OneTimeRecoveryState {
  qrPayload: QrPayload;
  reason: 'register' | 'rotate';
}

interface AuthSyncStore {
  initialized: boolean;
  isOnline: boolean;
  syncStatus: SyncStatus;
  lastSyncedAt: string | null;
  lastSyncError: string | null;
  accountBlocked: boolean;
  blockedMessage: string | null;
  requiresQrRelogin: boolean;
  hasLocalRecoveryBackup: boolean;
  deviceId: string | null;
  customer: CustomerResource | null;
  outbox: OutboxItem[];
  oneTimeRecovery: OneTimeRecoveryState | null;

  initialize: () => Promise<void>;
  syncNow: (opts?: { force?: boolean }) => Promise<void>;
  registerAccount: (params: {
    name: string;
    alias?: string;
    gender: Gender;
    date_of_birth: string;
    avatar_id: number;
  }) => Promise<CustomerResource>;
  loginWithQrCredentials: (params: {
    uid: string;
    recovery_token: string;
    saveLocalRecoveryBackup: boolean;
  }) => Promise<CustomerResource>;
  setLocalRecoveryBackupPreference: (
    keepLocally: boolean,
    recoveryToken?: string
  ) => Promise<void>;
  clearOneTimeRecovery: () => void;
  updateProfileOfflineFirst: (patch: ProfilePatchPayload) => Promise<void>;
  queuePointsEvent: (event: {
    source: 'prayer' | 'adhkar' | 'quran';
    points: number;
    dateIso: string;
    refId: string;
  }) => Promise<void>;
  rotateRecoveryOnline: () => Promise<QrPayload>;
  logoutAccount: () => Promise<void>;
}

let netInfoUnsubscribe: (() => void) | null = null;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let syncInFlight = false;

export function customerToUserProfile(
  customer: CustomerResource,
  existingJoinedIso?: string
): UserProfile {
  const joined =
    existingJoinedIso ??
    (customer.created_at ? customer.created_at.slice(0, 10) : undefined);

  return {
    uid: customer.uid,
    fullName: customer.name,
    alias: customer.alias,
    gender: customer.gender,
    birthDate: customer.date_of_birth,
    avatarId: customer.avatar_id ?? (customer.gender === 'female' ? 11 : 1),
    timezone: customer.timezone ?? getDeviceTimezone(),
    deviceId: customer.device_id ?? undefined,
    pushToken: customer.push_token,
    serverTotalPoints: customer.total_points,
    serverLevel: customer.level,
    joinedDateIso: joined,
  };
}

/**
 * Conflict resolution policy:
 * - Local pending `profile.patch` items WIN for: name, alias, avatar_id, timezone, push_token
 * - Server WINS for: total_points, level, uid, gender, date_of_birth
 */
function mergeServerWithPendingPatches(
  serverCustomer: CustomerResource,
  outbox: OutboxItem[]
): CustomerResource {
  let merged: CustomerResource = { ...serverCustomer };
  for (const item of outbox) {
    if (item.type !== 'profile.patch') continue;
    const p = sanitizeProfilePatch(item.payload as ProfilePatchPayload);
    merged = {
      ...merged,
      name: p.name !== undefined ? p.name : merged.name,
      alias: p.alias !== undefined ? p.alias : merged.alias,
      avatar_id: p.avatar_id !== undefined ? p.avatar_id : merged.avatar_id,
      timezone: p.timezone !== undefined ? p.timezone : merged.timezone,
      push_token: p.push_token !== undefined ? p.push_token : merged.push_token,
    };
  }
  return merged;
}

function computeBackoffWithJitterMs(attempts: number, retryAfterSec?: number) {
  if (retryAfterSec && retryAfterSec > 0) {
    return Math.min(60000, retryAfterSec * 1000) + Math.floor(Math.random() * 600);
  }
  const base = Math.min(30000, 1200 * Math.pow(2, Math.min(attempts, 5)));
  const jitter = Math.floor(Math.random() * 800);
  return base + jitter;
}

async function persistMetaFromState(
  partial: Partial<OfflineSyncMeta>,
  get: () => AuthSyncStore
) {
  const current = get();
  const next: OfflineSyncMeta = {
    lastSyncedAt:
      partial.lastSyncedAt !== undefined
        ? partial.lastSyncedAt
        : current.lastSyncedAt,
    accountBlocked:
      partial.accountBlocked !== undefined
        ? partial.accountBlocked
        : current.accountBlocked,
    blockedMessage:
      partial.blockedMessage !== undefined
        ? partial.blockedMessage
        : current.blockedMessage,
    hasLocalRecoveryBackup:
      partial.hasLocalRecoveryBackup !== undefined
        ? partial.hasLocalRecoveryBackup
        : current.hasLocalRecoveryBackup,
  };
  await saveSyncMeta(next);
}

async function applyCustomerEverywhere(customer: CustomerResource | null) {
  await saveCachedCustomer(customer);
  if (customer) {
    const existingJoined = useZadStore.getState().profile?.joinedDateIso;
    await useZadStore
      .getState()
      .saveProfile(customerToUserProfile(customer, existingJoined));
  }
}

export const useAuthSyncStore = create<AuthSyncStore>((set, get) => ({
  initialized: false,
  isOnline: true,
  syncStatus: 'idle',
  lastSyncedAt: null,
  lastSyncError: null,
  accountBlocked: false,
  blockedMessage: null,
  requiresQrRelogin: false,
  hasLocalRecoveryBackup: false,
  deviceId: null,
  customer: null,
  outbox: [],
  oneTimeRecovery: null,

  initialize: async () => {
    if (get().initialized) return;

    const [deviceId, cachedCustomer, outbox, meta, storedRecovery] =
      await Promise.all([
        getOrCreateDeviceId(),
        loadCachedCustomer(),
        loadOutbox(),
        loadSyncMeta(),
        getRecoveryToken(),
      ]);

    const netState = await NetInfo.fetch().catch(
      () => ({ isConnected: true, isInternetReachable: true }) as NetInfoState
    );
    const isOnline =
      netState.isConnected !== false && netState.isInternetReachable !== false;

    const mergedCustomer = cachedCustomer
      ? mergeServerWithPendingPatches(cachedCustomer, outbox)
      : null;

    if (mergedCustomer) {
      await applyCustomerEverywhere(mergedCustomer);
    }

    set({
      initialized: true,
      isOnline,
      deviceId,
      customer: mergedCustomer,
      outbox,
      lastSyncedAt: meta.lastSyncedAt,
      accountBlocked: meta.accountBlocked,
      blockedMessage: meta.blockedMessage,
      hasLocalRecoveryBackup: Boolean(storedRecovery),
      syncStatus: meta.accountBlocked
        ? 'blocked'
        : !isOnline
          ? 'offline'
          : meta.lastSyncedAt
            ? 'synced'
            : 'idle',
    });

    if (!netInfoUnsubscribe) {
      netInfoUnsubscribe = NetInfo.addEventListener((state) => {
        const wasOnline = get().isOnline;
        const nowOnline =
          state.isConnected !== false && state.isInternetReachable !== false;

        set({
          isOnline: nowOnline,
          syncStatus: get().accountBlocked
            ? 'blocked'
            : !nowOnline
              ? 'offline'
              : get().syncStatus === 'offline'
                ? 'idle'
                : get().syncStatus,
        });

        // Auto-sync on offline -> online transition
        if (!wasOnline && nowOnline) {
          void get().syncNow();
        }
      });
    }

    if (isOnline && (mergedCustomer || outbox.length > 0)) {
      void get().syncNow();
    }
  },

  registerAccount: async ({ name, alias, gender, date_of_birth, avatar_id }) => {
    const net = await NetInfo.fetch().catch(() => null);
    const online =
      net ? net.isConnected !== false && net.isInternetReachable !== false : get().isOnline;
    if (!online) {
      throw new CustomerApiError({
        message: 'إنشاء حساب جديد لأول مرة يتطلب اتصالاً بالإنترنت.',
        status: 0,
        isNetworkError: true,
      });
    }

    const deviceId = get().deviceId ?? (await getOrCreateDeviceId());
    const pushToken = await getPushToken();
    const timezone = getDeviceTimezone();

    const data = await registerCustomer({
      name,
      alias,
      gender,
      date_of_birth,
      avatar_id,
      timezone,
      device_id: deviceId,
      push_token: pushToken ?? undefined,
    });

    await setAccessToken(data.access_token);
    await setUid(data.customer.uid);
    // Do NOT silently store recovery_token unless user opts in on Recovery Card screen
    await clearRecoveryToken();

    const qrPayload: QrPayload = data.qr_payload ?? {
      uid: data.customer.uid,
      recovery_token: data.recovery_token,
    };

    const syncedAt = new Date().toISOString();
    await applyCustomerEverywhere(data.customer);
    await saveOutbox([]);
    await persistMetaFromState(
      {
        lastSyncedAt: syncedAt,
        accountBlocked: false,
        blockedMessage: null,
        hasLocalRecoveryBackup: false,
      },
      get
    );

    set({
      deviceId,
      customer: data.customer,
      outbox: [],
      lastSyncedAt: syncedAt,
      lastSyncError: null,
      accountBlocked: false,
      blockedMessage: null,
      requiresQrRelogin: false,
      hasLocalRecoveryBackup: false,
      syncStatus: 'synced',
      oneTimeRecovery: {
        qrPayload,
        reason: 'register',
      },
    });

    return data.customer;
  },

  loginWithQrCredentials: async ({
    uid,
    recovery_token,
    saveLocalRecoveryBackup,
  }) => {
    const net = await NetInfo.fetch().catch(() => null);
    const online =
      net ? net.isConnected !== false && net.isInternetReachable !== false : get().isOnline;
    if (!online) {
      throw new CustomerApiError({
        message: 'تسجيل الدخول لأول مرة ببطاقة QR يتطلب اتصالاً بالإنترنت.',
        status: 0,
        isNetworkError: true,
      });
    }

    const deviceId = get().deviceId ?? (await getOrCreateDeviceId());
    const pushToken = await getPushToken();

    const loginData = await loginWithQr({
      uid,
      recovery_token,
      device_id: deviceId,
      push_token: pushToken ?? undefined,
    });

    await setAccessToken(loginData.access_token);
    await setUid(uid.trim().toUpperCase());

    if (saveLocalRecoveryBackup) {
      await setRecoveryToken(recovery_token.trim().toLowerCase());
    } else {
      await clearRecoveryToken();
    }

    const customer =
      loginData.customer ?? (await fetchMe(loginData.access_token));
    const syncedAt = new Date().toISOString();

    await applyCustomerEverywhere(customer);
    await persistMetaFromState(
      {
        lastSyncedAt: syncedAt,
        accountBlocked: false,
        blockedMessage: null,
        hasLocalRecoveryBackup: saveLocalRecoveryBackup,
      },
      get
    );

    set({
      deviceId,
      customer,
      lastSyncedAt: syncedAt,
      lastSyncError: null,
      accountBlocked: false,
      blockedMessage: null,
      requiresQrRelogin: false,
      hasLocalRecoveryBackup: saveLocalRecoveryBackup,
      syncStatus: 'synced',
    });

    // Flush any queued items right away if present
    if (get().outbox.length > 0) {
      void get().syncNow();
    }

    return customer;
  },

  setLocalRecoveryBackupPreference: async (keepLocally, recoveryToken) => {
    if (keepLocally && recoveryToken) {
      await setRecoveryToken(recoveryToken.trim().toLowerCase());
      await persistMetaFromState({ hasLocalRecoveryBackup: true }, get);
      set({ hasLocalRecoveryBackup: true });
    } else {
      await clearRecoveryToken();
      await persistMetaFromState({ hasLocalRecoveryBackup: false }, get);
      set({ hasLocalRecoveryBackup: false });
    }
  },

  clearOneTimeRecovery: () => {
    set({ oneTimeRecovery: null });
  },

  updateProfileOfflineFirst: async (patch) => {
    const clean = sanitizeProfilePatch(patch);
    if (Object.keys(clean).length === 0) return;

    if (get().accountBlocked) {
      throw new CustomerApiError({
        message: 'هذا الحساب موقوف حالياً ولا يمكن حفظ تعديلات عليه.',
        status: 403,
      });
    }

    const currentCustomer = get().customer;
    // Optimistically update local cached customer & UI store immediately
    if (currentCustomer) {
      const optimistic: CustomerResource = {
        ...currentCustomer,
        name: clean.name !== undefined ? clean.name : currentCustomer.name,
        alias: clean.alias !== undefined ? clean.alias : currentCustomer.alias,
        avatar_id:
          clean.avatar_id !== undefined
            ? clean.avatar_id
            : currentCustomer.avatar_id,
        timezone:
          clean.timezone !== undefined
            ? clean.timezone
            : currentCustomer.timezone,
        push_token:
          clean.push_token !== undefined
            ? clean.push_token
            : currentCustomer.push_token,
      };
      await applyCustomerEverywhere(optimistic);
      set({ customer: optimistic });
    } else {
      // Legacy local-only user fallback before cloud registration
      const localProfile = useZadStore.getState().profile;
      if (localProfile) {
        await useZadStore.getState().saveProfile({
          ...localProfile,
          fullName: clean.name ?? localProfile.fullName,
          alias: clean.alias !== undefined ? clean.alias : localProfile.alias,
          avatarId: clean.avatar_id ?? localProfile.avatarId,
          timezone: clean.timezone ?? localProfile.timezone,
        });
      }
      return;
    }

    // Queue mutation into persistent FIFO outbox
    const nextOutbox = await enqueueOutboxMutation(
      'profile.patch',
      clean as Record<string, unknown>
    );
    set({ outbox: nextOutbox });

    if (get().isOnline) {
      void get().syncNow();
    } else {
      set({ syncStatus: 'offline' });
    }
  },

  queuePointsEvent: async (event) => {
    // Only queue cloud sync events when user has a backend UID and is not blocked
    const customer = get().customer;
    if (!customer || get().accountBlocked) return;

    const nextOutbox = await enqueueOutboxMutation('future.points.event', {
      uid: customer.uid,
      ...event,
    });
    set({ outbox: nextOutbox });
  },

  rotateRecoveryOnline: async () => {
    const net = await NetInfo.fetch().catch(() => null);
    const online =
      net ? net.isConnected !== false && net.isInternetReachable !== false : get().isOnline;
    if (!online) {
      throw new CustomerApiError({
        message: 'تدوير رمز الاسترداد يتطلب اتصالاً بالإنترنت.',
        status: 0,
        isNetworkError: true,
      });
    }

    const token = await getAccessToken();
    const uid = get().customer?.uid ?? (await getUid());
    if (!token || !uid) {
      set({ requiresQrRelogin: true });
      throw new CustomerApiError({
        message: 'يرجى تسجيل الدخول أولاً لإصدار رمز استرداد جديد.',
        status: 401,
      });
    }

    try {
      const res = await rotateRecoveryToken(token);
      // Immediately invalidate old local recovery token
      await clearRecoveryToken();
      await persistMetaFromState({ hasLocalRecoveryBackup: false }, get);

      const qrPayload: QrPayload = res.qr_payload ?? {
        uid,
        recovery_token: res.recovery_token,
      };

      set({
        hasLocalRecoveryBackup: false,
        oneTimeRecovery: {
          qrPayload,
          reason: 'rotate',
        },
      });
      return qrPayload;
    } catch (err) {
      if (err instanceof CustomerApiError) {
        if (err.status === 401) {
          await clearAccessToken();
          set({ requiresQrRelogin: true });
        } else if (err.status === 403) {
          await persistMetaFromState(
            { accountBlocked: true, blockedMessage: err.message },
            get
          );
          set({
            accountBlocked: true,
            blockedMessage: err.message,
            syncStatus: 'blocked',
          });
        }
      }
      throw err;
    }
  },

  logoutAccount: async () => {
    const token = await getAccessToken();

    if (token && get().isOnline) {
      try {
        await logoutCustomer(token);
      } catch {
        // Queue logout for later revocation if transient failure occurred
        await enqueueOutboxMutation('auth.logout', { token });
      }
    } else if (token) {
      await enqueueOutboxMutation('auth.logout', { token });
    }

    await clearAuthCredentials();
    const remainingLogoutOps = (await loadOutbox()).filter(
      (item) => item.type === 'auth.logout'
    );
    await clearAllOfflineCache();
    if (remainingLogoutOps.length > 0) {
      await saveOutbox(remainingLogoutOps);
    }

    await useZadStore.getState().clearProfile();

    set({
      customer: null,
      outbox: remainingLogoutOps,
      lastSyncedAt: null,
      lastSyncError: null,
      accountBlocked: false,
      blockedMessage: null,
      requiresQrRelogin: false,
      hasLocalRecoveryBackup: false,
      oneTimeRecovery: null,
      syncStatus: get().isOnline ? 'idle' : 'offline',
    });
  },

  syncNow: async ({ force = false } = {}) => {
    if (syncInFlight) return;
    if (get().accountBlocked && !force) {
      set({ syncStatus: 'blocked' });
      return;
    }

    const net = await NetInfo.fetch().catch(() => null);
    const isOnline =
      net ? net.isConnected !== false && net.isInternetReachable !== false : get().isOnline;

    if (!isOnline) {
      set({ isOnline: false, syncStatus: 'offline' });
      return;
    }

    syncInFlight = true;
    if (retryTimer) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }

    set({ isOnline: true, syncStatus: 'syncing', lastSyncError: null });

    const attemptSilentReauth = async (): Promise<string | null> => {
      const [uid, recoveryToken, deviceId, pushToken] = await Promise.all([
        getUid(),
        getRecoveryToken(),
        getOrCreateDeviceId(),
        getPushToken(),
      ]);

      if (!uid || !recoveryToken) {
        return null;
      }

      const res = await loginWithQr({
        uid,
        recovery_token: recoveryToken,
        device_id: deviceId,
        push_token: pushToken ?? undefined,
      });
      await setAccessToken(res.access_token);
      return res.access_token;
    };

    try {
      let currentOutbox = await loadOutbox();

      // Flush any queued offline logout tokens first (no session needed)
      const logoutItems = currentOutbox.filter((i) => i.type === 'auth.logout');
      for (const item of logoutItems) {
        const oldToken =
          typeof item.payload.token === 'string' ? item.payload.token : null;
        if (oldToken) {
          try {
            await logoutCustomer(oldToken);
          } catch (err) {
            if (
              err instanceof CustomerApiError &&
              (err.status === 401 || err.status === 403)
            ) {
              // Token already invalid/revoked — safe to drop
            } else {
              throw err;
            }
          }
        }
        currentOutbox = currentOutbox.filter((x) => x.id !== item.id);
        await saveOutbox(currentOutbox);
      }

      // If user is signed out (no customer & no uid), stop cleanly
      const activeUid = get().customer?.uid ?? (await getUid());
      if (!activeUid) {
        set({
          outbox: currentOutbox,
          syncStatus: 'idle',
        });
        return;
      }

      // Step 1: Ensure valid access_token (re-auth silently if missing)
      let token = await getAccessToken();
      if (!token) {
        token = await attemptSilentReauth();
        if (!token) {
          set({
            requiresQrRelogin: true,
            syncStatus: 'failed',
            lastSyncError: 'يرجى إعادة تسجيل الدخول ببطاقة QR لإكمال المزامنة.',
          });
          return;
        }
      }

      // Step 2: GET /me to refresh local cache (with 401 silent re-auth retry)
      let serverCustomer: CustomerResource;
      try {
        serverCustomer = await fetchMe(token);
      } catch (err) {
        if (err instanceof CustomerApiError && err.status === 401) {
          await clearAccessToken();
          const refreshed = await attemptSilentReauth();
          if (!refreshed) {
            set({
              requiresQrRelogin: true,
              syncStatus: 'failed',
              lastSyncError: err.message,
            });
            return;
          }
          token = refreshed;
          serverCustomer = await fetchMe(token);
        } else {
          throw err;
        }
      }

      // Apply conflict policy before flushing outbox
      let workingCustomer = mergeServerWithPendingPatches(
        serverCustomer,
        currentOutbox
      );
      await applyCustomerEverywhere(workingCustomer);
      set({ customer: workingCustomer });

      // Step 3: Flush outbox mutations FIFO
      let encounteredRetryableError = false;
      let retryDelayMs = 4000;

      for (const item of [...currentOutbox]) {
        if (item.type === 'future.points.event') {
          // Backend `PointSyncController` endpoint is not implemented yet — keep queued safely
          continue;
        }

        if (item.type === 'profile.patch') {
          const patchPayload = sanitizeProfilePatch(
            item.payload as ProfilePatchPayload
          );
          try {
            const updatedFromServer = await patchMe(
              token,
              patchPayload,
              item.id
            );
            currentOutbox = currentOutbox.filter((x) => x.id !== item.id);
            await saveOutbox(currentOutbox);
            workingCustomer = mergeServerWithPendingPatches(
              updatedFromServer,
              currentOutbox
            );
            await applyCustomerEverywhere(workingCustomer);
            set({ customer: workingCustomer, outbox: currentOutbox });
          } catch (err) {
            if (err instanceof CustomerApiError) {
              if (err.status === 401) {
                await clearAccessToken();
                const refreshed = await attemptSilentReauth();
                if (!refreshed) {
                  set({
                    requiresQrRelogin: true,
                    syncStatus: 'failed',
                    lastSyncError: err.message,
                    outbox: currentOutbox,
                  });
                  return;
                }
                token = refreshed;
                // Retry once with refreshed token & same operation id
                const updatedFromServer = await patchMe(
                  token,
                  patchPayload,
                  item.id
                );
                currentOutbox = currentOutbox.filter((x) => x.id !== item.id);
                await saveOutbox(currentOutbox);
                workingCustomer = mergeServerWithPendingPatches(
                  updatedFromServer,
                  currentOutbox
                );
                await applyCustomerEverywhere(workingCustomer);
                set({ customer: workingCustomer, outbox: currentOutbox });
              } else if (err.status === 403) {
                throw err;
              } else if (err.status === 422) {
                // Invalid mutation — record error and stop blocking subsequent valid ops by removing invalid patch
                currentOutbox = currentOutbox.filter((x) => x.id !== item.id);
                await saveOutbox(currentOutbox);
                set({
                  outbox: currentOutbox,
                  lastSyncError: err.message,
                });
              } else {
                // 429 / 5xx / network: keep in queue with incremented attempts & backoff + jitter
                const nextAttempts = item.attempts + 1;
                currentOutbox = currentOutbox.map((x) =>
                  x.id === item.id
                    ? { ...x, attempts: nextAttempts, lastError: err.message }
                    : x
                );
                await saveOutbox(currentOutbox);
                encounteredRetryableError = true;
                retryDelayMs = computeBackoffWithJitterMs(
                  nextAttempts,
                  err.retryAfterSeconds
                );
                set({
                  outbox: currentOutbox,
                  lastSyncError: err.message,
                });
                break;
              }
            } else {
              throw err;
            }
          }
        }
      }

      if (encounteredRetryableError) {
        set({ syncStatus: 'failed' });
        retryTimer = setTimeout(() => {
          void get().syncNow();
        }, retryDelayMs);
        return;
      }

      // Step 4: Mark successful sync timestamp
      const syncedAt = new Date().toISOString();
      await persistMetaFromState(
        {
          lastSyncedAt: syncedAt,
          accountBlocked: false,
          blockedMessage: null,
        },
        get
      );
      set({
        outbox: currentOutbox,
        lastSyncedAt: syncedAt,
        lastSyncError: null,
        accountBlocked: false,
        blockedMessage: null,
        requiresQrRelogin: false,
        syncStatus: 'synced',
      });
    } catch (err) {
      if (err instanceof CustomerApiError) {
        if (err.status === 403) {
          await persistMetaFromState(
            {
              accountBlocked: true,
              blockedMessage: err.message,
            },
            get
          );
          set({
            accountBlocked: true,
            blockedMessage: err.message,
            syncStatus: 'blocked',
            lastSyncError: err.message,
          });
        } else if (err.status === 401) {
          await clearAccessToken();
          set({
            requiresQrRelogin: true,
            syncStatus: 'failed',
            lastSyncError: err.message,
          });
        } else {
          set({
            syncStatus: get().isOnline ? 'failed' : 'offline',
            lastSyncError: err.message,
          });
          if (get().isOnline) {
            const delay = computeBackoffWithJitterMs(1, err.retryAfterSeconds);
            retryTimer = setTimeout(() => {
              void get().syncNow();
            }, delay);
          }
        }
      } else {
        set({
          syncStatus: get().isOnline ? 'failed' : 'offline',
          lastSyncError: 'تعذرت المزامنة حالياً، ستتم إعادة المحاولة تلقائياً.',
        });
      }
    } finally {
      syncInFlight = false;
    }
  },
}));
