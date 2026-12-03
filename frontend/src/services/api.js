const rawApiUrl = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:8000/api' : '');
if (!rawApiUrl) {
  throw new Error('VITE_API_URL is missing in production environment.');
}
const API_BASE_URL = rawApiUrl.replace(/\/+$/, '');
const USE_DEV_MOCKS = import.meta.env.DEV && import.meta.env.VITE_USE_MOCKS === 'true';

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.message = message;
  }
}

export async function apiFetch(path, options = {}) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${API_BASE_URL}${normalizedPath}`;
  const initData = typeof window !== 'undefined' ? window.Telegram?.WebApp?.initData || '' : '';

  const headers = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {}),
  };

  if (initData) {
    headers.Authorization = `tma ${initData}`;
  }

  const timeoutMs = options.timeout || 8000;
  const response = await fetch(url, {
    ...options,
    headers,
    signal: options.signal || AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    let errMessage = response.statusText || `HTTP ${response.status}`;
    try {
      const errBody = await response.json();
      errMessage = errBody?.detail || errBody?.message || errBody?.error || errMessage;
    } catch {
      // Ignore JSON parse errors on non-JSON error bodies
    }
    throw new ApiError(response.status, typeof errMessage === 'string' ? errMessage : JSON.stringify(errMessage));
  }

  if (response.status === 204) return null;
  return response.json();
}

/**
 * 1. Katalog uchun sartaroshlar ro'yxatini olish
 */
export async function getBarbers(query = '') {
  if (USE_DEV_MOCKS) {
    const { mockBarbers } = await import('../mocks/mockBarbers.js');
    const q = query.trim().toLowerCase();
    return q
      ? mockBarbers.filter((b) => (b.name || '').toLowerCase().includes(q) || (b.address || '').toLowerCase().includes(q))
      : mockBarbers;
  }
  const path = query ? `/barbers?query=${encodeURIComponent(query)}` : '/barbers';
  return apiFetch(path, { method: 'GET' });
}

export async function getBarberById(barberId) {
  return apiFetch(`/barbers/${encodeURIComponent(barberId)}`, { method: 'GET' });
}

/**
 * 2. Mijoz yangi navbat bron qilishi
 */
export async function getBarberAvailability(barberId, { date, serviceId, companionServiceId = null }) {
  const params = new URLSearchParams({
    date,
    service_id: serviceId,
  });
  if (companionServiceId) {
    params.set('companion_service_id', companionServiceId);
  }
  return apiFetch(`/barbers/${encodeURIComponent(barberId)}/availability?${params.toString()}`, {
    method: 'GET',
  });
}

export async function createAppointment(appointmentPayload) {
  return apiFetch('/appointments', {
    method: 'POST',
    body: JSON.stringify(appointmentPayload),
  });
}

/**
 * 3. Usta admin kabineti uchun barcha navbatlarni olish
 */
export async function getAdminAppointments(barberId = null) {
  const path = barberId
    ? `/admin/appointments?barber_id=${encodeURIComponent(barberId)}`
    : '/admin/appointments';
  return apiFetch(path, { method: 'GET' });
}

/**
 * 4. Navbat holatini o'zgartirish (accepted / completed / cancelled)
 */
export async function updateAppointmentStatus(appointmentId, status) {
  return apiFetch(`/admin/appointments/${encodeURIComponent(appointmentId)}/status?status=${encodeURIComponent(status)}`, {
    method: 'PATCH',
  });
}

/**
 * 5. Token orqali joriy foydalanuvchining usta profilini olish
 */
export async function getBarberByTelegramMe() {
  try {
    return await apiFetch('/barbers/by-telegram/me', { method: 'GET' });
  } catch (err) {
    if (err instanceof ApiError && (err.status === 404 || err.status === 401)) {
      return null;
    }
    throw err;
  }
}

/**
 * 6. Yangi ustani ro'yxatdan o'tkazish
 */
export async function registerBarberBackend(barberData) {
  return apiFetch('/barbers', {
    method: 'POST',
    body: JSON.stringify(barberData),
  });
}

/**
 * 6b. Usta profilini (ism, bio, telefon, manzil, GPS) yangilash
 */
export async function updateBarberProfile(barberId, profileData) {
  return apiFetch(`/barbers/${encodeURIComponent(barberId)}/profile`, {
    method: 'PUT',
    body: JSON.stringify(profileData),
  });
}

/**
 * 7. Usta akkauntini o'chirish
 */
export async function deleteBarberAccount(barberId) {
  return apiFetch(`/barbers/${encodeURIComponent(barberId)}`, {
    method: 'DELETE',
  });
}

/**
 * 8. Mijoz tomonidan ustaga izoh va baho qoldirish
 */
export async function submitBarberReview({ barberId, author, rating, comment, appointmentId }) {
  return apiFetch(`/barbers/${encodeURIComponent(barberId)}/reviews`, {
    method: 'POST',
    body: JSON.stringify({
      author,
      rating,
      comment,
      appointment_id: appointmentId,
    }),
  });
}

/**
 * 9. Mijozning o'z navbatlari ro'yxatini olish
 */
export async function getClientAppointments() {
  return apiFetch('/appointments/client', { method: 'GET' });
}

/**
 * 10. Mijoz navbatni bekor qilishi
 */
export async function cancelClientAppointment(appointmentId) {
  return apiFetch(`/appointments/${encodeURIComponent(appointmentId)}/cancel`, {
    method: 'PATCH',
  });
}

/**
 * 11. Usta ish grafigi va dam olish kunlarini yangilash
 */
export async function updateBarberSchedule(barberId, { isWorkingToday, daysOff, workHours, breakTime }) {
  return apiFetch(`/barbers/${encodeURIComponent(barberId)}/schedule`, {
    method: 'PUT',
    body: JSON.stringify({
      is_working_today: isWorkingToday,
      days_off: daysOff,
      work_hours: workHours,
      break_time: breakTime,
    }),
  });
}

/**
 * 12. Qo'lda SMS/Telegram eslatma yuborish
 */
export async function sendAppointmentReminder(appointmentId) {
  return apiFetch(`/admin/appointments/${encodeURIComponent(appointmentId)}/send-reminder`, {
    method: 'POST',
  });
}

/**
 * 13. Navbat vaqtini ko'chirish
 */
export async function rescheduleAppointment(appointmentId, { date_str, time_slot }) {
  return apiFetch(`/appointments/${encodeURIComponent(appointmentId)}/reschedule`, {
    method: 'PATCH',
    body: JSON.stringify({ date_str, time_slot }),
  });
}

/**
 * 14. Super Admin: Platforma egasi uchun to'liq statistika
 */
export async function getSuperAdminStats() {
  return apiFetch('/super-admin/stats', { method: 'GET' });
}

/**
 * 14b. Super Admin: Kirish huquqini tekshirish (token orqali)
 */
export async function checkSuperAdminAccess() {
  try {
    return await apiFetch('/super-admin/check-access', { method: 'GET' });
  } catch (err) {
    if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
      return { is_super_admin: false, is_owner: false };
    }
    return { is_super_admin: false, is_owner: false };
  }
}

/**
 * 14c. Super Adminlar ro'yxatini olish
 */
export async function getSuperAdminsList() {
  return apiFetch('/super-admin/admins', { method: 'GET' });
}

/**
 * 14d. Yangi Super Admin qo'shish (Faqat Owner)
 */
export async function addSuperAdminAccount({ newAdminId, name, note }) {
  return apiFetch('/super-admin/admins', {
    method: 'POST',
    body: JSON.stringify({ telegram_id: String(newAdminId), name, note }),
  });
}

/**
 * 14e. Super Adminni o'chirish (Faqat Owner)
 */
export async function deleteSuperAdminAccount({ adminId }) {
  return apiFetch(`/super-admin/admins/${encodeURIComponent(adminId)}`, {
    method: 'DELETE',
  });
}

/**
 * 14f. Ustaning oylik avtomatik obunasini bekor qilish
 */
export async function cancelBarberSubscription(barberId) {
  return apiFetch(`/barbers/${encodeURIComponent(barberId)}/cancel-subscription`, {
    method: 'POST',
  });
}

export async function createPayment({ barberId, purpose = 'subscription', planId = 'monthly', provider = 'telegram_stars' }) {
  return apiFetch('/payments', {
    method: 'POST',
    body: JSON.stringify({
      barber_id: barberId,
      purpose,
      plan_id: planId,
      provider,
    }),
  });
}

export async function getPaymentStatus(paymentId) {
  return apiFetch(`/payments/${encodeURIComponent(paymentId)}`, {
    method: 'GET',
  });
}

/**
 * 15. Ommaviy platforma sozlamalarini olish
 */
export async function getPlatformSettings() {
  return apiFetch('/platform/settings', { method: 'GET' });
}

/**
 * 15b. Super Admin: Platforma sozlamalarini yangilash
 */
export async function updatePlatformSettings(settings) {
  return apiFetch('/super-admin/platform-settings', {
    method: 'PUT',
    body: JSON.stringify(settings),
  });
}

/**
 * 15c. Super Admin: Usta obunasi / VIP / Verified boshqaruvi
 */
export async function manageBarberSubscription(barberId, action) {
  return apiFetch(`/super-admin/barbers/${encodeURIComponent(barberId)}/subscription`, {
    method: 'POST',
    body: JSON.stringify({ action }),
  });
}

/**
 * 16. Super Admin: Ommaviy xabarnoma (Broadcast)
 */
export async function sendSuperAdminBroadcast({ target, title, message }) {
  return apiFetch('/super-admin/broadcast', {
    method: 'POST',
    body: JSON.stringify({ target, title, message }),
  });
}

/**
 * 17. AI Sartarosh Maslahatchisi
 */
export async function getAiHairstyleAdvice(payload) {
  return apiFetch('/ai/hairstyle-advisor', {
    method: 'POST',
    body: JSON.stringify(payload),
    timeout: 15000,
  });
}

/**
 * 18. Jonli Navbat Radari: Usta mijozni stulga chaqirishi
 */
export async function callClientToChair(appointmentId) {
  return apiFetch(`/appointments/${encodeURIComponent(appointmentId)}/call-client`, {
    method: 'POST',
  });
}

/**
 * 19. Foydalanuvchi tilini backend va Telegram bot bilan sinxronlash
 */
export async function updateUserLanguageBackend(lang) {
  if (!lang) return null;
  try {
    return await apiFetch('/user/language', {
      method: 'POST',
      body: JSON.stringify({ lang }),
    });
  } catch (error) {
    console.warn('[API] Tilni backendga sinxronlashda ogohlantirish:', error.message);
    return null;
  }
}

/**
 * 20. Foydalanuvchining botda tanlagan tilini backenddan olish
 */
export async function getUserLanguageBackend() {
  try {
    const data = await apiFetch('/user/language', {
      method: 'GET',
    });
    return data?.lang || null;
  } catch (error) {
    console.warn('[API] Tilni backenddan olishda ogohlantirish:', error.message);
    return null;
  }
}
