import React from 'react';
import { CreditCard, CheckCircle, Search } from 'lucide-react';

export default function BillingTab({
  platformSettings,
  setPlatformSettings,
  isSavingSettings,
  settingsSaveMsg,
  handleSavePlatformSettings,
  billingFilter,
  setBillingFilter,
  searchQuery,
  setSearchQuery,
  allBarbers,
  filteredBarbers,
  statsData,
  handleSubscriptionAction,
}) {
  return (
    <div className="space-y-4 animate-in fade-in">
      <div className="bg-surface rounded-3xl p-5 shadow-sm border border-border">
        <div className="flex items-center justify-between mb-3 border-b border-border pb-2">
          <div className="flex items-center space-x-2">
            <CreditCard className="w-5 h-5 text-accent" />
            <h3 className="text-xs font-black uppercase tracking-wider text-ink">
              Tariflar va To&apos;lov Sozlamalari
            </h3>
          </div>
          <span className="text-xs bg-amber-100 text-amber-900 font-extrabold px-2 py-0.5 rounded-full">
            Faqat Super Admin
          </span>
        </div>

        <form onSubmit={handleSavePlatformSettings} className="space-y-4">
          <div>
            <h4 className="text-xs font-black uppercase tracking-wider text-muted mb-2">
              💰 Moliyaviy Tariflar va Kassa (SaaS)
            </h4>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-bold text-ink-2 mb-1">
                  Oylik Obuna narxi (UZS):
                </label>
                <input
                  type="number"
                  required
                  step="5000"
                  value={platformSettings.subscription_price}
                  onChange={(e) =>
                    setPlatformSettings((p) => ({ ...p, subscription_price: Number(e.target.value) }))
                  }
                  className="w-full bg-surface-2 rounded-xl px-3 py-2 text-xs font-bold text-ink border border-border focus:outline-none focus:border-info"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-ink-2 mb-1">
                  Reklama (Promoted) narxi (UZS):
                </label>
                <input
                  type="number"
                  required
                  step="5000"
                  value={platformSettings.vip_boost_price}
                  onChange={(e) =>
                    setPlatformSettings((p) => ({ ...p, vip_boost_price: Number(e.target.value) }))
                  }
                  className="w-full bg-surface-2 rounded-xl px-3 py-2 text-xs font-bold text-ink border border-border focus:outline-none focus:border-info"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 mt-2.5">
              <div>
                <label className="block text-xs font-bold text-ink-2 mb-1">
                  Click to&apos;lov havolasi:
                </label>
                <input
                  type="url"
                  value={platformSettings.click_url}
                  onChange={(e) => setPlatformSettings((p) => ({ ...p, click_url: e.target.value }))}
                  placeholder="https://my.click.uz/..."
                  className="w-full bg-surface-2 rounded-xl px-3 py-2 text-xs text-ink border border-border focus:outline-none focus:border-info"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-ink-2 mb-1">
                  Payme to&apos;lov havolasi:
                </label>
                <input
                  type="url"
                  value={platformSettings.payme_url}
                  onChange={(e) => setPlatformSettings((p) => ({ ...p, payme_url: e.target.value }))}
                  placeholder="https://payme.uz/..."
                  className="w-full bg-surface-2 rounded-xl px-3 py-2 text-xs text-ink border border-border focus:outline-none focus:border-info"
                />
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-border">
            <h4 className="text-xs font-black uppercase tracking-wider text-muted mb-2">
              ⚙️ Sinov Muddati va Aloqa
            </h4>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-bold text-ink-2 mb-1">
                  Bepul Sinov Muddati (kun):
                </label>
                <input
                  type="number"
                  min="1"
                  max="90"
                  required
                  value={platformSettings.trial_days || 14}
                  onChange={(e) =>
                    setPlatformSettings((p) => ({ ...p, trial_days: Number(e.target.value) }))
                  }
                  className="w-full bg-surface-2 rounded-xl px-3 py-2 text-xs font-bold text-ink border border-border focus:outline-none focus:border-info"
                />
                <span className="text-xs text-muted mt-0.5 block">Yangi ustalarga beriladi</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-ink-2 mb-1">
                  Admin Telegram username:
                </label>
                <input
                  type="text"
                  value={platformSettings.support_telegram || '@barberhub_admin'}
                  onChange={(e) =>
                    setPlatformSettings((p) => ({ ...p, support_telegram: e.target.value }))
                  }
                  placeholder="@username"
                  className="w-full bg-surface-2 rounded-xl px-3 py-2 text-xs font-bold text-ink border border-border focus:outline-none focus:border-info"
                />
                <span className="text-xs text-muted mt-0.5 block">Aloqa va cheklar uchun</span>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-border">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-muted">
                📢 Katalog tepasidagi E&apos;lon Banneri
              </h4>
              <label className="flex items-center space-x-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={platformSettings.announcement_active || false}
                  onChange={(e) =>
                    setPlatformSettings((p) => ({ ...p, announcement_active: e.target.checked }))
                  }
                  className="w-3.5 h-3.5 rounded text-accent focus:ring-0"
                />
                <span className="text-xs font-bold text-ink">
                  {platformSettings.announcement_active ? "Ko'rsatilsin" : "O'chiq"}
                </span>
              </label>
            </div>

            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <select
                  value={platformSettings.announcement_type || 'promo'}
                  onChange={(e) =>
                    setPlatformSettings((p) => ({ ...p, announcement_type: e.target.value }))
                  }
                  className="bg-surface-2 rounded-xl px-2.5 py-1.5 text-xs font-bold text-ink border border-border"
                >
                  <option value="promo">🎁 Aksiya / Yangilik</option>
                  <option value="info">ℹ️ Muhim ma&apos;lumot</option>
                  <option value="warning">⚠️ Ogohlantirish</option>
                </select>
                <span className="text-xs text-muted">Banner uslubi</span>
              </div>

              <textarea
                rows={2}
                value={platformSettings.announcement_text || ''}
                onChange={(e) =>
                  setPlatformSettings((p) => ({ ...p, announcement_text: e.target.value }))
                }
                placeholder="Mijozlar katalogida ko'rinadigan umumiy e'lon matni..."
                className="w-full bg-surface-2 rounded-xl p-2.5 text-xs text-ink border border-border focus:outline-none focus:border-info"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-border">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-muted flex items-center space-x-1">
                <span>🔒 Profilaktika Rejimi</span>
                {platformSettings.maintenance_mode && (
                  <span className="bg-red-500 text-white text-xs px-1.5 py-0.2 rounded-full animate-pulse">
                    FAOL
                  </span>
                )}
              </h4>
              <label className="flex items-center space-x-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={platformSettings.maintenance_mode || false}
                  onChange={(e) =>
                    setPlatformSettings((p) => ({ ...p, maintenance_mode: e.target.checked }))
                  }
                  className="w-3.5 h-3.5 rounded text-danger focus:ring-0"
                />
                <span
                  className={`text-xs font-bold ${
                    platformSettings.maintenance_mode ? 'text-danger' : 'text-muted'
                  }`}
                >
                  {platformSettings.maintenance_mode ? 'Tizim yopiq' : 'Tizim ochiq'}
                </span>
              </label>
            </div>

            {platformSettings.maintenance_mode && (
              <input
                type="text"
                value={platformSettings.maintenance_message || ''}
                onChange={(e) =>
                  setPlatformSettings((p) => ({ ...p, maintenance_message: e.target.value }))
                }
                placeholder="Profilaktika xabari..."
                className="w-full bg-danger-bg rounded-xl px-3 py-2 text-xs font-medium text-red-900 border border-red-200 focus:outline-none"
              />
            )}
          </div>

          {settingsSaveMsg && (
            <p className="text-xs text-success font-bold bg-success-bg p-2.5 rounded-xl border border-emerald-200 animate-in fade-in">
              {settingsSaveMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={isSavingSettings}
            className="w-full py-2.5 bg-primary hover:bg-primary-hover text-on-primary font-black text-xs rounded-xl shadow-sm transition-all flex items-center justify-center space-x-1.5"
          >
            <CheckCircle className="w-4 h-4" />
            <span>{isSavingSettings ? 'Saqlanmoqda...' : 'Barcha Sozlamalarni Saqlash ✓'}</span>
          </button>
        </form>
      </div>

      <div className="grid grid-cols-4 gap-1.5 bg-border/60 p-1 rounded-2xl text-xs font-bold">
        <button
          onClick={() => setBillingFilter('all')}
          className={`py-1.5 rounded-xl transition-all ${
            billingFilter === 'all' ? 'bg-primary text-on-primary shadow-sm' : 'text-ink-2'
          }`}
        >
          Barchasi ({allBarbers.length})
        </button>
        <button
          onClick={() => setBillingFilter('expiring')}
          className={`py-1.5 rounded-xl transition-all ${
            billingFilter === 'expiring' ? 'bg-primary hover:bg-primary-hover text-on-primary shadow-sm' : 'text-ink-2'
          }`}
        >
          Tugayapti ({statsData?.billing?.trial_expiring_count || 0})
        </button>
        <button
          onClick={() => setBillingFilter('active')}
          className={`py-1.5 rounded-xl transition-all ${
            billingFilter === 'active' ? 'bg-emerald-600 text-white shadow-sm' : 'text-ink-2'
          }`}
        >
          Faol ({statsData?.billing?.active_paid_count || 0})
        </button>
        <button
          onClick={() => setBillingFilter('suspended')}
          className={`py-1.5 rounded-xl transition-all ${
            billingFilter === 'suspended' ? 'bg-red-500 text-white shadow-sm' : 'text-ink-2'
          }`}
        >
          To&apos;xtagan ({statsData?.billing?.suspended_count || 0})
        </button>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Usta ismi yoki manzil bo'yicha qidirish..."
          className="w-full bg-surface rounded-2xl pl-10 pr-4 py-2.5 text-xs text-ink border border-border focus:outline-none focus:border-info shadow-2xs"
        />
      </div>

      <div className="space-y-3">
        {filteredBarbers.map((b) => {
          const daysLeft = b.trial_days_left ?? 14;
          const status = b.subscription_status || 'trial';
          const isExpiring = daysLeft <= 3 && status === 'trial';
          const isPaid = status === 'active';
          const isSuspended = status === 'expired';

          return (
            <div key={b.id} className="bg-surface rounded-3xl p-4 shadow-sm border border-border space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-11 h-11 rounded-2xl bg-blue-50 text-ink flex items-center justify-center font-bold text-sm">
                    {b.name?.charAt(0) || 'U'}
                  </div>
                  <div>
                    <h4 className="font-extrabold text-sm text-ink truncate flex items-center space-x-1.5">
                      <span>{b.name}</span>
                      {b.is_verified && (
                        <span className="text-xs text-blue-600 bg-blue-50 px-1.5 py-0.2 rounded-full font-black border border-blue-200">
                          ✓
                        </span>
                      )}
                      {b.is_promoted && (
                        <span className="text-xs bg-amber-400 text-amber-950 font-black px-1.5 rounded-full">
                          📢 Reklama
                        </span>
                      )}
                    </h4>
                    <span className="text-xs text-muted block">
                      {b.phone || '+998 90 123 45 67'}
                    </span>
                  </div>
                </div>

                <span
                  className={`text-xs font-extrabold px-2.5 py-1 rounded-full flex items-center space-x-1 ${
                    isPaid
                      ? 'bg-emerald-100 text-emerald-800'
                      : isSuspended
                        ? 'bg-red-100 text-red-800'
                        : isExpiring
                          ? 'bg-amber-100 text-amber-900 border border-amber-300 animate-pulse'
                          : 'bg-blue-100 text-ink'
                  }`}
                >
                  {isPaid && <span>🟢 Faol obuna</span>}
                  {isSuspended && <span>🔴 To&apos;xtatilgan</span>}
                  {!isPaid && !isSuspended && <span>🟡 Sinov: {daysLeft} kun qoldi</span>}
                </span>
              </div>

              <div className="bg-surface-2 rounded-2xl p-2.5 flex items-center justify-between text-xs">
                <span className="text-muted font-medium">
                  ⭐ {b.rating !== null && b.rating !== undefined ? `${b.rating} (${b.reviews_count || 0})` : 'Yangi'}
                </span>
                <span className="text-xs font-bold text-muted">{b.address || 'Toshkent'}</span>
              </div>

              <div className="space-y-1.5 pt-1 border-t border-border">
                <div className="flex items-center space-x-1.5">
                  <button
                    onClick={() => handleSubscriptionAction(b.id, 'extend_trial_7')}
                    className="flex-1 py-1.5 px-2 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 rounded-xl text-xs font-bold transition-colors"
                  >
                    +7 kun
                  </button>
                  <button
                    onClick={() => handleSubscriptionAction(b.id, 'activate_paid')}
                    className="flex-1 py-1.5 px-2 bg-success-bg hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold transition-colors"
                  >
                    🟢 Obuna
                  </button>
                  <button
                    onClick={() => handleSubscriptionAction(b.id, 'suspend')}
                    className="py-1.5 px-2 bg-danger-bg hover:bg-red-100 text-red-700 border border-red-200 rounded-xl text-xs font-bold transition-colors"
                  >
                    🔴 To&apos;xtatish
                  </button>
                </div>

                <div className="flex items-center space-x-1.5">
                  <button
                    onClick={() => handleSubscriptionAction(b.id, 'toggle_promoted')}
                    className={`flex-1 py-1 px-2 rounded-xl text-xs font-bold border transition-all flex items-center justify-center space-x-1 ${
                      b.is_promoted
                        ? 'bg-amber-400 text-amber-950 border-amber-500 shadow-2xs font-black'
                        : 'bg-amber-50/80 hover:bg-amber-100 text-amber-900 border-amber-200'
                    }`}
                  >
                    <span>{b.is_promoted ? '📢 Reklama Faol' : '📢 Reklama berish'}</span>
                  </button>

                  <button
                    onClick={() => handleSubscriptionAction(b.id, 'toggle_verified')}
                    className={`flex-1 py-1 px-2 rounded-xl text-xs font-bold border transition-all flex items-center justify-center space-x-1 ${
                      b.is_verified
                        ? 'bg-blue-600 text-white border-blue-700 shadow-2xs font-black'
                        : 'bg-blue-50/80 hover:bg-blue-100 text-blue-900 border-blue-200'
                    }`}
                  >
                    <span>{b.is_verified ? '✓ Tasdiqlangan' : '✓ Tasdiqlash'}</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
