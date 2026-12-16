import { getLocales } from 'expo-localization';
import { useSQLiteContext } from 'expo-sqlite';
import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from 'react';

import { getSetting, setSetting } from './db';
import { en, type Key, MONTHS, si } from './strings';

export type Lang = 'en' | 'si';
export type T = (key: Key, vars?: Record<string, string | number>) => string;

export function translate(lang: Lang): T {
  const table = lang === 'si' ? si : en;
  return (key, vars) => table[key].replace(/\{(\w+)\}/g, (_, name) => String(vars?.[name] ?? ''));
}

interface I18n {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: T;
  formatDay: (day: string) => string;
}

const Context = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [lang, setLangState] = useState<Lang | null>(null);

  useEffect(() => {
    const fallback: Lang = getLocales()[0]?.languageCode === 'si' ? 'si' : 'en';
    getSetting(db, 'lang')
      .then((saved) => setLangState(saved === 'si' || saved === 'en' ? saved : fallback))
      .catch(() => setLangState(fallback));
  }, [db]);

  const value = useMemo<I18n | null>(
    () =>
      lang && {
        lang,
        t: translate(lang),
        setLang: (next) => {
          setLangState(next);
          setSetting(db, 'lang', next).catch(console.warn);
        },
        formatDay: (day) => {
          const [y, m, d] = day.split('-').map(Number);
          return lang === 'si' ? `${y} ${MONTHS.si[m - 1]} ${d}` : `${d} ${MONTHS.en[m - 1]} ${y}`;
        },
      },
    [db, lang],
  );

  return value && <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useI18n() {
  const value = useContext(Context);
  if (!value) throw new Error('useI18n must be used inside I18nProvider');
  return value;
}
