import { createAuthClient } from 'better-auth/react';

import { AUTH_BASE_URL } from '@/lib/auth-config';

/** Web Better Auth client using standard browser cookies (credentials included). */
export const authClient = createAuthClient({
  baseURL: AUTH_BASE_URL,
  fetchOptions: {
    credentials: 'include',
  },
});

export const { getSession, signIn, signUp, signOut, useSession } = authClient;
