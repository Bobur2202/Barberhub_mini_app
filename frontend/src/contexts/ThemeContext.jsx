import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const ThemeContext = createContext(null);

function syncTelegramCssVars(tg) {
  if (!tg || typeof document === 'undefined') return;
  const root = document.documentElement;
  const tp = tg.themeParams || {};
  if (tp.bg_color) root.style.setProperty('--tg-bg-color', tp.bg_color);
  if (tp.text_color) root.style.setProperty('--tg-text-color', tp.text_color);
  if (tp.hint_color) root.style.setProperty('--tg-hint-color', tp.hint_color);
  if (tp.button_color) root.style.setProperty('--tg-button-color', tp.button_color);
  if (tp.button_text_color) root.style.setProperty('--tg-button-text-color', tp.button_text_color);
  if (tp.secondary_bg_color) root.style.setProperty('--tg-secondary-bg-color', tp.secondary_bg_color);

  const safe = tg.contentSafeAreaInset || tg.safeAreaInset;
  if (safe) {
    if (typeof safe.top === 'number') root.style.setProperty('--safe-area-top', `${safe.top}px`);
    if (typeof safe.bottom === 'number') root.style.setProperty('--safe-area-bottom', `${safe.bottom}px`);
  }
}

export function ThemeProvider({ children }) {
  const [isDarkMode, setIsDarkMode] = useState(false);

  const applyThemeMode = useCallback((isDark) => {
    setIsDarkMode(isDark);
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      root.style.setProperty('--tg-bg-color', '#090D16');
      root.style.setProperty('--tg-text-color', '#F8FAFC');
      root.style.setProperty('--tg-secondary-bg-color', '#131B2A');
      if (window.Telegram?.WebApp) {
        if (window.Telegram.WebApp.setHeaderColor) window.Telegram.WebApp.setHeaderColor('#090D16');
        if (window.Telegram.WebApp.setBackgroundColor) window.Telegram.WebApp.setBackgroundColor('#090D16');
      }
    } else {
      root.classList.remove('dark');
      root.style.setProperty('--tg-bg-color', '#F8FAFC');
      root.style.setProperty('--tg-text-color', '#0F172A');
      root.style.setProperty('--tg-secondary-bg-color', '#FFFFFF');
      if (window.Telegram?.WebApp) {
        if (window.Telegram.WebApp.setHeaderColor) window.Telegram.WebApp.setHeaderColor('#0F172A');
        if (window.Telegram.WebApp.setBackgroundColor) window.Telegram.WebApp.setBackgroundColor('#F8FAFC');
      }
    }
  }, []);

  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    if (tg) {
      tg.ready();
      tg.expand();
      syncTelegramCssVars(tg);
    }

    const currentIsDark =
      tg?.colorScheme === 'dark' ||
      (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    applyThemeMode(currentIsDark);

    const handleTgThemeChange = () => {
      const dark = window.Telegram?.WebApp?.colorScheme === 'dark';
      applyThemeMode(dark);
      syncTelegramCssVars(window.Telegram?.WebApp);
    };

    if (tg?.onEvent) {
      tg.onEvent('themeChanged', handleTgThemeChange);
    }

    const mediaQuery = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');
    const handleMediaChange = (e) => {
      if (!window.Telegram?.WebApp?.colorScheme) {
        applyThemeMode(e.matches);
      }
    };
    if (mediaQuery?.addEventListener) {
      mediaQuery.addEventListener('change', handleMediaChange);
    }

    return () => {
      if (tg?.offEvent) {
        tg.offEvent('themeChanged', handleTgThemeChange);
      }
      if (mediaQuery?.removeEventListener) {
        mediaQuery.removeEventListener('change', handleMediaChange);
      }
    };
  }, [applyThemeMode]);

  const toggleTheme = useCallback(() => {
    applyThemeMode(!isDarkMode);
  }, [applyThemeMode, isDarkMode]);

  return (
    <ThemeContext.Provider value={{ isDarkMode, applyThemeMode, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
