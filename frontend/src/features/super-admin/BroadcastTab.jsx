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
    <div className="bg-surface rounded-3xl p-5 shadow-sm border border-border space-y-4 animate-in fade-in">
      <div className="flex items-center space-x-2 border-b border-border pb-3">
        <div className="w-9 h-9 rounded-2xl bg-amber-50 text-accent flex items-center justify-center font-bold">
          <Send className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-extrabold text-sm text-ink">Ommaviy Telegram Xabarnoma</h3>
          <p className="text-xs text-muted">
            Barcha ustalarga yoki mijozlarga bitta tugma bilan xabar yuborish
          </p>
        </div>
      </div>

      <form onSubmit={handleSendBroadcast} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-ink-2 mb-1.5">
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
                    ? 'bg-primary text-on-primary shadow-sm ring-2 ring-info/30'
                    : 'bg-surface-2 text-ink-2 hover:bg-border'
                }`}
              >
                {aud.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-ink-2 mb-1">Xabar sarlavhasi:</label>
          <input
            type="text"
            required
            value={broadcastTitle}
            onChange={(e) => setBroadcastTitle(e.target.value)}
            placeholder="Masalan: Yangi imkoniyatlar yoki Bayram aksiyasi"
            className="w-full bg-surface-2 rounded-2xl p-3 text-xs text-ink border border-border focus:outline-none focus:border-info font-medium"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-ink-2 mb-1">Xabarnoma matni:</label>
          <textarea
            rows="4"
            required
            value={broadcastMessage}
            onChange={(e) => setBroadcastMessage(e.target.value)}
            placeholder="Hurmatli foydalanuvchilar, BarberHub ilovamizda yangi imkoniyatlar qo'shildi..."
            className="w-full bg-surface-2 rounded-2xl p-3 text-xs text-ink border border-border focus:outline-none focus:border-info resize-none leading-relaxed"
          />
        </div>

        <div className="p-3 bg-blue-50/70 rounded-2xl border border-border text-xs text-ink-2">
          <span className="font-bold text-ink block mb-1">Telegramda ko&apos;rinishi:</span>
          <div className="bg-surface p-2.5 rounded-xl border border-border text-ink">
            <p className="font-extrabold text-ink mb-1">📢 {broadcastTitle || 'Sarlavha'}</p>
            <p className="whitespace-pre-line text-xs">
              {broadcastMessage || "Xabar matni bu yerda ko'rinadi..."}
            </p>
            <p className="text-xs text-muted mt-2 italic">
              💈 Hurmat bilan, BarberHub platformasi ma&apos;muriyati
            </p>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSendingBroadcast || !broadcastMessage.trim()}
          className="w-full py-3.5 bg-primary hover:bg-primary-hover text-on-primary font-black text-sm rounded-2xl shadow-md transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
          <span>{isSendingBroadcast ? 'Xabar tarqatilmoqda...' : '🚀 Xabarnomani barchaga yuborish'}</span>
        </button>
      </form>

      {broadcastResult && (
        <div className="p-3 bg-success-bg border border-emerald-200 rounded-2xl text-xs text-emerald-800 font-semibold flex items-center space-x-2 animate-in fade-in">
          <CheckCircle className="w-4 h-4 text-success flex-shrink-0" />
          <span>{broadcastResult.message}</span>
        </div>
      )}
    </div>
  );
}
