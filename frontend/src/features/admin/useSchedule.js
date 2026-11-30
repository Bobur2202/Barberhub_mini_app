import { useState, useCallback } from 'react';
import { updateBarberSchedule } from '../../services/api';
import { hapticFeedback } from '../../utils/haptics';

export function useSchedule({ barberProfile, updateProfileData, showScheduleToast }) {
  const [showWorkHoursModal, setShowWorkHoursModal] = useState(false);
  const [tempWorkStart, setTempWorkStart] = useState(barberProfile.workHours?.start || '09:00');
  const [tempWorkEnd, setTempWorkEnd] = useState(barberProfile.workHours?.end || '22:00');
  const [tempIsWorkingToday, setTempIsWorkingToday] = useState(barberProfile.isWorkingToday !== false);
  const [tempDaysOff, setTempDaysOff] = useState(barberProfile.daysOff || []);
  const [tempBreakEnabled, setTempBreakEnabled] = useState(barberProfile.breakTime?.enabled !== false);
  const [tempBreakStart, setTempBreakStart] = useState(barberProfile.breakTime?.start || '13:00');
  const [tempBreakEnd, setTempBreakEnd] = useState(barberProfile.breakTime?.end || '14:00');

  const [quickBreakUntil, setQuickBreakUntil] = useState(() => {
    try {
      const saved = localStorage.getItem('barberhub_quick_break');
      if (saved) {
        const ts = parseInt(saved, 10);
        if (ts > Date.now()) return ts;
      }
    } catch {}
    return null;
  });

  const handleToggleWorkingToday = useCallback(async () => {
    const nextStatus = barberProfile.isWorkingToday === false;
    updateProfileData({ isWorkingToday: nextStatus });
    setTempIsWorkingToday(nextStatus);
    if (barberProfile.id) {
      await updateBarberSchedule(barberProfile.id, {
        isWorkingToday: nextStatus,
        daysOff: barberProfile.daysOff || [],
        workHours: barberProfile.workHours,
        breakTime: barberProfile.breakTime,
      });
    }
  }, [barberProfile, updateProfileData]);

  const handleToggleDayOff = useCallback((dayName) => {
    setTempDaysOff((prev) =>
      prev.includes(dayName) ? prev.filter((d) => d !== dayName) : [...prev, dayName]
    );
  }, []);

  const handleSaveWorkHours = useCallback(
    async (e) => {
      if (e?.preventDefault) e.preventDefault();
      const breakData = {
        enabled: tempBreakEnabled,
        start: tempBreakStart,
        end: tempBreakEnd,
      };
      updateProfileData({
        workHours: { start: tempWorkStart, end: tempWorkEnd },
        isWorkingToday: tempIsWorkingToday,
        daysOff: tempDaysOff,
        breakTime: breakData,
      });
      if (barberProfile.id) {
        await updateBarberSchedule(barberProfile.id, {
          isWorkingToday: tempIsWorkingToday,
          daysOff: tempDaysOff,
          workHours: { start: tempWorkStart, end: tempWorkEnd },
          breakTime: breakData,
        });
      }
      setShowWorkHoursModal(false);
      showScheduleToast('Ish grafigi va tushlik vaqtlari saqlandi!');
    },
    [
      barberProfile.id,
      showScheduleToast,
      tempBreakEnabled,
      tempBreakEnd,
      tempBreakStart,
      tempDaysOff,
      tempIsWorkingToday,
      tempWorkEnd,
      tempWorkStart,
      updateProfileData,
    ]
  );

  const handleStartQuickBreak = useCallback(
    (minutes) => {
      const until = Date.now() + minutes * 60 * 1000;
      setQuickBreakUntil(until);
      try {
        localStorage.setItem('barberhub_quick_break', String(until));
      } catch {}
      hapticFeedback.notification('success');
      showScheduleToast(`☕ ${minutes} daqiqalik tezkor tanaffus yoqildi!`);
    },
    [showScheduleToast]
  );

  const handleEndQuickBreak = useCallback(() => {
    setQuickBreakUntil(null);
    try {
      localStorage.removeItem('barberhub_quick_break');
    } catch {}
    hapticFeedback.impact('medium');
    showScheduleToast('🟢 Tezkor tanaffus yakunlandi, ish davom etmoqda!');
  }, [showScheduleToast]);

  return {
    showWorkHoursModal,
    setShowWorkHoursModal,
    tempWorkStart,
    setTempWorkStart,
    tempWorkEnd,
    setTempWorkEnd,
    tempIsWorkingToday,
    setTempIsWorkingToday,
    tempDaysOff,
    tempBreakEnabled,
    setTempBreakEnabled,
    tempBreakStart,
    setTempBreakStart,
    tempBreakEnd,
    setTempBreakEnd,
    quickBreakUntil,
    handleToggleWorkingToday,
    handleToggleDayOff,
    handleSaveWorkHours,
    handleStartQuickBreak,
    handleEndQuickBreak,
  };
}
