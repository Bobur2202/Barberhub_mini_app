import React, { useState, useEffect } from 'react';
import {
  User,
  Camera,
  Plus,
  Trash2,
  MapPin,
  Crosshair,
  Check,
  Sparkles,
  ShieldCheck,
  Cloud,
  Smartphone,
  LogOut,
  Loader2,
} from 'lucide-react';
import { updateBarberProfile } from '../../services/api';
import { hapticFeedback } from '../../utils/haptics';
import LocationPickerModal from '../../components/LocationPickerModal';

export default function ProfileTab(props) {
  const {
    t,
    lang = 'uz',
    barberProfile,
    updateProfileData,
    setShowAvatarModal,
    setShowSalonPhotoModal,
    handleDeleteSalonPhoto,
    setShowPaymentModal,
    handleActivatePromoted,
    platformSettings,
    setShowLogoutModal,
    setShowDeleteAccountModal,
    showScheduleToast,
  } = props;

  const [name, setName] = useState(barberProfile?.name || '');
  const [role, setRole] = useState(barberProfile?.role || '');
  const [bio, setBio] = useState(barberProfile?.bio || '');
  const [phone, setPhone] = useState(barberProfile?.phone || '');
  const [address, setAddress] = useState(barberProfile?.address || '');
  const [coords, setCoords] = useState(barberProfile?.coordinates || null);
  const [isLocating, setIsLocating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showMapPicker, setShowMapPicker] = useState(false);

  useEffect(() => {
    setName(barberProfile?.name || '');
    setRole(barberProfile?.role || '');
    setBio(barberProfile?.bio || '');
    setPhone(barberProfile?.phone || '');
    setAddress(barberProfile?.address || '');
    setCoords(barberProfile?.coordinates || null);
  }, [
    barberProfile?.id,
    barberProfile?.name,
    barberProfile?.role,
    barberProfile?.bio,
    barberProfile?.phone,
    barberProfile?.address,
    barberProfile?.coordinates,
  ]);

  const handleDetectGps = () => {
    if (!navigator.geolocation) {
      showScheduleToast(
        lang === 'ru'
          ? 'Геолокация не поддерживается устройством'
          : lang === 'en'
            ? 'Geolocation is not supported on this device'
            : "Qurilmada GPS qo'llab-quvvatlanmaydi"
      );
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextCoords = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        setCoords(nextCoords);
        setIsLocating(false);
        hapticFeedback.notification('success');
        showScheduleToast(
          lang === 'ru'
            ? 'GPS координаты обновлены. Нажмите Сохранить.'
            : lang === 'en'
              ? 'GPS coordinates updated. Press Save.'
              : 'GPS koordinatalari olindi. Saqlash tugmasini bosing.'
        );
      },
      () => {
        setIsLocating(false);
        showScheduleToast(
          lang === 'ru'
            ? 'Не удалось получить GPS. Проверьте разрешение геолокации.'
            : lang === 'en'
              ? 'Failed to get GPS. Check location permission.'
              : "GPS aniqlanmadi. Joylashuv ruxsatini tekshiring."
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setIsSaving(true);
    try {
      const payload = {
        name: name.trim(),
        role: role.trim() || 'Erkaklar sartaroshi',
        bio: bio.trim(),
        phone: phone.trim(),
        address: address.trim() || 'Toshkent shahri',
        coordinates: coords || undefined,
      };
      const updated = await updateBarberProfile(barberProfile.id, payload);
      updateProfileData(updated || payload);
      hapticFeedback.notification('success');
      showScheduleToast(
        lang === 'ru'
          ? 'Профиль успешно обновлён'
          : lang === 'en'
            ? 'Profile updated successfully'
            : 'Profil muvaffaqiyatli saqlandi'
      );
    } catch (err) {
      showScheduleToast(
        err?.message ||
          (lang === 'ru'
            ? 'Не удалось сохранить профиль'
            : lang === 'en'
              ? 'Failed to save profile'
              : "Profilni saqlab bo'lmadi")
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="px-4 mt-3 space-y-4 animate-in fade-in">
      {/* 1. Shaxsiy ma'lumotlar va GPS */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-surface rounded-3xl p-4 shadow-sm border border-border space-y-3"
      >
        <div className="flex items-center justify-between border-b border-border pb-2.5">
          <div className="flex items-center space-x-2">
            <User className="w-4 h-4 text-accent" />
            <h3 className="text-xs font-black uppercase tracking-wider text-ink">
              {lang === 'ru'
                ? 'Данные профиля'
                : lang === 'en'
                  ? 'Profile details'
                  : "Profil ma'lumotlari"}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setShowAvatarModal(true)}
            className="text-xs font-bold text-info bg-info-bg px-2.5 py-1 rounded-xl flex items-center space-x-1 hover:brightness-95 transition-all"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>
              {lang === 'ru' ? 'Фото' : lang === 'en' ? 'Avatar' : 'Rasm'}
            </span>
          </button>
        </div>

        <div>
          <label className="block text-xs font-bold text-ink-2 mb-1">
            {lang === 'ru'
              ? 'Имя или название'
              : lang === 'en'
                ? 'Name'
                : 'Ism va familiya'}
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2.5 bg-surface-2 border border-border rounded-xl text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-ink-2 mb-1">
            {lang === 'ru'
              ? 'Специализация / Барбершоп'
              : lang === 'en'
                ? 'Role / Barbershop'
                : 'Lavozim / Sartaroshxona nomi'}
          </label>
          <input
            type="text"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="w-full px-3 py-2.5 bg-surface-2 border border-border rounded-xl text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-ink-2 mb-1">
            {lang === 'ru' ? 'Телефон' : lang === 'en' ? 'Phone' : 'Telefon raqam'}
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+998 90 123 45 67"
            className="w-full px-3 py-2.5 bg-surface-2 border border-border rounded-xl text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-ink-2 mb-1">
            {lang === 'ru' ? 'Адрес' : lang === 'en' ? 'Address' : 'Manzil'}
          </label>
          <div className="flex items-center space-x-2">
            <div className="relative flex-1">
              <MapPin className="w-4 h-4 text-muted absolute left-3 top-3" />
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 bg-surface-2 border border-border rounded-xl text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
            <button
              type="button"
              onClick={handleDetectGps}
              disabled={isLocating}
              className="px-3 py-2.5 bg-info-bg text-info border border-info/30 rounded-xl text-xs font-bold flex items-center space-x-1 shrink-0 active:scale-95 transition-all"
              title="GPS"
            >
              {isLocating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Crosshair className="w-4 h-4" />
              )}
              <span>GPS</span>
            </button>
            <button
              type="button"
              onClick={() => setShowMapPicker(true)}
              className="px-3 py-2.5 bg-primary/15 text-ink border border-primary/40 rounded-xl text-xs font-bold flex items-center space-x-1 shrink-0 active:scale-95 transition-all"
              title={lang === 'ru' ? 'На карте' : lang === 'en' ? 'Map' : 'Xarita'}
            >
              <MapPin className="w-4 h-4 text-accent" />
              <span>{lang === 'ru' ? 'Карта' : lang === 'en' ? 'Map' : 'Xarita'}</span>
            </button>
          </div>
          {coords?.lat != null && coords?.lng != null && (
            <span className="text-xs text-success font-semibold block mt-1">
              ✓ GPS: {Number(coords.lat).toFixed(5)}, {Number(coords.lng).toFixed(5)}
            </span>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold text-ink-2 mb-1">
            {lang === 'ru' ? 'О себе (Bio)' : lang === 'en' ? 'Bio' : 'O‘zingiz haqingizda (Bio)'}
          </label>
          <textarea
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full px-3 py-2 bg-surface-2 border border-border rounded-xl text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>

        <button
          type="submit"
          disabled={isSaving}
          className="w-full py-3 bg-primary hover:bg-primary-hover text-on-primary font-black text-sm rounded-2xl shadow-sm active:scale-[0.98] transition-all flex items-center justify-center space-x-2 disabled:opacity-60"
        >
          {isSaving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Check className="w-4 h-4 stroke-[3]" />
          )}
          <span>
            {isSaving
              ? lang === 'ru'
                ? 'Сохранение...'
                : lang === 'en'
                  ? 'Saving...'
                  : 'Saqlanmoqda...'
              : lang === 'ru'
                ? 'Сохранить профиль'
                : lang === 'en'
                  ? 'Save profile'
                  : 'Profilni saqlash'}
          </span>
        </button>
      </form>

      {/* 2. Sartaroshxona va Ishlar Galereyasi */}
      <div className="bg-surface rounded-3xl p-4 shadow-sm border border-border">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-1.5">
            <Camera className="w-4 h-4 text-info" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-ink-2">
              {t.salon_photos_title || 'Sartaroshxona & Ishlar galereyasi'}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setShowSalonPhotoModal(true)}
            className="text-xs font-extrabold text-info bg-info-bg hover:brightness-95 px-2.5 py-1 rounded-xl flex items-center space-x-1 transition-all border border-info/30"
          >
            <Plus className="w-3.5 h-3.5 text-accent" />
            <span>
              {t.add_salon_photo || (lang === 'ru' ? '+ Фото' : lang === 'en' ? '+ Photo' : '+ Rasm')}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {(barberProfile.salonPhotos || []).map((photoUrl, idx) => (
            <div
              key={idx}
              className="relative group rounded-2xl overflow-hidden aspect-square border border-border shadow-2xs"
            >
              <img
                src={photoUrl}
                alt={`Portfolio ${idx + 1}`}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <button
                type="button"
                onClick={() => handleDeleteSalonPhoto(idx)}
                className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-danger text-white flex items-center justify-center transition-colors shadow-sm"
                title={t.btn_delete || "O'chirish"}
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}

          <button
            type="button"
            onClick={() => setShowSalonPhotoModal(true)}
            className="border-2 border-dashed border-border hover:border-info/50 rounded-2xl aspect-square flex flex-col items-center justify-center text-muted hover:text-info bg-surface-2 transition-all"
          >
            <Plus className="w-5 h-5 text-accent mb-1" />
            <span className="text-xs font-bold">
              {t.add_salon_photo || (lang === 'ru' ? 'Добавить фото' : lang === 'en' ? 'Add photo' : "Rasm qo'shish")}
            </span>
          </button>
        </div>
      </div>

      {/* 3. SaaS Obuna & 14 kunlik Sinov Davri */}
      <div className="bg-surface border border-border rounded-3xl p-5 text-ink shadow-sm relative overflow-hidden">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-extrabold bg-primary text-on-primary px-2.5 py-1 rounded-full uppercase tracking-wider flex items-center space-x-1 shadow-sm">
            <Sparkles className="w-3 h-3" />
            <span>{t.trial_badge}</span>
          </span>
          <span className="text-xs font-bold text-accent">{t.trial_days_left}</span>
        </div>

        <h3 className="text-base font-extrabold text-ink">{t.pro_plan}</h3>
        <p className="text-xs text-ink-2 mt-1 leading-relaxed">{t.pro_features}</p>

        <div className="mt-4 pt-3 border-t border-border flex items-center justify-between">
          <div>
            <span className="text-xs text-muted block">
              {lang === 'ru' ? 'Ежемесячная оплата:' : lang === 'en' ? 'Monthly fee:' : "Oylik to'lov:"}
            </span>
            <span className="text-sm font-black text-accent">
              {(platformSettings.subscription_price || 50000).toLocaleString()} UZS / {t.per_month}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowPaymentModal(true)}
            className="px-4 py-2 bg-primary hover:bg-primary-hover text-on-primary font-extrabold text-xs rounded-xl shadow-md transition-all active:scale-95"
          >
            {t.renew_subscription}
          </button>
        </div>
      </div>

      {/* 4. TOP-1 Reklama (Promoted) */}
      <div className="bg-surface rounded-3xl p-5 shadow-sm border border-primary/40">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <span className="text-xl">📢</span>
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-ink">
                {lang === 'ru'
                  ? 'ТОП-1 Реклама (Promoted)'
                  : lang === 'en'
                    ? 'TOP-1 Promoted Placement'
                    : 'TOP-1 Reklama (Promoted)'}
              </h3>
              <span className="text-xs text-muted font-medium">
                {lang === 'ru'
                  ? 'Показ вверху каталога'
                  : lang === 'en'
                    ? 'Top placement in catalog'
                    : 'Katalogda eng yuqorida chiqish'}
              </span>
            </div>
          </div>
          {barberProfile.is_promoted ? (
            <span className="text-xs bg-success-bg text-success font-black px-2 py-0.5 rounded-full">
              {lang === 'ru' ? 'АКТИВЕН' : lang === 'en' ? 'ACTIVE' : 'FAOL'}
            </span>
          ) : (
            <span className="text-xs bg-primary/15 text-ink border border-primary/30 font-bold px-2 py-0.5 rounded-full">
              {(platformSettings.vip_boost_price || 40000).toLocaleString()} UZS
            </span>
          )}
        </div>

        {barberProfile.is_promoted ? (
          <div className="w-full py-3 px-4 rounded-xl text-xs font-black bg-success-bg text-success border border-success/30 text-center">
            {lang === 'ru' ? 'Реклама активна' : lang === 'en' ? 'Promotion Active' : 'Reklama Faol'}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleActivatePromoted('click')}
              className="py-3 px-3 rounded-xl text-xs font-black bg-primary hover:bg-primary-hover text-on-primary transition-all shadow-sm active:scale-98"
            >
              {lang === 'ru'
                ? 'Через Click'
                : lang === 'en'
                  ? 'Pay with Click'
                  : 'Click orqali yoqish'}
            </button>
            <button
              type="button"
              onClick={() => handleActivatePromoted('payme')}
              className="py-3 px-3 rounded-xl text-xs font-black bg-info-bg hover:brightness-95 text-info border border-info/30 transition-all shadow-sm active:scale-98"
            >
              {lang === 'ru'
                ? 'Через Payme'
                : lang === 'en'
                  ? 'Pay with Payme'
                  : 'Payme orqali yoqish'}
            </button>
          </div>
        )}
      </div>

      {/* 5. Akkaunt va Xavfsizlik */}
      <div className="bg-surface rounded-3xl p-5 shadow-sm border border-border text-ink">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-ink-2 flex items-center space-x-1.5">
            <ShieldCheck className="w-4 h-4 text-accent" />
            <span>{t.account_settings_title || 'Akkaunt va Xavfsizlik'}</span>
          </h3>
          <span className="text-xs text-info font-extrabold bg-info-bg px-2.5 py-0.5 rounded-full flex items-center space-x-1 border border-info/20">
            <Cloud className="w-3 h-3" />
            <span>{t.cloud_saved_badge || 'Bulutda saqlangan'}</span>
          </span>
        </div>

        <div className="p-3.5 bg-surface-2 rounded-2xl border border-border flex items-start space-x-3">
          <div className="w-8 h-8 rounded-xl bg-primary text-on-primary flex items-center justify-center flex-shrink-0 mt-0.5 shadow-2xs">
            <Smartphone className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0">
            <span className="text-xs font-bold text-ink block">
              Telegram ID: <code>{barberProfile.telegram_id || '—'}</code>
            </span>
            <p className="text-xs text-muted mt-1 leading-relaxed">
              {t.cloud_saved_desc ||
                "Tarix tozalansa yoki botdan chiqib ketilsa ham sizning barcha ma'lumotlaringiz saqlanib qoladi."}
            </p>
          </div>
        </div>

        <div className="space-y-2 mt-4 pt-3 border-t border-border">
          <button
            type="button"
            onClick={() => setShowLogoutModal(true)}
            className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-ink-2 bg-surface-2 hover:bg-border transition-colors flex items-center justify-center space-x-2"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t.btn_logout || 'Hisobdan chiqish (Log Out)'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowDeleteAccountModal(true)}
            className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-danger hover:bg-danger-bg border border-transparent hover:border-danger/30 transition-colors flex items-center justify-center space-x-2"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{t.btn_delete_account || "Akkauntni butunlay o'chirish"}</span>
          </button>
        </div>
      </div>

      <LocationPickerModal
        isOpen={showMapPicker}
        initialLat={coords?.lat}
        initialLng={coords?.lng}
        lang={lang}
        onSelect={(picked) => {
          setCoords(picked);
          hapticFeedback.notification('success');
          showScheduleToast(
            lang === 'ru'
              ? 'Точка выбрана. Нажмите «Сохранить профиль».'
              : lang === 'en'
                ? 'Location selected. Press "Save profile".'
                : 'Nuqta tanlandi. «Profilni saqlash» tugmasini bosing.'
          );
        }}
        onClose={() => setShowMapPicker(false)}
      />
    </div>
  );
}
