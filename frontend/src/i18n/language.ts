import { createPersistedStore } from '@/hooks/create-store';
import { readStoredLanguage, writeStoredLanguage } from '@/i18n/language-storage';
import { translate } from '@/i18n/translate';

export type Language = 'ka' | 'en';

export const DEFAULT_LANGUAGE: Language = 'ka';

const isLanguage = (v: unknown): v is Language => v === 'ka' || v === 'en';

const stored = readStoredLanguage();
const store = createPersistedStore<Language>(
  'davai.language',
  isLanguage(stored) ? stored : DEFAULT_LANGUAGE,
  (raw) => (isLanguage(raw) ? raw : null),
);

// Named like a hook so the React Compiler treats it as one (a bare `.use()` call can get memoized away).
export const useLanguage = store.use;

export function setLanguage(language: Language) {
  store.set(language);
  writeStoredLanguage(language);
}

/** Translate into the current language. For event handlers; while rendering, use `useT`. */
export const t = (text: string) => (store.get() === 'ka' ? translate(text) : text);

const identity = (text: string) => text;

/** Translator for strings used outside <Text>, e.g. the tab title. Re-renders on language change. */
export function useT() {
  return useLanguage() === 'ka' ? translate : identity;
}
