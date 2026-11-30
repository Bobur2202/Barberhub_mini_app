import { useState, useEffect, useCallback } from 'react';
import {
  getAdminAppointments,
  updateAppointmentStatus,
  sendAppointmentReminder,
  callClientToChair,
} from '../../services/api';
import { hapticFeedback } from '../../utils/haptics';

export function useAdminAppointments({ servicesList }) {
  const [appointments, setAppointments] = useState([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [newBookingNotification, setNewBookingNotification] = useState(null);
  const [reminderLoadingId, setReminderLoadingId] = useState(null);
  const [reminderToast, setReminderToast] = useState('');
  const [callingClientId, setCallingClientId] = useState(null);
  const [calledClientAlert, setCalledClientAlert] = useState(null);

  const [showWalkInModal, setShowWalkInModal] = useState(false);
  const [walkInName, setWalkInName] = useState('');
  const [walkInPhone, setWalkInPhone] = useState('+998 ');
  const [walkInServiceId, setWalkInServiceId] = useState('');
  const [walkInPrice, setWalkInPrice] = useState(50000);
  const [walkInPaymentType, setWalkInPaymentType] = useState('cash');
  const [walkInTime, setWalkInTime] = useState('');

  const loadAppointments = useCallback(async (silent = false) => {
    if (!silent) setIsRefreshing(true);
    try {
      const backendData = await getAdminAppointments();
      if (Array.isArray(backendData)) {
        setAppointments((prev) => {
          if (silent && prev.length > 0) {
            const prevIds = new Set(prev.map((a) => a.id));
            const brandNew = backendData.filter((a) => !prevIds.has(a.id) && a.status === 'pending');
            if (brandNew.length > 0) {
              hapticFeedback.notification('success');
              setNewBookingNotification(brandNew[0]);
              setTimeout(() => setNewBookingNotification(null), 7000);
            }
          }
          return backendData;
        });
      }
    } catch (err) {
      console.warn('Silent sync appointments error:', err);
    } finally {
      if (!silent) setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAppointments(false);
    const interval = setInterval(() => loadAppointments(true), 15000);
    return () => clearInterval(interval);
  }, [loadAppointments]);

  const handleUpdateStatus = useCallback(async (id, newStatus) => {
    setAppointments((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: newStatus } : item))
    );
    await updateAppointmentStatus(id, newStatus);
  }, []);

  const handleCallClient = useCallback(
    async (id) => {
      setCallingClientId(id);
      const targetApt = appointments.find((a) => a.id === id);
      try {
        hapticFeedback.impact('medium');
        await callClientToChair(id);
        setAppointments((prev) =>
          prev.map((item) => (item.id === id ? { ...item, queue_status: 'ready_call' } : item))
        );
        hapticFeedback.notification('success');
        setCalledClientAlert({
          name: targetApt?.clientName || targetApt?.client_name || 'Mijoz',
          time: targetApt?.time || targetApt?.time_slot || 'Hozir',
          service: targetApt?.serviceName || targetApt?.service_name || 'Soch olish',
        });
        setReminderToast("Mijozga 'Navbatingiz tayyor, kiring!' xabari yetkazildi! 📢");
        setTimeout(() => setReminderToast(''), 4000);
      } catch (err) {
        console.warn('Mijozni chaqirishda xatolik:', err);
      } finally {
        setCallingClientId(null);
      }
    },
    [appointments]
  );

  const handleSendReminder = useCallback(async (id) => {
    setReminderLoadingId(id);
    try {
      const res = await sendAppointmentReminder(id);
      setAppointments((prev) =>
        prev.map((a) => (a.id === id ? { ...a, reminder_sent: true, sms_sent: true } : a))
      );
      setReminderToast(res?.message || 'Eslatma muvaffaqiyatli yuborildi!');
      setTimeout(() => setReminderToast(''), 4000);
    } finally {
      setReminderLoadingId(null);
    }
  }, []);

  const handleOpenWalkInModal = useCallback(
    (defaultTime = null) => {
      hapticFeedback.impact('light');
      setWalkInName('');
      setWalkInPhone('+998 ');
      const firstSrv = servicesList[0];
      setWalkInServiceId(firstSrv?.id || 's-1');
      setWalkInPrice(firstSrv?.price || 50000);
      setWalkInPaymentType('cash');
      if (defaultTime) {
        setWalkInTime(defaultTime);
      } else {
        const now = new Date();
        setWalkInTime(`${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`);
      }
      setShowWalkInModal(true);
    },
    [servicesList]
  );

  const handleSubmitWalkIn = useCallback(
    (e) => {
      e.preventDefault();
      hapticFeedback.notification('success');
      const selectedSrv = servicesList.find((s) => s.id === walkInServiceId);
      const newApt = {
        id: `walkin-${Date.now()}`,
        clientName: walkInName.trim() || "Ko'chadan mijoz",
        client_name: walkInName.trim() || "Ko'chadan mijoz",
        phone: walkInPhone.trim() || '+998 -- --- -- --',
        client_phone: walkInPhone.trim() || '+998 -- --- -- --',
        serviceName: selectedSrv?.name || 'Klassik soch kesish',
        service_name: selectedSrv?.name || 'Klassik soch kesish',
        price: Number(walkInPrice) || 50000,
        time: walkInTime || 'Hozir',
        time_slot: walkInTime || 'Hozir',
        date_str: 'Bugun',
        status: 'completed',
        is_walk_in: true,
        payment_type: walkInPaymentType,
      };
      setAppointments((prev) => [newApt, ...prev]);
      setShowWalkInModal(false);
      setReminderToast("🚶‍♂️ Jonli mijoz (Walk-in) qo'shildi va kunlik kassaga kiritildi! ✓");
      setTimeout(() => setReminderToast(''), 4000);
    },
    [servicesList, walkInName, walkInPaymentType, walkInPhone, walkInPrice, walkInServiceId, walkInTime]
  );

  const generateTimelineSlots = useCallback(
    (workHours) => {
      const startStr = workHours?.start || '09:00';
      const endStr = workHours?.end || '22:00';
      const [sH, sM] = startStr.split(':').map(Number);
      const [eH, eM] = endStr.split(':').map(Number);
      const startMin = (sH || 9) * 60 + (sM || 0);
      const endMin = (eH || 22) * 60 + (eM || 0);
      const slots = [];
      let cur = startMin;
      while (cur + 30 <= endMin) {
        const hh = String(Math.floor(cur / 60)).padStart(2, '0');
        const mm = String(cur % 60).padStart(2, '0');
        const timeStr = `${hh}:${mm}`;
        const matchingApt = appointments.find(
          (a) =>
            (a.time === timeStr || a.time_slot === timeStr) &&
            a.status !== 'cancelled' &&
            a.status !== 'rejected'
        );
        slots.push({ time: timeStr, appointment: matchingApt || null });
        cur += 45;
      }
      return slots;
    },
    [appointments]
  );

  return {
    appointments,
    generateTimelineSlots,
    isRefreshing,
    newBookingNotification,
    setNewBookingNotification,
    reminderLoadingId,
    reminderToast,
    setReminderToast,
    callingClientId,
    calledClientAlert,
    setCalledClientAlert,
    loadAppointments,
    handleUpdateStatus,
    handleCallClient,
    handleSendReminder,
    showWalkInModal,
    setShowWalkInModal,
    walkInName,
    setWalkInName,
    walkInPhone,
    setWalkInPhone,
    walkInServiceId,
    setWalkInServiceId,
    walkInPrice,
    setWalkInPrice,
    walkInPaymentType,
    setWalkInPaymentType,
    walkInTime,
    setWalkInTime,
    handleOpenWalkInModal,
    handleSubmitWalkIn,
  };
}
