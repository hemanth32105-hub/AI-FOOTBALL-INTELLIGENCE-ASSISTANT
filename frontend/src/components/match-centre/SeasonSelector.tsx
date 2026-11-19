import React from 'react';
import { Calendar, ChevronDown, RefreshCw } from 'lucide-react';
import type { SeasonInfo } from '../../types/api';

interface SeasonSelectorProps {
  seasons: SeasonInfo[];
  selectedId: number | null;
  onChange: (seasonId: number) => void;
  loading?: boolean;
  disabled?: boolean;
}

export const SeasonSelector: React.FC<SeasonSelectorProps> = ({
  seasons,
  selectedId,
  onChange,
  loading = false,
  disabled = false,
}) => {
  return (
    <div className="space-y-1.5 flex-1 min-w-[160px]">
      <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
        <Calendar className="w-3.5 h-3.5 text-emerald-400" />
        <span>Season</span>
      </label>

      <div className="relative">
        <select
          value={selectedId ?? ''}
          onChange={(e) => {
            const val = e.target.value;
            if (val) onChange(Number(val));
          }}
          disabled={disabled || loading || seasons.length === 0}
          className="w-full appearance-none rounded-lg border border-emerald-950/80 bg-[#09110d] px-3.5 py-2.5 text-xs font-medium text-slate-100 placeholder-slate-500 shadow-inner focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer pr-9 transition"
        >
          <option value="" disabled>
            {disabled
              ? 'Choose Competition First'
              : loading
              ? 'Loading seasons...'
              : 'Select Season'}
          </option>
          {seasons.map((season) => (
            <option key={season.season_id} value={season.season_id} className="bg-[#09110d] text-slate-100">
              {season.season_name}
            </option>
          ))}
        </select>

        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-400">
          {loading ? (
            <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-400" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </div>
      </div>
    </div>
  );
};
