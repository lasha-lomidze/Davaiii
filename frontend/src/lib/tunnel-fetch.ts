/**
 * Development only. `expo start --tunnel` removes the Cookie header from requests, so the backend
 * never sees who is signed in. Send the session under another name as well; the backend turns it
 * back into a cookie (see `restoreTunnelCookie` in backend/src/server.ts).
 */
export const tunnelFetch: typeof fetch = (input, init) => {
  const headers = new Headers(init?.headers);
  const cookie = headers.get('cookie');
  if (cookie) headers.set('x-dev-cookie', cookie);
  return fetch(input, { ...init, headers });
};
