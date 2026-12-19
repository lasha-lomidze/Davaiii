import { File, Paths } from 'expo-file-system';

/** Native: the chosen language lives in a small file, read synchronously at startup. */
const file = () => new File(Paths.document, 'davaiii-language.json');

export function readStoredLanguage(): string | null {
  try {
    const f = file();
    return f.exists ? f.textSync() : null;
  } catch {
    return null;
  }
}

export function writeStoredLanguage(value: string) {
  try {
    const f = file();
    if (!f.exists) f.create();
    f.writeSync(value);
  } catch {
    // Not persisted; the choice still holds for this session.
  }
}
