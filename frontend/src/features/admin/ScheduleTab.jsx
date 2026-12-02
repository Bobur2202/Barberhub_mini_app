import React from 'react';
import {
  CheckCircle, XCircle, Clock, Phone, MessageSquare, Scissors, User, Plus, Edit3, Trash2,
  TrendingUp, DollarSign, Calendar, RefreshCw, Sparkles, Camera, Image as ImageIcon, Check,
  ChevronRight, AlertCircle, CreditCard, ShieldCheck, ExternalLink, BellRing, LogOut, Award,
  Users, Coffee, Power, FileText, Share2, Zap, UserCheck, UserPlus, Send, PhoneCall, Rocket, CheckCircle2,
  CalendarDays
} from 'lucide-react';
import {
  getTranslatedServiceName, formatServiceDuration, formatAppointmentDate,
  getTranslatedPromoBadge, getTranslatedDayName, getTranslatedRole
} from '../../data/serviceTranslations';
import { hapticFeedback } from '../../utils/haptics';
import TimePickerField, { AVATAR_PRESETS, SALON_PRESETS } from './TimePickerField';

export default function ScheduleTab(props) {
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
          {/* Bugun ish holati switch */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 shadow-sm border border-blue-50 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-gray-700 dark:text-slate-200">
                  {t.today_work_status_title || "Bugungi ish holati"}
                </h3>
                <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                  {t.today_work_status_desc || "Agar bugun ishga chiqolmasangiz, bitta tugma bilan dam olishni yoqing"}
                </p>
              </div>
              <button
                type="button"
                onClick={handleToggleWorkingToday}
                className={`px-3 py-1.5 rounded-full text-xs font-extrabold flex items-center space-x-1.5 transition-all shadow-xs ${
                  barberProfile.isWorkingToday !== false
                    ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700'
                    : 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-700'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${barberProfile.isWorkingToday !== false ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
                <span>{barberProfile.isWorkingToday !== false ? (t.status_working_btn || "Ishdaman 🟢") : (t.status_dayoff_btn || "Dam olish 🔴")}</span>
              </button>
            </div>
          </div>

          {/* Haftalik Ish Vaqti */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 shadow-sm border border-blue-50 dark:border-slate-800 space-y-3">
            <div className="flex items-center space-x-2 border-b border-gray-100 dark:border-slate-800 pb-2.5">
              <Clock className="w-4 h-4 text-brand-orange" />
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-brand-blue dark:text-white">
                  {t.daily_work_hours_title || "Kunlik ish vaqti"}
                </h3>
                <span className="text-xs text-gray-400 dark:text-slate-400 block">
                  {t.daily_work_hours_hint || "00:00 dan 23:59 gacha istalgan soat va minutni tanlang"}
                </span>
              </div>
            </div>

            <TimePickerField
              label={t.work_start_time || "Ish boshlanish vaqti"}
              value={tempWorkStart}
              onChange={setTempWorkStart}
              icon={<Clock className="w-3.5 h-3.5 text-brand-blue" />}
              lang={lang}
              t={t}
            />

            <TimePickerField
              label={t.work_end_time || "Ish tugash vaqti"}
              value={tempWorkEnd}
              onChange={setTempWorkEnd}
              icon={<Clock className="w-3.5 h-3.5 text-brand-blue" />}
              lang={lang}
              t={t}
            />

            {/* Tezkor ish vaqti shablonlari */}
            <div className="pt-1">
              <span className="text-xs font-bold text-gray-400 block mb-1.5">
                {t.quick_presets_label || "Tezkor shablonlar:"}
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { label: "09:00 - 22:00", s: "09:00", e: "22:00" },
                  { label: "08:00 - 20:00", s: "08:00", e: "20:00" },
                  { label: "10:00 - 23:00", s: "10:00", e: "23:00" },
                  { label: "07:00 - 19:00", s: "07:00", e: "19:00" },
                  { label: "12:00 - 00:00", s: "12:00", e: "00:00" },
                  { label: "00:00 - 23:59 (24/7)", s: "00:00", e: "23:59" },
                ].map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setTempWorkStart(preset.s);
                      setTempWorkEnd(preset.e);
                    }}
                    className="py-1.5 px-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 border border-transparent dark:border-slate-700 transition-colors text-center"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Tushlik / Tanaffus vaqti */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 shadow-sm border border-blue-50 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-2.5">
              <div className="flex items-center space-x-2">
                <Coffee className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-brand-blue dark:text-white">
                    {t.lunch_break_title || "Tushlik / Tanaffus vaqti"}
                  </h3>
                  <span className="text-xs text-gray-400 dark:text-slate-400 block">
                    {t.lunch_break_hint || "Bu vaqtda mijozlar navbat ololmaydi"}
                  </span>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={tempBreakEnabled}
                  onChange={(e) => setTempBreakEnabled(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-brand-orange"></div>
              </label>
            </div>

            {tempBreakEnabled && (
              <div className="space-y-3 animate-in fade-in">
                <TimePickerField
                  label={t.lunch_start_time || "Tushlik boshlanishi"}
                  value={tempBreakStart}
                  onChange={setTempBreakStart}
                  icon={<Coffee className="w-3.5 h-3.5 text-amber-600" />}
                  lang={lang}
                  t={t}
                />

                <TimePickerField
                  label={t.lunch_end_time || "Tushlik tugashi"}
                  value={tempBreakEnd}
                  onChange={setTempBreakEnd}
                  icon={<Coffee className="w-3.5 h-3.5 text-amber-600" />}
                  lang={lang}
                  t={t}
                />

                <div className="pt-1">
                  <span className="text-xs font-bold text-gray-400 block mb-1">
                    {t.quick_lunch_label || "Tezkor tushlik:"}
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { label: "13:00 - 14:00", s: "13:00", e: "14:00" },
                      { label: "12:30 - 13:30", s: "12:30", e: "13:30" },
                      { label: "14:00 - 15:00", s: "14:00", e: "15:00" },
                    ].map((bp, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          setTempBreakStart(bp.s);
                          setTempBreakEnd(bp.e);
                        }}
                        className="py-1.5 px-1 bg-amber-500/10 hover:bg-amber-500/20 dark:bg-amber-500/15 dark:hover:bg-amber-500/25 rounded-xl text-xs font-bold text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 text-center transition-colors"
                      >
                        {bp.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Haftalik Dam Olish Kunlari */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 shadow-sm border border-blue-50 dark:border-slate-800 space-y-3">
            <div className="flex items-center space-x-2 border-b border-gray-100 dark:border-slate-800 pb-2.5">
              <CalendarDays className="w-4 h-4 text-brand-blue dark:text-blue-400" />
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-brand-blue dark:text-white">
                  {t.weekly_days_off_title || "Haftalik dam olish kunlari"}
                </h3>
                <span className="text-xs text-gray-400 dark:text-slate-400 block">
                  {t.weekly_days_off_hint || "Qaysi kunlarda ishlamasligingizni belgilang"}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {['Dush', 'Sesh', 'Chor', 'Pay', 'Juma', 'Shan', 'Yak'].map((day) => {
                const isOff = tempDaysOff.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => handleToggleDayOff(day)}
                    className={`py-2 px-1 rounded-xl text-xs font-extrabold transition-all border ${
                      isOff
                        ? 'bg-rose-500 text-white border-rose-600 shadow-2xs'
                        : 'bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-700 border-gray-200 dark:border-slate-700'
                    }`}
                  >
                    <span>{getTranslatedDayName(day, lang)}</span>
                    <span className="block text-xs font-bold mt-0.5">
                      {isOff ? (t.day_off_pill || "Dam olish") : (t.work_day_pill || "Ish kuni")}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Saqlash tugmasi */}
          <button
            type="button"
            onClick={handleSaveWorkHours}
            className="w-full py-3.5 bg-brand-orange hover:bg-brand-orange-hover text-brand-blue font-black text-sm rounded-2xl shadow-lg shadow-amber-500/20 active:scale-[0.98] transition-all flex items-center justify-center space-x-2"
          >
            <Check className="w-4 h-4 stroke-[3]" />
            <span>{t.save_schedule_btn || "Grafik va Vaqtlarni Saqlash"}</span>
          </button>
        </div>
    </>
  );
}
