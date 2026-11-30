import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getPlatformSettings } from '../services/api';

const PlatformSettingsContext = createContext(null);

export function PlatformSettingsProvider({ children }) {
  const [platformSettings, setPlatformSettings] = useState(null);

  const refreshSettings = useCallback(() => {
    getPlatformSettings()
      .then((settings) => {
        if (settings) setPlatformSettings(settings);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  return (
    <PlatformSettingsContext.Provider value={{ platformSettings, setPlatformSettings, refreshSettings }}>
      {children}
    </PlatformSettingsContext.Provider>
  );
}

export function usePlatformSettings() {
  return useContext(PlatformSettingsContext);
}
