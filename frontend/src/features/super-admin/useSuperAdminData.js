import { useState, useEffect, useCallback } from 'react';
import { tgAlert, tgConfirm } from '../../utils/tgDialogs';
import {
  getSuperAdminStats,
  manageBarberSubscription,
  sendSuperAdminBroadcast,
  getSuperAdminsList,
  addSuperAdminAccount,
  deleteSuperAdminAccount,
  getPlatformSettings,
  updatePlatformSettings,
} from '../../services/api';

export function useSuperAdminData() {
  const [statsData, setStatsData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [billingFilter, setBillingFilter] = useState('all');

  const [superAdminsList, setSuperAdminsList] = useState([]);
  const [newAdminTgId, setNewAdminTgId] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [isAddingAdmin, setIsAddingAdmin] = useState(false);
  const [adminActionError, setAdminActionError] = useState('');

  const [platformSettings, setPlatformSettings] = useState({
    subscription_price: 50000,
    vip_boost_price: 40000,
    payment_card: '8600 0000 0000 0000',
    payment_card_holder: "BARBERHUB MA'MURIYATI",
    click_url: 'https://my.click.uz/',
    payme_url: 'https://payme.uz/',
    trial_days: 14,
    support_telegram: '@barberhub_admin',
    announcement_active: false,
    announcement_text:
      "🎉 BarberHub platformasiga xush kelibsiz! Eng yaxshi ustalarga qulay navbat oling.",
    announcement_type: 'promo',
    maintenance_mode: false,
    maintenance_message:
      'Tizimda profilaktika ishlari olib borilmoqda. Tez orada qaytamiz!',
  });
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [settingsSaveMsg, setSettingsSaveMsg] = useState('');

  const [broadcastTarget, setBroadcastTarget] = useState('all');
  const [broadcastTitle, setBroadcastTitle] = useState('BarberHub Yangiliklari');
  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [isSendingBroadcast, setIsSendingBroadcast] = useState(false);
  const [broadcastResult, setBroadcastResult] = useState(null);

  const [toastMessage, setToastMessage] = useState('');

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  }, []);

  const loadStats = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await getSuperAdminStats();
      setStatsData(data);
    } catch (err) {
      showToast(err?.message || 'Statistikani yuklashda xatolik yuz berdi');
      setStatsData(null);
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  const loadAdmins = useCallback(async () => {
    try {
      const list = await getSuperAdminsList();
      if (list && Array.isArray(list)) {
        setSuperAdminsList(list);
      }
    } catch (e) {
      console.warn('Failed to load super admins list:', e);
    }
  }, []);

  useEffect(() => {
    loadStats();
    loadAdmins();
    getPlatformSettings()
      .then((res) => {
        if (res) setPlatformSettings((prev) => ({ ...prev, ...res }));
      })
      .catch(() => {});
  }, [loadStats, loadAdmins]);

  const handleSavePlatformSettings = async (e) => {
    e.preventDefault();
    setIsSavingSettings(true);
    setSettingsSaveMsg('');
    try {
      const res = await updatePlatformSettings(platformSettings);
      if (res?.success) {
        setPlatformSettings(res.settings);
        setSettingsSaveMsg("Tariflar va to'lov sozlamalari muvaffaqiyatli saqlandi! ✓");
        setTimeout(() => setSettingsSaveMsg(''), 4000);
        showToast('Tariflar muvaffaqiyatli yangilandi! ✓');
      }
    } catch (err) {
      await tgAlert('Xatolik: ' + err.message);
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleAddAdmin = async (e) => {
    e.preventDefault();
    if (!newAdminTgId.trim()) return;
    setIsAddingAdmin(true);
    setAdminActionError('');
    try {
      const res = await addSuperAdminAccount({
        newAdminId: newAdminTgId.trim(),
        name: newAdminName.trim() || `Admin (${newAdminTgId.trim()})`,
      });
      if (res?.success) {
        setSuperAdminsList(res.admins);
        setNewAdminTgId('');
        setNewAdminName('');
        showToast("Yangi super admin muvaffaqiyatli qo'shildi! ✓");
      } else {
        setAdminActionError(res?.detail || 'Xatolik yuz berdi');
      }
    } catch (err) {
      setAdminActionError(err.message || 'Xatolik yuz berdi');
    } finally {
      setIsAddingAdmin(false);
    }
  };

  const handleDeleteAdmin = async (adminId) => {
    const targetAdmin = superAdminsList.find((a) => String(a.id) === String(adminId));
    if (targetAdmin?.role === 'owner') {
      await tgAlert("Platforma egasini (Bosh adminni) o'chirib bo'lmaydi!");
      return;
    }
    if (!(await tgConfirm(`Haqiqatan ham bu adminni (ID: ${adminId}) ro'yxatdan o'chirmoqchimisiz?`))) {
      return;
    }
    try {
      const res = await deleteSuperAdminAccount({ adminId });
      if (res?.success) {
        setSuperAdminsList(res.admins);
        showToast("Admin muvaffaqiyatli o'chirildi! ✓");
      }
    } catch (err) {
      await tgAlert("O'chirishda xatolik: " + err.message);
    }
  };

  const handleSubscriptionAction = async (barberId, action) => {
    await manageBarberSubscription(barberId, action);
    showToast(
      action === 'extend_trial_7'
        ? 'Sinov muddati +7 kunga uzaytirildi! 🟡'
        : action === 'activate_paid'
          ? "Akkaunt faol obunaga o'tkazildi! 🟢"
          : action === 'suspend'
            ? "Akkaunt vaqtincha to'xtatildi! 🔴"
            : action === 'toggle_promoted'
              ? 'Usta Reklama maqomi yangilandi! 📢'
              : 'Tasdiqlanganlik (Verified ✅) holati yangilandi!'
    );
    loadStats();
  };

  const handleSendBroadcast = async (e) => {
    e.preventDefault();
    if (!broadcastMessage.trim()) return;
    setIsSendingBroadcast(true);
    try {
      const result = await sendSuperAdminBroadcast({
        target: broadcastTarget,
        title: broadcastTitle,
        message: broadcastMessage,
      });
      setBroadcastResult(result);
      showToast(result?.message || 'Xabarnoma muvaffaqiyatli tarqatildi! 📢');
      setBroadcastMessage('');
    } finally {
      setIsSendingBroadcast(false);
    }
  };

  const allBarbers = statsData?.billing?.all_barbers || [];
  const filteredBarbers = allBarbers.filter((b) => {
    const matchesSearch =
      (b.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (b.address || '').toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;
    if (billingFilter === 'expiring') {
      return (b.trial_days_left || 0) <= 3 && b.subscription_status === 'trial';
    }
    if (billingFilter === 'active') return b.subscription_status === 'active';
    if (billingFilter === 'suspended') return b.subscription_status === 'expired';
    return true;
  });

  return {
    statsData,
    isLoading,
    loadStats,
    searchQuery,
    setSearchQuery,
    billingFilter,
    setBillingFilter,
    allBarbers,
    filteredBarbers,
    superAdminsList,
    newAdminTgId,
    setNewAdminTgId,
    newAdminName,
    setNewAdminName,
    isAddingAdmin,
    adminActionError,
    handleAddAdmin,
    handleDeleteAdmin,
    platformSettings,
    setPlatformSettings,
    isSavingSettings,
    settingsSaveMsg,
    handleSavePlatformSettings,
    broadcastTarget,
    setBroadcastTarget,
    broadcastTitle,
    setBroadcastTitle,
    broadcastMessage,
    setBroadcastMessage,
    isSendingBroadcast,
    broadcastResult,
    handleSendBroadcast,
    handleSubscriptionAction,
    toastMessage,
  };
}
