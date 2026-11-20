import React from 'react';
import { Filter, Star, RotateCcw } from 'lucide-react';
import type { MinuteAnalysisFilters } from '../../types/minuteAnalysis';

interface EventFilterBarProps {
  filters: MinuteAnalysisFilters;
  onFilterChange: (updated: Partial<MinuteAnalysisFilters>) => void;
  onResetFilters: () => void;
  homeTeamId: number;
  homeTeamName: string;
  awayTeamId: number;
  awayTeamName: string;
  maxMinute: number;
}

const COMMON_EVENT_TYPES = [
  'All Types',
  'Shot',
  'Pass',
  'Carry',
  'Foul Committed',
  'Substitution',
  'Duel',
  'Interception',
  'Ball Recovery',
  'Clearance',
];

export const EventFilterBar: React.FC<EventFilterBarProps> = ({
  filters,
  onFilterChange,
  onResetFilters,
  homeTeamId,
  homeTeamName,
  awayTeamId,
  awayTeamName,
  maxMinute,
}) => {
  return (
    <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-300 uppercase tracking-wider">
          <Filter className="w-4 h-4 text-emerald-400" />
          <span>Timeline Filters</span>
        </div>

        <button
          onClick={onResetFilters}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded text-xs text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
        {/* Team Filter */}
        <div className="space-y-1">
          <label className="text-slate-400">Team</label>
          <select
            value={filters.team_id ?? ''}
            onChange={(e) =>
              onFilterChange({
                team_id: e.target.value ? Number(e.target.value) : null,
              })
            }
            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 focus:outline-none focus:border-emerald-500"
          >
            <option value="">Both Teams</option>
            <option value={homeTeamId}>{homeTeamName}</option>
            <option value={awayTeamId}>{awayTeamName}</option>
          </select>
        </div>

        {/* Event Type Filter */}
        <div className="space-y-1">
          <label className="text-slate-400">Action Type</label>
          <select
            value={filters.event_type ?? ''}
            onChange={(e) =>
              onFilterChange({
                event_type: e.target.value || null,
              })
            }
            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 focus:outline-none focus:border-emerald-500"
          >
            {COMMON_EVENT_TYPES.map((t) => (
              <option key={t} value={t === 'All Types' ? '' : t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        {/* Minute Range */}
        <div className="space-y-1">
          <label className="text-slate-400">Minute Window</label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={0}
              max={maxMinute}
              placeholder="0'"
              value={filters.minute_from ?? ''}
              onChange={(e) =>
                onFilterChange({
                  minute_from: e.target.value !== '' ? Number(e.target.value) : null,
                })
              }
              className="w-full px-2 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 focus:outline-none focus:border-emerald-500 text-center"
            />
            <span className="text-slate-500">to</span>
            <input
              type="number"
              min={0}
              max={maxMinute}
              placeholder={`${maxMinute}'`}
              value={filters.minute_to ?? ''}
              onChange={(e) =>
                onFilterChange({
                  minute_to: e.target.value !== '' ? Number(e.target.value) : null,
                })
              }
              className="w-full px-2 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 focus:outline-none focus:border-emerald-500 text-center"
            />
          </div>
        </div>

        {/* Important Only Toggle */}
        <div className="flex items-end">
          <button
            type="button"
            onClick={() =>
              onFilterChange({ important_only: !filters.important_only })
            }
            className={`w-full flex items-center justify-center gap-2 py-1.5 px-3 rounded-lg border font-medium transition-all ${
              filters.important_only
                ? 'bg-amber-950/60 border-amber-500/50 text-amber-300 shadow-sm'
                : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Star
              className={`w-4 h-4 ${
                filters.important_only ? 'text-amber-400 fill-amber-400' : ''
              }`}
            />
            <span>Key Turning Points</span>
          </button>
        </div>
      </div>
    </div>
  );
};
