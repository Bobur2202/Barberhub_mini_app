import React from 'react';
import { ShieldCheck, UserPlus, Trash2 } from 'lucide-react';

export default function AdminsTab({
  superAdminsList,
  newAdminTgId,
  setNewAdminTgId,
  newAdminName,
  setNewAdminName,
  isAddingAdmin,
  adminActionError,
  handleAddAdmin,
  handleDeleteAdmin,
}) {
  return (
    <div className="space-y-4 animate-in fade-in pb-12">
      <div className="bg-surface rounded-3xl p-5 shadow-sm border border-border">
        <div className="flex items-center space-x-3 mb-2">
          <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-extrabold text-ink text-sm">Super Adminlar Nazorati</h3>
            <p className="text-xs text-muted">
              Platformani boshqarish huquqiga ega akkauntlar ro&apos;yxati
            </p>
          </div>
        </div>

        <div className="mt-3 p-3 bg-amber-50/70 rounded-2xl border border-amber-200/60 text-xs text-amber-900 leading-relaxed">
          <p>
            🔒 <b>Xavfsizlik qoidasi:</b> Faqat shu ro&apos;yxatda mavjud bo&apos;lgan Telegram ID
            egalarigina ilovaning Super Admin bo&apos;limiga kira oladi. Begona mijozlar yoki ustalarga
            bu boshqaruv bo&apos;limi umuman ko&apos;rinmaydi.
          </p>
        </div>
      </div>

      <div className="bg-surface rounded-3xl p-5 shadow-sm border border-border">
        <h4 className="font-extrabold text-ink text-xs uppercase tracking-wider mb-3 flex items-center space-x-1.5">
          <UserPlus className="w-4 h-4 text-accent" />
          <span>Yangi Super Admin Qo&apos;shish</span>
        </h4>

        <form onSubmit={handleAddAdmin} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-ink-2 mb-1">
              Telegram ID raqami: *
            </label>
            <input
              type="number"
              required
              value={newAdminTgId}
              onChange={(e) => setNewAdminTgId(e.target.value)}
              placeholder="Masalan: 987654321"
              className="w-full bg-surface-2 rounded-xl px-3 py-2.5 text-xs text-ink border border-border focus:outline-none focus:border-info font-mono"
            />
            <span className="text-xs text-muted mt-0.5 block">
              Admin o&apos;z Telegram ID sini @userinfobot orqali bilishi mumkin
            </span>
          </div>

          <div>
            <label className="block text-xs font-bold text-ink-2 mb-1">
              Admin ismi / izoh:
            </label>
            <input
              type="text"
              value={newAdminName}
              onChange={(e) => setNewAdminName(e.target.value)}
              placeholder="Masalan: Akmal (Yordamchi menejer)"
              className="w-full bg-surface-2 rounded-xl px-3 py-2.5 text-xs text-ink border border-border focus:outline-none focus:border-info"
            />
          </div>

          {adminActionError && (
            <p className="text-xs text-danger font-bold bg-danger-bg p-2 rounded-xl border border-red-100">
              ⚠️ {adminActionError}
            </p>
          )}

          <button
            type="submit"
            disabled={isAddingAdmin || !newAdminTgId.trim()}
            className="w-full py-3 bg-primary hover:bg-primary-hover text-on-primary font-black text-xs rounded-xl shadow-sm transition-all flex items-center justify-center space-x-1.5 disabled:opacity-50"
          >
            <UserPlus className="w-4 h-4" />
            <span>{isAddingAdmin ? "Qo'shilmoqda..." : "+ Super Admin qo'shish"}</span>
          </button>
        </form>
      </div>

      <div className="bg-surface rounded-3xl p-5 shadow-sm border border-border">
        <h4 className="font-extrabold text-ink text-xs uppercase tracking-wider mb-3">
          Faol Super Adminlar ({superAdminsList.length})
        </h4>

        <div className="space-y-2.5">
          {superAdminsList.map((admin) => {
            const isOwner = admin.role === 'owner';
            return (
              <div
                key={admin.id}
                className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between ${
                  isOwner ? 'bg-amber-50/50 border-amber-200/80 shadow-2xs' : 'bg-surface-2/70 border-border'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs ${
                      isOwner ? 'bg-primary hover:bg-primary-hover text-on-primary' : 'bg-blue-100 text-ink'
                    }`}
                  >
                    {isOwner ? '👑' : '👤'}
                  </div>
                  <div>
                    <div className="flex items-center space-x-1.5">
                      <span className="font-extrabold text-xs text-ink">
                        {admin.name || 'Admin'}
                      </span>
                      {isOwner && (
                        <span className="text-xs bg-primary hover:bg-primary-hover text-on-primary font-black px-1.5 py-0.2 rounded-full uppercase">
                          Bosh Admin
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-mono text-muted block">ID: {admin.id}</span>
                  </div>
                </div>

                <div>
                  {isOwner ? (
                    <span className="text-xs text-amber-800 font-extrabold bg-amber-100/60 px-2 py-1 rounded-lg">
                      Ega
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleDeleteAdmin(admin.id)}
                      className="p-2 rounded-xl text-danger hover:bg-danger-bg hover:text-red-700 transition-colors"
                      title="Adminni o'chirish"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
