import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [isDarkMode, setIsDarkMode] = useState(false);

  const applyThemeMode = useCallback((isDark) => {
    setIsDarkMode(isDark);
    if (isDark) {
      document.documentElement.classList.add('dark');
      if (window.Telegram?.WebApp) {
        if (window.Telegram.WebApp.setHeaderColor) window.Telegram.WebApp.setHeaderColor('#090D16');
        if (window.Telegram.WebApp.setBackgroundColor) window.Telegram.WebApp.setBackgroundColor('#090D16');
      }
    } else {
      document.documentElement.classList.remove('dark');
      if (window.Telegram?.WebApp) {
        if (window.Telegram.WebApp.setHeaderColor) window.Telegram.WebApp.setHeaderColor('#0F172A');
        if (window.Telegram.WebApp.setBackgroundColor) window.Telegram.WebApp.setBackgroundColor('#F8FAFC');
      }
    }
  }, []);

  useEffect(() => {
    if (window.Telegram?.WebApp) {
      const tg = window.Telegram.WebApp;
      tg.ready();
      tg.expand();
    }

    const currentIsDark =
      window.Telegram?.WebApp?.colorScheme === 'dark' ||
      (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    applyThemeMode(currentIsDark);

    const handleTgThemeChange = () => {
      const dark = window.Telegram?.WebApp?.colorScheme === 'dark';
      applyThemeMode(dark);
    };

    if (window.Telegram?.WebApp?.onEvent) {
      window.Telegram.WebApp.onEvent('themeChanged', handleTgThemeChange);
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
