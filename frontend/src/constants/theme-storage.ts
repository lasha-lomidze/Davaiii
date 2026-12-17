import { File, Paths } from 'expo-file-system';

/**
 * Native theme preference, read synchronously while the JS bundle starts so every StyleSheet is
 * built with the right palette. (Styles are frozen once created, so a switch reloads the bundle.)
 */
export type StoredTheme = { mode: 'light' | 'dark'; switchedAt?: number };

const file = () => new File(Paths.document, 'davaiii-theme.json');

export function readStoredTheme(): StoredTheme {
  try {
    const f = file();
    if (!f.exists) return { mode: 'light' };
    const raw = JSON.parse(f.textSync()) as Partial<StoredTheme>;
    return { mode: raw.mode === 'dark' ? 'dark' : 'light', switchedAt: typeof raw.switchedAt === 'number' ? raw.switchedAt : undefined };
  } catch {
    return { mode: 'light' };
  }
}

export function writeStoredTheme(value: StoredTheme) {
  try {
    const f = file();
    if (!f.exists) f.create();
    f.writeSync(JSON.stringify(value));
  } catch {
    // Not persisted; the app simply stays in its current theme.
  }
}
