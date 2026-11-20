import React from 'react';
import { Star, Clock, Shield, Activity, HelpCircle } from 'lucide-react';
import type { PlayerParticipation, PlayerRatingOut } from '../../types/playerAnalytics';

interface PlayerProfileHeaderProps {
  participation: PlayerParticipation;
  rating?: PlayerRatingOut | null;
}

export const PlayerProfileHeader: React.FC<PlayerProfileHeaderProps> = ({
  participation,
  rating,
}) => {
  const isGK = participation.role === 'goalkeeper';
  const roleDisplay = participation.role.replace('_', ' ').toUpperCase();

  const getConfidenceBadge = (confidence?: string) => {
    switch (confidence) {
      case 'HIGH':
        return { label: 'High Confidence (60+ min)', color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' };
      case 'MEDIUM':
        return { label: 'Medium Confidence (30-59 min)', color: 'bg-sky-500/20 text-sky-300 border-sky-500/30' };
      case 'PARTIAL':
        return { label: 'Partial Confidence (15-29 min)', color: 'bg-amber-500/20 text-amber-300 border-amber-500/30' };
      default:
        return { label: 'Insufficient Playing Time (<15 min)', color: 'bg-slate-700/50 text-slate-400 border-slate-600/30' };
    }
  };

  const confBadge = getConfidenceBadge(rating?.confidence);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        {/* Left: Player Identity */}
        <div className="flex items-center space-x-4">
          {/* Jersey Circle */}
          <div className="w-14 h-14 rounded-xl bg-slate-950 border border-slate-800 flex flex-col items-center justify-center flex-shrink-0 shadow-inner">
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">NO</span>
            <span className="text-xl font-bold font-mono text-indigo-400 leading-none">
              {participation.jersey_number ?? '-'}
            </span>
          </div>

          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-bold text-white tracking-tight">
                {participation.player_name}
              </h1>
              {isGK && (
                <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold flex items-center space-x-1">
                  <Shield className="w-3 h-3" />
                  <span>GK</span>
                </span>
              )}
            </div>

            {participation.player_nickname && (
              <div className="text-xs text-indigo-300 font-medium">
                "{participation.player_nickname}"
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-slate-400">
              <span className="font-semibold text-slate-300">{participation.team_name}</span>
              <span>•</span>
              <span className="text-slate-300">{participation.position_name || 'Player'}</span>
              <span>•</span>
              <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] font-mono font-medium border border-slate-700">
                {roleDisplay}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Telemetry & Rating Badges */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Appearance & Minutes Badge */}
          <div className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 flex items-center space-x-2.5">
            <Clock className="w-4 h-4 text-slate-400" />
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {participation.is_starter ? 'Starter' : 'Substitute'}
              </div>
              <div className="text-xs font-mono font-bold text-slate-200">
                {participation.minutes_played}' played
                {participation.sub_out_minute && ` (off ${participation.sub_out_minute}')`}
                {participation.sub_in_minute && ` (on ${participation.sub_in_minute}')`}
              </div>
            </div>
          </div>

          {/* Event Count Badge */}
          <div className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 flex items-center space-x-2.5">
            <Activity className="w-4 h-4 text-indigo-400" />
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Actions
              </div>
              <div className="text-xs font-mono font-bold text-slate-200">
                {participation.event_count} events
              </div>
            </div>
          </div>

          {/* Rating Badge */}
          {rating && (
            <div className="bg-gradient-to-br from-indigo-950/80 to-slate-950 border border-indigo-500/40 rounded-lg px-4 py-2 flex items-center space-x-3">
              <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-300">
                  Performance Rating
                </div>
                <div className="flex items-baseline space-x-1.5">
                  <span className="text-lg font-black font-mono text-white">
                    {rating.overall_rating !== null ? rating.overall_rating.toFixed(1) : 'N/A'}
                  </span>
                  <span className="text-[10px] text-slate-400">/ 10</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Confidence Pill Bar */}
      {rating && (
        <div className="mt-3 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between text-xs gap-2">
          <div className="flex items-center space-x-2">
            <span className="text-slate-400 text-[11px]">Evaluation Model:</span>
            <span className="text-slate-200 font-medium text-[11px]">{rating.role}</span>
            <span className="text-slate-500">•</span>
            <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${confBadge.color}`}>
              {confBadge.label}
            </span>
          </div>

          {rating.limitations && (
            <div className="text-[11px] text-amber-400/90 italic flex items-center space-x-1">
              <HelpCircle className="w-3 h-3 flex-shrink-0" />
              <span>{rating.limitations}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
