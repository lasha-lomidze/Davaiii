import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Shared Better Auth configuration for web and native.
 * Override via EXPO_PUBLIC_API_URL (see .env.example).
 */
export const AUTH_SCHEME = 'frontend';
export const AUTH_STORAGE_PREFIX = 'davai';

const API_PORT = 58417;

/**
 * Development: the backend runs on the same computer as the Expo dev server, so use the address the
 * app itself was loaded from. On a real phone "localhost" would be the phone.
 */
function defaultApiUrl() {
  const host =
    Platform.OS === 'web'
      ? typeof window === 'undefined' ? undefined : window.location?.hostname
      : Constants.expoConfig?.hostUri?.split(':')[0];
  if (__DEV__ && host && /^(\d{1,3}\.){3}\d{1,3}$/.test(host) && host !== '127.0.0.1') return `http://${host}:${API_PORT}`;
  return `http://${Platform.OS === 'android' ? '10.0.2.2' : 'localhost'}:${API_PORT}`;
}

export const AUTH_BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL || defaultApiUrl()
).replace(/\/+$/, '');

const UNREACHABLE = 'Couldn’t reach the server. Check your connection and try again.';

export function getAuthErrorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === 'object') {
    const record = error as { message?: unknown; status?: unknown };
    if (
      typeof record.message === 'string' &&
      /failed to fetch|network request failed|load failed|networkerror/i.test(record.message)
    ) {
      return UNREACHABLE;
    }
    if (typeof record.message === 'string' && record.message.trim()) {
      return record.message;
    }
    if (record.status === 0 || record.status === undefined) {
      return UNREACHABLE;
    }
  }
  if (error instanceof TypeError) {
    return UNREACHABLE;
  }
  return fallback;
}
