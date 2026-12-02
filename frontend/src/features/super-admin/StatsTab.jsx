import React from 'react';
import { Scissors, Calendar, Users, DollarSign, MapPin, ShieldCheck } from 'lucide-react';

export default function StatsTab({ statsData }) {
  return (
    <div className="space-y-4 animate-in fade-in">
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-surface rounded-3xl p-4 shadow-sm border border-border">
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-ink flex items-center justify-center mb-2">
            <Scissors className="w-4 h-4 text-accent" />
          </div>
          <span className="text-xs font-semibold text-muted block">Jami ustalar</span>
          <span className="text-xl font-black text-ink mt-0.5 block">
            {statsData?.total_barbers ?? 0} <span className="text-xs font-bold text-muted">ta</span>
          </span>
          <span className="text-xs text-success font-bold block mt-1">
            100% faol tizimda
          </span>
        </div>

        <div className="bg-surface rounded-3xl p-4 shadow-sm border border-border">
          <div className="w-8 h-8 rounded-xl bg-success-bg text-success flex items-center justify-center mb-2">
            <Calendar className="w-4 h-4" />
          </div>
          <span className="text-xs font-semibold text-muted block">Jami buyurtmalar</span>
          <span className="text-xl font-black text-ink mt-0.5 block">
            {statsData?.total_appointments ?? 0} <span className="text-xs font-bold text-muted">ta</span>
          </span>
          <span className="text-xs text-blue-600 font-bold block mt-1">
            {statsData?.active_clients_count ?? 0} ta faol mijoz
          </span>
        </div>

        <div className="bg-surface rounded-3xl p-4 shadow-sm border border-border">
          <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-2">
            <Users className="w-4 h-4" />
          </div>
          <span className="text-xs font-semibold text-muted block">Faol mijozlar</span>
          <span className="text-xl font-black text-purple-900 mt-0.5 block">
            {statsData?.active_clients_count ?? 0}
          </span>
          <span className="text-xs text-purple-600 font-bold block mt-1">Telegram orqali</span>
        </div>

        <div className="bg-surface rounded-3xl p-4 shadow-sm border border-border">
          <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-2">
            <DollarSign className="w-4 h-4" />
          </div>
          <span className="text-xs font-semibold text-muted block">Umumiy aylanma</span>
          <span className="text-base font-black text-accent mt-0.5 block truncate">
            {((statsData?.total_revenue_volume || 0) / 1000000).toFixed(1)}M{' '}
            <span className="text-xs font-bold text-ink-2">UZS</span>
          </span>
          <span className="text-xs text-muted font-medium block mt-1">Xizmatlar summasi</span>
        </div>
      </div>

      <div className="bg-surface rounded-3xl p-4 shadow-sm border border-border">
        <div className="flex items-center justify-between mb-3 border-b border-border pb-2">
          <div className="flex items-center space-x-1.5">
            <MapPin className="w-4 h-4 text-accent" />
            <h3 className="text-xs font-black uppercase tracking-wider text-ink">
              Viloyatlar kesimida ustalar
            </h3>
          </div>
          <span className="text-xs font-bold text-muted">
            {statsData?.regions_breakdown?.length || 0} ta hudud
          </span>
        </div>

        <div className="space-y-3">
          {(statsData?.regions_breakdown || []).map((reg, idx) => {
            const maxCount = Math.max(
              ...(statsData?.regions_breakdown || [{ count: 1 }]).map((r) => r.count),
              1
            );
            const percentage = Math.round((reg.count / (statsData?.total_barbers || 1)) * 100);
            return (
              <div key={idx}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-bold text-ink">{reg.region}</span>
                  <div className="flex items-center space-x-1.5">
                    <span className="font-extrabold text-ink">{reg.count} usta</span>
                    <span className="text-xs text-muted font-medium">({percentage}%)</span>
                  </div>
                </div>
                <div className="w-full bg-surface-2 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-primary h-full rounded-full transition-all duration-500"
                    style={{ width: `${(reg.count / maxCount) * 100}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-success-bg rounded-3xl p-4 border border-emerald-200 flex items-center space-x-3">
        <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center flex-shrink-0">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <div>
          <h4 className="text-xs font-bold text-emerald-900">
            Tizim barqaror va onlayn ishlamoqda
          </h4>
          <p className="text-xs text-success mt-0.5 leading-relaxed">
            Telegram Bot, Vercel frontend va FastAPI server uzluksiz sinxronlashgan.
          </p>
        </div>
      </div>
    </div>
  );
}
