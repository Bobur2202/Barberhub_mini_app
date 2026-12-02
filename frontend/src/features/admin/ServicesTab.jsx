import React from 'react';
import {
  CheckCircle, XCircle, Clock, Phone, MessageSquare, Scissors, User, Plus, Edit3, Trash2,
  TrendingUp, DollarSign, Calendar, RefreshCw, Sparkles, Camera, Image as ImageIcon, Check,
  ChevronRight, AlertCircle, CreditCard, ShieldCheck, ExternalLink, BellRing, LogOut, Award,
  Users, Coffee, Power, FileText, Share2, Zap, UserCheck, UserPlus, Send, PhoneCall, Rocket, CheckCircle2,
  Tag, Edit2
} from 'lucide-react';
import {
  getTranslatedServiceName, formatServiceDuration, formatAppointmentDate,
  getTranslatedPromoBadge, getTranslatedDayName, getTranslatedRole
} from '../../data/serviceTranslations';
import { hapticFeedback } from '../../utils/haptics';
import TimePickerField, { AVATAR_PRESETS, SALON_PRESETS } from './TimePickerField';

export default function ServicesTab(props) {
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
          {/* 4. Xizmatlar boshqaruvi (CRUD & Aksiya/Talabalar) */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 shadow-sm border border-blue-50 dark:border-slate-800">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-1.5">
                <Scissors className="w-4 h-4 text-brand-blue dark:text-blue-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-slate-200">
                  {t.my_services_title}
                </h3>
              </div>
              <button
              onClick={handleOpenAddService}
              className="text-xs font-extrabold text-brand-blue dark:text-blue-300 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 px-2.5 py-1 rounded-xl flex items-center space-x-1 transition-colors border border-emerald-200/60 dark:border-emerald-800"
            >
              <Plus className="w-3.5 h-3.5 text-brand-orange" />
              <span>{t.btn_new_service}</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {servicesList.map((srv) => (
              <div
                key={srv.id}
                className="p-3 rounded-2xl bg-gray-50 dark:bg-slate-800/80 border border-gray-100 dark:border-slate-700 hover:border-blue-100 dark:hover:border-slate-600 transition-all"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 pr-2">
                    <div className="flex items-center space-x-1.5 flex-wrap gap-y-1">
                      <h4 className="font-bold text-gray-900 dark:text-white text-xs">
                        {getTranslatedServiceName(srv.name, lang)}
                      </h4>
                      {srv.isPromo && (
                        <span className="text-xs bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-bold px-2 py-0.5 rounded-full flex items-center space-x-1">
                          <Tag className="w-2.5 h-2.5" />
                          <span>{getTranslatedPromoBadge(srv.promoBadge, lang) || (lang === 'ru' ? 'Акция' : lang === 'en' ? 'Offer' : 'Aksiya')}</span>
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-gray-400 dark:text-slate-400 block mt-0.5">
                      {formatServiceDuration(srv.duration, lang)}
                    </span>
                  </div>

                  <div className="flex items-center space-x-1">
                    <button
                      onClick={() => handleOpenEditService(srv)}
                      className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300 hover:text-brand-blue dark:hover:text-blue-400 hover:border-brand-blue transition-colors"
                      title={t.btn_edit}
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => handleDeleteService(srv.id)}
                      className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-400 hover:text-red-500 hover:border-red-300 transition-colors"
                      title={t.btn_delete}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <div className="mt-2 pt-2 border-t border-gray-200/60 dark:border-slate-700 flex items-center justify-between">
                  <span className="text-xs text-gray-400 dark:text-slate-400 font-medium">
                    {t.service_price_label || (lang === 'ru' ? 'Цена:' : lang === 'en' ? 'Price:' : 'Narxi:')}
                  </span>
                  <div className="text-right">
                    {srv.oldPrice && (
                      <span className="text-xs text-gray-400 dark:text-slate-500 line-through mr-1.5">
                        {srv.oldPrice.toLocaleString()} UZS
                      </span>
                    )}
                    <span className={`font-black ${srv.isPromo ? 'text-brand-orange' : 'text-brand-blue dark:text-blue-400'}`}>
                      {srv.price.toLocaleString()} UZS
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button
            onClick={handleOpenAddService}
            className="w-full mt-3.5 py-3 rounded-2xl font-bold text-xs text-brand-blue bg-brand-orange hover:bg-brand-orange-hover transition-all flex items-center justify-center space-x-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>{t.add_new_service}</span>
          </button>
        </div>

        {/* Sartaroshxona va Ishlar Galereyasi (Portfolio) */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 shadow-sm border border-blue-50 dark:border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-1.5">
              <Camera className="w-4 h-4 text-brand-blue dark:text-blue-400" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-slate-200">
                {t.salon_photos_title || "Sartaroshxona & Ishlar galereyasi"}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowSalonPhotoModal(true)}
              className="text-xs font-extrabold text-brand-blue dark:text-blue-300 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 px-2.5 py-1 rounded-xl flex items-center space-x-1 transition-colors border border-emerald-200/60 dark:border-emerald-800"
            >
              <Plus className="w-3.5 h-3.5 text-brand-orange" />
              <span>{t.add_salon_photo || (lang === 'ru' ? '+ Фото' : lang === 'en' ? '+ Photo' : '+ Rasm')}</span>
            </button>
          </div>

          <p className="text-xs text-gray-500 dark:text-slate-400 mb-3 leading-relaxed">
            {t.salon_photos_desc || (lang === 'ru' ? 'Клиенты увидят эти фотографии при посещении вашего профиля:' : lang === 'en' ? 'Clients will see these photos when visiting your profile:' : "Mijozlar profilingizga kirganda sizning ishlaringiz va sartaroshxona qulayliklarini ko'rishadi:")}
          </p>

          <div className="grid grid-cols-3 gap-2">
            {(barberProfile.salonPhotos || []).map((photoUrl, idx) => (
              <div key={idx} className="relative group rounded-2xl overflow-hidden aspect-square border border-gray-100 dark:border-slate-700 shadow-2xs">
                <img
                  src={photoUrl}
                  alt={`Portfolio ${idx + 1}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <button
                  type="button"
                  onClick={() => handleDeleteSalonPhoto(idx)}
                  className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-red-600/80 hover:bg-red-600 text-white flex items-center justify-center transition-colors shadow-sm"
                  title={t.btn_delete || "O'chirish"}
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}

            <button
              type="button"
              onClick={() => setShowSalonPhotoModal(true)}
              className="border-2 border-dashed border-gray-200 dark:border-slate-700 hover:border-brand-blue/50 rounded-2xl aspect-square flex flex-col items-center justify-center text-gray-400 dark:text-slate-400 hover:text-brand-blue dark:hover:text-blue-400 bg-gray-50/50 dark:bg-slate-800/50 hover:bg-blue-50/30 dark:hover:bg-slate-800 transition-all"
            >
              <Plus className="w-5 h-5 text-brand-orange mb-1" />
              <span className="text-xs font-bold">
                {t.add_salon_photo || (lang === 'ru' ? 'Добавить фото' : lang === 'en' ? 'Add photo' : "Rasm qo'shish")}
              </span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
