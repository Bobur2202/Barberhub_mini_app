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
      <div className="bg-white rounded-3xl p-5 shadow-sm border border-blue-50">
        <div className="flex items-center space-x-3 mb-2">
          <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-extrabold text-brand-blue text-sm">Super Adminlar Nazorati</h3>
            <p className="text-[11px] text-gray-500">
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

      <div className="bg-white rounded-3xl p-5 shadow-sm border border-blue-50">
        <h4 className="font-extrabold text-brand-blue text-xs uppercase tracking-wider mb-3 flex items-center space-x-1.5">
          <UserPlus className="w-4 h-4 text-brand-orange" />
          <span>Yangi Super Admin Qo&apos;shish</span>
        </h4>

        <form onSubmit={handleAddAdmin} className="space-y-3">
          <div>
            <label className="block text-[11px] font-bold text-gray-700 mb-1">
              Telegram ID raqami: *
            </label>
            <input
              type="number"
              required
              value={newAdminTgId}
              onChange={(e) => setNewAdminTgId(e.target.value)}
              placeholder="Masalan: 987654321"
              className="w-full bg-gray-50 rounded-xl px-3 py-2.5 text-xs text-gray-800 border border-gray-200 focus:outline-none focus:border-brand-blue font-mono"
            />
            <span className="text-[10px] text-gray-400 mt-0.5 block">
              Admin o&apos;z Telegram ID sini @userinfobot orqali bilishi mumkin
            </span>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-gray-700 mb-1">
              Admin ismi / izoh:
            </label>
            <input
              type="text"
              value={newAdminName}
              onChange={(e) => setNewAdminName(e.target.value)}
              placeholder="Masalan: Akmal (Yordamchi menejer)"
              className="w-full bg-gray-50 rounded-xl px-3 py-2.5 text-xs text-gray-800 border border-gray-200 focus:outline-none focus:border-brand-blue"
            />
          </div>

          {adminActionError && (
            <p className="text-xs text-red-600 font-bold bg-red-50 p-2 rounded-xl border border-red-100">
              ⚠️ {adminActionError}
            </p>
          )}

          <button
            type="submit"
            disabled={isAddingAdmin || !newAdminTgId.trim()}
            className="w-full py-3 bg-brand-orange hover:bg-brand-orange-hover text-brand-blue font-black text-xs rounded-xl shadow-sm transition-all flex items-center justify-center space-x-1.5 disabled:opacity-50"
          >
            <UserPlus className="w-4 h-4" />
            <span>{isAddingAdmin ? "Qo'shilmoqda..." : "+ Super Admin qo'shish"}</span>
          </button>
        </form>
      </div>

      <div className="bg-white rounded-3xl p-5 shadow-sm border border-blue-50">
        <h4 className="font-extrabold text-brand-blue text-xs uppercase tracking-wider mb-3">
          Faol Super Adminlar ({superAdminsList.length})
        </h4>

        <div className="space-y-2.5">
          {superAdminsList.map((admin) => {
            const isOwner = admin.role === 'owner';
            return (
              <div
                key={admin.id}
                className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between ${
                  isOwner ? 'bg-amber-50/50 border-amber-200/80 shadow-2xs' : 'bg-gray-50/70 border-gray-200'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs ${
                      isOwner ? 'bg-amber-500 text-brand-blue' : 'bg-blue-100 text-brand-blue'
                    }`}
                  >
                    {isOwner ? '👑' : '👤'}
                  </div>
                  <div>
                    <div className="flex items-center space-x-1.5">
                      <span className="font-extrabold text-xs text-brand-blue">
                        {admin.name || 'Admin'}
                      </span>
                      {isOwner && (
                        <span className="text-[9px] bg-brand-orange text-brand-blue font-black px-1.5 py-0.2 rounded-full uppercase">
                          Bosh Admin
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-mono text-gray-500 block">ID: {admin.id}</span>
                  </div>
                </div>

                <div>
                  {isOwner ? (
                    <span className="text-[10px] text-amber-800 font-extrabold bg-amber-100/60 px-2 py-1 rounded-lg">
                      Ega
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleDeleteAdmin(admin.id)}
                      className="p-2 rounded-xl text-red-500 hover:bg-red-50 hover:text-red-700 transition-colors"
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
