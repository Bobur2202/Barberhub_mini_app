import React from 'react';
import {
  CheckCircle, XCircle, Clock, Phone, MessageSquare, Scissors, User, Plus, Edit3, Trash2,
  TrendingUp, DollarSign, Calendar, RefreshCw, Sparkles, Camera, Image as ImageIcon, Check,
  ChevronRight, AlertCircle, CreditCard, ShieldCheck, ExternalLink, BellRing, LogOut, Award,
  Users, Coffee, Power, FileText, Share2, Zap, UserCheck, UserPlus, Send, PhoneCall, Rocket, CheckCircle2,
  Radio, X
} from 'lucide-react';
import {
  getTranslatedServiceName, formatServiceDuration, formatAppointmentDate,
  getTranslatedPromoBadge, getTranslatedDayName, getTranslatedRole
} from '../../data/serviceTranslations';
import { hapticFeedback } from '../../utils/haptics';
import TimePickerField, { AVATAR_PRESETS, SALON_PRESETS } from './TimePickerField';

export default function AppointmentsTab(props) {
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
    handleSubmitWalkIn, showDailyReceiptModal, receiptSentToTg, setReceiptSentToTg, showScheduleToast,
    newBookingNotification, setNewBookingNotification, reminderToast, setReminderToast, generateTimelineSlots
  } = props;
  return (
    <>
        <div className="animate-in fade-in space-y-3">
          {/* 3. Header & Appointments Title */}
          <div className="pt-2 px-4 pb-1">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-black text-ink">
              {t.admin_title}
            </h1>
            <div className="flex items-center space-x-2 mt-0.5">
              <p className="text-xs text-muted font-medium">
                {t.today_badge} — {appointments.length} {t.queue_count_label || (lang === 'ru' ? 'записей' : lang === 'en' ? 'bookings' : 'ta navbat')}
              </p>
              <span className="inline-flex items-center space-x-1 text-xs text-success font-bold bg-success-bg px-2 py-0.5 rounded-full border border-emerald-200 shadow-2xs">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>{lang === 'ru' ? 'Авто-синхронизация' : lang === 'en' ? 'Live sync' : 'Jonli efir'}</span>
              </span>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => handleOpenWalkInModal()}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary font-black text-xs shadow-sm hover:brightness-105 active:scale-95 transition-all"
              title="Ko'chadan kelgan yoki telefon qilgan mijozni kiritish"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>{lang === 'ru' ? '+ С улицы' : lang === 'en' ? '+ Walk-in' : '+ Jonli mijoz'}</span>
            </button>
          </div>
        </div>

        {/* 🔔 Yangi Navbat Bildirishnomasi (Real-time Pop Toast) */}
        {newBookingNotification && (
          <div className="mt-2.5 p-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-700 text-white shadow-lg flex items-center justify-between animate-in slide-in-from-top-2 duration-300 border border-emerald-400/40">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <BellRing className="w-4 h-4 text-accent animate-bounce" />
              </div>
              <div>
                <span className="text-xs font-black uppercase text-amber-300 block">
                  {lang === 'ru' ? '🔔 Новая запись от клиента!' : lang === 'en' ? '🔔 New Booking Alert!' : '🔔 Yangi mijoz navbatga yozildi!'}
                </span>
                <span className="text-xs font-black text-white">
                  {newBookingNotification.client_name || newBookingNotification.clientName} ({newBookingNotification.time_slot || newBookingNotification.time}) — {newBookingNotification.service_name || newBookingNotification.serviceName}
                </span>
              </div>
            </div>
            <button
              onClick={() => setNewBookingNotification(null)}
              className="text-white/80 hover:text-white px-2 py-1 text-xs font-bold"
            >
              ✕
            </button>
          </div>
        )}

        {/* ☕ Tezkor Tanaffus (Quick Break) Banner */}
        {quickBreakUntil && quickBreakUntil > Date.now() ? (
          <div className="mt-3 p-3 bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-amber-500/15 border-2 border-amber-400 rounded-2xl flex items-center justify-between shadow-sm animate-pulse">
            <div className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-xl bg-primary hover:bg-primary-hover text-on-primary flex items-center justify-center shadow-sm flex-shrink-0">
                <Coffee className="w-5 h-5 animate-bounce" />
              </div>
              <div>
                <div className="flex items-center space-x-1.5">
                  <span className="text-xs font-black text-amber-950">
                    {lang === 'ru' ? '☕ Вы на перерыве' : lang === 'en' ? '☕ On a quick break' : '☕ Tezkor tanaffusdasiz'}
                  </span>
                  <span className="text-xs font-extrabold bg-primary hover:bg-primary-hover text-on-primary px-2 py-0.5 rounded-full">
                    {Math.max(1, Math.ceil((quickBreakUntil - Date.now()) / 60000))} {lang === 'ru' ? 'мин осталось' : lang === 'en' ? 'min left' : 'daq qoldi'}
                  </span>
                </div>
                <p className="text-xs text-amber-900/80 mt-0.5">
                  {lang === 'ru' ? 'Клиенты не могут записаться на этот период' : lang === 'en' ? 'Clients cannot book during this interval' : 'Bu vaqtda mijozlar yangi navbat yozila olmaydi'}
                </p>
              </div>
            </div>
            <button
              onClick={handleEndQuickBreak}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black shadow-sm active:scale-95 transition-all flex items-center space-x-1"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{lang === 'ru' ? 'К работе' : lang === 'en' ? 'Resume' : 'Ishga qaytish'}</span>
            </button>
          </div>
        ) : (
          <div className="mt-3 p-2.5 bg-surface border border-border/80 rounded-2xl flex items-center justify-between shadow-xs">
            <div className="flex items-center space-x-1.5 text-xs font-bold text-ink-2">
              <Coffee className="w-4 h-4 text-accent" />
              <span>{lang === 'ru' ? 'Быстрый перерыв:' : lang === 'en' ? 'Quick break:' : 'Tezkor tanaffus:'}</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <button
                onClick={() => handleStartQuickBreak(15)}
                className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200/80 rounded-lg text-xs font-bold active:scale-95 transition-all"
                title="15 daqiqa tanaffus"
              >
                ☕ 15 {lang === 'ru' ? 'мин' : lang === 'en' ? 'min' : 'daq'}
              </button>
              <button
                onClick={() => handleStartQuickBreak(30)}
                className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200/80 rounded-lg text-xs font-bold active:scale-95 transition-all"
                title="30 daqiqa tanaffus"
              >
                ☕ 30 {lang === 'ru' ? 'мин' : lang === 'en' ? 'min' : 'daq'}
              </button>
              <button
                onClick={() => handleStartQuickBreak(45)}
                className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200/80 rounded-lg text-xs font-bold active:scale-95 transition-all"
                title="45 daqiqa tanaffus"
              >
                ☕ 45 {lang === 'ru' ? 'мин' : lang === 'en' ? 'min' : 'daq'}
              </button>
            </div>
          </div>
        )}

        {/* 📋 vs 📅 Jadval (Timeline / List View Switch) */}
        <div className="grid grid-cols-2 gap-1.5 bg-surface p-1 rounded-2xl border border-border shadow-xs mt-3">
          <button
            onClick={() => { hapticFeedback.selection(); setAppointmentsViewMode('list'); }}
            className={`py-1.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 ${
              appointmentsViewMode === 'list'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-muted hover:text-ink dark:hover:text-white'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{lang === 'ru' ? '📋 Список' : lang === 'en' ? '📋 List' : "📋 Ro'yxat"} ({filteredAppointments.length})</span>
          </button>
          <button
            onClick={() => { hapticFeedback.selection(); setAppointmentsViewMode('timeline'); }}
            className={`py-1.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 ${
              appointmentsViewMode === 'timeline'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-muted hover:text-ink dark:hover:text-white'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>{lang === 'ru' ? '📅 Временная шкала' : lang === 'en' ? '📅 Timeline' : "📅 Vaqt Jadvali (Timeline)"}</span>
          </button>
        </div>

        {/* Filter Tabs (Faqat Ro'yxat ko'rinishida) */}
        {appointmentsViewMode === 'list' && (
          <div className="grid grid-cols-4 gap-1.5 bg-border/60 dark:bg-slate-800/80 p-1 rounded-xl mt-3 animate-in fade-in">
            <button
              onClick={() => setFilterTab('all')}
              className={`py-1.5 rounded-lg text-xs font-bold transition-all ${
                filterTab === 'all'
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-ink-2 hover:text-ink dark:hover:text-white'
              }`}
            >
              {t.tab_all}
            </button>
            <button
              onClick={() => setFilterTab('pending')}
              className={`py-1.5 rounded-lg text-xs font-bold transition-all ${
                filterTab === 'pending'
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-ink-2 hover:text-ink dark:hover:text-white'
              }`}
            >
              {t.tab_pending}
            </button>
            <button
              onClick={() => setFilterTab('accepted')}
              className={`py-1.5 rounded-lg text-xs font-bold transition-all ${
                filterTab === 'accepted'
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-ink-2 hover:text-ink dark:hover:text-white'
              }`}
            >
              {t.tab_accepted}
            </button>
            <button
              onClick={() => setFilterTab('completed')}
              className={`py-1.5 rounded-lg text-xs font-bold transition-all ${
                filterTab === 'completed'
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-ink-2 hover:text-ink dark:hover:text-white'
              }`}
            >
              {t.tab_completed}
            </button>
          </div>
        )}
        {/* Appointments List */}
        {reminderToast && (
          <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-primary text-on-primary py-2.5 px-4 rounded-2xl shadow-xl flex items-center space-x-2 text-xs font-bold animate-in fade-in max-w-xs text-center border border-white/20">
            <BellRing className="w-4 h-4 text-accent flex-shrink-0 animate-bounce" />
            <span>{reminderToast}</span>
          </div>
        )}

        {/* Auto Reminder Info Pill */}
        <div className="mt-2.5 p-2.5 bg-blue-50/80 dark:bg-slate-900/80 rounded-2xl border border-border flex items-center justify-between text-xs text-ink font-semibold">
          <div className="flex items-center space-x-1.5">
            <BellRing className="w-3.5 h-3.5 text-accent dark:text-amber-400 flex-shrink-0" />
            <span>{t.auto_reminder_badge || "Avto-eslatma: 1 soat oldin (SMS + Telegram)"}</span>
          </div>
          <span className="text-xs font-extrabold text-success bg-success-bg px-2 py-0.5 rounded-full border border-emerald-500/20">
            Avto ON
          </span>
        </div>
      </div>

      {/* Appointments Content (Timeline vs List) */}
      {appointmentsViewMode === 'timeline' ? (
        <div className="px-4 mt-2 space-y-2.5 animate-in fade-in">
          <div className="p-3 bg-blue-50/70 dark:bg-slate-900/90 rounded-2xl border border-border/80 dark:border-slate-800 flex items-center justify-between text-xs font-bold text-ink mb-1 shadow-2xs">
            <span className="flex items-center space-x-1.5">
              <Calendar className="w-4 h-4 text-accent dark:text-amber-400" />
              <span>{lang === 'ru' ? 'Ежедневный почасовой график' : lang === 'en' ? 'Daily hourly schedule' : 'Kunlik soatma-soat grafik'}</span>
            </span>
            <span className="text-xs font-medium text-muted">
              {barberProfile.workHours?.start || "09:00"} - {barberProfile.workHours?.end || "22:00"}
            </span>
          </div>

          {generateTimelineSlots().map((slot, sIdx) => {
            if (slot.isLunch) {
              return (
                <div
                  key={`timeline-${sIdx}`}
                  className="flex items-stretch space-x-3 p-3 bg-amber-50/60 dark:bg-surface-2 rounded-2xl border border-dashed border-amber-300/80 dark:border-amber-500/40"
                >
                  <div className="w-14 flex flex-col items-center justify-center border-r border-amber-200/60 dark:border-amber-500/30 pr-2">
                    <span className="text-xs font-black text-amber-900 dark:text-amber-400">{slot.time}</span>
                    <span className="text-xs font-bold text-amber-600 dark:text-amber-300">{lang === 'ru' ? '45 мин' : lang === 'en' ? '45 min' : '45 daq'}</span>
                  </div>
                  <div className="flex-1 flex items-center space-x-2 text-xs font-bold text-amber-800 dark:text-amber-300">
                    <Coffee className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <span>{lang === 'ru' ? '🍽️ Обед / Время перерыва' : lang === 'en' ? '🍽️ Lunch / Break time' : '🍽️ Tushlik / Tanaffus vaqti'}</span>
                  </div>
                </div>
              );
            }

            if (slot.appointment) {
              const apt = slot.appointment;
              const clientName = apt.clientName || apt.client_name;
              const phone = apt.phone || apt.client_phone;
              const serviceName = apt.serviceName || apt.service_name;

              return (
                <div
                  key={`timeline-${sIdx}`}
                  className="flex items-stretch space-x-3 p-3 bg-surface rounded-2xl border border-border shadow-xs relative overflow-hidden"
                >
                  <div className="w-14 flex flex-col items-center justify-center border-r border-border pr-2">
                    <span className="text-xs font-black text-ink dark:text-amber-400">{slot.time}</span>
                    <span className="text-xs font-bold text-muted">{lang === 'ru' ? 'Занято' : lang === 'en' ? 'Booked' : 'Band'}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-extrabold text-ink truncate">
                        {clientName}
                      </h4>
                      <span className={`text-xs font-black px-2 py-0.5 rounded-full ${
                        apt.status === 'completed'
                          ? 'bg-success-bg text-emerald-800 dark:text-emerald-300 border border-emerald-500/20'
                          : apt.status === 'accepted'
                          ? 'bg-info-bg text-blue-800 dark:text-blue-300 border border-blue-500/20'
                          : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-500/20'
                      }`}>
                        {apt.status === 'completed' ? (t.status_completed || 'Tugatildi') : apt.status === 'accepted' ? (t.status_accepted || 'Qabul qilingan') : (t.status_pending || 'Kutilmoqda')}
                      </span>
                    </div>
                    <div className="text-xs text-ink-2 truncate mt-0.5 font-medium">
                      {getTranslatedServiceName(serviceName, lang)}
                    </div>
                    <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-border">
                      <span className="text-xs font-black text-ink">
                        {(apt.price || 0).toLocaleString()} UZS
                      </span>
                      <div className="flex items-center space-x-1.5">
                        {apt.status === 'accepted' && (
                          <button
                            type="button"
                            disabled={callingClientId === apt.id || apt.queue_status === 'ready_call'}
                            onClick={() => handleCallClient(apt.id)}
                            className="px-2 py-0.5 rounded-lg text-xs font-bold bg-blue-600 dark:bg-blue-500 text-white flex items-center space-x-1 active:scale-95 shadow-xs"
                          >
                            <Radio className={`w-2.5 h-2.5 ${callingClientId === apt.id ? 'animate-spin' : ''}`} />
                            <span>{apt.queue_status === 'ready_call' ? (lang === 'ru' ? "Позвали ✂️" : lang === 'en' ? "Called ✂️" : "Chaqirildi ✂️") : (lang === 'ru' ? "Позвать 📢" : lang === 'en' ? "Call 📢" : "Chaqirish 📢")}</span>
                          </button>
                        )}
                        {apt.status !== 'completed' && (
                          <button
                            onClick={() => handleUpdateStatus(apt.id, 'completed')}
                            className="px-2 py-0.5 rounded-lg text-xs font-bold bg-emerald-600 dark:bg-emerald-500 text-white active:scale-95 shadow-xs"
                          >
                            {lang === 'ru' ? 'Пришёл ✓' : lang === 'en' ? 'Arrived ✓' : 'Keldi ✓'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            }

            // Empty Slot (Bo'sh vaqt)
            return (
              <div
                key={`timeline-${sIdx}`}
                className="flex items-center justify-between p-3 bg-white/70 dark:bg-slate-900/60 rounded-2xl border border-dashed border-border hover:border-info/40 dark:hover:border-slate-700 transition-all"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-14 text-center border-r border-border pr-2">
                    <span className="text-xs font-black text-muted">{slot.time}</span>
                  </div>
                  <div className="flex items-center space-x-1.5 text-xs font-bold text-success bg-success-bg px-2 py-0.5 rounded-md border border-emerald-100 dark:border-emerald-800/40">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span>{lang === 'ru' ? 'Свободно' : lang === 'en' ? 'Open' : "Bo'sh vaqt"}</span>
                  </div>
                </div>
                <button
                  onClick={() => handleOpenWalkInModal(slot.time)}
                  className="px-2.5 py-1 bg-blue-50 dark:bg-slate-800 hover:bg-blue-100 dark:hover:bg-slate-700 text-ink rounded-xl text-xs font-extrabold flex items-center space-x-1 transition-all active:scale-95 border border-border shadow-2xs"
                >
                  <Plus className="w-3 h-3 text-accent dark:text-amber-400" />
                  <span>{lang === 'ru' ? 'Записать' : lang === 'en' ? 'Book' : "Mijoz yozish"}</span>
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        /* Ro'yxat ko'rinishi */
        <div className="px-4 mt-2 space-y-3">
          {/* Skeleton Loaders if refreshing */}
          {isRefreshing && (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="bg-surface rounded-2xl p-4 shadow-sm border border-border animate-pulse space-y-3">
                  <div className="flex justify-between items-center">
                    <div className="h-4 bg-border rounded w-1/3" />
                    <div className="h-4 bg-border rounded w-16" />
                  </div>
                  <div className="h-3 bg-surface-2 rounded w-1/2" />
                  <div className="flex justify-between pt-2">
                    <div className="h-4 bg-border rounded w-20" />
                    <div className="h-6 bg-border rounded w-24" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {!isRefreshing && filteredAppointments.map((apt) => {
          const clientName = apt.clientName || apt.client_name;
          const phone = apt.phone || apt.client_phone;
          const serviceName = apt.serviceName || apt.service_name;
          const time = apt.time || apt.time_slot;

          return (
            <div
              key={apt.id}
              className="bg-surface rounded-2xl p-4 shadow-sm border border-border relative overflow-hidden"
            >
              <div
                className={`absolute left-0 top-0 bottom-0 w-1.5 ${
                  apt.status === 'completed'
                    ? 'bg-emerald-500'
                    : apt.status === 'accepted'
                    ? 'bg-blue-500'
                    : apt.status === 'cancelled'
                    ? 'bg-red-400'
                    : 'bg-amber-400'
                }`}
              />

              <div className="flex items-start justify-between pl-1">
                <div>
                  <div className="flex items-center space-x-1.5">
                    <h3 className="font-extrabold text-sm text-ink">
                      {clientName}
                    </h3>
                    {(apt.is_multi_person || apt.multi_person_details) && (
                      <span className="text-xs font-black bg-info-bg text-info border border-blue-200 dark:border-blue-800 px-2 py-0.5 rounded-full flex items-center space-x-1">
                        <Users className="w-3 h-3 text-accent dark:text-amber-400" />
                        <span>2 kishi</span>
                      </span>
                    )}
                  </div>
                  <a
                    href={`tel:${phone}`}
                    className="text-xs text-ink dark:text-amber-400 font-semibold hover:underline mt-0.5 inline-block"
                  >
                    {phone}
                  </a>
                </div>

                <div className="text-right">
                  <div className="inline-flex items-center space-x-1 text-xs font-black text-accent dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-lg border border-amber-200 dark:border-amber-800/60">
                    <Clock className="w-3 h-3" />
                    <span>{time}</span>
                  </div>
                  <span className="text-xs text-muted block mt-1">
                    {formatAppointmentDate(apt.date || apt.date_str, lang)}
                  </span>
                </div>
              </div>

              <div className="mt-3 pt-2 border-t border-border flex items-center justify-between text-xs pl-1">
                <div>
                  <span className="text-ink-2 font-medium truncate max-w-[200px] block">
                    {getTranslatedServiceName(serviceName, lang)}
                  </span>
                  {(apt.is_multi_person && apt.multi_person_details) && (
                    <span className="text-xs text-accent dark:text-amber-400 font-bold block">
                      + {apt.multi_person_details.companion_title}: {apt.multi_person_details.companion_service} ({apt.multi_person_details.second_slot})
                    </span>
                  )}
                </div>
                <span className="font-extrabold text-ink">
                  {apt.price?.toLocaleString()} UZS
                </span>
              </div>

              {/* Status Actions */}
              <div className="mt-3 pt-2.5 border-t border-border flex items-center justify-between pl-1">
                <span
                  className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                    apt.status === 'completed'
                      ? 'bg-success-bg text-success border border-emerald-500/20'
                      : apt.status === 'accepted'
                      ? 'bg-info-bg text-info border border-blue-500/20'
                      : apt.status === 'cancelled'
                      ? 'bg-danger-bg text-danger dark:text-red-300 border border-red-500/20'
                      : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-500/20'
                  }`}
                >
                  {apt.status === 'completed'
                    ? t.status_completed
                    : apt.status === 'accepted'
                    ? t.status_accepted
                    : apt.status === 'cancelled'
                    ? t.status_cancelled
                    : t.status_pending}
                </span>

                <div className="flex items-center space-x-1.5">
                  {/* SMS + TG Reminder button */}
                  {(apt.status === 'accepted' || apt.status === 'pending') && (
                    <button
                      type="button"
                      disabled={reminderLoadingId === apt.id}
                      onClick={() => handleSendReminder(apt.id)}
                      className={`px-2 py-1 rounded-xl text-xs font-bold transition-all flex items-center space-x-1 ${
                        apt.reminder_sent
                          ? 'bg-success-bg text-success border border-emerald-200 dark:border-emerald-800'
                          : 'bg-amber-50 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/60'
                      }`}
                      title={lang === 'ru' ? 'Отправить SMS и Telegram напоминание' : lang === 'en' ? 'Send SMS and Telegram reminder' : "Mijozga SMS va Telegram eslatma jo'natish"}
                    >
                      <BellRing className={`w-3 h-3 ${reminderLoadingId === apt.id ? 'animate-spin' : 'text-amber-600 dark:text-amber-400'}`} />
                      <span>
                        {reminderLoadingId === apt.id
                          ? '...'
                          : apt.reminder_sent
                          ? (lang === 'ru' ? 'Отправлено' : lang === 'en' ? 'Sent' : (t.reminder_sent_badge ? "Eslatildi" : "Sent"))
                          : (t.btn_send_reminder || "🔔 Eslatma")}
                      </span>
                    </button>
                  )}

                  {apt.status === 'pending' && (
                    <>
                      <button
                        onClick={() => handleUpdateStatus(apt.id, 'accepted')}
                        className="px-3 py-1 bg-primary text-on-primary rounded-xl text-xs font-bold hover:bg-primary-dark dark:hover:bg-amber-400 transition-all flex items-center space-x-1"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{t.btn_accept}</span>
                      </button>
                      <button
                        onClick={() => handleUpdateStatus(apt.id, 'cancelled')}
                        className="px-2.5 py-1 bg-surface-2 text-ink-2 rounded-xl text-xs font-bold hover:bg-danger-bg dark:hover:bg-red-950/40 hover:text-danger dark:hover:text-red-300 transition-all"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}

                  {apt.status === 'accepted' && (
                    <>
                      {/* ⏳ Chaqirish (Call next client) button */}
                      <button
                        type="button"
                        disabled={callingClientId === apt.id || apt.queue_status === 'ready_call'}
                        onClick={() => handleCallClient(apt.id)}
                        className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all flex items-center space-x-1 ${
                          apt.queue_status === 'ready_call'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xs hover:opacity-90 active:scale-95'
                        }`}
                        title={lang === 'ru' ? 'Вызвать клиента к креслу' : lang === 'en' ? 'Call client to barber chair' : "Mijozga navbati yetganini xabar qilish"}
                      >
                        <Radio className={`w-3 h-3 ${callingClientId === apt.id ? 'animate-spin' : ''}`} />
                        <span>
                          {apt.queue_status === 'ready_call' 
                            ? (t.btn_called_status || (lang === 'ru' ? 'Вызван ✂️' : lang === 'en' ? 'Called ✂️' : "Chaqirildi ✂️")) 
                            : (t.btn_call_client || (lang === 'ru' ? 'Вызвать 📢' : lang === 'en' ? 'Call client 📢' : "Chaqirish 📢"))}
                        </span>
                      </button>

                      <button
                        onClick={() => handleUpdateStatus(apt.id, 'completed')}
                        className="px-3 py-1 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition-all flex items-center space-x-1 shadow-sm"
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>{t.btn_arrived}</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {filteredAppointments.length === 0 && !isRefreshing && (
          <div className="text-center py-10 bg-surface rounded-3xl p-6 shadow-sm border border-border">
            <AlertCircle className="w-10 h-10 text-muted mx-auto mb-2" />
            <p className="text-xs text-muted font-medium">
              {t.no_appointments || "Hozircha navbatlar mavjud emas"}
            </p>
          </div>
        )}
      </div>
      )}
    </div>
    </>
  );
}
