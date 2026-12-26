import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Camera, Clock, Calendar, Scissors, DollarSign, User } from 'lucide-react';
import { getTranslatedRole } from '../data/serviceTranslations';
import { cancelBarberSubscription, createPayment } from '../services/api';
import { usePlatformSettings } from '../contexts/PlatformSettingsContext';
import { hapticFeedback } from '../utils/haptics';
import { openExternalUrl } from '../utils/openExternalUrl';
import { tgConfirm } from '../utils/tgDialogs';
import { useSchedule } from '../features/admin/useSchedule';
import { useServices } from '../features/admin/useServices';
import { useAdminAppointments } from '../features/admin/useAdminAppointments';
import AppointmentsTab from '../features/admin/AppointmentsTab';
import ScheduleTab from '../features/admin/ScheduleTab';
import ServicesTab from '../features/admin/ServicesTab';
import FinanceTab from '../features/admin/FinanceTab';
import ProfileTab from '../features/admin/ProfileTab';
import AdminModals from '../features/admin/AdminModals';

export default function AdminDashboardScreen({
  t,
  currentBarber,
  lang = 'uz',
  onUpdateProfile,
  onLogout,
  onDeleteAccount,
}) {
  const { platformSettings: ctxSettings } = usePlatformSettings() || {};
  const platformSettings = ctxSettings || {
    subscription_price: 50000,
    vip_boost_price: 40000,
    click_url: 'https://my.click.uz/',
    payme_url: 'https://payme.uz/',
    trial_days: 14,
  };

  const [filterTab, setFilterTab] = useState('all');
  const [mainTab, setMainTab] = useState('appointments');
  const [servicesSubTab, setServicesSubTab] = useState('services');
  const [appointmentsViewMode, setAppointmentsViewMode] = useState('list');
  const [scheduleSaveToast, setScheduleSaveToast] = useState('');

  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showDeleteAccountModal, setShowDeleteAccountModal] = useState(false);
  const [showDailyReceiptModal, setShowDailyReceiptModal] = useState(false);
  const [receiptSentToTg, setReceiptSentToTg] = useState(false);

  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [tempAvatarUrl, setTempAvatarUrl] = useState('');
  const [previewPhoto, setPreviewPhoto] = useState(null);
  const avatarFileInputRef = useRef(null);
  const salonFileInputRef = useRef(null);

  const handleAvatarFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setTempAvatarUrl(reader.result);
    reader.readAsDataURL(file);
  };

  const handleSalonPhotoFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => services.setTempSalonPhotoUrl(reader.result);
    reader.readAsDataURL(file);
  };

  const handleOpenPaymentApp = (type) => {
    const targetUrl =
      type === 'click'
        ? platformSettings.click_url || 'https://my.click.uz/'
        : type === 'payme'
          ? platformSettings.payme_url || 'https://payme.uz/'
          : 'https://uzumbank.uz/';
    openExternalUrl(targetUrl);
    setShowPaymentModal(false);
  };

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('click');
  const [selectedPlanId, setSelectedPlanId] = useState('monthly');
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  const showScheduleToast = useCallback((msg) => {
    setScheduleSaveToast(msg);
    setTimeout(() => setScheduleSaveToast(''), 3500);
  }, []);

  const [barberProfile, setBarberProfile] = useState(() => currentBarber || {});

  useEffect(() => {
    if (currentBarber) {
      setBarberProfile(currentBarber);
    }
  }, [currentBarber]);

  const updateProfileData = useCallback(
    (newData) => {
      setBarberProfile((prev) => {
        const updated = { ...prev, ...newData };
        if (onUpdateProfile) onUpdateProfile(updated);
        return updated;
      });
    },
    [onUpdateProfile]
  );

  const schedule = useSchedule({ barberProfile, updateProfileData, showScheduleToast });
  const services = useServices({ barberProfile, updateProfileData, t });
  const appts = useAdminAppointments({ servicesList: services.servicesList });

  const handleSaveAvatar = (e) => {
    e.preventDefault();
    if (!tempAvatarUrl) return;
    updateProfileData({ avatar: tempAvatarUrl });
    setTempAvatarUrl('');
    setShowAvatarModal(false);
  };

  const handleActivatePromoted = async (provider = 'click') => {
    const chosenProvider = ['click', 'payme'].includes(provider) ? provider : 'click';
    const providerLabel = chosenProvider === 'payme' ? 'Payme' : 'Click';
    const price = (platformSettings.vip_boost_price || 40000).toLocaleString();
    const ok = await tgConfirm(
      lang === 'ru'
        ? `Открыть оплату TOP-1 Рекламы через ${providerLabel}? (Цена: ${price} UZS)`
        : lang === 'en'
          ? `Open ${providerLabel} payment for TOP-1 Promotion? (Price: ${price} UZS)`
          : `Katalogda TOP-1 Reklama (Promoted) xizmati uchun ${providerLabel} orqali to'lov oynasini ochamizmi? (Narx: ${price} UZS)`
    );
    if (!ok) {
      return;
    }
    hapticFeedback.impact('medium');
    try {
      const res = await createPayment({
        barberId: barberProfile.id,
        purpose: 'promotion',
        planId: 'promo_7d',
        provider: chosenProvider,
      });
      if (res?.invoice_url) {
        openExternalUrl(res.invoice_url);
        showScheduleToast(
          lang === 'ru'
            ? 'Ссылка на оплату открыта. После оплаты реклама включится автоматически.'
            : lang === 'en'
              ? 'Payment link opened. Promotion activates automatically after payment.'
              : "To'lov havolasi ochildi. To'lov tasdiqlangach Reklama avtomatik yoqiladi."
        );
      }
    } catch (err) {
      showScheduleToast(err?.message || "To'lovni boshlab bo'lmadi.");
    }
  };

  const handleProcessSubscriptionPayment = async () => {
    setIsProcessingPayment(true);
    try {
      const provider = ['click', 'payme'].includes(selectedPaymentMethod)
        ? selectedPaymentMethod
        : 'click';
      const res = await createPayment({
        barberId: barberProfile.id,
        purpose: 'subscription',
        planId: selectedPlanId || 'monthly',
        provider,
      });
      if (res?.invoice_url) {
        openExternalUrl(res.invoice_url);
        setShowPaymentModal(false);
        showScheduleToast("To'lov havolasi ochildi. Tasdiqlangach obuna faollashadi.");
      }
    } catch (err) {
      showScheduleToast(err?.message || "To'lovni boshlab bo'lmadi.");
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const handleCancelSubscription = async () => {
    if (await tgConfirm('Rostdan ham obunani bekor qilmoqchimisiz?')) {
      hapticFeedback.impact('medium');
      await cancelBarberSubscription(barberProfile.id);
      setBarberProfile((prev) => ({ ...prev, subscription_status: 'cancelled' }));
      showScheduleToast('Obuna bekor qilindi.');
    }
  };

  const filteredAppointments = appts.appointments.filter((apt) => {
    if (filterTab === 'pending') return apt.status === 'pending';
    if (filterTab === 'accepted') return apt.status === 'accepted';
    if (filterTab === 'completed') return apt.status === 'completed';
    return true;
  });

  const pendingCount = appts.appointments.filter((a) => a.status === 'pending').length;
  const acceptedCount = appts.appointments.filter((a) => a.status === 'accepted').length;
  const completedCount = appts.appointments.filter((a) => a.status === 'completed').length;
  const todayRevenue = appts.appointments
    .filter((a) => a.status === 'completed' || a.status === 'accepted')
    .reduce((sum, a) => sum + (Number(a.price) || 0), 0);

  const sharedProps = {
    t,
    lang,
    barberProfile,
    setBarberProfile,
    barberDisplayName: barberProfile?.name || '',
    updateProfileData,
    ...appts,
    filteredAppointments,
    filterTab,
    setFilterTab,
    appointmentsViewMode,
    setAppointmentsViewMode,
    totalRevenue: todayRevenue,
    todayRevenue,
    completedCount,
    pendingCount,
    acceptedCount,
    ...schedule,
    ...services,
    setShowDailyReceiptModal,
    showDailyReceiptModal,
    receiptSentToTg,
    setReceiptSentToTg,
    setShowPaymentModal,
    showPaymentModal,
    selectedPaymentMethod,
    setSelectedPaymentMethod,
    selectedPlanId,
    setSelectedPlanId,
    isProcessingPayment,
    handleProcessSubscriptionPayment,
    handleCancelSubscription,
    handleActivatePromoted,
    platformSettings,
    showLogoutModal,
    setShowLogoutModal,
    showDeleteAccountModal,
    setShowDeleteAccountModal,
    showAvatarModal,
    setShowAvatarModal,
    tempAvatarUrl,
    setTempAvatarUrl,
    tempAvatar: tempAvatarUrl,
    setTempAvatar: setTempAvatarUrl,
    avatarFileInputRef,
    handleAvatarFileUpload,
    salonFileInputRef,
    handleSalonPhotoFileUpload,
    previewPhoto,
    setPreviewPhoto,
    handleOpenPaymentApp,
    handleSaveAvatar,
    onLogout,
    onDeleteAccount,
    showScheduleToast,
  };

  return (
    <div className="min-h-screen bg-bg text-ink pb-32 max-w-md mx-auto transition-colors">
      {scheduleSaveToast && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-emerald-600 text-white py-2.5 px-4 rounded-2xl shadow-xl flex items-center space-x-2 text-xs font-bold animate-in fade-in max-w-xs text-center border border-white/20">
          <span>{scheduleSaveToast}</span>
        </div>
      )}

      <div className="pt-4 px-4 pb-1">
        <div className="bg-surface rounded-3xl p-4 shadow-sm border border-border">
          <div className="flex items-center space-x-3.5">
            <div className="relative group cursor-pointer" onClick={() => setShowAvatarModal(true)}>
              <img
                src={barberProfile.avatar}
                alt={barberProfile.name}
                className="w-16 h-16 rounded-2xl object-cover ring-2 ring-info/10 dark:ring-slate-700 shadow-sm group-hover:opacity-90 transition-opacity"
              />
              <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-primary hover:bg-primary-hover text-on-primary flex items-center justify-center shadow-md">
                <Camera className="w-3.5 h-3.5 stroke-[2.5]" />
              </div>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <h2 className="font-extrabold text-base text-ink truncate">{barberProfile.name}</h2>
                <button
                  onClick={schedule.handleToggleWorkingToday}
                  className={`px-2.5 py-1 rounded-full text-xs font-extrabold flex items-center space-x-1 transition-all shadow-2xs ${
                    barberProfile.isWorkingToday !== false
                      ? 'bg-green-100 text-green-800 hover:bg-green-200 border border-green-200'
                      : 'bg-danger-bg text-danger hover:bg-danger-bg border border-danger/35'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      barberProfile.isWorkingToday !== false ? 'bg-green-500 animate-pulse' : 'bg-red-500'
                    }`}
                  />
                  <span>
                    {barberProfile.isWorkingToday !== false
                      ? t.online_status || 'Ishda'
                      : t.day_off_badge || 'Dam olish'}
                  </span>
                </button>
              </div>

              <p className="text-xs text-muted font-medium truncate mt-0.5">
                {getTranslatedRole(barberProfile.role, lang) || t.barber_role}
              </p>

              <div className="mt-2 flex items-center space-x-1.5 flex-wrap gap-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setMainTab('services');
                    setServicesSubTab('schedule');
                  }}
                  className="inline-flex items-center space-x-1 bg-blue-50/80 dark:bg-slate-800 hover:bg-blue-100 dark:hover:bg-slate-700 text-info px-2.5 py-0.5 rounded-xl text-xs font-bold transition-colors border border-blue-200/60 dark:border-slate-700"
                >
                  <Clock className="w-3 h-3 text-accent" />
                  <span>
                    {barberProfile.workHours?.start || '09:00'} — {barberProfile.workHours?.end || '22:00'}
                  </span>
                </button>

                {barberProfile.breakTime?.enabled !== false && (
                  <span className="inline-flex items-center space-x-1 text-xs font-bold text-ink bg-primary/15 px-2 py-0.5 rounded-xl border border-primary/40">
                    <span>☕</span>
                    <span>
                      {barberProfile.breakTime?.start || '13:00'}-{barberProfile.breakTime?.end || '14:00'}
                    </span>
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {barberProfile.is_verified === false && (
        <div className="px-4 mt-2">
          <div className="bg-info-bg border border-info/30 text-info rounded-2xl px-4 py-3 text-xs font-semibold">
            {lang === 'ru'
              ? 'Ваш профиль ожидает подтверждения Супер-админа. После одобрения вы появитесь в каталоге клиентов.'
              : lang === 'en'
                ? 'Your profile is awaiting Super Admin approval. Once approved, you will appear in the client catalog.'
                : "Profilingiz Super Admin tasdig'ini kutmoqda. Tasdiqlangandan so'ng mijozlar katalogida ko'rinasiz."}
          </div>
        </div>
      )}

      {mainTab === 'appointments' && <AppointmentsTab {...sharedProps} />}
      {mainTab === 'services' && (
        <div>
          <div className="px-4 mt-3">
            <div className="grid grid-cols-2 gap-1.5 bg-surface-2 p-1 rounded-2xl border border-border">
              <button
                type="button"
                onClick={() => setServicesSubTab('services')}
                className={`py-2 px-3 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center space-x-1.5 ${
                  servicesSubTab === 'services'
                    ? 'bg-primary text-on-primary shadow-xs'
                    : 'text-ink-2 hover:text-ink'
                }`}
              >
                <Scissors className="w-3.5 h-3.5" />
                <span>{t.admin_nav_services || (lang === 'ru' ? 'Услуги' : lang === 'en' ? 'Services' : 'Xizmatlar')}</span>
              </button>
              <button
                type="button"
                onClick={() => setServicesSubTab('schedule')}
                className={`py-2 px-3 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center space-x-1.5 ${
                  servicesSubTab === 'schedule'
                    ? 'bg-primary text-on-primary shadow-xs'
                    : 'text-ink-2 hover:text-ink'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>{t.admin_nav_schedule || (lang === 'ru' ? 'График' : lang === 'en' ? 'Schedule' : 'Grafik')}</span>
              </button>
            </div>
          </div>
          {servicesSubTab === 'services' ? (
            <ServicesTab {...sharedProps} />
          ) : (
            <ScheduleTab {...sharedProps} />
          )}
        </div>
      )}
      {mainTab === 'finance' && <FinanceTab {...sharedProps} />}
      {mainTab === 'profile' && <ProfileTab {...sharedProps} />}

      <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-surface/95 backdrop-blur-md border-t border-border px-3 py-2 z-40 shadow-2xl">
        <div className="grid grid-cols-4 gap-1 text-center">
          <button
            type="button"
            onClick={() => {
              setMainTab('appointments');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`py-1 px-1 rounded-xl text-xs font-bold transition-all flex flex-col items-center justify-center relative ${
              mainTab === 'appointments' ? 'text-info font-black' : 'text-muted hover:text-ink-2'
            }`}
          >
            <div className="relative">
              <Calendar className="w-5 h-5" />
              {pendingCount > 0 && (
                <span className="absolute -top-1 -right-2 bg-red-500 text-white text-xs font-black w-3.5 h-3.5 rounded-full flex items-center justify-center animate-pulse">
                  {pendingCount}
                </span>
              )}
            </div>
            <span className="text-xs mt-0.5">
              {t.admin_nav_queue || (lang === 'ru' ? 'Записи' : lang === 'en' ? 'Queue' : 'Navbat')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMainTab('services');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`py-1 px-1 rounded-xl text-xs font-bold transition-all flex flex-col items-center justify-center ${
              mainTab === 'services' ? 'text-info font-black' : 'text-muted hover:text-ink-2'
            }`}
          >
            <Scissors className="w-5 h-5" />
            <span className="text-xs mt-0.5">
              {t.admin_nav_services || (lang === 'ru' ? 'Услуги' : lang === 'en' ? 'Services' : 'Xizmatlar')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMainTab('finance');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`py-1 px-1 rounded-xl text-xs font-bold transition-all flex flex-col items-center justify-center ${
              mainTab === 'finance' ? 'text-info font-black' : 'text-muted hover:text-ink-2'
            }`}
          >
            <DollarSign className="w-5 h-5" />
            <span className="text-xs mt-0.5">
              {t.admin_nav_finance || (lang === 'ru' ? 'Касса' : lang === 'en' ? 'Cash' : 'Kassa')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMainTab('profile');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`py-1 px-1 rounded-xl text-xs font-bold transition-all flex flex-col items-center justify-center ${
              mainTab === 'profile' ? 'text-info font-black' : 'text-muted hover:text-ink-2'
            }`}
          >
            <User className="w-5 h-5" />
            <span className="text-xs mt-0.5">
              {lang === 'ru' ? 'Профиль' : lang === 'en' ? 'Profile' : 'Profil'}
            </span>
          </button>
        </div>
      </div>

      <AdminModals {...sharedProps} />
    </div>
  );
}
