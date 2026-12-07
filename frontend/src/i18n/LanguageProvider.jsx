'use client';
/**
 * English / Bangla switch for the whole frontend.
 *
 *   const { lang, setLang, t } = useLanguage();
 *   t('nav.findParking')                     → "Find parking" | "পার্কিং খুঁজুন"
 *   t('bookings.count', { count: 3 })        → interpolates {count}
 *   t('some.key', 'Fallback text')           → used when the key is missing
 *
 * Missing Bangla keys fall back to English, then to the fallback, then to the
 * key itself, so a half-translated screen never shows a blank.
 * The choice is kept in localStorage ('ps.lang') and mirrored on <html lang>,
 * which drives the Bangla type rules in globals.css.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import en from '../../locales/en.json';
import bn from '../../locales/bn.json';

const DICTIONARIES = { en, bn };
export const LANGUAGES = ['en', 'bn'];
const STORAGE_KEY = 'ps.lang';

function lookup(dict, key) {
  return key.split('.').reduce((node, part) => (node && typeof node === 'object' ? node[part] : undefined), dict);
}

function interpolate(text, vars) {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (m, name) => (vars[name] !== undefined && vars[name] !== null ? String(vars[name]) : m));
}

function translate(lang, key, fallbackOrVars, maybeVars) {
  const fallback = typeof fallbackOrVars === 'string' ? fallbackOrVars : undefined;
  const vars = typeof fallbackOrVars === 'object' ? fallbackOrVars : maybeVars;
  const found = lookup(DICTIONARIES[lang], key) ?? lookup(DICTIONARIES.en, key);
  const text = typeof found === 'string' ? found : fallback ?? key;
  return interpolate(text, vars);
}

const LanguageContext = createContext({
  lang: 'en',
  setLang: () => {},
  t: (key, fallbackOrVars, vars) => translate('en', key, fallbackOrVars, vars),
});

export function LanguageProvider({ children }) {
  // Always render English first so server and client HTML match, then switch.
  const [lang, setLangState] = useState('en');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (LANGUAGES.includes(saved)) setLangState(saved);
    } catch {
      /* private mode: stay on English */
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next) => {
    if (!LANGUAGES.includes(next)) return;
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
  }, []);

  const t = useCallback((key, fallbackOrVars, vars) => translate(lang, key, fallbackOrVars, vars), [lang]);
  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

/** "45 min", "2 hr 30 min" / "২ ঘণ্টা ৩০ মিনিট"-style durations through t(). Digits stay Latin. */
export function formatDurationT(minutes, t) {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (!h) return t('duration.min', { m });
  return m ? t('duration.hrMin', { h, m }) : t('duration.hr', { h });
}

export function useLanguage() {
  return useContext(LanguageContext);
}
