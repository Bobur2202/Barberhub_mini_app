import React from 'react';
import {
  CheckCircle, XCircle, Clock, Phone, MessageSquare, Scissors, User, Plus, Edit3, Trash2,
  TrendingUp, DollarSign, Calendar, RefreshCw, Sparkles, Camera, Image as ImageIcon, Check,
  ChevronRight, AlertCircle, CreditCard, ShieldCheck, ExternalLink, BellRing, LogOut, Award,
  Users, Coffee, Power, FileText, Share2, Zap, UserCheck, UserPlus, Send, PhoneCall, Rocket, CheckCircle2
} from 'lucide-react';
import {
  getTranslatedServiceName, formatServiceDuration, formatAppointmentDate,
  getTranslatedPromoBadge, getTranslatedDayName, getTranslatedRole
} from '../../data/serviceTranslations';
import { hapticFeedback } from '../../utils/haptics';
import TimePickerField, { AVATAR_PRESETS, SALON_PRESETS } from './TimePickerField';

export default function FinanceTab(props) {
  const {
    t, lang, barberProfile, setBarberProfile, barberDisplayName, updateProfileData,
    appointments, filteredAppointments, filterTab, setFilterTab, appointmentsViewMode, setAppointmentsViewMode,
    isRefreshing, loadAppointments, handleUpdateStatus, handleCallClient, callingClientId,
    handleSendReminder, reminderLoadingId, handleOpenWalkInModal, totalRevenue, todayRevenue, completedCount,
    pendingCount, acceptedCount, quickBreakUntil, handleStartQuickBreak, handleEndQuickBreak,
    setShowWorkHoursModal, handleToggleWorkingToday, servicesList, handleOpenAddService, handleOpenEditService,
    handleDeleteService, setShowSalonPhotoModal, handleDeleteSalonPhoto, setShowDailyReceiptModal,
    setShowPaymentModal, handleActivatePromoted, platformSettings, setShowLogoutModal, setShowDeleteAccountModal,
    showWorkHoursModal, tempWorkStart, setTempWorkStart, tempWorkEnd, setTempWorkEnd,
    tempIsWorkingToday, setTempIsWorkingToday, tempDaysOff, handleToggleDayOff,
    tempBreakEnabled, setTempBreakEnabled, tempBreakStart, setTempBreakStart, tempBreakEnd, setTempBreakEnd,
    handleSaveWorkHours, showAvatarModal, setShowAvatarModal, tempAvatarUrl, setTempAvatarUrl, handleSaveAvatar,
    showSalonPhotoModal, tempSalonPhotoUrl, setTempSalonPhotoUrl, handleAddSalonPhoto,
    showServiceModal, setShowServiceModal, editingServiceId, formServiceName, setFormServiceName,
    formServicePrice, setFormServicePrice, formServiceDuration, setFormServiceDuration,
    formIsPromo, setFormIsPromo, formOldPrice, setFormOldPrice, formPromoBadge, setFormPromoBadge, handleSaveService,
    showPaymentModal, selectedPaymentMethod, setSelectedPaymentMethod, selectedPlanId, setSelectedPlanId,
    isProcessingPayment, handleProcessSubscriptionPayment, showLogoutModal, onLogout,
    showDeleteAccountModal, onDeleteAccount, showWalkInModal, setShowWalkInModal,
    walkInName, setWalkInName, walkInPhone, setWalkInPhone, walkInServiceId, setWalkInServiceId,
    walkInPrice, setWalkInPrice, walkInPaymentType, setWalkInPaymentType, walkInTime, setWalkInTime,
    handleSubmitWalkIn, showDailyReceiptModal, receiptSentToTg, setReceiptSentToTg, showScheduleToast
  } = props;
  return (
    <>
        <div className="px-4 mt-3 space-y-4 animate-in fade-in">
          {/* Kunlik Kassa & Statistika */}
          <div className="bg-white rounded-3xl p-5 shadow-sm border border-blue-50">
            <div className="flex items-center justify-between mb-3 border-b border-gray-100 pb-2.5">
              <div className="flex items-center space-x-1.5">
                <DollarSign className="w-4 h-4 text-emerald-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700">
                  {t.daily_cash_stats || (lang === 'ru' ? 'ЕЖЕДНЕВНАЯ КАССА И СТАТИСТИКА' : lang === 'en' ? 'DAILY CASH & STATISTICS' : 'Kunlik Kassa & Statistika')}
                </h3>
              </div>
              <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                {t.today_badge || (lang === 'ru' ? 'Сегодня' : lang === 'en' ? 'Today' : 'Bugun')}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3.5 bg-emerald-50/70 border border-emerald-100 rounded-2xl">
                <span className="text-[10px] font-bold text-gray-500 block">
                  {t.today_revenue_title || t.today_revenue || (lang === 'ru' ? 'Касса за сегодня' : lang === 'en' ? "Today's revenue" : 'Bugungi kassa')}
                </span>
                <span className="text-lg font-black text-emerald-700 block mt-0.5">
                  {todayRevenue.toLocaleString()} UZS
                </span>
                <span className="text-[9px] text-emerald-600 font-medium">
                  {t.accepted_and_completed || (lang === 'ru' ? 'Принято + Завершено' : lang === 'en' ? 'Accepted + Completed' : 'Qabul qilingan + Tugatilgan')}
                </span>
              </div>

              <div className="p-3.5 bg-blue-50/70 border border-blue-100 rounded-2xl">
                <span className="text-[10px] font-bold text-gray-500 block">
                  {t.total_clients_label || (lang === 'ru' ? 'Всего клиентов' : lang === 'en' ? 'Total clients' : 'Jami mijozlar')}
                </span>
                <span className="text-lg font-black text-brand-blue block mt-0.5">
                  {appointments.length} {t.clients_count_unit || (lang === 'ru' ? 'чел.' : lang === 'en' ? 'clients' : 'ta')}
                </span>
                <span className="text-[9px] text-gray-500 font-medium">
                  {t.all_bookings_today || (lang === 'ru' ? 'Все записи на сегодня' : lang === 'en' ? 'All bookings today' : 'Bugungi barcha navbatlar')}
                </span>
              </div>
            </div>

            <div className="mt-3 p-3 bg-gray-50 rounded-2xl border border-gray-100 flex items-center justify-between text-xs">
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span className="text-gray-600 font-medium">
                  {t.completed_services_count || (lang === 'ru' ? 'Завершенные услуги:' : lang === 'en' ? 'Completed services:' : 'Tugatilgan xizmatlar:')}
                </span>
              </div>
              <span className="font-extrabold text-gray-900">
                {appointments.filter(a => a.status === 'completed').length} {t.services_count_unit || (lang === 'ru' ? 'услуг' : lang === 'en' ? 'services' : 'ta')}
              </span>
            </div>

            {/* Kunni yakunlash & Kassa Cheki tugmasi */}
            <button
              onClick={() => {
                hapticFeedback.impact('medium');
                setReceiptSentToTg(false);
                setShowDailyReceiptModal(true);
              }}
              className="mt-3.5 w-full py-2.5 px-4 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:brightness-105 active:scale-98 text-white rounded-2xl font-black text-xs shadow-md flex items-center justify-center space-x-2 transition-all"
            >
              <Receipt className="w-4 h-4 text-emerald-200" />
              <span>{lang === 'ru' ? 'Завершить день и Чек кассы 🧾' : lang === 'en' ? 'Close Day & POS Receipt 🧾' : 'Kunni yakunlash & Kassa Cheki 🧾'}</span>
            </button>
          </div>

          {/* 5. SaaS Obuna & 14 kunlik Sinov Davri */}
          <div className="bg-gradient-to-br from-brand-blue to-brand-blue-dark rounded-3xl p-5 text-white shadow-lg relative overflow-hidden">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-extrabold bg-brand-orange text-brand-blue px-2.5 py-1 rounded-full uppercase tracking-wider flex items-center space-x-1 shadow-sm">
                <Sparkles className="w-3 h-3" />
                <span>{t.trial_badge}</span>
              </span>
              <span className="text-xs font-bold text-amber-300">
                {t.trial_days_left}
              </span>
            </div>

            <h3 className="text-base font-extrabold">
              {t.pro_plan}
            </h3>
            <p className="text-xs text-blue-100/80 mt-1 leading-relaxed">
              {t.pro_features}
            </p>

            <div className="w-full bg-white/10 rounded-full h-1.5 mt-4 overflow-hidden">
              <div className="bg-brand-orange h-full rounded-full" style={{ width: '78%' }}></div>
            </div>

            <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between">
              <div>
                <span className="text-xs text-blue-200 block text-[10px]">
                  {lang === 'ru' ? 'Ежемесячная оплата:' : lang === 'en' ? 'Monthly fee:' : "Oylik to'lov:"}
                </span>
                <span className="text-sm font-black text-brand-orange">
                  {(platformSettings.subscription_price || 50000).toLocaleString()} UZS / {t.per_month}
                </span>
              </div>

              <button
                onClick={() => setShowPaymentModal(true)}
                className="px-4 py-2 bg-brand-orange hover:bg-brand-orange-hover text-brand-blue font-extrabold text-xs rounded-xl shadow-md transition-all active:scale-95"
              >
                {t.renew_subscription}
              </button>
            </div>
          </div>

          {/* 7. 📢 TOP-1 Reklama (Promoted) */}
          <div className="bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-yellow-500/15 dark:from-amber-950/40 dark:via-slate-900 dark:to-amber-950/30 rounded-3xl p-5 shadow-sm border border-amber-300 dark:border-amber-500/50 relative overflow-hidden">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-2">
                <span className="text-xl">📢</span>
                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-amber-900 dark:text-amber-300 flex items-center space-x-1">
                    <span>{lang === 'ru' ? 'ТОП-1 Реклама (Promoted)' : lang === 'en' ? 'TOP-1 Promoted Placement' : 'TOP-1 Reklama (Promoted)'}</span>
                  </h3>
                  <span className="text-[10px] text-amber-800 dark:text-amber-400 font-medium">
                    {lang === 'ru' ? 'Показ вверху каталога с пометкой Реклама' : lang === 'en' ? 'Top placement in catalog with Promoted badge' : 'Katalogda Reklama belgisi bilan eng yuqorida chiqish'}
                  </span>
                </div>
              </div>
              {barberProfile.is_promoted ? (
                <span className="text-[10px] bg-emerald-600 text-white font-black px-2 py-0.5 rounded-full shadow-xs">
                  {lang === 'ru' ? 'АКТИВЕН' : lang === 'en' ? 'ACTIVE' : 'FAOL'}
                </span>
              ) : (
                <span className="text-[10px] bg-amber-200 dark:bg-amber-500/20 text-amber-900 dark:text-amber-300 border border-transparent dark:border-amber-500/30 font-bold px-2 py-0.5 rounded-full">
                  {(platformSettings.vip_boost_price || 40000).toLocaleString()} UZS
                </span>
              )}
            </div>

            <p className="text-[11px] text-amber-950 dark:text-amber-100 font-medium leading-relaxed mb-3.5">
              {barberProfile.is_promoted
                ? (lang === 'ru' ? 'Ваш профиль сейчас отображается вверху каталога с пометкой «Реклама». Рейтинг всегда считается только по реальным отзывам.' : lang === 'en' ? 'Your profile is currently promoted at the top of the catalog. Ratings always reflect real client reviews.' : "Profilingiz hozir katalog tepasida «Reklama» belgisi bilan ko'rinmoqda. Reyting esa faqat haqiqiy izohlar asosida hisoblanadi.")
                : (lang === 'ru' ? 'Поднимите профиль в верхнюю часть каталога через Telegram Stars. Рейтинг остается честным по отзывам клиентов.' : lang === 'en' ? 'Promote your profile to the top of the catalog via Telegram Stars. Ratings always stay based on real reviews.' : "Telegram Stars orqali profilingizni katalog tepasiga chiqaring. Reyting faqat haqiqiy mijozlar bahosi asosida qoladi.")}
            </p>

            <button
              onClick={handleActivatePromoted}
              disabled={barberProfile.is_promoted}
              className={`w-full py-3 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center space-x-2 shadow-md leading-normal ${
                barberProfile.is_promoted
                  ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 cursor-default'
                  : 'bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-950 active:scale-98'
              }`}
            >
              <span>
                {barberProfile.is_promoted
                  ? (lang === 'ru' ? 'Реклама активна' : lang === 'en' ? 'Promotion Active' : 'Reklama Faol')
                  : (lang === 'ru' ? 'Оплатить рекламу (Telegram Stars)' : lang === 'en' ? 'Promote via Telegram Stars' : 'Telegram Stars orqali Reklama yoqish')}
              </span>
            </button>
          </div>

          {/* 7. Akkaunt va Xavfsizlik (Cloud Persistence, Logout, Delete Account) */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 shadow-sm border border-blue-50 dark:border-slate-800 text-slate-900 dark:text-white">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-slate-300 flex items-center space-x-1.5">
                <ShieldCheck className="w-4 h-4 text-brand-blue dark:text-amber-400" />
                <span>{t.account_settings_title || "Akkaunt va Xavfsizlik"}</span>
              </h3>
              <span className="text-[10px] text-brand-blue dark:text-blue-300 font-extrabold bg-blue-50 dark:bg-blue-950/50 px-2.5 py-0.5 rounded-full flex items-center space-x-1 border border-blue-100 dark:border-blue-900/40">
                <Cloud className="w-3 h-3 text-brand-orange dark:text-amber-400" />
                <span>{t.cloud_saved_badge || "Bulutda saqlangan"}</span>
              </span>
            </div>

            {/* Telegram ID Protection Card */}
            <div className="p-3.5 bg-blue-50/70 dark:bg-slate-800/80 rounded-2xl border border-blue-100 dark:border-slate-700 flex items-start space-x-3">
              <div className="w-8 h-8 rounded-xl bg-brand-blue dark:bg-slate-700 text-white dark:text-amber-400 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-2xs">
                <Smartphone className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-brand-blue dark:text-white">
                    Telegram ID: <code>{barberProfile.telegram_id || "87654321"}</code>
                  </span>
                  <span className="text-[9px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-500/20">
                    {t.auto_restore_on || (lang === 'ru' ? 'Автовосстановление ВКЛ' : lang === 'en' ? 'Auto-restore ON' : 'Avto-tiklash ON')}
                  </span>
                </div>
                <p className="text-[11px] text-gray-500 dark:text-slate-400 mt-1 leading-relaxed">
                  {t.cloud_saved_desc || "Tarix tozalansa yoki botdan chiqib ketilsa ham sizning barcha ma'lumotlaringiz, izohlar va reyting saqlanib qoladi."}
                </p>
              </div>
            </div>

            {/* Actions: Logout & Delete Account */}
            <div className="space-y-2 mt-4 pt-3 border-t border-gray-100 dark:border-slate-800">
              <button
                onClick={() => setShowLogoutModal(true)}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-gray-700 dark:text-slate-200 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 transition-colors flex items-center justify-center space-x-2"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{t.btn_logout || "Hisobdan chiqish (Log Out)"}</span>
              </button>

              <button
                onClick={() => setShowDeleteAccountModal(true)}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-red-600 dark:text-red-400 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40 border border-transparent hover:border-red-200 dark:hover:border-red-900/40 transition-colors flex items-center justify-center space-x-2"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{t.btn_delete_account || "Akkauntni butunlay o'chirish"}</span>
              </button>
            </div>
          </div>
        </div>
    </>
  );
}
