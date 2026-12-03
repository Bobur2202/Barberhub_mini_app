import React from 'react';
import {
  CheckCircle, XCircle, Clock, Phone, MessageSquare, Scissors, User, Plus, Edit3, Trash2,
  TrendingUp, DollarSign, Calendar, RefreshCw, Sparkles, Camera, Image as ImageIcon, Check,
  ChevronRight, AlertCircle, CreditCard, ShieldCheck, ExternalLink, BellRing, LogOut, Award,
  Users, Coffee, Power, FileText, Share2, Zap, UserCheck, UserPlus, Send, PhoneCall, Rocket, CheckCircle2,
  Receipt, Cloud, Smartphone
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
          <div className="bg-surface rounded-3xl p-5 shadow-sm border border-border">
            <div className="flex items-center justify-between mb-3 border-b border-border pb-2.5">
              <div className="flex items-center space-x-1.5">
                <DollarSign className="w-4 h-4 text-success" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-ink-2">
                  {t.daily_cash_stats || (lang === 'ru' ? 'ЕЖЕДНЕВНАЯ КАССА И СТАТИСТИКА' : lang === 'en' ? 'DAILY CASH & STATISTICS' : 'Kunlik Kassa & Statistika')}
                </h3>
              </div>
              <span className="text-xs font-extrabold text-success bg-success-bg px-2 py-0.5 rounded-full border border-emerald-200">
                {t.today_badge || (lang === 'ru' ? 'Сегодня' : lang === 'en' ? 'Today' : 'Bugun')}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3.5 bg-success-bg/70 border border-emerald-100 rounded-2xl">
                <span className="text-xs font-bold text-muted block">
                  {t.today_revenue_title || t.today_revenue || (lang === 'ru' ? 'Касса за сегодня' : lang === 'en' ? "Today's revenue" : 'Bugungi kassa')}
                </span>
                <span className="text-lg font-black text-success block mt-0.5">
                  {todayRevenue.toLocaleString()} UZS
                </span>
                <span className="text-xs text-success font-medium">
                  {t.accepted_and_completed || (lang === 'ru' ? 'Принято + Завершено' : lang === 'en' ? 'Accepted + Completed' : 'Qabul qilingan + Tugatilgan')}
                </span>
              </div>

              <div className="p-3.5 bg-info-bg border border-border rounded-2xl">
                <span className="text-xs font-bold text-muted block">
                  {t.total_clients_label || (lang === 'ru' ? 'Всего клиентов' : lang === 'en' ? 'Total clients' : 'Jami mijozlar')}
                </span>
                <span className="text-lg font-black text-ink block mt-0.5">
                  {appointments.length} {t.clients_count_unit || (lang === 'ru' ? 'чел.' : lang === 'en' ? 'clients' : 'ta')}
                </span>
                <span className="text-xs text-muted font-medium">
                  {t.all_bookings_today || (lang === 'ru' ? 'Все записи на сегодня' : lang === 'en' ? 'All bookings today' : 'Bugungi barcha navbatlar')}
                </span>
              </div>
            </div>

            <div className="mt-3 p-3 bg-surface-2 rounded-2xl border border-border flex items-center justify-between text-xs">
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span className="text-ink-2 font-medium">
                  {t.completed_services_count || (lang === 'ru' ? 'Завершенные услуги:' : lang === 'en' ? 'Completed services:' : 'Tugatilgan xizmatlar:')}
                </span>
              </div>
              <span className="font-extrabold text-ink">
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
        </div>
    </>
  );
}
