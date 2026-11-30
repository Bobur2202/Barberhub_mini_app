import React, { useState, useEffect } from 'react';
import { Scissors, Calendar, Crown, Sparkles, ExternalLink } from 'lucide-react';
import { translations } from './i18n/translations';
import { getBarberByTelegramMe, getBarberById, deleteBarberAccount, checkSuperAdminAccess, getPlatformSettings, updateUserLanguageBackend, getUserLanguageBackend } from './services/api';
import { openExternalUrl } from './utils/openExternalUrl';
import HeaderBar from './components/HeaderBar';
import SplashScreen from './pages/SplashScreen';
import RoleSelectionScreen from './pages/RoleSelectionScreen';
import BarberRegisterScreen from './pages/BarberRegisterScreen';
import CatalogScreen from './pages/CatalogScreen';
import BarberProfileScreen from './pages/BarberProfileScreen';
import DateTimeScreen from './pages/DateTimeScreen';
import ConfirmScreen from './pages/ConfirmScreen';
import AdminDashboardScreen from './pages/AdminDashboardScreen';
import ClientAppointmentsScreen from './pages/ClientAppointmentsScreen';
import SuperAdminScreen from './pages/SuperAdminScreen';
import AiHairstyleAdvisorScreen from './pages/AiHairstyleAdvisorScreen';

export default function App() {
  // Application State - Tilni eslab qolish (standart: O'zbek tili 'uz')
  const [lang, setLang] = useState(() => {
    let urlLang = null;
    try {
      const params = new URLSearchParams(window.location.search);
      const q = params.get('lang');
      if (q && ['uz', 'ru', 'en'].includes(q)) {
        urlLang = q;
      }
    } catch (e) {}

    // Agar URL da til ko'rsatilgan bo'lsa (masalan botdan tanlanganda)
    if (urlLang) {
      localStorage.setItem('barberhub_lang', urlLang);
      localStorage.setItem('barberhub_lang_fixed_v1', 'true');
      return urlLang;
    }

    const saved = localStorage.getItem('barberhub_lang');

    // Avvalgi xatolik tufayli 'en' saqlanib qolgan bo'lsa, asosiy 'uz' ga tuzatish
    const hasFixed = localStorage.getItem('barberhub_lang_fixed_v1');
    if (!hasFixed) {
      localStorage.setItem('barberhub_lang_fixed_v1', 'true');
      if (saved === 'en' || !saved) {
        localStorage.setItem('barberhub_lang', 'uz');
        return 'uz';
      }
    }

    if (saved && ['uz', 'ru', 'en'].includes(saved)) {
      return saved;
    }

    return 'uz';
  });
  
  // Rolni saqlash: 'client' | 'barber' | null (server tomonidan aniqlanadi)
  const [userRole, setUserRole] = useState(null);

  // Ekran qadamlari: agar til avval tanlangan bo'lsa (yoki URL orqali botdan kelsa), splashni o'tkazib yuboramiz!
  const [currentStep, setCurrentStep] = useState(() => {
    let urlLang = null;
    try {
      const params = new URLSearchParams(window.location.search);
      const q = params.get('lang');
      if (q && ['uz', 'ru', 'en'].includes(q)) {
        urlLang = q;
      }
    } catch (e) {}

    const savedLang = urlLang || localStorage.getItem('barberhub_lang');

    // Agar til hali biror marta ham tanlanmagan bo'lsa (birinchi marta kirish)
    if (!savedLang) {
      return 'splash';
    }
    return 'role_select';
  });
  
  const [selectedBarber, setSelectedBarber] = useState(null);
  const [selectedService, setSelectedService] = useState(null);
  const [selectedDateTime, setSelectedDateTime] = useState(null);

  const [isSuperAdminUser, setIsSuperAdminUser] = useState(false);
  const [platformSettings, setPlatformSettings] = useState(null);
  const isDevMock = import.meta.env.DEV && Boolean(import.meta.env.VITE_DEV_MOCK_USER);
  const hasTelegramAuth = (typeof window !== 'undefined' && Boolean(window.Telegram?.WebApp?.initData)) || isDevMock;

  // Mijozning navbatlari va tarixi
  const [clientAppointments, setClientAppointments] = useState(() => {
    const saved = localStorage.getItem('barberhub_client_appointments');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return [
      {
        id: 'apt-sample-1',
        barber_id: 'barber-2',
        barber_name: 'Sardor Karimov',
        barber_avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=250',
        barber_phone: '+998 90 999 88 77',
        service_name: 'Soch kesish va turmaklash',
        price: 60000,
        date_str: '20-Noyabr, Juma',
        time_slot: '15:30',
        status: 'accepted',
        reviewed: false,
        created_at: '2026-11-18 14:00'
      },
      {
        id: 'apt-sample-2',
        barber_id: 'barber-1',
        barber_name: 'Azizbek Rustamov',
        barber_avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250',
        barber_phone: '+998 90 123 45 67',
        service_name: 'Soch va soqol kompleks',
        price: 80000,
        date_str: '15-Noyabr, Yakshanba',
        time_slot: '11:00',
        status: 'completed',
        reviewed: false,
        created_at: '2026-11-15 10:00'
      }
    ];
  });

  const activeAppointmentsCount = clientAppointments.filter(
    (a) => a.status === 'pending' || a.status === 'accepted'
  ).length;

  const upcomingTodayApt = clientAppointments.find((a) => a.status === 'accepted' || a.status === 'pending') || null;
  const lastAppointment = clientAppointments.find((a) => a.status === 'completed') || clientAppointments[0] || null;

  const [currentBarberProfile, setCurrentBarberProfile] = useState(() => {
    const saved = localStorage.getItem('barberhub_barber_profile');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return null;
  });

  const t = translations[lang] || translations.uz;

  // 🌙 Telegram Avtomatik Tungi / Kunduzgi Rejim (Auto Dark/Light Theme)
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const saved = localStorage.getItem('barberhub_theme');
    if (saved) return saved === 'dark';
    if (typeof window !== 'undefined') {
      const tgScheme = window.Telegram?.WebApp?.colorScheme;
      if (tgScheme) return tgScheme === 'dark';
      return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  const applyThemeMode = (dark) => {
    setIsDarkMode(dark);
    localStorage.setItem('barberhub_theme', dark ? 'dark' : 'light');
    if (dark) {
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
  };

  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [appToast, setAppToast] = useState(null);

  const showAppToast = (message) => {
    setAppToast(message);
    setTimeout(() => setAppToast(null), 4500);
  };

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const handleToggleTheme = () => {
    applyThemeMode(!isDarkMode);
  };

  // Telegram WebApp Initialization va Telegram ID orqali ustani tiklash
  useEffect(() => {
    if (window.Telegram?.WebApp) {
      const tg = window.Telegram.WebApp;
      tg.ready();
      tg.expand();
    }

    // Initial theme check & apply
    const currentIsDark = window.Telegram?.WebApp?.colorScheme === 'dark' || 
      (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    applyThemeMode(currentIsDark);

    // Telegram mavzu o'zgarganda avtomatik moslashish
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

    // Serverdan foydalanuvchi roli (usta yoki mijoz) va Super Admin huquqini token orqali tekshirish
    async function restoreAuthAndRole() {
      if (!hasTelegramAuth) return;

      try {
        const adminRes = await checkSuperAdminAccess();
        setIsSuperAdminUser(Boolean(adminRes?.is_super_admin));
      } catch (e) {
        setIsSuperAdminUser(false);
      }

      try {
        const found = await getBarberByTelegramMe();
        if (found) {
          setUserRole('barber');
          setCurrentBarberProfile(found);
          setCurrentStep((prev) => (prev === 'role_select' ? 'admin' : prev));
        }
      } catch (e) {
        console.warn('[Auth] Usta profilini tekshirishda ogohlantirish:', e);
      }
    }
    restoreAuthAndRole();
    getPlatformSettings()
      .then((settings) => {
        if (settings) setPlatformSettings(settings);
      })
      .catch(() => {});

    // Foydalanuvchining botda tanlagan tilini backenddan olib sinxronlash
    const syncUserLanguage = async () => {
      if (!hasTelegramAuth) return;
      try {
        const params = new URLSearchParams(window.location.search);
        if (!params.get('lang')) {
          const remoteLang = await getUserLanguageBackend();
          if (remoteLang && ['uz', 'ru', 'en'].includes(remoteLang)) {
            setLang(remoteLang);
            localStorage.setItem('barberhub_lang', remoteLang);
          }
        }
      } catch (e) {
        console.warn('Tilni backenddan sinxronlashda xatolik:', e);
      }
    };
    syncUserLanguage();

    // URL dagi ?lang= parametrini xotiraga olgach, toza URL holatiga keltirish
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('lang')) {
        url.searchParams.delete('lang');
        window.history.replaceState({}, '', url.pathname + (url.search ? url.search : '') + url.hash);
      }
    } catch (e) {}
  }, []);

  // 1. Splash ekranda til tanlanganda
  const handleSelectLanguage = (selectedLang) => {
    setLang(selectedLang);
    localStorage.setItem('barberhub_lang', selectedLang);
    localStorage.setItem('barberhub_lang_fixed_v1', 'true');
    updateUserLanguageBackend(selectedLang);

    if (userRole === 'barber') {
      setCurrentStep('admin');
    } else if (userRole === 'client') {
      setCurrentStep('catalog');
    } else {
      setCurrentStep('role_select');
    }
  };

  // HeaderBar'dan til o'zgartirilganda ham xotiraga va backendga saqlab boriladi
  const handleSetLang = (newLang) => {
    setLang(newLang);
    localStorage.setItem('barberhub_lang', newLang);
    localStorage.setItem('barberhub_lang_fixed_v1', 'true');
    updateUserLanguageBackend(newLang);
  };

  // 2. Rol tanlanganda
  const handleSelectRole = (role) => {
    if (role === 'client') {
      setUserRole('client');
      setCurrentStep('catalog');
    } else if (role === 'barber') {
      if (currentBarberProfile) {
        setUserRole('barber');
        setCurrentStep('admin');
      } else {
        setCurrentStep('barber_register');
      }
    } else if (role === 'super_admin' && isSuperAdminUser) {
      setCurrentStep('super_admin');
    }
  };

  // 3. Usta muvaffaqiyatli ro'yxatdan o'tganda
  const handleBarberRegisterSuccess = (newBarber) => {
    setUserRole('barber');
    setCurrentBarberProfile(newBarber);
    setCurrentStep('admin');
  };

  // 4. Rolni qayta o'zgartirish
  const handleSwitchRole = () => {
    const nextRole = userRole === 'barber' ? 'client' : 'barber';
    setUserRole(nextRole);
    if (nextRole === 'barber') {
      setCurrentStep(currentBarberProfile ? 'admin' : 'barber_register');
    } else {
      setCurrentStep('catalog');
    }
  };

  // 4. Usta hisobidan chiqish (Log Out)
  const handleLogout = () => {
    setUserRole(null);
    setCurrentBarberProfile(null);
    setCurrentStep('role_select');
  };

  // 5. Usta akkauntini butunlay o'chirish (Delete Account)
  const handleDeleteAccount = async () => {
    if (currentBarberProfile?.id) {
      await deleteBarberAccount(currentBarberProfile.id);
    }
    setUserRole(null);
    setCurrentBarberProfile(null);
    setCurrentStep('role_select');
  };

  // 6. Mijoz oqimi (Navigation)
  const handleSelectBarber = (barber) => {
    setSelectedBarber(barber);
    setCurrentStep('profile');
  };

  const handleSelectBarberWithStyle = async (barber, hairstyle) => {
    let fullBarber = barber;
    if (!fullBarber?.services?.length && barber?.id) {
      try {
        fullBarber = await getBarberById(barber.id);
      } catch (err) {
        fullBarber = barber;
      }
    }
    setSelectedBarber(fullBarber);

    const matchingService = fullBarber.services?.find((s) =>
      s.name.toLowerCase().includes('soch') || s.name.toLowerCase().includes('kesish')
    ) || fullBarber.services?.[0] || {
      id: `ai-svc-${hairstyle?.id || 'style'}`,
      name: hairstyle?.uz_name || hairstyle?.name || 'Soch kesish va turmaklash',
      price: barber.price || fullBarber.starting_price || 60000,
      duration: '45 daq',
      note: `AI Maslahat: ${hairstyle?.name || ''}`
    };

    setSelectedService(matchingService);
    setCurrentStep('datetime');
  };

  const handleContinueFromProfile = (service) => {
    setSelectedService(service);
    setCurrentStep('datetime');
  };

  const handleContinueFromDateTime = (dateTime) => {
    setSelectedDateTime(dateTime);
    setCurrentStep('confirm');
  };

  // 1-Bosishda Qayta Yozilish (Quick Re-book)
  const handleQuickRebook = async (apt) => {
    if (!apt) return;
    const bId = apt.barber_id || apt.barberId;
    if (!bId) return;
    try {
      const foundBarber = await getBarberById(bId);
      const sName = apt.service_name || apt.serviceName;
      const foundService = foundBarber.services?.find((s) => s.name === sName) || foundBarber.services?.[0] || {
        id: 's-rebook',
        name: sName || 'Soch kesish va turmaklash',
        price: apt.price || foundBarber.starting_price || foundBarber.startingPrice || 50000,
        duration: '40 daq'
      };
      setSelectedBarber(foundBarber);
      setSelectedService(foundService);
      setCurrentStep('datetime');
    } catch (err) {
      showAppToast(
        err?.message ||
          (lang === 'ru'
            ? 'Не удалось загрузить данные мастера'
            : lang === 'en'
            ? 'Failed to load barber details'
            : "Usta ma'lumotlarini yuklab bo'lmadi")
      );
    }
  };

  const handleBookingSuccess = (newAppointment, nextDestination = 'catalog') => {
    if (newAppointment) {
      const updated = [newAppointment, ...clientAppointments];
      setClientAppointments(updated);
      localStorage.setItem('barberhub_client_appointments', JSON.stringify(updated));
    }
    setSelectedService(null);
    setSelectedDateTime(null);
    if (nextDestination === 'appointments') {
      setCurrentStep('my_appointments');
    } else {
      setCurrentStep('catalog');
    }
  };

  const handleUpdateClientAppointments = (updated) => {
    setClientAppointments(updated);
    localStorage.setItem('barberhub_client_appointments', JSON.stringify(updated));
  };

  // 🔒 Telegram tashqarisidan ochilganda (initData yo'q bo'lsa) Telegram botga yo'naltirish ekrani
  if (!hasTelegramAuth) {
    const botUsername = (import.meta.env.VITE_BOT_USERNAME || 'BarberHubLiveUzBot').replace('@', '');
    const botUrl = `https://t.me/${botUsername}`;
    return (
      <div className="min-h-screen bg-[#0B1120] text-white flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto">
        <div className="w-16 h-16 rounded-3xl bg-amber-400/15 text-amber-400 flex items-center justify-center mb-4 border border-amber-400/30 shadow-lg">
          <Scissors className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-black mb-2">
          {lang === 'ru'
            ? 'Откройте приложение в Telegram'
            : lang === 'en'
            ? 'Open this app from Telegram'
            : 'Ilovani Telegram orqali oching'}
        </h2>
        <p className="text-sm text-slate-300 mb-6 leading-relaxed max-w-xs">
          {lang === 'ru'
            ? 'Для безопасной авторизации и записи к барберу запустите Mini App через нашего Telegram-бота.'
            : lang === 'en'
            ? 'For secure authentication and booking, please launch this Mini App from our Telegram bot.'
            : 'Xavfsiz avtorizatsiya va navbat olish uchun ilovani rasmiy Telegram botimiz orqali ishga tushiring.'}
        </p>
        <button
          type="button"
          onClick={() => openExternalUrl(botUrl)}
          className="w-full max-w-xs py-3.5 px-5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold rounded-2xl text-sm shadow-lg flex items-center justify-center space-x-2 transition-all active:scale-95 cursor-pointer"
        >
          <span>
            {lang === 'ru'
              ? 'Открыть в Telegram'
              : lang === 'en'
              ? 'Open in Telegram'
              : 'Telegramda ochish'}
          </span>
          <ExternalLink className="w-4 h-4" />
        </button>
      </div>
    );
  }

  // 🔒 Texnik profilaktika tekshiruvi (Maintenance Mode)
  if (platformSettings?.maintenance_mode && !isSuperAdminUser && currentStep !== 'super_admin') {
    return (
      <div className="min-h-screen bg-[#002f57] text-white flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto relative">
        <div
          className="w-16 h-16 rounded-3xl bg-amber-400/20 text-amber-400 flex items-center justify-center mb-4 text-3xl shadow-lg border border-amber-400/30"
          title="Tizim profilaktikada"
        >
          🛠️
        </div>
        <h2 className="text-xl font-black mb-2 text-amber-400">
          Texnik Profilaktika
        </h2>
        <p className="text-sm text-blue-100 mb-6 leading-relaxed max-w-xs">
          {platformSettings.maintenance_message || "Tizimda profilaktika ishlari olib borilmoqda. Tez orada qaytamiz!"}
        </p>
        <div className="space-y-3 w-full max-w-xs">
          <button
            onClick={() => window.location.reload()}
            className="w-full py-3 bg-brand-orange hover:bg-brand-orange-hover text-brand-blue font-extrabold rounded-2xl text-xs shadow-md active:scale-98 transition-all"
          >
            Qayta tekshirish 🔄
          </button>
          {platformSettings.support_telegram && (
            <a
              href={`https://t.me/${platformSettings.support_telegram.replace('@', '')}`}
              target="_blank"
              rel="noreferrer"
              className="block w-full py-2.5 bg-white/10 hover:bg-white/15 text-blue-100 font-bold rounded-2xl text-xs transition-all"
            >
              Adminga yozish ({platformSettings.support_telegram})
            </a>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-sans antialiased text-slate-900">
      {!isOnline && (
        <div className="bg-red-600 text-white text-center text-xs font-bold py-2 px-4 sticky top-0 z-50">
          {lang === 'ru'
            ? 'Нет подключения к интернету. Проверьте сеть.'
            : lang === 'en'
            ? 'You are offline. Check your internet connection.'
            : "Internet aloqasi yo'q. Tarmoqni tekshiring."}
        </div>
      )}
      {appToast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 max-w-sm w-[90%] bg-red-600 text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-lg text-center">
          {appToast}
        </div>
      )}
      {/* Top Header Bar (Faqat splash, role_select, barber_register, super_admin va ai_advisor'dan tashqari ko'rinadi) */}
      {!['splash', 'role_select', 'barber_register', 'super_admin', 'ai_advisor'].includes(currentStep) && (
        <HeaderBar
          lang={lang}
          setLang={handleSetLang}
          t={t}
          userRole={userRole}
          isDarkMode={isDarkMode}
          onToggleTheme={handleToggleTheme}
          onOpenSuperAdmin={isSuperAdminUser ? () => setCurrentStep('super_admin') : null}
        />
      )}

      {/* 1. Splash Screen */}
      {currentStep === 'splash' && (
        <SplashScreen onSelectLanguage={handleSelectLanguage} />
      )}

      {/* 2. Rolni tanlash ekrani (Onboarding) */}
      {currentStep === 'role_select' && (
        <RoleSelectionScreen
          onSelectRole={handleSelectRole}
          t={t}
          lang={lang}
          isSuperAdmin={isSuperAdminUser}
        />
      )}

      {/* 3. Usta ro'yxatdan o'tish ekrani */}
      {currentStep === 'barber_register' && (
        <BarberRegisterScreen
          onRegisterSuccess={handleBarberRegisterSuccess}
          onBack={() => setCurrentStep('role_select')}
          t={t}
          lang={lang}
        />
      )}

      {/* 4. USTA REJIMI: Faqat Usta Admin Paneli ochiladi */}
      {currentStep === 'admin' && (
        <AdminDashboardScreen
          t={t}
          lang={lang}
          currentBarber={currentBarberProfile}
          onUpdateProfile={(updated) => {
            setCurrentBarberProfile(updated);
            localStorage.setItem('barberhub_barber_profile', JSON.stringify(updated));
          }}
          onLogout={handleLogout}
          onDeleteAccount={handleDeleteAccount}
        />
      )}

      {/* 5. MIJOZ REJIMI: Umumiy katalog va navbat olish oqimi */}
      {currentStep === 'catalog' && (
        <CatalogScreen
          t={t}
          lang={lang}
          onSelectBarber={handleSelectBarber}
          onGoToAppointments={() => setCurrentStep('my_appointments')}
          onOpenAiAdvisor={() => setCurrentStep('ai_advisor')}
          activeAppointmentsCount={activeAppointmentsCount}
          upcomingTodayApt={upcomingTodayApt}
          lastAppointment={lastAppointment}
          onQuickRebook={handleQuickRebook}
        />
      )}

      {/* 5.5. 🤖 AI SARTAROSH MASLAHATCHISI (GEMINI AI VISION) */}
      {currentStep === 'ai_advisor' && (
        <AiHairstyleAdvisorScreen
          t={t}
          lang={lang}
          onBack={() => setCurrentStep('catalog')}
          onSelectBarberWithStyle={handleSelectBarberWithStyle}
        />
      )}

      {/* 6. MIJOZNING NAVBATLARI VA TARIXI */}
      {currentStep === 'my_appointments' && (
        <ClientAppointmentsScreen
          appointments={clientAppointments}
          t={t}
          lang={lang}
          onBackToCatalog={() => setCurrentStep('catalog')}
          onUpdateAppointments={handleUpdateClientAppointments}
        />
      )}

      {currentStep === 'profile' && selectedBarber && (
        <BarberProfileScreen
          barber={selectedBarber}
          t={t}
          lang={lang}
          onBack={() => setCurrentStep('catalog')}
          onContinue={handleContinueFromProfile}
        />
      )}

      {currentStep === 'datetime' && selectedBarber && selectedService && (
        <DateTimeScreen
          barber={selectedBarber}
          service={selectedService}
          t={t}
          lang={lang}
          onBack={() => setCurrentStep('profile')}
          onContinue={handleContinueFromDateTime}
        />
      )}

      {currentStep === 'confirm' && selectedBarber && selectedService && selectedDateTime && (
        <ConfirmScreen
          barber={selectedBarber}
          service={selectedService}
          dateTime={selectedDateTime}
          t={t}
          lang={lang}
          onBack={() => setCurrentStep('datetime')}
          onBookingSuccess={handleBookingSuccess}
        />
      )}

      {/* 7. PLATFORMA EGASI: SUPER ADMIN PANELI */}
      {currentStep === 'super_admin' && isSuperAdminUser && (
        <SuperAdminScreen
          t={t}
          onOpenClientView={() => {
            setUserRole('client');
            setCurrentStep('catalog');
          }}
          onOpenBarberView={() => {
            setUserRole('barber');
            setCurrentStep('admin');
          }}
          onExit={() => {
            if (userRole === 'barber') {
              setCurrentStep('admin');
            } else if (userRole === 'client') {
              setCurrentStep('catalog');
            } else {
              setCurrentStep('role_select');
            }
          }}
        />
      )}

      {/* Mijoz uchun Qulay Bottom Navigation Bar (Katalog, AI Maslahat va Navbatlarim) */}
      {userRole === 'client' && ['catalog', 'ai_advisor', 'my_appointments'].includes(currentStep) && (
        <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white/95 backdrop-blur-md border-t border-slate-200/70 py-2 px-4 flex items-center justify-around shadow-lg z-40">
          <button
            onClick={() => setCurrentStep('catalog')}
            className={`flex flex-col items-center space-y-1 transition-all ${
              currentStep === 'catalog' ? 'text-brand-blue font-extrabold scale-105' : 'text-gray-400 font-medium hover:text-gray-600'
            }`}
          >
            <div className={`p-1 rounded-xl ${currentStep === 'catalog' ? 'bg-blue-50 text-brand-blue' : ''}`}>
              <Scissors className="w-5 h-5" />
            </div>
            <span className="text-[11px]">{t.catalog_tab || "Ustalar"}</span>
          </button>

          {/* 🤖 AI Maslahatchi Tab */}
          <button
            onClick={() => setCurrentStep('ai_advisor')}
            className={`flex flex-col items-center space-y-1 relative transition-all ${
              currentStep === 'ai_advisor' ? 'text-brand-blue font-extrabold scale-105' : 'text-gray-400 font-medium hover:text-gray-600'
            }`}
          >
            <div className={`p-1 rounded-xl relative ${
              currentStep === 'ai_advisor'
                ? 'bg-gradient-to-r from-brand-blue to-blue-600 text-white shadow-sm'
                : 'text-gray-500 hover:text-brand-blue'
            }`}>
              <Sparkles className="w-5 h-5 text-brand-orange animate-pulse" />
            </div>
            <span className="text-[11px] flex items-center space-x-0.5">
              <span>{t.ai_advisor_tab || "AI Maslahat"}</span>
              <span className="text-[8px] bg-brand-orange text-brand-blue font-black px-1 rounded-full leading-tight">AI</span>
            </span>
          </button>

          <button
            onClick={() => setCurrentStep('my_appointments')}
            className={`flex flex-col items-center space-y-1 relative transition-all ${
              currentStep === 'my_appointments' ? 'text-brand-blue font-extrabold scale-105' : 'text-gray-400 font-medium hover:text-gray-600'
            }`}
          >
            <div className={`p-1 rounded-xl ${currentStep === 'my_appointments' ? 'bg-blue-50 text-brand-blue' : ''}`}>
              <Calendar className="w-5 h-5" />
            </div>
            <span className="text-[11px]">{t.my_appointments_tab || "Navbatlarim"}</span>
            {activeAppointmentsCount > 0 && (
              <span className="absolute -top-0.5 right-2 w-4 h-4 bg-brand-orange text-brand-blue font-black text-[9px] rounded-full flex items-center justify-center shadow-xs">
                {activeAppointmentsCount}
              </span>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
