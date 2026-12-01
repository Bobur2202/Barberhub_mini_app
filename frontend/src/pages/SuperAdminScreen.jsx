import React, { useState } from 'react';
import {
  ShieldCheck,
  Send,
  CheckCircle,
  RefreshCw,
  LogOut,
  CreditCard,
  Crown,
  TrendingUp,
  Scissors,
  User,
} from 'lucide-react';
import { useSuperAdminData } from '../features/super-admin/useSuperAdminData';
import StatsTab from '../features/super-admin/StatsTab';
import BillingTab from '../features/super-admin/BillingTab';
import BroadcastTab from '../features/super-admin/BroadcastTab';
import AdminsTab from '../features/super-admin/AdminsTab';

export default function SuperAdminScreen({ onExit, onOpenClientView, onOpenBarberView }) {
  const [activeTab, setActiveTab] = useState('stats');
  const data = useSuperAdminData();

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 pb-32 max-w-md mx-auto text-slate-900 dark:text-white">
      {data.toastMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-brand-blue text-white py-2.5 px-4 rounded-2xl shadow-xl flex items-center space-x-2 text-xs font-bold animate-in fade-in max-w-xs text-center border border-white/20">
          <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
          <span>{data.toastMessage}</span>
        </div>
      )}

      <div className="sticky top-0 bg-[#0F172A] text-white z-40 pt-4 px-4 pb-3 shadow-md">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-xl bg-amber-400 text-brand-blue flex items-center justify-center font-black shadow-md">
              <Crown className="w-5 h-5 fill-brand-blue" />
            </div>
            <div>
              <h1 className="text-base font-black tracking-tight flex items-center space-x-1.5">
                <span>Super Admin</span>
                <span className="text-xs bg-amber-400/20 text-amber-300 px-2 py-0.5 rounded-full font-bold">
                  Boshqaruv
                </span>
              </h1>
              <span className="text-xs text-blue-200 block">Platforma egasi kabineti</span>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={data.loadStats}
              aria-label="Refresh stats"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-blue-100 transition-colors"
              title="Yangilash"
            >
              <RefreshCw className={`w-4 h-4 ${data.isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onExit}
              aria-label="Exit Super Admin"
              className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-red-500/80 text-blue-100 hover:text-white transition-colors flex items-center justify-center space-x-1 text-xs font-bold"
              title="Chiqish"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {(onOpenClientView || onOpenBarberView) && (
          <div className="grid grid-cols-2 gap-2 mt-3 pt-2.5 border-t border-white/10">
            {onOpenClientView && (
              <button
                onClick={onOpenClientView}
                className="py-1.5 px-2.5 rounded-xl bg-blue-500/25 hover:bg-blue-500/40 text-blue-100 hover:text-white border border-blue-400/30 transition-all flex items-center justify-center space-x-1.5 text-xs font-bold active:scale-95"
              >
                <User className="w-3.5 h-3.5 text-cyan-300" />
                <span>Mijoz ko&apos;rinishi 👤</span>
              </button>
            )}
            {onOpenBarberView && (
              <button
                onClick={onOpenBarberView}
                className="py-1.5 px-2.5 rounded-xl bg-blue-500/25 hover:bg-blue-500/40 text-blue-100 hover:text-white border border-blue-400/30 transition-all flex items-center justify-center space-x-1.5 text-xs font-bold active:scale-95"
              >
                <Scissors className="w-3.5 h-3.5 text-cyan-300" />
                <span>Usta kabineti ✂️</span>
              </button>
            )}
          </div>
        )}

        <div className="grid grid-cols-4 gap-1 bg-white/10 p-1 rounded-2xl mt-3 text-center">
          <button
            onClick={() => setActiveTab('stats')}
            className={`py-2 px-1 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1 ${
              activeTab === 'stats' ? 'bg-amber-400 text-brand-blue shadow-md' : 'text-blue-100 hover:text-white'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span className="truncate">Statistika</span>
          </button>
          <button
            onClick={() => setActiveTab('billing')}
            className={`py-2 px-1 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1 relative ${
              activeTab === 'billing' ? 'bg-amber-400 text-brand-blue shadow-md' : 'text-blue-100 hover:text-white'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span className="truncate">To&apos;lovlar</span>
            {(data.statsData?.billing?.trial_expiring_count || 0) > 0 && (
              <span className="w-1.5 h-1.5 rounded-full bg-red-400 absolute top-1.5 right-1" />
            )}
          </button>
          <button
            onClick={() => setActiveTab('broadcast')}
            className={`py-2 px-1 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1 ${
              activeTab === 'broadcast' ? 'bg-amber-400 text-brand-blue shadow-md' : 'text-blue-100 hover:text-white'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span className="truncate">Xabarnoma</span>
          </button>
          <button
            onClick={() => setActiveTab('admins')}
            className={`py-2 px-1 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1 ${
              activeTab === 'admins' ? 'bg-amber-400 text-brand-blue shadow-md' : 'text-blue-100 hover:text-white'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span className="truncate">Adminlar</span>
          </button>
        </div>
      </div>

      <div className="px-4 mt-4 space-y-4">
        {activeTab === 'stats' && <StatsTab statsData={data.statsData} />}
        {activeTab === 'billing' && <BillingTab {...data} />}
        {activeTab === 'broadcast' && <BroadcastTab {...data} />}
        {activeTab === 'admins' && <AdminsTab {...data} />}
      </div>
    </div>
  );
}
