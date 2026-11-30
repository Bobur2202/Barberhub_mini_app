import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { defaultTranslation, loadTranslation } from '../i18n/translations';
import { updateUserLanguageBackend, getUserLanguageBackend } from '../services/api';

const LangContext = createContext(null);

function detectInitialLang() {
  if (typeof window === 'undefined') return 'uz';
  const params = new URLSearchParams(window.location.search);
  const urlLang = params.get('lang');
  if (urlLang && ['uz', 'ru', 'en'].includes(urlLang)) {
    try {
      localStorage.setItem('barberhub_lang', urlLang);
    } catch {}
    return urlLang;
  }
  try {
    const saved = localStorage.getItem('barberhub_lang');
    if (saved && ['uz', 'ru', 'en'].includes(saved)) return saved;
  } catch {}
  const tgCode = (window.Telegram?.WebApp?.initDataUnsafe?.user?.language_code || '').toLowerCase();
  if (tgCode.startsWith('ru')) return 'ru';
  if (tgCode.startsWith('en')) return 'en';
  return 'uz';
}

export function LangProvider({ children }) {
  const [lang, setLangState] = useState(detectInitialLang);
  const [t, setT] = useState(defaultTranslation);

  useEffect(() => {
    let active = true;
    loadTranslation(lang).then((loaded) => {
      if (active && loaded) setT(loaded);
    });
    return () => {
      active = false;
    };
  }, [lang]);

  useEffect(() => {
    const hasTelegramAuth = Boolean(
      typeof window !== 'undefined' && window.Telegram?.WebApp?.initData
    );
    if (!hasTelegramAuth) return;

    const params = new URLSearchParams(window.location.search);
    if (!params.get('lang')) {
      getUserLanguageBackend()
        .then((remoteLang) => {
          if (remoteLang && ['uz', 'ru', 'en'].includes(remoteLang)) {
            setLangState(remoteLang);
            try {
              localStorage.setItem('barberhub_lang', remoteLang);
            } catch {}
          }
        })
        .catch(() => {});
    }

    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('lang')) {
        url.searchParams.delete('lang');
        window.history.replaceState({}, '', url.pathname + (url.search ? url.search : '') + url.hash);
      }
    } catch {}
  }, []);

  const setLang = useCallback((newLang) => {
    if (!['uz', 'ru', 'en'].includes(newLang)) return;
    setLangState(newLang);
    try {
      localStorage.setItem('barberhub_lang', newLang);
    } catch {}
    updateUserLanguageBackend(newLang);
  }, []);

  return (
    <LangContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LangContext.Provider>
  );
}

export function useLang() {
  return useContext(LangContext);
}
