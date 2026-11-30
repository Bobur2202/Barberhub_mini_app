import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  getBarberByTelegramMe,
  deleteBarberAccount,
  checkSuperAdminAccess,
} from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [userRole, setUserRole] = useState(null); // null | 'client' | 'barber'
  const [currentBarberProfile, setCurrentBarberProfile] = useState(null);
  const [isSuperAdminUser, setIsSuperAdminUser] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  const hasTelegramAuth = Boolean(
    typeof window !== 'undefined' && window.Telegram?.WebApp?.initData
  );

  useEffect(() => {
    let active = true;
    async function restoreAuthAndRole() {
      if (!hasTelegramAuth) {
        if (active) setAuthReady(true);
        return;
      }

      try {
        const adminRes = await checkSuperAdminAccess();
        if (active) setIsSuperAdminUser(Boolean(adminRes?.is_super_admin));
      } catch {
        if (active) setIsSuperAdminUser(false);
      }

      try {
        const found = await getBarberByTelegramMe();
        if (active && found) {
          setUserRole('barber');
          setCurrentBarberProfile(found);
        }
      } catch (e) {
        console.warn('[Auth] Usta profilini tekshirishda ogohlantirish:', e);
      } finally {
        if (active) setAuthReady(true);
      }
    }
    restoreAuthAndRole();
    return () => {
      active = false;
    };
  }, [hasTelegramAuth]);

  const logout = useCallback(() => {
    setUserRole(null);
    setCurrentBarberProfile(null);
  }, []);

  const deleteAccount = useCallback(async () => {
    if (currentBarberProfile?.id) {
      await deleteBarberAccount(currentBarberProfile.id);
    }
    setUserRole(null);
    setCurrentBarberProfile(null);
  }, [currentBarberProfile?.id]);

  return (
    <AuthContext.Provider
      value={{
        userRole,
        setUserRole,
        currentBarberProfile,
        setCurrentBarberProfile,
        isSuperAdminUser,
        hasTelegramAuth,
        authReady,
        logout,
        deleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
