import React from 'react';

const HOURS_24 = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES_60 = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));

export const AVATAR_PRESETS = [
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=250',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=250',
  'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=250',
  'https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&q=80&w=250',
  'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&q=80&w=250',
];

export const SALON_PRESETS = [
  'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&q=80&w=700',
  'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&q=80&w=700',
  'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&q=80&w=700',
  'https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&q=80&w=700',
  'https://images.unsplash.com/photo-1512690459411-b9245aed614b?auto=format&fit=crop&q=80&w=700',
  'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?auto=format&fit=crop&q=80&w=700',
];

export default function TimePickerField({ label, value, onChange, icon, lang = 'uz', t = {} }) {
  const parts = (value || '09:00').split(':');
  const h = parts[0] || '09';
  const m = parts[1] || '00';

  const handleHour = (newH) => onChange(`${newH}:${m}`);
  const handleMinute = (newM) => onChange(`${h}:${newM}`);

  return (
    <div className="bg-slate-50 dark:bg-slate-900/90 rounded-2xl p-3.5 border border-slate-200/80 dark:border-slate-800 shadow-2xs">
      <div className="flex items-center justify-between mb-2.5">
        <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100 flex items-center space-x-1.5">
          {icon}
          <span>{label}</span>
        </span>
        <span className="font-mono text-xs font-black text-amber-600 dark:text-amber-400 bg-white dark:bg-slate-800 px-2.5 py-0.5 rounded-lg border border-slate-200 dark:border-slate-700 shadow-2xs">
          {h}:{m}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-1">
            {t?.hour_label_24 || (lang === 'ru' ? 'Час (00 - 23)' : lang === 'en' ? 'Hour (00 - 23)' : 'Soat (00 - 23)')}
          </label>
          <select
            value={h}
            onChange={(e) => handleHour(e.target.value)}
            className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2 px-2 text-xs font-black text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
          >
            {HOURS_24.map((hour) => (
              <option key={hour} value={hour} className="dark:bg-slate-800 dark:text-white">
                {hour}:00
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-1">
            {t?.minute_label_60 || (lang === 'ru' ? 'Минуты (00 - 59)' : lang === 'en' ? 'Minutes (00 - 59)' : 'Minut (00 - 59)')}
          </label>
          <select
            value={m}
            onChange={(e) => handleMinute(e.target.value)}
            className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2 px-2 text-xs font-black text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
          >
            {MINUTES_60.map((min) => (
              <option key={min} value={min} className="dark:bg-slate-800 dark:text-white">
                {min}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex items-center space-x-1.5 mt-2.5 pt-2 border-t border-slate-200/60 dark:border-slate-800">
        <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500">
          {t?.quick_label || (lang === 'ru' ? 'Быстро:' : lang === 'en' ? 'Quick:' : 'Tezkor:')}
        </span>
        {['00', '15', '30', '45'].map((quickM) => (
          <button
            key={quickM}
            type="button"
            onClick={() => handleMinute(quickM)}
            className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-all ${
              m === quickM
                ? 'bg-amber-500 dark:bg-amber-500 text-slate-950 font-black shadow-2xs'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
            }`}
          >
            :{quickM}
          </button>
        ))}
      </div>
    </div>
  );
}
