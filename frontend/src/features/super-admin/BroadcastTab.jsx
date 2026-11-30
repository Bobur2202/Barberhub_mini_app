import React from 'react';
import { Send, CheckCircle } from 'lucide-react';

export default function BroadcastTab({
  broadcastTarget,
  setBroadcastTarget,
  broadcastTitle,
  setBroadcastTitle,
  broadcastMessage,
  setBroadcastMessage,
  isSendingBroadcast,
  broadcastResult,
  handleSendBroadcast,
}) {
  return (
    <div className="bg-white rounded-3xl p-5 shadow-sm border border-blue-50 space-y-4 animate-in fade-in">
      <div className="flex items-center space-x-2 border-b border-gray-100 pb-3">
        <div className="w-9 h-9 rounded-2xl bg-amber-50 text-brand-orange flex items-center justify-center font-bold">
          <Send className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-extrabold text-sm text-brand-blue">Ommaviy Telegram Xabarnoma</h3>
          <p className="text-[11px] text-gray-400">
            Barcha ustalarga yoki mijozlarga bitta tugma bilan xabar yuborish
          </p>
        </div>
      </div>

      <form onSubmit={handleSendBroadcast} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1.5">
            Qabul qiluvchilar auditoriyasi:
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'all', label: '🌐 Barchaga' },
              { id: 'barbers', label: '💈 Ustalarga' },
              { id: 'clients', label: '👤 Mijozlarga' },
            ].map((aud) => (
              <button
                key={aud.id}
                type="button"
                onClick={() => setBroadcastTarget(aud.id)}
                className={`py-2 px-1 rounded-2xl text-xs font-bold transition-all text-center ${
                  broadcastTarget === aud.id
                    ? 'bg-brand-blue text-white shadow-sm ring-2 ring-brand-blue/30'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {aud.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">Xabar sarlavhasi:</label>
          <input
            type="text"
            required
            value={broadcastTitle}
            onChange={(e) => setBroadcastTitle(e.target.value)}
            placeholder="Masalan: Yangi imkoniyatlar yoki Bayram aksiyasi"
            className="w-full bg-gray-50 rounded-2xl p-3 text-xs text-gray-800 border border-gray-200 focus:outline-none focus:border-brand-blue font-medium"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">Xabarnoma matni:</label>
          <textarea
            rows="4"
            required
            value={broadcastMessage}
            onChange={(e) => setBroadcastMessage(e.target.value)}
            placeholder="Hurmatli foydalanuvchilar, BarberHub ilovamizda yangi imkoniyatlar qo'shildi..."
            className="w-full bg-gray-50 rounded-2xl p-3 text-xs text-gray-800 border border-gray-200 focus:outline-none focus:border-brand-blue resize-none leading-relaxed"
          />
        </div>

        <div className="p-3 bg-blue-50/70 rounded-2xl border border-blue-100 text-[11px] text-gray-600">
          <span className="font-bold text-brand-blue block mb-1">Telegramda ko&apos;rinishi:</span>
          <div className="bg-white p-2.5 rounded-xl border border-blue-100 text-gray-800">
            <p className="font-extrabold text-brand-blue mb-1">📢 {broadcastTitle || 'Sarlavha'}</p>
            <p className="whitespace-pre-line text-xs">
              {broadcastMessage || "Xabar matni bu yerda ko'rinadi..."}
            </p>
            <p className="text-[10px] text-gray-400 mt-2 italic">
              💈 Hurmat bilan, BarberHub platformasi ma&apos;muriyati
            </p>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSendingBroadcast || !broadcastMessage.trim()}
          className="w-full py-3.5 bg-brand-orange hover:bg-brand-orange-hover text-brand-blue font-black text-sm rounded-2xl shadow-md transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
          <span>{isSendingBroadcast ? 'Xabar tarqatilmoqda...' : '🚀 Xabarnomani barchaga yuborish'}</span>
        </button>
      </form>

      {broadcastResult && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-800 font-semibold flex items-center space-x-2 animate-in fade-in">
          <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{broadcastResult.message}</span>
        </div>
      )}
    </div>
  );
}
