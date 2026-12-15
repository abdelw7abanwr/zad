import {
  CustomerResource,
  LoginRequest,
  LoginResponseData,
  ProfilePatchPayload,
  QrPayload,
  RegisterRequest,
  RegisterResponseData,
  RotateRecoveryResponseData,
} from '@/types/zad';

const DEFAULT_API_BASE_URL = 'https://zad.olovix.com/api/v1';

export function getApiBaseUrl(): string {
  const raw =
    process.env.EXPO_PUBLIC_API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    DEFAULT_API_BASE_URL;
  return raw.replace(/\/+$/, '');
}

export class CustomerApiError extends Error {
  status: number;
  fieldErrors: Record<string, string[]>;
  isNetworkError: boolean;
  retryAfterSeconds?: number;

  constructor(params: {
    message: string;
    status: number;
    fieldErrors?: Record<string, string[]>;
    isNetworkError?: boolean;
    retryAfterSeconds?: number;
  }) {
    super(params.message);
    this.name = 'CustomerApiError';
    this.status = params.status;
    this.fieldErrors = params.fieldErrors ?? {};
    this.isNetworkError = Boolean(params.isNetworkError);
    this.retryAfterSeconds = params.retryAfterSeconds;
  }
}

interface ApiEnvelope<T> {
  message?: string;
  data?: T;
  errors?: Record<string, string[] | string>;
}

function normalizeFieldErrors(
  errors?: Record<string, string[] | string>
): Record<string, string[]> {
  if (!errors || typeof errors !== 'object') return {};
  const result: Record<string, string[]> = {};
  for (const [key, val] of Object.entries(errors)) {
    if (Array.isArray(val)) {
      result[key] = val.map(String);
    } else if (typeof val === 'string') {
      result[key] = [val];
    }
  }
  return result;
}

function defaultArabicErrorMessage(status: number): string {
  if (status === 401) {
    return 'انتهت صلاحية الجلسة، يرجى إعادة تسجيل الدخول ببطاقة QR.';
  }
  if (status === 403) {
    return 'هذا الحساب موقوف مؤقتاً ولا يمكن إجراء تعديلات حالياً.';
  }
  if (status === 422) {
    return 'يرجى التحقق من صحة البيانات المدخلة.';
  }
  if (status === 429) {
    return 'تم إرسال طلبات كثيرة، يرجى المحاولة بعد قليل.';
  }
  if (status >= 500) {
    return 'حدث خلل مؤقت في الخادم، ستتم إعادة المحاولة تلقائياً.';
  }
  return 'تعذر إتمام الطلب حالياً، تحقق من اتصال الإنترنت.';
}

async function apiRequest<T>(
  path: string,
  options: {
    method: 'GET' | 'POST' | 'PATCH';
    token?: string | null;
    body?: Record<string, unknown>;
    operationId?: string;
    timeoutMs?: number;
  }
): Promise<{ data: T; message?: string }> {
  const url = `${getApiBaseUrl()}${path}`;
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };

  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }
  if (options.operationId) {
    headers['X-Idempotency-Key'] = options.operationId;
  }

  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    options.timeoutMs ?? 12000
  );

  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method,
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
  } catch {
    clearTimeout(timeout);
    throw new CustomerApiError({
      message: 'تعذر الاتصال بالخادم، تحقق من اتصال الإنترنت.',
      status: 0,
      isNetworkError: true,
    });
  }

  clearTimeout(timeout);

  let parsed: ApiEnvelope<T> | null = null;
  try {
    parsed = (await response.json()) as ApiEnvelope<T>;
  } catch {
    parsed = null;
  }

  if (!response.ok) {
    const fieldErrors = normalizeFieldErrors(parsed?.errors);
    const firstFieldMsg = Object.values(fieldErrors)[0]?.[0];
    const retryAfterHeader = response.headers.get('Retry-After');
    const retryAfterSeconds = retryAfterHeader
      ? Number.parseInt(retryAfterHeader, 10)
      : undefined;

    throw new CustomerApiError({
      message:
        parsed?.message ||
        firstFieldMsg ||
        defaultArabicErrorMessage(response.status),
      status: response.status,
      fieldErrors,
      retryAfterSeconds: Number.isFinite(retryAfterSeconds)
        ? retryAfterSeconds
        : undefined,
    });
  }

  const payload =
    parsed && parsed.data !== undefined
      ? parsed.data
      : ((parsed as unknown as T) ?? ({} as T));

  return {
    data: payload,
    message: parsed?.message,
  };
}

/** Strict whitelist for PATCH /me — gender and date_of_birth are NEVER sent */
export function sanitizeProfilePatch(
  patch: ProfilePatchPayload
): ProfilePatchPayload {
  const clean: ProfilePatchPayload = {};
  if (patch.name !== undefined) {
    clean.name = patch.name.trim().replace(/\s+/g, ' ');
  }
  if (patch.alias !== undefined) {
    clean.alias = patch.alias ? patch.alias.trim() : null;
  }
  if (
    patch.avatar_id !== undefined &&
    Number.isInteger(patch.avatar_id) &&
    patch.avatar_id >= 1 &&
    patch.avatar_id <= 50
  ) {
    clean.avatar_id = patch.avatar_id;
  }
  if (patch.timezone !== undefined && patch.timezone.trim().length > 0) {
    clean.timezone = patch.timezone.trim();
  }
  if (patch.push_token !== undefined) {
    clean.push_token = patch.push_token;
  }
  return clean;
}

export async function registerCustomer(
  body: RegisterRequest
): Promise<RegisterResponseData> {
  const payload: Record<string, unknown> = {
    name: body.name.trim().replace(/\s+/g, ' '),
    gender: body.gender,
    date_of_birth: body.date_of_birth,
  };
  if (body.alias && body.alias.trim().length > 0) {
    payload.alias = body.alias.trim();
  }
  if (body.avatar_id !== undefined) {
    payload.avatar_id = body.avatar_id;
  }
  if (body.timezone) {
    payload.timezone = body.timezone;
  }
  if (body.device_id) {
    payload.device_id = body.device_id;
  }
  if (body.push_token) {
    payload.push_token = body.push_token;
  }

  const res = await apiRequest<RegisterResponseData>('/auth/register', {
    method: 'POST',
    body: payload,
  });
  return res.data;
}

export async function loginWithQr(
  body: LoginRequest
): Promise<LoginResponseData> {
  const payload: Record<string, unknown> = {
    uid: body.uid.trim().toUpperCase(),
    recovery_token: body.recovery_token.trim().toLowerCase(),
  };
  if (body.device_id) {
    payload.device_id = body.device_id;
  }
  if (body.push_token) {
    payload.push_token = body.push_token;
  }

  const res = await apiRequest<LoginResponseData>('/auth/login', {
    method: 'POST',
    body: payload,
  });
  return res.data;
}

export async function logoutCustomer(token: string): Promise<void> {
  await apiRequest<Record<string, unknown>>('/auth/logout', {
    method: 'POST',
    token,
  });
}

export async function rotateRecoveryToken(
  token: string
): Promise<RotateRecoveryResponseData> {
  const res = await apiRequest<RotateRecoveryResponseData>(
    '/auth/rotate-recovery',
    {
      method: 'POST',
      token,
    }
  );
  return res.data;
}

export async function fetchMe(token: string): Promise<CustomerResource> {
  const res = await apiRequest<CustomerResource>('/me', {
    method: 'GET',
    token,
  });
  return res.data;
}

export async function patchMe(
  token: string,
  patch: ProfilePatchPayload,
  operationId?: string
): Promise<CustomerResource> {
  const clean = sanitizeProfilePatch(patch);
  const res = await apiRequest<CustomerResource>('/me', {
    method: 'PATCH',
    token,
    body: clean as Record<string, unknown>,
    operationId,
  });
  return res.data;
}

const UID_REGEX = /^ZAD-[A-Z0-9]{4,16}$/i;
const RECOVERY_TOKEN_REGEX = /^[a-f0-9]{64}$/i;

export function parseQrPayload(rawInput: string): QrPayload | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  try {
    const parsed = JSON.parse(trimmed) as Partial<QrPayload>;
    const uid = typeof parsed.uid === 'string' ? parsed.uid.trim().toUpperCase() : '';
    const recovery_token =
      typeof parsed.recovery_token === 'string'
        ? parsed.recovery_token.trim().toLowerCase()
        : '';

    if (UID_REGEX.test(uid) && RECOVERY_TOKEN_REGEX.test(recovery_token)) {
      return { uid, recovery_token };
    }
  } catch {
    // Allow fallback query/delimited formats like "ZAD-XXXXXXX|64hex"
    const parts = trimmed.split(/[|,\s]+/).filter(Boolean);
    if (parts.length === 2) {
      const uid = parts[0].trim().toUpperCase();
      const recovery_token = parts[1].trim().toLowerCase();
      if (UID_REGEX.test(uid) && RECOVERY_TOKEN_REGEX.test(recovery_token)) {
        return { uid, recovery_token };
      }
    }
  }

  return null;
}

export function isValidUid(uid: string): boolean {
  return UID_REGEX.test(uid.trim().toUpperCase());
}

export function isValidRecoveryToken(token: string): boolean {
  return RECOVERY_TOKEN_REGEX.test(token.trim().toLowerCase());
}

export function getDeviceTimezone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return tz && tz.length > 0 ? tz : 'Africa/Cairo';
  } catch {
    return 'Africa/Cairo';
  }
}
