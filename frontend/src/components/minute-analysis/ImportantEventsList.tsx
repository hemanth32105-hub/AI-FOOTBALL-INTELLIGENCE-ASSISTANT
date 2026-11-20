import React from 'react';
import type { MinuteEventOut } from '../../types/minuteAnalysis';
import { Star, ChevronRight } from 'lucide-react';

interface ImportantEventsListProps {
  events: MinuteEventOut[];
  onSelectEvent: (event: MinuteEventOut) => void;
  homeTeamId: number;
}

export const ImportantEventsList: React.FC<ImportantEventsListProps> = ({
  events,
  onSelectEvent,
  homeTeamId,
}) => {
  if (!events || events.length === 0) return null;

  const getCategoryIcon = (category?: string | null) => {
    switch (category) {
      case 'GOAL':
      case 'PENALTY_GOAL':
        return '⚽';
      case 'OWN_GOAL':
        return '🔴';
      case 'RED_CARD':
        return '🟥';
      case 'SECOND_YELLOW':
        return '🟨🟥';
      case 'YELLOW_CARD':
        return '🟨';
      case 'SUBSTITUTION':
        return '🔄';
      case 'WOODWORK':
        return '🎯';
      case 'BIG_CHANCE':
        return '🔥';
      default:
        return '⚡';
    }
  };

  const getBadgeStyle = (category?: string | null) => {
    switch (category) {
      case 'GOAL':
      case 'PENALTY_GOAL':
        return 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300';
      case 'OWN_GOAL':
        return 'bg-rose-950/80 border-rose-500/40 text-rose-300';
      case 'RED_CARD':
      case 'SECOND_YELLOW':
        return 'bg-red-950/80 border-red-500/40 text-red-300';
      case 'YELLOW_CARD':
        return 'bg-amber-950/80 border-amber-500/40 text-amber-300';
      case 'SUBSTITUTION':
        return 'bg-indigo-950/80 border-indigo-500/40 text-indigo-300';
      case 'WOODWORK':
      case 'BIG_CHANCE':
        return 'bg-purple-950/80 border-purple-500/40 text-purple-300';
      default:
        return 'bg-slate-800 border-slate-700 text-slate-300';
    }
  };

  return (
    <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
          <h4 className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
            Match Highlights & Turning Points ({events.length})
          </h4>
        </div>
        <span className="text-[11px] text-slate-500">
          Click an event to inspect tactical telemetry
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
        {events.map((evt) => {
          const isHome = evt.team_id === homeTeamId;
          const badgeClass = getBadgeStyle(evt.importance.category);
          const icon = getCategoryIcon(evt.importance.category);

          return (
            <div
              key={evt.id}
              onClick={() => onSelectEvent(evt)}
              className="p-2.5 rounded-lg bg-slate-850 bg-slate-800/40 border border-slate-800 hover:border-emerald-500/40 hover:bg-slate-800/70 cursor-pointer transition-all space-y-1.5 group"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-xs text-slate-100">
                    {evt.clock.display_time}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border flex items-center gap-1 ${badgeClass}`}
                  >
                    <span>{icon}</span>
                    <span>{evt.importance.badge_label || evt.event_type}</span>
                  </span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-emerald-400 transition-colors" />
              </div>

              <div className="text-xs text-slate-200 font-medium truncate">
                {evt.player_name || evt.team_name}
              </div>

              <div className="text-[11px] text-slate-400 line-clamp-2">
                {evt.description}
              </div>

              <div className="pt-1 flex items-center justify-between text-[10px] text-slate-500 border-t border-slate-800">
                <span className={isHome ? 'text-emerald-400' : 'text-sky-400'}>
                  {evt.team_name}
                </span>
                {evt.details?.xg !== undefined && (
                  <span>{(evt.details.xg as number).toFixed(2)} xG</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
