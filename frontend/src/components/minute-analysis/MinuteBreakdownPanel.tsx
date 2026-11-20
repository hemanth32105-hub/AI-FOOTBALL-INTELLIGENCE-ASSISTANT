import React from 'react';
import type { MinuteSummaryItem, MinuteEventOut } from '../../types/minuteAnalysis';
import { Clock, X, Zap } from 'lucide-react';

interface MinuteBreakdownPanelProps {
  minuteItem: MinuteSummaryItem | null;
  onClose: () => void;
  homeTeamName: string;
  awayTeamName: string;
  onSelectEvent: (event: MinuteEventOut) => void;
}

export const MinuteBreakdownPanel: React.FC<MinuteBreakdownPanelProps> = ({
  minuteItem,
  onClose,
  homeTeamName,
  awayTeamName,
  onSelectEvent,
}) => {
  if (!minuteItem) return null;

  const isHomeMomentum = minuteItem.net_momentum > 0;
  const isAwayMomentum = minuteItem.net_momentum < 0;

  return (
    <div className="p-4 rounded-xl bg-slate-900/90 border border-emerald-900/50 shadow-xl space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-emerald-950/70 border border-emerald-500/30 text-emerald-400">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-slate-100">
                Minute {minuteItem.display_time} Inspector
              </h3>
              <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-800 text-slate-300">
                Period {minuteItem.period}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Granular action clustering and possession balance
            </p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="p-2.5 rounded-lg bg-slate-850 bg-slate-800/40 border border-slate-800 space-y-1">
          <span className="text-slate-400">Total Actions</span>
          <div className="text-base font-bold text-slate-200">
            {minuteItem.total_events_count}
          </div>
          <div className="text-[10px] text-slate-500">
            {minuteItem.home_events_count} {homeTeamName} • {minuteItem.away_events_count} {awayTeamName}
          </div>
        </div>

        <div className="p-2.5 rounded-lg bg-slate-800/40 border border-slate-800 space-y-1">
          <span className="text-slate-400">Attacking Activity</span>
          <div className="text-base font-bold text-slate-200">
            {minuteItem.home_activity_score.toFixed(1)} vs {minuteItem.away_activity_score.toFixed(1)}
          </div>
          <div className="text-[10px] text-slate-500">
            Weighted Proxy Scores
          </div>
        </div>

        <div className="p-2.5 rounded-lg bg-slate-800/40 border border-slate-800 space-y-1">
          <span className="text-slate-400">Net Momentum</span>
          <div
            className={`text-base font-bold ${
              isHomeMomentum
                ? 'text-emerald-400'
                : isAwayMomentum
                ? 'text-sky-400'
                : 'text-slate-300'
            }`}
          >
            {minuteItem.net_momentum > 0
              ? `+${minuteItem.net_momentum} (${homeTeamName})`
              : minuteItem.net_momentum < 0
              ? `${minuteItem.net_momentum} (${awayTeamName})`
              : 'Neutral (0.0)'}
          </div>
          <div className="text-[10px] text-slate-500">Differential Balance</div>
        </div>

        <div className="p-2.5 rounded-lg bg-slate-800/40 border border-slate-800 space-y-1">
          <span className="text-slate-400">Turning Points</span>
          <div className="text-base font-bold text-amber-400">
            {minuteItem.important_events.length} Key Action{minuteItem.important_events.length !== 1 ? 's' : ''}
          </div>
          <div className="text-[10px] text-slate-500">
            {minuteItem.goals} Goals • {minuteItem.cards} Cards • {minuteItem.substitutions} Subs
          </div>
        </div>
      </div>

      {/* Action Breakdown Chips */}
      {Object.keys(minuteItem.event_type_breakdown).length > 0 && (
        <div className="space-y-1.5">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            Actions Recorded in this Minute
          </span>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(minuteItem.event_type_breakdown).map(([type, count]) => (
              <span
                key={type}
                className="px-2 py-0.5 rounded-md bg-slate-800/80 border border-slate-700/60 text-slate-300 text-xs flex items-center gap-1.5"
              >
                <span>{type}</span>
                <span className="px-1 rounded bg-slate-700 text-[10px] font-semibold text-slate-200">
                  {count}
                </span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Key Turning Points List */}
      {minuteItem.important_events.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-slate-800">
          <span className="text-[11px] font-semibold text-amber-400 uppercase tracking-wider flex items-center gap-1">
            <Zap className="w-3.5 h-3.5" />
            Key Events in Minute {minuteItem.display_time}
          </span>
          <div className="space-y-1.5">
            {minuteItem.important_events.map((evt) => (
              <div
                key={evt.id}
                onClick={() => onSelectEvent(evt)}
                className="p-2.5 rounded-lg bg-slate-800/60 border border-slate-700/70 hover:border-emerald-500/50 cursor-pointer transition-colors flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-100">{evt.clock.display_time}</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-950/70 border border-emerald-500/30 text-emerald-300">
                    {evt.importance.badge_label || evt.event_type}
                  </span>
                  <span className="text-slate-300">{evt.description}</span>
                </div>
                <span className="text-[10px] text-slate-500">Inspect ➔</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
