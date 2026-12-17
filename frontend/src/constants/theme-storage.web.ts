/** Web keeps its theme in localStorage and CSS variables (see hooks/use-color-mode.ts). */
export type StoredTheme = { mode: 'light' | 'dark'; switchedAt?: number };

export function readStoredTheme(): StoredTheme {
  return { mode: 'light' };
}

export function writeStoredTheme(_value: StoredTheme) {}
