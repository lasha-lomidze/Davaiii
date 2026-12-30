import { expoClient } from '@better-auth/expo/client';
import { createAuthClient } from 'better-auth/react';
import * as SecureStore from 'expo-secure-store';

import { AUTH_BASE_URL, AUTH_SCHEME, AUTH_STORAGE_PREFIX } from '@/lib/auth-config';
import { tunnelFetch } from '@/lib/tunnel-fetch';

/** Native Better Auth client (iOS / Android) backed by expo-secure-store. */
export const authClient = createAuthClient({
  baseURL: AUTH_BASE_URL,
  fetchOptions: __DEV__ ? { customFetchImpl: tunnelFetch } : undefined,
  plugins: [
    expoClient({
      scheme: AUTH_SCHEME,
      storagePrefix: AUTH_STORAGE_PREFIX,
      storage: SecureStore,
    }),
  ],
});

export const { getSession, signIn, signUp, signOut, useSession } = authClient;
