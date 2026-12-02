import React, { useState, useEffect, Suspense, lazy } from 'react';
import { HashRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { Scissors, Calendar, Sparkles, ExternalLink } from 'lucide-react';
import { getBarberById, getClientAppointments } from './services/api';
import { openExternalUrl } from './utils/openExternalUrl';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { LangProvider, useLang } from './contexts/LangContext';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import { PlatformSettingsProvider, usePlatformSettings } from './contexts/PlatformSettingsContext';
import HeaderBar from './components/HeaderBar';
import SplashScreen from './pages/SplashScreen';
import RoleSelectionScreen from './pages/RoleSelectionScreen';
import BarberRegisterScreen from './pages/BarberRegisterScreen';
import CatalogScreen from './pages/CatalogScreen';
import BarberProfileScreen from './pages/BarberProfileScreen';
import DateTimeScreen from './pages/DateTimeScreen';
import ConfirmScreen from './pages/ConfirmScreen';
import ClientAppointmentsScreen from './pages/ClientAppointmentsScreen';

const AdminDashboardScreen = lazy(() => import('./pages/AdminDashboardScreen'));
const SuperAdminScreen = lazy(() => import('./pages/SuperAdminScreen'));
const AiHairstyleAdvisorScreen = lazy(() => import('./pages/AiHairstyleAdvisorScreen'));

function RouteSkeleton() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] p-4 max-w-md mx-auto space-y-4 animate-pulse">
      <div className="h-16 rounded-3xl bg-slate-200 dark:bg-slate-800" />
      <div className="h-32 rounded-3xl bg-slate-200 dark:bg-slate-800" />
      <div className="h-24 rounded-3xl bg-slate-200 dark:bg-slate-800" />
      <div className="h-24 rounded-3xl bg-slate-200 dark:bg-slate-800" />
    </div>
  );
}

function AppShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const { lang, setLang, t } = useLang();
  const { isDarkMode, toggleTheme } = useTheme();
  const { platformSettings, refreshSettings } = usePlatformSettings();
  const {
    userRole,
    setUserRole,
    currentBarberProfile,
    setCurrentBarberProfile,
    isSuperAdminUser,
    hasTelegramAuth,
    logout,
    deleteAccount,
  } = useAuth();

  const [selectedBarber, setSelectedBarber] = useState(null);
  const [selectedService, setSelectedService] = useState(null);
  const [selectedDateTime, setSelectedDateTime] = useState(null);
  const [clientAppointments, setClientAppointments] = useState([]);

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

  // Load client appointments from server when authenticated
  useEffect(() => {
    if (!hasTelegramAuth) return;
    getClientAppointments()
      .then((data) => {
        if (Array.isArray(data)) setClientAppointments(data);
      })
      .catch(() => {});
  }, [hasTelegramAuth]);

  // Redirect barber on initial restore or ?startapp=barber deep link
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const startParam = window.Telegram?.WebApp?.initDataUnsafe?.start_param || params.get('startapp');
    if (startParam === 'barber' && location.pathname === '/catalog') {
      navigate(currentBarberProfile ? '/admin' : '/register', { replace: true });
      return;
    }
    if (userRole === 'barber' && currentBarberProfile && ['/role', '/catalog'].includes(location.pathname)) {
      navigate('/admin', { replace: true });
    }
  }, [userRole, currentBarberProfile, location.pathname, navigate]);

  // Telegram WebApp BackButton sync
  useEffect(() => {
    const bb = window.Telegram?.WebApp?.BackButton;
    if (!bb) return;
    const isTopRoute = ['/', '/role', '/catalog', '/admin'].includes(location.pathname);
    if (isTopRoute) {
      bb.hide();
    } else {
      bb.show();
    }
    const handleBack = () => navigate(-1);
    bb.onClick(handleBack);
    return () => {
      bb.offClick(handleBack);
    };
  }, [location.pathname, navigate]);

  const activeAppointmentsCount = clientAppointments.filter(
    (a) => a.status === 'pending' || a.status === 'accepted'
  ).length;
  const upcomingTodayApt =
    clientAppointments.find((a) => a.status === 'accepted' || a.status === 'pending') || null;
  const lastAppointment =
    clientAppointments.find((a) => a.status === 'completed') || clientAppointments[0] || null;

  const isDevMock = import.meta.env.DEV && Boolean(import.meta.env.VITE_DEV_MOCK_USER);
  const effectiveTelegramAuth = hasTelegramAuth || isDevMock;

  const handleSelectLanguage = (selectedLang) => {
    setLang(selectedLang);
    navigate('/role');
  };

  const handleSelectRole = (role) => {
    if (role === 'client') {
      setUserRole('client');
      navigate('/catalog');
    } else if (role === 'barber') {
      setUserRole('barber');
      navigate(currentBarberProfile ? '/admin' : '/register');
    } else if (role === 'super_admin' && isSuperAdminUser) {
      navigate('/super-admin');
    }
  };

  const handleBarberRegisterSuccess = (newBarber) => {
    setUserRole('barber');
    setCurrentBarberProfile(newBarber);
    navigate('/admin');
  };

  const handleLogout = () => {
    logout();
    navigate('/role');
  };

  const handleDeleteAccount = async () => {
    await deleteAccount();
    navigate('/role');
  };

  const handleSelectBarber = (barber) => {
    setSelectedBarber(barber);
    navigate(`/barber/${encodeURIComponent(barber.id)}`);
  };

  const handleSelectBarberWithStyle = async (barber, hairstyle) => {
    let fullBarber = barber;
    if (!fullBarber?.services?.length && barber?.id) {
      try {
        fullBarber = await getBarberById(barber.id);
      } catch {
        fullBarber = barber;
      }
    }
    setSelectedBarber(fullBarber);
    const matchingService = fullBarber.services?.find(
      (s) => s.name.toLowerCase().includes('soch') || s.name.toLowerCase().includes('kesish')
    ) ||
      fullBarber.services?.[0] || {
        id: `ai-svc-${hairstyle?.id || 'style'}`,
        name: hairstyle?.uz_name || hairstyle?.name || 'Soch kesish va turmaklash',
        price: barber.price || fullBarber.starting_price || 60000,
        duration: '45 daq',
        note: `Maslahat: ${hairstyle?.name || ''}`,
      };
    setSelectedService(matchingService);
    navigate('/datetime');
  };

  const handleContinueFromProfile = (service) => {
    setSelectedService(service);
    navigate('/datetime');
  };

  const handleContinueFromDateTime = (dateTime) => {
    setSelectedDateTime(dateTime);
    navigate('/confirm');
  };

  const handleQuickRebook = async (apt) => {
    if (!apt) return;
    const bId = apt.barber_id || apt.barberId;
    if (!bId) return;
    try {
      const foundBarber = await getBarberById(bId);
      const sName = apt.service_name || apt.serviceName;
      const foundService = foundBarber.services?.find((s) => s.name === sName) ||
        foundBarber.services?.[0] || {
          id: 's-rebook',
          name: sName || 'Soch kesish va turmaklash',
          price: apt.price || foundBarber.starting_price || foundBarber.startingPrice || 50000,
          duration: '40 daq',
        };
      setSelectedBarber(foundBarber);
      setSelectedService(foundService);
      navigate('/datetime');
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
      setClientAppointments((prev) => [newAppointment, ...prev]);
    }
    setSelectedService(null);
    setSelectedDateTime(null);
    navigate(nextDestination === 'appointments' ? '/appointments' : '/catalog');
  };

  if (!effectiveTelegramAuth) {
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

  if (
    platformSettings?.maintenance_mode &&
    !isSuperAdminUser &&
    location.pathname !== '/super-admin'
  ) {
    return (
      <div className="min-h-screen bg-[#002f57] text-white flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto relative">
        <div className="w-20 h-20 rounded-3xl bg-amber-400/20 text-amber-400 flex items-center justify-center mb-5 animate-pulse border border-amber-400/30">
          <span className="text-4xl">🛠️</span>
        </div>
        <h1 className="text-2xl font-black tracking-tight mb-2">Texnik Profilaktika</h1>
        <p className="text-sm text-blue-100 leading-relaxed max-w-xs mb-6">
          {platformSettings.maintenance_message ||
            "Tizimda yangilanish va profilaktika ishlari olib borilmoqda. Tez orada qaytamiz!"}
        </p>
        <div className="w-full max-w-xs space-y-2.5">
          <button
            onClick={refreshSettings}
            className="w-full py-3 bg-brand-orange hover:bg-brand-orange-hover text-brand-blue font-black rounded-2xl text-sm shadow-lg transition-all"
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

  const hideHeaderRoutes = ['/splash', '/role', '/register', '/super-admin', '/ai-advisor'];
  const showHeader = !hideHeaderRoutes.includes(location.pathname);
  const effectiveRole = userRole || 'client';
  const showClientBottomNav =
    effectiveRole === 'client' && ['/catalog', '/ai-advisor', '/appointments'].includes(location.pathname);
  const initialRoute = '/catalog';

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 font-sans antialiased text-slate-900 dark:text-slate-100 transition-colors">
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

      {showHeader && (
        <HeaderBar
          lang={lang}
          setLang={setLang}
          t={t}
          userRole={userRole}
          isDarkMode={isDarkMode}
          onToggleTheme={toggleTheme}
          onOpenSuperAdmin={isSuperAdminUser ? () => navigate('/super-admin') : null}
        />
      )}

      <Suspense fallback={<RouteSkeleton />}>
        <Routes>
          <Route path="/" element={<Navigate to={initialRoute} replace />} />
          <Route path="/splash" element={<SplashScreen onSelectLanguage={handleSelectLanguage} />} />
          <Route
            path="/role"
            element={
              <RoleSelectionScreen
                onSelectRole={handleSelectRole}
                t={t}
                lang={lang}
                isSuperAdmin={isSuperAdminUser}
              />
            }
          />
          <Route
            path="/register"
            element={
              <BarberRegisterScreen
                onRegisterSuccess={handleBarberRegisterSuccess}
                onBack={() => navigate('/role')}
                t={t}
                lang={lang}
              />
            }
          />
          <Route
            path="/admin"
            element={
              <AdminDashboardScreen
                t={t}
                lang={lang}
                currentBarber={currentBarberProfile}
                onUpdateProfile={(updated) => setCurrentBarberProfile(updated)}
                onLogout={handleLogout}
                onDeleteAccount={handleDeleteAccount}
              />
            }
          />
          <Route
            path="/catalog"
            element={
              <CatalogScreen
                t={t}
                lang={lang}
                onSelectBarber={handleSelectBarber}
                onGoToAppointments={() => navigate('/appointments')}
                onOpenAiAdvisor={() => navigate('/ai-advisor')}
                onBecomeBarber={() => navigate(currentBarberProfile ? '/admin' : '/register')}
                hasBarberProfile={Boolean(currentBarberProfile)}
                activeAppointmentsCount={activeAppointmentsCount}
                upcomingTodayApt={upcomingTodayApt}
                lastAppointment={lastAppointment}
                onQuickRebook={handleQuickRebook}
              />
            }
          />
          <Route
            path="/ai-advisor"
            element={
              <AiHairstyleAdvisorScreen
                t={t}
                lang={lang}
                onBack={() => navigate('/catalog')}
                onSelectBarberWithStyle={handleSelectBarberWithStyle}
              />
            }
          />
          <Route
            path="/appointments"
            element={
              <ClientAppointmentsScreen
                appointments={clientAppointments}
                t={t}
                lang={lang}
                onBackToCatalog={() => navigate('/catalog')}
                onUpdateAppointments={setClientAppointments}
              />
            }
          />
          <Route
            path="/barber/:id"
            element={
              selectedBarber ? (
                <BarberProfileScreen
                  barber={selectedBarber}
                  t={t}
                  lang={lang}
                  onBack={() => navigate('/catalog')}
                  onContinue={handleContinueFromProfile}
                />
              ) : (
                <Navigate to="/catalog" replace />
              )
            }
          />
          <Route
            path="/datetime"
            element={
              selectedBarber && selectedService ? (
                <DateTimeScreen
                  barber={selectedBarber}
                  service={selectedService}
                  t={t}
                  lang={lang}
                  onBack={() => navigate(`/barber/${encodeURIComponent(selectedBarber.id)}`)}
                  onContinue={handleContinueFromDateTime}
                />
              ) : (
                <Navigate to="/catalog" replace />
              )
            }
          />
          <Route
            path="/confirm"
            element={
              selectedBarber && selectedService && selectedDateTime ? (
                <ConfirmScreen
                  barber={selectedBarber}
                  service={selectedService}
                  dateTime={selectedDateTime}
                  t={t}
                  lang={lang}
                  onBack={() => navigate('/datetime')}
                  onBookingSuccess={handleBookingSuccess}
                />
              ) : (
                <Navigate to="/catalog" replace />
              )
            }
          />
          <Route
            path="/super-admin"
            element={
              isSuperAdminUser ? (
                <SuperAdminScreen
                  t={t}
                  onOpenClientView={() => {
                    setUserRole('client');
                    navigate('/catalog');
                  }}
                  onOpenBarberView={() => {
                    setUserRole('barber');
                    navigate('/admin');
                  }}
                  onExit={() => {
                    if (userRole === 'barber') navigate('/admin');
                    else if (userRole === 'client') navigate('/catalog');
                    else navigate('/role');
                  }}
                />
              ) : (
                <Navigate to="/role" replace />
              )
            }
          />
          <Route path="*" element={<Navigate to="/catalog" replace />} />
        </Routes>
      </Suspense>

      {showClientBottomNav && (
        <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200/70 dark:border-slate-800 py-2 px-4 flex items-center justify-around shadow-lg z-40">
          <button
            onClick={() => navigate('/catalog')}
            className={`flex flex-col items-center space-y-1 transition-all ${
              location.pathname === '/catalog'
                ? 'text-brand-blue dark:text-blue-400 font-extrabold scale-105'
                : 'text-gray-400 dark:text-slate-400 font-medium hover:text-gray-600 dark:hover:text-slate-200'
            }`}
          >
            <div
              className={`p-1 rounded-xl ${
                location.pathname === '/catalog' ? 'bg-blue-50 dark:bg-blue-950/60 text-brand-blue dark:text-blue-400' : ''
              }`}
            >
              <Scissors className="w-5 h-5" />
            </div>
            <span className="text-xs">{t.catalog_tab || 'Ustalar'}</span>
          </button>

          <button
            onClick={() => navigate('/ai-advisor')}
            className={`flex flex-col items-center space-y-1 relative transition-all ${
              location.pathname === '/ai-advisor'
                ? 'text-brand-blue dark:text-blue-400 font-extrabold scale-105'
                : 'text-gray-400 dark:text-slate-400 font-medium hover:text-gray-600 dark:hover:text-slate-200'
            }`}
          >
            <div
              className={`p-1 rounded-xl ${
                location.pathname === '/ai-advisor' ? 'bg-emerald-50 dark:bg-emerald-950/50 text-brand-orange' : ''
              }`}
            >
              <Sparkles className="w-5 h-5" />
            </div>
            <span className="text-xs">
              {lang === 'ru' ? 'AI Стилист' : lang === 'en' ? 'AI Advisor' : 'AI Maslahat'}
            </span>
            <span className="absolute -top-0.5 right-0 bg-brand-orange text-brand-blue text-xs font-black px-1 rounded-full animate-pulse shadow-2xs">
              NEW
            </span>
          </button>

          <button
            onClick={() => navigate('/appointments')}
            className={`flex flex-col items-center space-y-1 relative transition-all ${
              location.pathname === '/appointments'
                ? 'text-brand-blue dark:text-blue-400 font-extrabold scale-105'
                : 'text-gray-400 dark:text-slate-400 font-medium hover:text-gray-600 dark:hover:text-slate-200'
            }`}
          >
            <div
              className={`p-1 rounded-xl ${
                location.pathname === '/appointments' ? 'bg-blue-50 dark:bg-blue-950/60 text-brand-blue dark:text-blue-400' : ''
              }`}
            >
              <Calendar className="w-5 h-5" />
            </div>
            <span className="text-xs">{t.my_appointments_tab || 'Navbatlarim'}</span>
            {activeAppointmentsCount > 0 && (
              <span className="absolute top-0 right-1 bg-brand-orange text-brand-blue text-xs font-black w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
                {activeAppointmentsCount}
              </span>
            )}
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <LangProvider>
        <PlatformSettingsProvider>
          <AuthProvider>
            <HashRouter>
              <AppShell />
            </HashRouter>
          </AuthProvider>
        </PlatformSettingsProvider>
      </LangProvider>
    </ThemeProvider>
  );
}
