import React, { useState, useRef, useEffect } from 'react';
import { Scissors, Crown, Sun, Moon, ChevronDown, Check } from 'lucide-react';
import { hapticFeedback } from '../utils/haptics';

const LANG_OPTIONS = [
  { code: 'uz', short: 'UZ', label: "O'zbekcha" },
  { code: 'ru', short: 'RU', label: 'Русский' },
  { code: 'en', short: 'EN', label: 'English' },
];

export default function HeaderBar({ 
  lang, 
  setLang, 
  t, 
  userRole, 
  onOpenSuperAdmin, 
  isDarkMode, 
  onToggleTheme 
}) {
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const langMenuRef = useRef(null);

  useEffect(() => {
    if (!langMenuOpen) return;
    const handleClickOutside = (e) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target)) {
        setLangMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [langMenuOpen]);

  const activeLang = LANG_OPTIONS.find((item) => item.code === lang) || LANG_OPTIONS[0];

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

        <div className="relative" ref={langMenuRef}>
          <button
            type="button"
            onClick={() => {
              hapticFeedback.selection();
              setLangMenuOpen((prev) => !prev);
            }}
            aria-label="Language"
            aria-expanded={langMenuOpen}
            className="flex items-center space-x-1 px-2 py-1 rounded-full bg-surface-2 hover:bg-border border border-border text-xs font-bold text-ink transition-colors"
          >
            <span>{activeLang.short}</span>
            <ChevronDown className={`w-3.5 h-3.5 text-muted transition-transform ${langMenuOpen ? 'rotate-180' : ''}`} />
          </button>

          {langMenuOpen && (
            <div className="absolute right-0 mt-1.5 w-32 bg-surface border border-border rounded-xl shadow-lg p-1 z-50">
              {LANG_OPTIONS.map((item) => {
                const isSelected = lang === item.code;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => {
                      hapticFeedback.selection();
                      setLang(item.code);
                      setLangMenuOpen(false);
                    }}
                    className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between transition-colors ${
                      isSelected
                        ? 'bg-primary/15 text-ink font-bold'
                        : 'text-ink-2 hover:bg-surface-2 hover:text-ink'
                    }`}
                  >
                    <span>{item.label}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-accent" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
