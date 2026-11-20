import React from 'react';
import type { PeriodSummaryItem } from '../../types/minuteAnalysis';
import { Clock, ShieldAlert } from 'lucide-react';

interface PeriodSelectorProps {
  periods: PeriodSummaryItem[];
  selectedPeriod: number | null;
  onSelectPeriod: (period: number | null) => void;
}

export const PeriodSelector: React.FC<PeriodSelectorProps> = ({
  periods,
  selectedPeriod,
  onSelectPeriod,
}) => {
  return (
    <div className="flex flex-wrap items-center gap-2 p-2 rounded-xl bg-slate-900/60 border border-slate-800">
      <button
        onClick={() => onSelectPeriod(null)}
        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
          selectedPeriod === null
            ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/40'
            : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700/80 hover:text-white'
        }`}
      >
        All Periods
      </button>

      {periods.map((p) => {
        const isSelected = selectedPeriod === p.period;
        const isShootout = p.period === 5;

        return (
          <button
            key={p.period}
            onClick={() => onSelectPeriod(p.period)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              isSelected
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/40'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700/80 hover:text-white'
            }`}
          >
            {isShootout ? (
              <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
            ) : (
              <Clock className="w-3.5 h-3.5 text-slate-400" />
            )}
            <span>{p.period_name}</span>
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] ${
                isSelected
                  ? 'bg-emerald-700 text-emerald-100'
                  : 'bg-slate-950/60 text-slate-400'
              }`}
            >
              {p.home_goals} - {p.away_goals}
            </span>
          </button>
        );
      })}
    </div>
  );
};
