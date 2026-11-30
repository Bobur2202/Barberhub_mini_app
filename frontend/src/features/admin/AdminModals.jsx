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

export default function AdminModals(props) {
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
    calledClientAlert, setCalledClientAlert, newBookingNotification, setNewBookingNotification, reminderToast, setReminderToast,
    tempAvatar, setTempAvatar, avatarFileInputRef, handleAvatarFileUpload, salonFileInputRef, handleSalonPhotoFileUpload,
    previewPhoto, setPreviewPhoto, handleOpenPaymentApp
  } = props;
  return (
    <>
      {showWorkHoursModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 max-w-sm w-full shadow-2xl border border-gray-100 dark:border-slate-800 text-slate-900 dark:text-white">
            <div className="flex items-center justify-between mb-3 border-b border-gray-100 dark:border-slate-800 pb-2">
              <div className="flex items-center space-x-1.5">
                <Clock className="w-5 h-5 text-brand-orange" />
                <h3 className="text-base font-extrabold text-brand-blue dark:text-white">
                  {t.work_hours_title || "Ish vaqti sozlamalari"}
                </h3>
              </div>
              <button
                onClick={() => setShowWorkHoursModal(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 font-bold"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-gray-500 dark:text-slate-400 mb-4 leading-relaxed">
              Mijozlar navbat tanlayotganda faqat shu soatlar oralig'ida bo'sh vaqtlarni ko'rishadi:
            </p>

            <form onSubmit={handleSaveWorkHours} className="space-y-3.5">
              {/* Bugungi holat */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1.5">
                  {t.working_status_label || "Bugungi ish holati:"}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTempIsWorkingToday(true)}
                    className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition-all ${
                      tempIsWorkingToday
                        ? 'bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-300'
                        : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    <span>🟢</span>
                    <span>{t.status_working || "Ishdaman"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTempIsWorkingToday(false)}
                    className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition-all ${
                      !tempIsWorkingToday
                        ? 'bg-red-600 text-white shadow-sm ring-2 ring-red-300'
                        : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    <span>🔴</span>
                    <span>{t.status_day_off || "Bugun dam olish"}</span>
                  </button>
                </div>
              </div>

              {/* Haftalik dam olish kunlari */}
              <div className="pt-1">
                <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-0.5">
                  {t.weekly_days_off || "Haftalik dam olish kunlari:"}
                </label>
                <p className="text-[10px] text-gray-400 dark:text-slate-400 mb-2">
                  {t.days_off_desc || "Belgilangan kunlarda mijozlar navbat ololmaydi"}
                </p>
                <div className="grid grid-cols-7 gap-1">
                  {[
                    { key: "Dush", label: "Du" },
                    { key: "Sesh", label: "Se" },
                    { key: "Chor", label: "Ch" },
                    { key: "Pay", label: "Pa" },
                    { key: "Juma", label: "Ju" },
                    { key: "Shan", label: "Sh" },
                    { key: "Yak", label: "Ya" },
                  ].map(day => {
                    const isOff = tempDaysOff.includes(day.key);
                    return (
                      <button
                        key={day.key}
                        type="button"
                        onClick={() => handleToggleDayOff(day.key)}
                        className={`py-2 rounded-xl text-xs font-bold transition-all text-center ${
                          isOff
                            ? 'bg-red-500 text-white shadow-xs'
                            : 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        {day.label}
                      </button>
                    );
                  })}
                </div>
                {tempDaysOff.length > 0 && (
                  <p className="text-[10px] text-red-500 font-semibold mt-1">
                    Dam olish: {tempDaysOff.join(", ")}
                  </p>
                )}
              </div>

              <div className="space-y-2.5 pt-1">
                <TimePickerField
                  label={t.work_start_label || "Boshlanish vaqti"}
                  value={tempWorkStart}
                  onChange={setTempWorkStart}
                  icon={<Clock className="w-3.5 h-3.5 text-brand-blue" />}
                  lang={lang}
                  t={t}
                />

                <TimePickerField
                  label={t.work_end_label || "Tugash vaqti"}
                  value={tempWorkEnd}
                  onChange={setTempWorkEnd}
                  icon={<Clock className="w-3.5 h-3.5 text-brand-blue" />}
                  lang={lang}
                  t={t}
                />
              </div>

              {/* Tushlik / Tanaffus vaqti */}
              <div className="pt-2 border-t border-gray-100 space-y-2">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center space-x-1.5">
                    <Coffee className="w-4 h-4 text-amber-600" />
                    <label className="text-xs font-semibold text-gray-700">
                      {t.break_time_title || "Tushlik / Tanaffus vaqti"}
                    </label>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tempBreakEnabled}
                      onChange={(e) => setTempBreakEnabled(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-8 h-4 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-brand-orange"></div>
                  </label>
                </div>

                {tempBreakEnabled && (
                  <div className="space-y-2 bg-amber-500/10 dark:bg-amber-500/10 p-2.5 rounded-2xl border border-amber-200/70 dark:border-amber-500/30 animate-in fade-in">
                    <TimePickerField
                      label={t.break_start_label || "Tushlik boshlanishi"}
                      value={tempBreakStart}
                      onChange={setTempBreakStart}
                      icon={<Coffee className="w-3.5 h-3.5 text-amber-600" />}
                      lang={lang}
                      t={t}
                    />

                    <TimePickerField
                      label={t.break_end_label || "Tushlik tugashi"}
                      value={tempBreakEnd}
                      onChange={setTempBreakEnd}
                      icon={<Coffee className="w-3.5 h-3.5 text-amber-600" />}
                      lang={lang}
                      t={t}
                    />
                  </div>
                )}
              </div>

              {/* Quick presets */}
              <div className="pt-2">
                <span className="text-[11px] font-semibold text-gray-500 block mb-1.5">
                  {t.quick_presets_label || (lang === 'ru' ? 'Быстрый выбор:' : lang === 'en' ? 'Quick presets:' : 'Tezkor tanlov:')}
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { label: "09:00 - 22:00", s: "09:00", e: "22:00" },
                    { label: "08:00 - 20:00", s: "08:00", e: "20:00" },
                    { label: "10:00 - 23:00", s: "10:00", e: "23:00" },
                  ].map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setTempWorkStart(preset.s);
                        setTempWorkEnd(preset.e);
                      }}
                      className="py-1.5 px-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-[10px] font-bold text-gray-700 transition-colors"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex space-x-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowWorkHoursModal(false)}
                  className="flex-1 py-2.5 text-xs font-bold rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50"
                >
                  {t.btn_cancel}
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 text-xs font-extrabold rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-brand-blue shadow-md"
                >
                  {t.save_work_hours || "Saqlash"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Profil rasmini o'zgartirish (Avatar) */}
      {showAvatarModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 max-w-sm w-full shadow-2xl max-h-[90vh] overflow-y-auto border border-gray-100 dark:border-slate-800 text-slate-900 dark:text-white">
            <div className="flex items-center justify-between mb-3 border-b border-gray-100 dark:border-slate-800 pb-2">
              <div className="flex items-center space-x-1.5">
                <Camera className="w-5 h-5 text-brand-blue dark:text-blue-400" />
                <h3 className="text-base font-extrabold text-brand-blue dark:text-white">
                  {t.profile_photo_title || "Profil rasmi"}
                </h3>
              </div>
              <button
                onClick={() => setShowAvatarModal(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 font-bold"
              >
                ✕
              </button>
            </div>

            {/* Current preview */}
            <div className="text-center my-3">
              <img
                src={tempAvatar}
                alt="Avatar preview"
                className="w-24 h-24 rounded-full object-cover mx-auto ring-4 ring-brand-blue/20 shadow-md"
              />
              <span className="text-[11px] text-gray-400 mt-1 block">
                {lang === 'ru' ? 'Превью нового фото' : lang === 'en' ? 'New photo preview' : "Yangi rasm ko'rinishi"}
              </span>
            </div>

            {/* Upload file from device */}
            <input
              type="file"
              ref={avatarFileInputRef}
              accept="image/*"
              onChange={handleAvatarFileUpload}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => avatarFileInputRef.current?.click()}
              className="w-full py-2.5 bg-blue-50 hover:bg-blue-100 text-brand-blue rounded-xl text-xs font-bold transition-colors flex items-center justify-center space-x-2 border border-blue-200/70 mb-3"
            >
              <Upload className="w-4 h-4" />
              <span>{t.upload_from_device || "Telefondan rasm yuklash"}</span>
            </button>

            {/* Or choose from preset avatars */}
            <div className="mt-3">
              <span className="text-[11px] font-semibold text-gray-500 block mb-2">
                {t.or_choose_avatar || "Yoki tayyor rasmlardan birini tanlang"}:
              </span>
              <div className="grid grid-cols-3 gap-2">
                {AVATAR_PRESETS.map((pUrl, idx) => (
                  <div
                    key={idx}
                    onClick={() => setTempAvatar(pUrl)}
                    className={`relative aspect-square rounded-xl overflow-hidden cursor-pointer ring-2 transition-all ${
                      tempAvatar === pUrl ? 'ring-brand-orange scale-95 shadow-md' : 'ring-transparent hover:ring-gray-200'
                    }`}
                  >
                    <img src={pUrl} alt="Preset" className="w-full h-full object-cover" />
                    {tempAvatar === pUrl && (
                      <div className="absolute inset-0 bg-brand-orange/30 flex items-center justify-center">
                        <Check className="w-5 h-5 text-brand-blue stroke-[3]" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex space-x-2 mt-5 pt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setShowAvatarModal(false)}
                className="flex-1 py-2.5 text-xs font-bold rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50"
              >
                {t.btn_cancel}
              </button>
              <button
                type="button"
                onClick={handleSaveAvatar}
                className="flex-1 py-2.5 text-xs font-extrabold rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-brand-blue shadow-md"
              >
                {t.btn_save}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Sartaroshxona rasmini qo'shish */}
      {showSalonPhotoModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 max-w-sm w-full shadow-2xl max-h-[90vh] overflow-y-auto border border-gray-100 dark:border-slate-800 text-slate-900 dark:text-white">
            <div className="flex items-center justify-between mb-3 border-b border-gray-100 dark:border-slate-800 pb-2">
              <div className="flex items-center space-x-1.5">
                <ImageIcon className="w-5 h-5 text-brand-blue dark:text-blue-400" />
                <h3 className="text-base font-extrabold text-brand-blue dark:text-white">
                  {t.upload_photo_modal_title || "Sartaroshxona rasmini qo'shish"}
                </h3>
              </div>
              <button
                onClick={() => setShowSalonPhotoModal(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 font-bold"
              >
                ✕
              </button>
            </div>

            {/* Preview if selected */}
            {tempSalonPhotoUrl && (
              <div className="relative aspect-video rounded-2xl overflow-hidden mb-3 bg-gray-100 border border-gray-200">
                <img
                  src={tempSalonPhotoUrl}
                  alt="Preview"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setTempSalonPhotoUrl('')}
                  className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* File input from device */}
            <input
              type="file"
              ref={salonFileInputRef}
              accept="image/*"
              onChange={handleSalonPhotoFileUpload}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => salonFileInputRef.current?.click()}
              className="w-full py-3 bg-amber-50 hover:bg-amber-100 text-brand-blue rounded-2xl text-xs font-bold transition-colors flex items-center justify-center space-x-2 border border-amber-200/80 mb-3 shadow-2xs"
            >
              <Upload className="w-4 h-4 text-brand-orange" />
              <span>{t.choose_file || "Telefondan rasm tanlash (Galereya / Kamera)"}</span>
            </button>

            <div className="flex space-x-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setShowSalonPhotoModal(false)}
                className="flex-1 py-2.5 text-xs font-bold rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50"
              >
                {t.btn_cancel}
              </button>
              <button
                type="button"
                disabled={!tempSalonPhotoUrl}
                onClick={handleAddSalonPhoto}
                className={`flex-1 py-2.5 text-xs font-extrabold rounded-xl transition-all shadow-md ${
                  tempSalonPhotoUrl
                    ? 'bg-brand-orange hover:bg-brand-orange-hover text-brand-blue'
                    : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                }`}
              >
                {t.btn_save}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Preview for single photo in Admin */}
      {previewPhoto && (
        <div
          onClick={() => setPreviewPhoto(null)}
          className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4 backdrop-blur-md"
        >
          <div className="relative max-w-md w-full">
            <button
              onClick={() => setPreviewPhoto(null)}
              className="absolute -top-10 right-0 w-8 h-8 rounded-full bg-white/20 text-white flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={previewPhoto}
              alt="Salon Full"
              className="w-full rounded-2xl max-h-[80vh] object-contain shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}

      {/* MODAL 1: Xizmat qo'shish / tahrirlash */}
      {showServiceModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 max-w-sm w-full shadow-2xl max-h-[90vh] overflow-y-auto border border-gray-100 dark:border-slate-800 text-slate-900 dark:text-white">
            <h3 className="text-base font-extrabold text-brand-blue dark:text-white mb-3">
              {editingServiceId ? t.modal_edit_service_title : t.modal_add_service_title}
            </h3>

            <form onSubmit={handleSaveService} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1">
                  {t.modal_service_name} *
                </label>
                <input
                  type="text"
                  required
                  value={formServiceName}
                  onChange={(e) => setFormServiceName(e.target.value)}
                  placeholder={t.modal_service_name_placeholder}
                  className="w-full bg-gray-50 dark:bg-slate-800 rounded-xl p-2.5 text-xs text-gray-800 dark:text-white border border-gray-200 dark:border-slate-700 focus:outline-none focus:border-brand-blue"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1">
                  {t.modal_service_price} *
                </label>
                <input
                  type="number"
                  required
                  value={formServicePrice}
                  onChange={(e) => setFormServicePrice(e.target.value)}
                  placeholder="50000"
                  className="w-full bg-gray-50 dark:bg-slate-800 rounded-xl p-2.5 text-xs text-gray-800 dark:text-white border border-gray-200 dark:border-slate-700 focus:outline-none focus:border-brand-blue font-bold text-brand-blue dark:text-amber-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1">
                  {t.service_duration_label || "Davomiyligi (daq)"} *
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="5"
                    max="480"
                    step="5"
                    required
                    value={formServiceDuration ? String(formServiceDuration).replace(/\D/g, '') : ''}
                    onChange={(e) => setFormServiceDuration(e.target.value)}
                    placeholder="Masalan: 40"
                    className="w-full bg-gray-50 dark:bg-slate-800 rounded-xl p-2.5 pr-14 text-xs text-gray-800 dark:text-white border border-gray-200 dark:border-slate-700 focus:outline-none focus:border-brand-blue font-bold text-brand-blue dark:text-amber-400"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400 dark:text-slate-400 pointer-events-none">
                    {lang === 'ru' ? 'мин' : lang === 'en' ? 'min' : 'daq'}
                  </span>
                </div>
                {/* Tezkor tavsiyalar */}
                <div className="flex items-center space-x-1.5 mt-1.5 overflow-x-auto no-scrollbar">
                  {[20, 30, 40, 50, 60, 90].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setFormServiceDuration(String(mins))}
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border transition-all ${
                        String(formServiceDuration).replace(/\D/g, '') === String(mins)
                          ? 'bg-brand-blue text-white border-brand-blue'
                          : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:bg-gray-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {mins} {lang === 'ru' ? 'мин' : lang === 'en' ? 'min' : 'daq'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3 bg-amber-50/70 dark:bg-slate-800/80 rounded-2xl border border-amber-200/70 dark:border-amber-500/30">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formIsPromo}
                    onChange={(e) => setFormIsPromo(e.target.checked)}
                    className="w-4 h-4 rounded text-brand-orange focus:ring-brand-orange"
                  />
                  <span className="text-xs font-bold text-amber-900 dark:text-amber-400">
                    {t.is_promo_label}
                  </span>
                </label>

                {formIsPromo && (
                  <div className="mt-2.5 space-y-2 pt-2 border-t border-amber-200/50 dark:border-amber-500/30">
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-600 dark:text-slate-300 mb-0.5">
                        {t.promo_old_price_label}
                      </label>
                      <input
                        type="number"
                        value={formOldPrice}
                        onChange={(e) => setFormOldPrice(e.target.value)}
                        placeholder="60000"
                        className="w-full bg-white dark:bg-slate-900 rounded-xl p-2 text-xs text-gray-800 dark:text-white border border-gray-200 dark:border-slate-700 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-gray-600 dark:text-slate-300 mb-0.5">
                        {t.promo_badge_label}
                      </label>
                      <input
                        type="text"
                        value={formPromoBadge}
                        onChange={(e) => setFormPromoBadge(e.target.value)}
                        placeholder={t.promo_badge_placeholder}
                        className="w-full bg-white dark:bg-slate-900 rounded-xl p-2 text-xs text-gray-800 dark:text-white border border-gray-200 dark:border-slate-700 focus:outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex space-x-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowServiceModal(false)}
                  className="flex-1 py-2.5 text-xs font-bold rounded-xl border border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800"
                >
                  {t.btn_cancel}
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 text-xs font-extrabold rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-brand-blue shadow-md"
                >
                  {t.btn_save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Bank kartasini ulash (Uzcard / Humo / Visa / Mastercard) */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
          <div className="bg-white dark:bg-[#0F172A] rounded-t-3xl sm:rounded-3xl p-5 max-w-sm w-full shadow-2xl max-h-[85vh] flex flex-col border border-gray-100 dark:border-slate-800 text-slate-900 dark:text-white">
            <div className="flex items-center justify-between border-b pb-3 border-gray-100 dark:border-slate-800">
              <h3 className="font-extrabold text-base text-brand-blue dark:text-white">
                {t.payment_methods_title}
              </h3>
              <button
                onClick={() => setShowPaymentModal(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-white font-bold p-1"
              >
                ✕
              </button>
            </div>

            <div className="my-2 p-2.5 bg-blue-50/70 dark:bg-slate-900 rounded-2xl border border-blue-100 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs text-brand-blue dark:text-slate-300 font-semibold">
                {lang === 'ru' ? 'Стоимость подписки:' : lang === 'en' ? 'Monthly subscription:' : 'Oylik obuna narxi:'}
              </span>
              <span className="text-sm font-black text-brand-orange dark:text-amber-400">
                {(platformSettings.subscription_price || 50000).toLocaleString()} UZS
              </span>
            </div>

            <div className="space-y-2 overflow-y-auto flex-1 mt-1">

              {/* To'g'ridan-to'g'ri karta o'tkazmasi (P2P) */}
              {platformSettings.payment_card && (
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                      {lang === 'ru' ? 'Перевод на карту платформы:' : lang === 'en' ? 'Transfer to platform card:' : "Platforma kartasiga o'tkazish:"}
                    </span>
                    <button
                      onClick={() => {
                        navigator.clipboard?.writeText(platformSettings.payment_card.replace(/\s+/g, ''));
                        alert(`Karta raqami nusxalandi: ${platformSettings.payment_card}`);
                      }}
                      className="text-[10px] bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-extrabold px-2.5 py-1 rounded-full transition-all border border-slate-300/60 dark:border-slate-700"
                    >
                      {lang === 'ru' ? 'Копировать 📋' : lang === 'en' ? 'Copy 📋' : 'Nusxalash 📋'}
                    </button>
                  </div>
                  <div className="font-mono text-xs font-bold text-slate-900 dark:text-white tracking-wider">
                    {platformSettings.payment_card}
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                    Istalgan ilovadan (Click, Payme, Uzum, Bank ilovasi) o'tkazishingiz mumkin.
                  </p>
                  {platformSettings.support_telegram && (
                    <a
                      href={`https://t.me/${platformSettings.support_telegram.replace('@', '')}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2.5 block text-center py-2 px-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11px] rounded-xl transition-all shadow-xs"
                    >
                      Chekni adminga yuborish ({platformSettings.support_telegram}) &rarr;
                    </a>
                  )}
                </div>
              )}

              <button
                onClick={() => handleOpenPaymentApp('click')}
                className="w-full p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-slate-200/80 dark:border-slate-800 text-slate-900 dark:text-white flex items-center justify-between text-xs font-bold transition-all shadow-2xs active:scale-98"
              >
                <div className="flex items-center space-x-2.5">
                  <span className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-[11px] font-black shadow-xs">C</span>
                  <span className="font-extrabold">{t.pay_with_click}</span>
                </div>
                <span className="text-[11px] text-blue-600 dark:text-blue-400 font-black">{(platformSettings.subscription_price || 50000).toLocaleString()} UZS</span>
              </button>

              <button
                onClick={() => handleOpenPaymentApp('payme')}
                className="w-full p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-slate-200/80 dark:border-slate-800 text-slate-900 dark:text-white flex items-center justify-between text-xs font-bold transition-all shadow-2xs active:scale-98"
              >
                <div className="flex items-center space-x-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#00CCCC] text-slate-950 flex items-center justify-center text-[11px] font-black shadow-xs">P</span>
                  <span className="font-extrabold">{t.pay_with_payme}</span>
                </div>
                <span className="text-[11px] text-teal-600 dark:text-teal-400 font-black">{(platformSettings.subscription_price || 50000).toLocaleString()} UZS</span>
              </button>

              <button
                onClick={() => handleOpenPaymentApp('uzum')}
                className="w-full p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-slate-200/80 dark:border-slate-800 text-slate-900 dark:text-white flex items-center justify-between text-xs font-bold transition-all shadow-2xs active:scale-98"
              >
                <div className="flex items-center space-x-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#7000FF] text-white flex items-center justify-center text-[11px] font-black shadow-xs">U</span>
                  <span className="font-extrabold">{t.pay_with_uzum}</span>
                </div>
                <span className="text-[11px] text-purple-600 dark:text-purple-400 font-black">{(platformSettings.subscription_price || 50000).toLocaleString()} UZS</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Hisobdan chiqish (Log Out) */}
      {showLogoutModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 max-w-sm w-full shadow-2xl border border-gray-100 dark:border-slate-800 text-slate-900 dark:text-white">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-brand-blue dark:text-blue-400 flex items-center justify-center mx-auto mb-3">
              <LogOut className="w-6 h-6" />
            </div>
            <h3 className="text-base font-extrabold text-brand-blue dark:text-white text-center mb-1">
              {t.logout_modal_title || "Hisobdan chiqish"}
            </h3>
            <p className="text-xs text-gray-500 dark:text-slate-400 text-center mb-5 leading-relaxed">
              {t.logout_modal_desc || "Hisobdan chiqsangiz ham barcha xizmatlaringiz, mijozlar va reytingingiz saqlanadi."}
            </p>
            <div className="flex space-x-2">
              <button
                onClick={() => setShowLogoutModal(false)}
                className="flex-1 py-2.5 text-xs font-bold rounded-xl border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800"
              >
                {t.btn_cancel}
              </button>
              <button
                onClick={() => {
                  setShowLogoutModal(false);
                  if (onLogout) onLogout();
                }}
                className="flex-1 py-2.5 text-xs font-extrabold rounded-xl bg-brand-blue hover:bg-brand-blue-dark text-white shadow-md"
              >
                {t.btn_logout || "Chiqish"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Akkauntni butunlay o'chirish (Delete Account) */}
      {showDeleteAccountModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 max-w-sm w-full shadow-2xl border-2 border-red-200 dark:border-red-900/50 text-slate-900 dark:text-white">
            <div className="w-12 h-12 rounded-2xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto mb-3">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-extrabold text-red-600 dark:text-red-400 text-center mb-1">
              {t.delete_modal_title || "Akkauntni butunlay o'chirish"}
            </h3>
            <div className="p-3 bg-red-50/70 dark:bg-red-950/30 rounded-2xl border border-red-100 dark:border-red-900/40 my-3 text-[11px] text-red-700 dark:text-red-300 leading-relaxed">
              {t.delete_modal_warning || "DIQQAT! Akkauntingizni o'chirsangiz, siz umumiy usta katalogidan o'chirilasiz. Barcha mijozlar, izohlar va reytingingiz qayta tiklanmaydi!"}
            </div>
            <div className="flex space-x-2 mt-4">
              <button
                onClick={() => setShowDeleteAccountModal(false)}
                className="flex-1 py-2.5 text-xs font-bold rounded-xl border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800"
              >
                {t.btn_cancel}
              </button>
              <button
                onClick={async () => {
                  setShowDeleteAccountModal(false);
                  if (onDeleteAccount) await onDeleteAccount();
                }}
                className="flex-1 py-2.5 text-xs font-extrabold rounded-xl bg-red-600 hover:bg-red-700 text-white shadow-md"
              >
                {t.confirm_delete_btn || "Ha, o'chirish"}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* MODAL 1: 🚶‍♂️ Jonli Mijoz (Walk-in / Offline Client) */}
      {showWalkInModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 max-w-sm w-full shadow-2xl max-h-[90vh] overflow-y-auto border border-gray-100 dark:border-slate-800">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800 mb-3">
              <div className="flex items-center space-x-2">
                <div className="w-9 h-9 rounded-xl bg-orange-100 dark:bg-amber-950/50 text-brand-orange dark:text-amber-400 flex items-center justify-center font-black">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-gray-900 dark:text-white">
                    {lang === 'ru' ? 'Запись клиента с улицы 🚶‍♂️' : lang === 'en' ? 'Walk-in Client Entry 🚶‍♂️' : 'Jonli mijoz kiritish 🚶‍♂️'}
                  </h3>
                  <p className="text-[10px] text-gray-500 dark:text-slate-400">
                    {lang === 'ru' ? 'Клиент без предварительной записи' : lang === 'en' ? 'Client without prior booking' : "Ko'chadan kirgan yoki telefon qilgan mijoz"}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowWalkInModal(false)}
                className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-400 hover:text-gray-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitWalkIn} className="space-y-3">
              <div>
                <label className="block text-[11px] font-black text-gray-700 dark:text-slate-300 uppercase mb-1">
                  {lang === 'ru' ? 'Имя клиента' : lang === 'en' ? 'Client Name' : 'Mijoz ismi'}
                </label>
                <input
                  type="text"
                  placeholder={lang === 'ru' ? 'Например: Рустам' : lang === 'en' ? 'E.g. Rustam' : 'Masalan: Rustam'}
                  value={walkInName}
                  onChange={(e) => setWalkInName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white text-xs font-semibold focus:outline-none focus:border-brand-blue"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-black text-gray-700 dark:text-slate-300 uppercase mb-1">
                  Telefon raqami (ixtiyoriy)
                </label>
                <input
                  type="tel"
                  placeholder="+998 90 123 45 67"
                  value={walkInPhone}
                  onChange={(e) => setWalkInPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white text-xs font-semibold focus:outline-none focus:border-brand-blue"
                />
              </div>

              <div>
                <label className="block text-[11px] font-black text-gray-700 dark:text-slate-300 uppercase mb-1">
                  Xizmat turi
                </label>
                <select
                  value={walkInServiceId}
                  onChange={(e) => {
                    setWalkInServiceId(e.target.value);
                    const s = servicesList.find(item => item.id === e.target.value);
                    if (s) setWalkInPrice(s.price);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 text-xs font-semibold focus:outline-none focus:border-brand-blue bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                >
                  {servicesList.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name} — {s.price.toLocaleString()} UZS
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-black text-gray-700 dark:text-slate-300 uppercase mb-1">
                    Narxi (UZS)
                  </label>
                  <input
                    type="number"
                    step="1000"
                    value={walkInPrice}
                    onChange={(e) => setWalkInPrice(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white text-xs font-bold focus:outline-none focus:border-brand-blue"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-black text-gray-700 dark:text-slate-300 uppercase mb-1">
                    Vaqt
                  </label>
                  <input
                    type="text"
                    value={walkInTime}
                    onChange={(e) => setWalkInTime(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white text-xs font-bold focus:outline-none focus:border-brand-blue"
                    placeholder="14:30"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-black text-gray-700 dark:text-slate-300 uppercase mb-1">
                  To'lov usuli
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setWalkInPaymentType('cash')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 border transition-all ${
                      walkInPaymentType === 'cash'
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-800 dark:text-emerald-300 shadow-xs'
                        : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300'
                    }`}
                  >
                    <span>💵 Naqd pul</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setWalkInPaymentType('card')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 border transition-all ${
                      walkInPaymentType === 'card'
                        ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-500 text-brand-blue dark:text-blue-300 shadow-xs'
                        : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300'
                    }`}
                  >
                    <span>💳 Karta / Click</span>
                  </button>
                </div>
              </div>

              <div className="flex space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowWalkInModal(false)}
                  className="flex-1 py-2.5 text-xs font-bold rounded-xl border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800"
                >
                  {t.btn_cancel || (lang === 'ru' ? 'Отмена' : lang === 'en' ? 'Cancel' : 'Bekor qilish')}
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 text-xs font-black rounded-xl bg-brand-blue hover:bg-brand-blue-dark dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 shadow-md active:scale-95 transition-all"
                >
                  {lang === 'ru' ? 'Внести в кассу ✓' : lang === 'en' ? 'Add to Cash ✓' : "Kassaga qo'shish ✓"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: 🧾 Kun Yakunida "Kassa Cheki" (Daily Revenue Receipt) */}
      {showDailyReceiptModal && (() => {
        const completedApts = appointments.filter(a => a.status === 'completed');
        const pendingApts = appointments.filter(a => a.status === 'pending');
        const cancelledApts = appointments.filter(a => a.status === 'cancelled');
        const cashTotal = completedApts
          .filter(a => a.paymentType === 'cash' || !a.paymentType)
          .reduce((sum, a) => sum + (Number(a.price) || 0), 0);
        const cardTotal = completedApts
          .filter(a => a.paymentType === 'card')
          .reduce((sum, a) => sum + (Number(a.price) || 0), 0);
        const netTotal = cashTotal + cardTotal;
        const now = new Date();
        const dateStr = now.toLocaleDateString(lang === 'ru' ? 'ru-RU' : lang === 'en' ? 'en-US' : 'uz-UZ', { year: 'numeric', month: 'long', day: 'numeric' });
        const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

        return (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in">
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 max-w-sm w-full shadow-2xl max-h-[92vh] overflow-y-auto border border-gray-100 dark:border-slate-800 text-slate-900 dark:text-white">
              <div className="flex items-center justify-between pb-2 border-b border-gray-100 dark:border-slate-800">
                <div className="flex items-center space-x-1.5 text-xs font-black text-gray-800 dark:text-white">
                  <Receipt className="w-4 h-4 text-emerald-600" />
                  <span>{lang === 'ru' ? 'ИТОГОВЫЙ КАССОВЫЙ ЧЕК' : lang === 'en' ? 'END OF DAY RECEIPT' : 'KUN YAKUNI KASSA CHEKI'}</span>
                </div>
                <button
                  onClick={() => setShowDailyReceiptModal(false)}
                  className="p-1 rounded-full text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Thermal POS Receipt Design */}
              <div className="mt-3 p-4 bg-gray-50/90 dark:bg-slate-800/90 rounded-2xl border-2 border-dashed border-gray-300 dark:border-slate-700 font-mono text-[11px] space-y-2.5">
                <div className="text-center pb-2 border-b border-dashed border-gray-300 dark:border-slate-700">
                  <div className="font-extrabold text-sm tracking-wider text-gray-900 dark:text-white">
                    BARBERHUB POS
                  </div>
                  <div className="text-[10px] text-gray-500 dark:text-slate-400 font-sans mt-0.5">
                    {barberProfile.name || "Sardor Karimov"}
                  </div>
                  <div className="text-[9px] text-gray-400 dark:text-slate-500 mt-0.5">
                    {dateStr} | {timeStr}
                  </div>
                </div>

                {/* Operations Summary */}
                <div className="space-y-1 py-1 border-b border-dashed border-gray-300 dark:border-slate-700">
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-slate-400">{lang === 'ru' ? 'Всего клиентов:' : lang === 'en' ? 'Total clients:' : 'Jami mijozlar:'}</span>
                    <span className="font-bold text-gray-800 dark:text-slate-200">{appointments.length} {t.clients_count_unit || 'ta'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-slate-400">{lang === 'ru' ? 'Обслужено:' : lang === 'en' ? 'Served:' : "Xizmat ko'rsatilgan:"}</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">{completedApts.length} {t.clients_count_unit || 'ta'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-slate-400">{lang === 'ru' ? 'Ожидают:' : lang === 'en' ? 'Pending:' : 'Kutilmoqda:'}</span>
                    <span className="font-bold text-amber-600 dark:text-amber-400">{pendingApts.length} {t.clients_count_unit || 'ta'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-slate-400">{lang === 'ru' ? 'Отменено:' : lang === 'en' ? 'Cancelled:' : 'Bekor qilingan:'}</span>
                    <span className="font-bold text-red-500 dark:text-red-400">{cancelledApts.length} {t.clients_count_unit || 'ta'}</span>
                  </div>
                </div>

                {/* Financial Breakdown */}
                <div className="space-y-1.5 py-1 border-b border-dashed border-gray-300 dark:border-slate-700">
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-slate-400">{lang === 'ru' ? 'Выручка наличными:' : lang === 'en' ? 'Cash revenue:' : 'Naqd pul tushumi:'}</span>
                    <span className="font-bold text-gray-900 dark:text-white">{cashTotal.toLocaleString()} UZS</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-slate-400">{lang === 'ru' ? 'Выручка по карте:' : lang === 'en' ? 'Card revenue:' : 'Karta / Click tushumi:'}</span>
                    <span className="font-bold text-gray-900 dark:text-white">{cardTotal.toLocaleString()} UZS</span>
                  </div>
                </div>

                {/* Grand Total */}
                <div className="pt-1 flex justify-between items-baseline text-xs font-black">
                  <span className="text-gray-900 dark:text-white">{lang === 'ru' ? 'ИТОГО КАССА:' : lang === 'en' ? 'TOTAL REVENUE:' : 'JAMI KASSA:'}</span>
                  <span className="text-emerald-600 dark:text-emerald-400 text-sm">{netTotal.toLocaleString()} UZS</span>
                </div>

                <div className="text-center pt-2 text-[9px] text-gray-400 dark:text-slate-500">
                  {lang === 'ru' ? '*** ДЕНЬ УСПЕШНО ЗАВЕРШЁН ***' : lang === 'en' ? '*** DAY SUCCESSFULLY CLOSED ***' : '*** KUN MUVAFFAQIYATLI YAKUNLANDI ***'}
                </div>
              </div>

              {receiptSentToTg && (
                <div className="mt-3 p-2.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40 rounded-xl text-center text-xs font-bold flex items-center justify-center space-x-1.5 animate-in fade-in">
                  <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>{lang === 'ru' ? 'Кассовый чек отправлен в Telegram! ✓' : lang === 'en' ? 'Receipt sent to your Telegram! ✓' : 'Kassa cheki Telegramingizga yuborildi! ✓'}</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="space-y-2 mt-4">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      hapticFeedback.selection();
                      window.print();
                    }}
                    className="py-2.5 px-3 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-800 dark:text-slate-200 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition-all"
                  >
                    <Printer className="w-3.5 h-3.5 text-gray-600 dark:text-slate-400" />
                    <span>{lang === 'ru' ? 'Печать' : lang === 'en' ? 'Print' : 'Chop etish'}</span>
                  </button>
                  <button
                    onClick={() => {
                      hapticFeedback.notification('success');
                      setReceiptSentToTg(true);
                    }}
                    className="py-2.5 px-3 bg-brand-blue hover:bg-brand-blue-dark text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 shadow-sm transition-all"
                  >
                    <Send className="w-3.5 h-3.5 text-blue-200" />
                    <span>{lang === 'ru' ? 'В Telegram 📲' : lang === 'en' ? 'To Telegram 📲' : 'Telegramga 📲'}</span>
                  </button>
                </div>
                <button
                  onClick={() => setShowDailyReceiptModal(false)}
                  className="w-full py-2 bg-gray-50 dark:bg-slate-800 hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-600 dark:text-slate-300 rounded-xl text-xs font-bold"
                >
                  {lang === 'ru' ? 'Закрыть' : lang === 'en' ? 'Close' : 'Yopish'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* MODAL 3: 📢 1-Bosishda Mijozni Chaqirish Pop-up Alert */}
      {calledClientAlert && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 max-w-sm w-full shadow-2xl text-center border border-gray-100 dark:border-slate-800 text-slate-900 dark:text-white">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center mx-auto mb-3 shadow-lg animate-bounce">
              <Radio className="w-7 h-7" />
            </div>
            <h3 className="text-base font-black text-brand-blue dark:text-white mb-1">
              {lang === 'ru' ? 'Клиент успешно вызван! 📢' : lang === 'en' ? 'Client Alert Sent! 📢' : 'Mijozga Tezkor Xabar Yuborildi! 📢'}
            </h3>
            <p className="text-xs text-gray-500 dark:text-slate-400 mb-4 font-medium">
              {lang === 'ru' ? 'Клиенту отправлено голосовое и текстовое уведомление в Telegram о том, что его очередь подошла.' : lang === 'en' ? 'Client received a notification in Telegram that their turn has arrived.' : 'Telegram bot orqali mijozga navbati yetgani haqida ovozli va matnli bildirishnoma yetkazildi.'}
            </p>

            <div className="p-3 bg-blue-50/70 dark:bg-slate-800/80 rounded-2xl border border-blue-100 dark:border-slate-700 text-left text-xs space-y-1 mb-4">
              <div className="flex justify-between">
                <span className="text-gray-500 dark:text-slate-400">{lang === 'ru' ? 'Клиент:' : lang === 'en' ? 'Client:' : 'Mijoz:'}</span>
                <span className="font-extrabold text-gray-900 dark:text-white">{calledClientAlert.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 dark:text-slate-400">{lang === 'ru' ? 'Время:' : lang === 'en' ? 'Time:' : 'Vaqt:'}</span>
                <span className="font-bold text-brand-orange">{calledClientAlert.time}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 dark:text-slate-400">{t.service_label || (lang === 'ru' ? 'Услуга:' : lang === 'en' ? 'Service:' : 'Xizmat:')}</span>
                <span className="font-medium text-gray-700 dark:text-slate-300">{getTranslatedServiceName(calledClientAlert.service, lang)}</span>
              </div>
            </div>

            <button
              onClick={() => {
                hapticFeedback.impact('light');
                setCalledClientAlert(null);
              }}
              className="w-full py-2.5 bg-brand-blue hover:bg-brand-blue-dark text-white rounded-xl text-xs font-black shadow-md active:scale-95 transition-all"
            >
              {lang === 'ru' ? 'Понятно ✓' : lang === 'en' ? 'Got it ✓' : 'Tushunarli ✓'}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
