import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const ThemeContext = createContext(null);
const THEME_STORAGE_KEY = 'barberhub_theme_manual';
const LIGHT_BG_HEX = '#F8FAFC';
const DARK_BG_HEX = '#0B1120';

function updateMetaThemeColor(hexColor) {
  if (typeof document === 'undefined') return;
  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute('name', 'theme-color');
    document.head.appendChild(meta);
  }
  meta.setAttribute('content', hexColor);
}

function syncTelegramCssVars(tg) {
  if (!tg || typeof document === 'undefined') return;
  const root = document.documentElement;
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
    const bgHex = isDark ? DARK_BG_HEX : LIGHT_BG_HEX;
    root.classList.toggle('dark', isDark);
    updateMetaThemeColor(bgHex);
    const tg = window.Telegram?.WebApp;
    if (tg) {
      if (tg.setHeaderColor) tg.setHeaderColor(bgHex);
      if (tg.setBackgroundColor) tg.setBackgroundColor(bgHex);
      if (tg.setBottomBarColor) tg.setBottomBarColor(bgHex);
    }
  }, []);

  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    if (tg) {
      tg.ready();
      tg.expand();
      syncTelegramCssVars(tg);
    }

    let savedChoice = null;
    try {
      savedChoice = localStorage.getItem(THEME_STORAGE_KEY);
    } catch {
      savedChoice = null;
    }

    const currentIsDark =
      savedChoice === 'dark'
        ? true
        : savedChoice === 'light'
          ? false
          : tg?.colorScheme === 'dark' ||
            (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    applyThemeMode(currentIsDark);

    const handleTgThemeChange = () => {
      try {
        if (localStorage.getItem(THEME_STORAGE_KEY)) return;
      } catch {
        // ignore storage errors
      }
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
    const nextDark = !isDarkMode;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
    applyThemeMode(nextDark);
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
