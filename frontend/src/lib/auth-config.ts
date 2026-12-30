import { Platform } from 'react-native';

/**
 * Shared Better Auth configuration for web and native.
 * Override via EXPO_PUBLIC_API_URL (see .env.example).
 */
export const AUTH_SCHEME = 'frontend';
export const AUTH_STORAGE_PREFIX = 'davai';

const DEFAULT_API_URL =
  Platform.OS === 'android' ? 'http://10.0.2.2:58417' : 'http://localhost:58417';

export const AUTH_BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL || DEFAULT_API_URL
).replace(/\/+$/, '');

export function getAuthErrorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === 'object') {
    const record = error as { message?: unknown; status?: unknown };
    if (
      typeof record.message === 'string' &&
      /failed to fetch|network request failed|load failed|networkerror/i.test(record.message)
    ) {
      return 'Couldn’t reach the auth server. Check that the backend is running with CORS and trustedOrigins configured.';
    }
    if (typeof record.message === 'string' && record.message.trim()) {
      return record.message;
    }
    if (record.status === 0 || record.status === undefined) {
      return 'Couldn’t reach the auth server. Check that the backend is running with CORS and trustedOrigins configured.';
    }
  }
  if (error instanceof TypeError) {
    return 'Couldn’t reach the auth server. Check that the backend is running with CORS and trustedOrigins configured.';
  }
  return fallback;
}
