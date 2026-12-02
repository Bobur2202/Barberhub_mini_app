import React, { useState } from 'react';
import { Scissors, Info, X, Sparkles, MapPin, Clock, ShieldCheck, BellRing } from 'lucide-react';

export default function SplashScreen({ onSelectLanguage }) {
  const [showAboutModal, setShowAboutModal] = useState(false);

  return (
    <div className="min-h-screen bg-bg flex flex-col justify-between px-6 py-8 max-w-md mx-auto relative text-ink">
      {/* Top Bar with Info button */}
      <div className="flex justify-end pt-2">
        <button
          onClick={() => setShowAboutModal(true)}
          className="text-xs font-bold text-ink dark:text-slate-200 bg-white/80 dark:bg-slate-900 hover:bg-white dark:hover:bg-slate-800 px-3 py-1.5 rounded-full shadow-2xs border border-border flex items-center space-x-1.5 transition-all active:scale-95 cursor-pointer"
        >
          <Info className="w-3.5 h-3.5 text-accent" />
          <span>Bot haqida</span>
        </button>
      </div>

      {/* Center Barber Logo & Branding */}
      <div className="flex flex-col items-center justify-center text-center my-auto py-4">
        {/* Barber Pole Icon Frame */}
        <div className="relative mb-5">
          <div className="w-24 h-24 rounded-3xl bg-surface shadow-xl shadow-blue-900/10 flex items-center justify-center border border-border">
            {/* Detailed Barber Pole SVG representation */}
            <div className="w-12 h-16 bg-primary rounded-md p-1.5 flex flex-col items-center justify-between relative overflow-hidden shadow-inner">
              <div className="w-full h-2 bg-primary rounded-t-sm"></div>
              <div className="w-full flex-1 my-1 relative overflow-hidden flex flex-col justify-around py-1">
                <div className="w-full h-1 bg-white transform -rotate-12 scale-125 opacity-90"></div>
                <div className="w-full h-1 bg-primary transform -rotate-12 scale-125"></div>
                <div className="w-full h-1 bg-white transform -rotate-12 scale-125 opacity-90"></div>
              </div>
              <div className="w-full h-2 bg-primary rounded-b-sm"></div>
            </div>
          </div>
          {/* Accent badge */}
          <div className="absolute -bottom-2 -right-2 bg-primary text-ink p-2 rounded-full shadow-lg">
            <Scissors className="w-4 h-4 transform -rotate-45" />
          </div>
        </div>

        {/* Title & Slogan */}
        <h1 className="text-3xl font-extrabold text-ink tracking-tight">
          Barber<span className="text-accent">Hub</span>
        </h1>
        <p className="text-muted text-xs mt-1.5 font-medium max-w-xs leading-relaxed">
          O'zbekistondagi zamonaviy erkaklar sartaroshxonalari tarmog'i va onlayn navbat ekotizimi
        </p>

        {/* 3 Quick highlights pill row */}
        <div className="flex items-center space-x-2 mt-4 flex-wrap justify-center gap-y-1.5">
          <span className="text-xs font-bold text-ink dark:text-slate-200 bg-blue-50 dark:bg-slate-900 border border-blue-200/70 dark:border-slate-800 px-2.5 py-1 rounded-full flex items-center space-x-1">
            <MapPin className="w-3 h-3 text-accent" />
            <span>Yaqin sartaroshlar</span>
          </span>
          <span className="text-xs font-bold text-ink dark:text-slate-200 bg-blue-50 dark:bg-slate-900 border border-blue-200/70 dark:border-slate-800 px-2.5 py-1 rounded-full flex items-center space-x-1">
            <Clock className="w-3 h-3 text-success" />
            <span>Jonli navbat</span>
          </span>
          <span className="text-xs font-bold text-ink dark:text-slate-200 bg-blue-50 dark:bg-slate-900 border border-blue-200/70 dark:border-slate-800 px-2.5 py-1 rounded-full flex items-center space-x-1">
            <Sparkles className="w-3 h-3 text-amber-500" />
            <span>AI Maslahatchi</span>
          </span>
        </div>
      </div>

      {/* Bottom Language Selection Buttons */}
      <div className="w-full space-y-2.5 pb-2">
        <p className="text-center text-xs font-semibold uppercase tracking-wider text-muted mb-1">
          Tilni tanlang / Select Language
        </p>

        {/* 1. O'zbek tili */}
        <button
          onClick={() => onSelectLanguage('uz')}
          className="w-full py-3.5 rounded-2xl font-bold text-ink bg-primary hover:bg-primary-hover active:scale-[0.98] transition-all shadow-md shadow-amber-500/20 text-center text-sm cursor-pointer"
        >
          O'zbek tili
        </button>

        {/* 2. Русский язык */}
        <button
          onClick={() => onSelectLanguage('ru')}
          className="w-full py-3 rounded-2xl font-bold text-ink bg-white/70 dark:bg-slate-900 border border-blue-200 dark:border-slate-800 hover:bg-white dark:hover:bg-slate-850 active:scale-[0.98] transition-all text-center text-sm cursor-pointer"
        >
          Русский язык
        </button>

        {/* 3. English */}
        <button
          onClick={() => onSelectLanguage('en')}
          className="w-full py-3 rounded-2xl font-bold text-ink bg-white/70 dark:bg-slate-900 border border-blue-200 dark:border-slate-800 hover:bg-white dark:hover:bg-slate-850 active:scale-[0.98] transition-all text-center text-sm cursor-pointer"
        >
          English
        </button>

        {/* About Bot Link */}
        <div className="text-center pt-2">
          <button
            onClick={() => setShowAboutModal(true)}
            className="text-xs font-bold text-ink/80 dark:text-slate-300 hover:text-ink dark:hover:text-amber-400 inline-flex items-center space-x-1 transition-colors cursor-pointer"
          >
            <span>ℹ️ BarberHub nima bera oladi? (Batafsil)</span>
          </button>
        </div>
      </div>

      {/* ℹ️ BOT HAQIDA MODAL OYNASI */}
      {showAboutModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
          <div className="bg-surface rounded-t-3xl sm:rounded-3xl p-6 w-full max-w-sm shadow-2xl max-h-[85vh] overflow-y-auto flex flex-col border border-transparent dark:border-slate-800 text-ink">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-950/40 text-accent dark:text-amber-400 flex items-center justify-center">
                  <Scissors className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-ink">
                    BarberHub haqida
                  </h3>
                  <span className="text-xs text-muted">Platformaning asosiy imkoniyatlari</span>
                </div>
              </div>
              <button
                onClick={() => setShowAboutModal(false)}
                className="w-8 h-8 rounded-full bg-surface-2 text-muted dark:text-slate-300 hover:bg-border dark:hover:bg-slate-700 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5 my-4 text-xs text-ink-2 leading-relaxed">
              <div className="p-3 bg-blue-50/80 dark:bg-slate-800/60 rounded-2xl border border-border dark:border-slate-700">
                <p className="font-semibold text-ink dark:text-amber-400">
                  💈 <b>BarberHub</b> — sartaroshxonalarda navbat kutishni butunlay unutish va vaqtni tejash uchun yaratilgan onlayn platforma.
                </p>
              </div>

              {/* Mijozlar uchun */}
              <div>
                <h4 className="font-black text-ink uppercase text-xs tracking-wider mb-2 flex items-center space-x-1.5">
                  <span className="w-2 h-2 rounded-full bg-primary inline-block" />
                  <span>Mijozlar uchun qulayliklar:</span>
                </h4>
                <div className="space-y-2">
                  <div className="flex items-start space-x-2.5">
                    <MapPin className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
                    <span><b>Yaqin ustalarni topish:</b> GPS orqali o'zingizga yaqin sartaroshlarni topasiz va piyoda vaqtni ko'rasiz.</span>
                  </div>
                  <div className="flex items-start space-x-2.5">
                    <Clock className="w-4 h-4 text-success flex-shrink-0 mt-0.5" />
                    <span><b>Jonli navbat:</b> Istalgan vaqtga 1 bosishda navbat olasiz, salonda kutib o'tirmaysiz.</span>
                  </div>
                  <div className="flex items-start space-x-2.5">
                    <BellRing className="w-4 h-4 text-info flex-shrink-0 mt-0.5" />
                    <span><b>Avto-eslatma:</b> Navbatingizga 30 daqiqa qolganda Telegram bot eslatma yuboradi.</span>
                  </div>
                  <div className="flex items-start space-x-2.5">
                    <Sparkles className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                    <span><b>AI Sartarosh:</b> Yuz tuzilishingizga mos keluvchi eng yaxshi turmakni sun'iy intellekt tavsiya qiladi.</span>
                  </div>
                </div>
              </div>

              {/* Ustalar uchun */}
              <div className="pt-2 border-t border-border">
                <h4 className="font-black text-ink uppercase text-xs tracking-wider mb-2 flex items-center space-x-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                  <span>Ustalar uchun imkoniyatlar:</span>
                </h4>
                <div className="space-y-2">
                  <div className="flex items-start space-x-2.5">
                    <Scissors className="w-4 h-4 text-success flex-shrink-0 mt-0.5" />
                    <span><b>Yangi mijozlar oqimi:</b> O'z xizmatlaringiz va narxlaringizni umumiy katalogda reklama qilasiz.</span>
                  </div>
                  <div className="flex items-start space-x-2.5">
                    <ShieldCheck className="w-4 h-4 text-ink dark:text-amber-400 flex-shrink-0 mt-0.5" />
                    <span><b>Avtomatlashtirish:</b> Buyurtmalarni boshqarish, kassa hisoboti va mijozlarga avtomatik SMS/Telegram xabarlar.</span>
                  </div>
                </div>
              </div>
            </div>

            <button
              onClick={() => setShowAboutModal(false)}
              className="w-full py-3 bg-primary dark:bg-amber-400 hover:bg-primary-dark dark:hover:bg-amber-300 text-white dark:text-slate-950 font-extrabold text-xs rounded-2xl shadow-md transition-all active:scale-98 mt-2 cursor-pointer"
            >
              Tushundim, davom etish ✓
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
