import React from 'react';
import type { MinuteEventOut, MinuteChronologyResponse } from '../../types/minuteAnalysis';
import { Clock, ChevronLeft, ChevronRight, Zap, ArrowRight } from 'lucide-react';

interface MatchEventTimelineProps {
  chronology: MinuteChronologyResponse | null;
  isLoading: boolean;
  onPageChange: (page: number) => void;
  onSelectEvent: (event: MinuteEventOut) => void;
  homeTeamId: number;
}

export const MatchEventTimeline: React.FC<MatchEventTimelineProps> = ({
  chronology,
  isLoading,
  onPageChange,
  onSelectEvent,
  homeTeamId,
}) => {
  if (isLoading) {
    return (
      <div className="p-6 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
        <div className="flex items-center gap-2 text-slate-400 text-xs">
          <Clock className="w-4 h-4 animate-spin text-emerald-400" />
          <span>Loading chronological event timeline...</span>
        </div>
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="h-14 rounded-lg bg-slate-800/40 animate-pulse border border-slate-800"
            />
          ))}
        </div>
      </div>
    );
  }

  if (!chronology || chronology.events.length === 0) {
    return (
      <div className="p-8 rounded-xl bg-slate-900/60 border border-slate-800 text-center space-y-2">
        <Clock className="w-8 h-8 text-slate-500 mx-auto" />
        <h4 className="text-sm font-semibold text-slate-300">No events found</h4>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">
          No match actions match the currently active filters. Try clearing or expanding your timeline criteria.
        </p>
      </div>
    );
  }

  const { page, total_pages, filtered_events, events } = chronology;

  return (
    <div className="rounded-xl bg-slate-900/60 border border-slate-800 overflow-hidden space-y-0">
      {/* Table Header / Meta */}
      <div className="p-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-900/80">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-emerald-400" />
          <h4 className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
            Match Chronology ({filtered_events} Events)
          </h4>
        </div>

        {/* Pagination Bar */}
        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-400">
            Page {page} of {total_pages}
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => onPageChange(page - 1)}
              disabled={page <= 1}
              className="p-1 rounded bg-slate-800 text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-700 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => onPageChange(page + 1)}
              disabled={page >= total_pages}
              className="p-1 rounded bg-slate-800 text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-700 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Events List */}
      <div className="divide-y divide-slate-800/80">
        {events.map((evt) => {
          const isHome = evt.team_id === homeTeamId;
          const isImportant = evt.importance.is_important;

          return (
            <div
              key={evt.id}
              onClick={() => onSelectEvent(evt)}
              className={`p-3.5 hover:bg-slate-800/50 cursor-pointer transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                isImportant ? 'bg-amber-950/15' : ''
              }`}
            >
              {/* Left Column: Clock + Team + Type + Pill */}
              <div className="flex items-center gap-3 min-w-[220px]">
                {/* Clock Badge */}
                <div className="flex flex-col items-center justify-center w-12 py-1 rounded bg-slate-800/80 border border-slate-700/60 text-center">
                  <span className="text-xs font-bold text-slate-100">
                    {evt.clock.display_time}
                  </span>
                  <span className="text-[9px] text-slate-400">
                    {evt.clock.is_shootout ? 'SO' : `P${evt.period}`}
                  </span>
                </div>

                {/* Team Tag */}
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isHome ? 'bg-emerald-400' : 'bg-sky-400'
                      }`}
                    />
                    <span className="text-xs font-semibold text-slate-200">
                      {evt.team_name}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 truncate max-w-[150px]">
                    {evt.player_name || 'Team Action'}
                  </div>
                </div>
              </div>

              {/* Middle: Description + Importance */}
              <div className="flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  {isImportant && (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-950/70 border border-amber-500/40 text-amber-300 flex items-center gap-1">
                      <Zap className="w-3 h-3" />
                      {evt.importance.badge_label || 'Turning Point'}
                    </span>
                  )}
                  <span className="text-xs font-medium text-slate-200">
                    {evt.description}
                  </span>
                </div>

                {/* Details peek */}
                <div className="flex flex-wrap gap-2 text-[10px] text-slate-400">
                  <span className="px-1.5 py-0.5 rounded bg-slate-800/60 text-slate-300">
                    {evt.event_type}
                  </span>
                  {evt.event_outcome && (
                    <span className="px-1.5 py-0.5 rounded bg-slate-800/60 text-slate-400">
                      Outcome: {evt.event_outcome}
                    </span>
                  )}
                  {evt.details?.xg !== undefined && (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-950/70 text-emerald-400 border border-emerald-500/30 font-semibold">
                      {(evt.details.xg as number).toFixed(2)} xG
                    </span>
                  )}
                </div>
              </div>

              {/* Right: Timestamp and Arrow */}
              <div className="flex items-center gap-2 sm:self-center text-slate-500 text-xs">
                <span className="font-mono text-[10px] text-slate-500">
                  {evt.timestamp.split('.')[0]}
                </span>
                <ArrowRight className="w-4 h-4 text-slate-600 hover:text-emerald-400 transition-colors" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Pagination Footer */}
      <div className="p-3 border-t border-slate-800 flex items-center justify-between text-xs bg-slate-900/80">
        <span className="text-slate-500">
          Showing page {page} of {total_pages} ({filtered_events} total events)
        </span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            className="px-2.5 py-1 rounded bg-slate-800 text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-700 transition-colors"
          >
            Previous
          </button>
          <button
            onClick={() => onPageChange(page + 1)}
            disabled={page >= total_pages}
            className="px-2.5 py-1 rounded bg-slate-800 text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-700 transition-colors"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
};
