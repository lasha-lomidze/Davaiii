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
 * Development: on a phone "localhost" is the phone itself, so call the address the app was loaded
 * from. The Expo dev server passes /api on to the backend (see metro.config.js).
 */
function defaultApiUrl() {
  if (__DEV__ && Platform.OS === 'web' && typeof window !== 'undefined') {
    const { hostname, origin } = window.location;
    if (hostname !== 'localhost') return origin;
  }
  if (__DEV__ && Platform.OS !== 'web') {
    const host = Constants.expoConfig?.hostUri?.split('/')[0];
    // On Wi-Fi the address has a port and is plain http. A tunnel has no port and redirects to https.
    if (host) return `${/:\d+$/.test(host) ? 'http' : 'https'}://${host}`;
  }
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
