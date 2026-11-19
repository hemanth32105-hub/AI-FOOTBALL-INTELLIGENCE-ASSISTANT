import React from 'react';
import { Trophy, ChevronDown, RefreshCw } from 'lucide-react';
import type { CompetitionInfo } from '../../types/api';

interface CompetitionSelectorProps {
  competitions: CompetitionInfo[];
  selectedId: number | null;
  onChange: (competitionId: number) => void;
  loading?: boolean;
  disabled?: boolean;
}

export const CompetitionSelector: React.FC<CompetitionSelectorProps> = ({
  competitions,
  selectedId,
  onChange,
  loading = false,
  disabled = false,
}) => {
  return (
    <div className="space-y-1.5 flex-1 min-w-[200px]">
      <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
        <Trophy className="w-3.5 h-3.5 text-emerald-400" />
        <span>Competition</span>
      </label>

      <div className="relative">
        <select
          value={selectedId ?? ''}
          onChange={(e) => {
            const val = e.target.value;
            if (val) onChange(Number(val));
          }}
          disabled={disabled || loading || competitions.length === 0}
          className="w-full appearance-none rounded-lg border border-emerald-950/80 bg-[#09110d] px-3.5 py-2.5 text-xs font-medium text-slate-100 placeholder-slate-500 shadow-inner focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer pr-9 transition"
        >
          <option value="" disabled>
            {loading ? 'Loading competitions...' : 'Select a Competition'}
          </option>
          {competitions.map((comp) => {
            const country = comp.country_name ? ` (${comp.country_name})` : '';
            const seasonCount = comp.available_seasons?.length
              ? ` — ${comp.available_seasons.length} seasons`
              : '';
            return (
              <option key={comp.competition_id} value={comp.competition_id} className="bg-[#09110d] text-slate-100">
                {comp.competition_name}{country}{seasonCount}
              </option>
            );
          })}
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
