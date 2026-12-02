import React from 'react';
import { Scissors, Crown, Sun, Moon } from 'lucide-react';
import { hapticFeedback } from '../utils/haptics';

export default function HeaderBar({ 
  lang, 
  setLang, 
  t, 
  userRole, 
  onOpenSuperAdmin, 
  isDarkMode, 
  onToggleTheme 
}) {
  return (
    <div className="bg-surface/95 backdrop-blur-md sticky top-0 z-50 border-b border-border px-4 py-2.5 flex items-center justify-between shadow-2xs transition-colors">
      {/* Brand logo / name */}
      <div 
        className="flex items-center space-x-2"
        title="BarberHub"
      >
        <div className="w-8 h-8 rounded-lg bg-info flex items-center justify-center text-white shadow">
          <Scissors className="w-4 h-4 text-primary" />
        </div>
        <div>
          <span className="font-bold text-ink text-base tracking-tight">
            Barber<span className="text-accent">Hub</span>
          </span>
          <span className="text-xs text-muted block -mt-1 font-semibold">
            {userRole === 'barber' ? t.header_barber_cabinet : t.header_client_salon}
          </span>
        </div>
      </div>

      {/* Language Selector & Dark Theme & Super Admin Button */}
      <div className="flex items-center space-x-1.5">
        {onToggleTheme && (
          <button
            type="button"
            onClick={() => {
              hapticFeedback.selection();
              onToggleTheme();
            }}
            className="p-1.5 rounded-full text-muted hover:text-accent hover:bg-surface-2 transition-colors"
            title={isDarkMode ? "Kunduzgi rejim" : "Tungi rejim"}
            aria-label={isDarkMode ? "Kunduzgi rejim" : "Tungi rejim"}
          >
            {isDarkMode ? (
              <Sun className="w-4 h-4 text-primary" />
            ) : (
              <Moon className="w-4 h-4 text-ink-2" />
            )}
          </button>
        )}

        {/* 👑 Faqat Super Admin / Platforma egasiga ko'rinadigan maxsus tugma */}
        {onOpenSuperAdmin && (
          <button
            onClick={() => {
              hapticFeedback.impact('medium');
              onOpenSuperAdmin();
            }}
            className="px-2.5 py-1 rounded-full bg-primary/20 hover:bg-primary/30 text-ink border border-primary/40 transition-all shadow-xs flex items-center space-x-1 animate-in fade-in active:scale-95"
            title="👑 Super Admin Boshqaruv Markaziga qaytish"
          >
            <Crown className="w-3.5 h-3.5 text-accent" />
            <span className="text-xs font-black uppercase tracking-wider">Super Admin</span>
          </button>
        )}

        <div className="relative flex items-center bg-surface-2 rounded-full p-0.5 border border-border">
          <button
            onClick={() => {
              hapticFeedback.selection();
              setLang('uz');
            }}
            className={`px-2 py-0.5 text-xs font-bold rounded-full transition-all ${
              lang === 'uz' ? 'bg-primary text-on-primary shadow' : 'text-ink-2 hover:text-ink'
            }`}
          >
            UZ
          </button>
          <button
            onClick={() => {
              hapticFeedback.selection();
              setLang('ru');
            }}
            className={`px-2 py-0.5 text-xs font-bold rounded-full transition-all ${
              lang === 'ru' ? 'bg-primary text-on-primary shadow' : 'text-ink-2 hover:text-ink'
            }`}
          >
            RU
          </button>
          <button
            onClick={() => {
              hapticFeedback.selection();
              setLang('en');
            }}
            className={`px-2 py-0.5 text-xs font-bold rounded-full transition-all ${
              lang === 'en' ? 'bg-primary text-on-primary shadow' : 'text-ink-2 hover:text-ink'
            }`}
          >
            EN
          </button>
        </div>
      </div>
    </div>
  );
}
