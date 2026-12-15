# ZAD Mobile Client — Offline-First & Sync Architecture

This document describes how the ZAD Expo / React Native client implements **offline-first persistence, QR authentication, and automatic synchronization** against [`docs/api/customer-api.md`](./api/customer-api.md).

## Folder Separation

- `src/api/customerApi.ts` — Typed HTTP client for `/api/v1` endpoints (`POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `POST /auth/rotate-recovery`, `GET /me`, `PATCH /me`), strict `PATCH /me` field whitelist, and local QR JSON parser (`parseQrPayload`).
- `src/storage/secureCredentials.ts` — `expo-secure-store` (Keychain / Keystore) storage for `access_token`, opt-in `recovery_token`, `uid`, `push_token`, and one stable per-install `device_id`.
- `src/storage/offlineDb.ts` — Persisted cache for `/me` (`CustomerResource`), FIFO mutation `OutboxItem[]`, and sync metadata (`lastSyncedAt`, `accountBlocked`).
- `src/sync/syncEngine.ts` — Zustand sync controller (`useAuthSyncStore`) + `@react-native-community/netinfo` connectivity monitor, auto-sync on `offline -> online`, manual **Sync now**, conflict resolution, and exponential backoff + jitter.
- `src/constants/avatars.ts` + `assets/avatars/avatar-01.jpg`..`avatar-20.jpg` — 20 local bundled 3D avatars mapped directly to `avatar_id` (`1..20`).
- Screens:
  - `src/app/index.tsx` — Onboarding hub (Register OR QR Login)
  - `src/app/register.tsx` — Account creation + 20 local 3D avatar picker (`POST /auth/register`)
  - `src/app/recovery-card.tsx` — One-time scannable QR card (`react-native-qrcode-svg`) with copy/share, shown-once warning, and opt-in encrypted local backup
  - `src/app/qr-login.tsx` — Local camera QR scanner (`expo-camera`) + manual JSON/fields fallback (`POST /auth/login`; never uploads card photos)
  - `src/app/(tabs)/profile.tsx` — Cached `/me` profile, 3D avatar switcher, offline-first edit modal for allowed `PATCH /me` fields, persistent `SyncStatusBanner`, `rotate-recovery`, and `logout`.

## Sync Pipeline (`offline -> online` & Manual Sync)

1. Flush any queued `auth.logout` tokens cleanly.
2. Verify `access_token` exists; if missing or expired (`401`), attempt silent `POST /auth/login` using secure-stored `uid`, opt-in `recovery_token`, and stable `device_id` (+ `push_token` if present). If unavailable, pause and prompt QR re-login.
3. Call `GET /me` and apply the **Conflict Policy**:
   - **Local pending `profile.patch` wins** for: `name`, `alias`, `avatar_id`, `timezone`, `push_token`.
   - **Server wins** for: `total_points`, `level`, `uid`, `gender`, `date_of_birth`.
4. Process outbox FIFO with stable client `id` (`X-Idempotency-Key`):
   - `profile.patch` -> `PATCH /me` (strictly strips `gender` and `date_of_birth`).
   - `auth.logout` -> `POST /auth/logout`.
   - `future.points.event` -> kept queued locally with a visible pending counter until backend exposes a points sync endpoint.
5. Error handling:
   - `401`: pause queue, silently re-auth once with stored QR credentials, resume; otherwise require QR re-login.
   - `403`: set `accountBlocked = true`, show blocked state in UI, stop sync writes permanently until unblocked.
   - `422`: show field errors cleanly on forms.
   - `429` / `5xx` / network: exponential backoff with jitter; items are never dropped.

## Operations Requiring Network

- First-time registration (`POST /auth/register`)
- First-time QR login when credentials are not already stored securely (`POST /auth/login`)
- Rotating recovery token (`POST /auth/rotate-recovery`), which immediately invalidates old local tokens and displays the new one-time QR card

## Backend Follow-Up Needed for Points Sync

Currently `PointSyncController` on the backend is empty. The app already queues worship point events locally as `future.points.event` in the outbox without inventing undocumented endpoints. Once the backend exposes an idempotent endpoint such as:

```http
POST /api/v1/points/sync
Authorization: Bearer {access_token}
Content-Type: application/json
```

with payload `{ "events": [{ "id": "uuid", "source": "prayer|adhkar|quran", "points": 20, "date_iso": "2026-12-15", "ref_id": "2026-12-15:fajr", "created_at": "ISO" }] }`, `src/sync/syncEngine.ts` can flush `future.points.event` items directly in FIFO order.
