import React from 'react';
import { RefreshCw, Calendar, MapPin, Database, Award, Info } from 'lucide-react';
import type { TeamAnalyticsOut } from '../../types/teamAnalytics';
import { Badge } from '../common/Badge';

interface TeamAnalyticsHeaderProps {
  analytics: TeamAnalyticsOut;
  onRefresh: () => void;
  isRefreshing?: boolean;
}

export const TeamAnalyticsHeader: React.FC<TeamAnalyticsHeaderProps> = ({
  analytics,
  onRefresh,
  isRefreshing = false,
}) => {
  const { match, home_team, away_team, data_coverage } = analytics;

  return (
    <div className="p-6 rounded-xl bg-slate-900/80 border border-emerald-950/40 shadow-xl backdrop-blur-sm relative overflow-hidden">
      {/* Background Subtle Gradient */}
      <div className="absolute inset-0 bg-gradient-to-r from-emerald-950/20 via-transparent to-sky-950/20 pointer-events-none" />

      <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        {/* Teams and Scoreboard */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="font-semibold text-emerald-400">{match.competition_name}</span>
            <span>•</span>
            <span>{match.season_name}</span>
            {match.competition_stage?.name && (
              <>
                <span>•</span>
                <span className="text-slate-300">{match.competition_stage.name}</span>
              </>
            )}
            <span>•</span>
            <span className="flex items-center gap-1 font-mono">
              <Calendar className="w-3.5 h-3.5 text-slate-500" />
              {match.match_date}
            </span>
            {match.stadium?.name && (
              <>
                <span>•</span>
                <span className="flex items-center gap-1 text-slate-400">
                  <MapPin className="w-3.5 h-3.5 text-slate-500" />
                  {match.stadium.name}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-4">
            {/* Home Team */}
            <div className="flex items-center gap-2">
              <span className="text-xl sm:text-2xl font-black text-slate-100 tracking-tight">
                {home_team.team_name}
              </span>
              <Badge variant="green" size="sm">Home</Badge>
            </div>

            {/* Score */}
            <div className="px-3.5 py-1 rounded-lg bg-slate-950/80 border border-slate-800 text-lg sm:text-xl font-mono font-black text-slate-200 tracking-widest shadow-inner">
              {match.home_score ?? 0} : {match.away_score ?? 0}
            </div>

            {/* Away Team */}
            <div className="flex items-center gap-2">
              <Badge variant="blue" size="sm">Away</Badge>
              <span className="text-xl sm:text-2xl font-black text-slate-100 tracking-tight">
                {away_team.team_name}
              </span>
            </div>
          </div>
        </div>

        {/* Data Coverage & Refresh Button */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-950/60 border border-slate-800/80 text-xs text-slate-300">
            <Database className="w-4 h-4 text-emerald-400" />
            <span className="font-mono font-bold text-emerald-400">
              {data_coverage.total_events.toLocaleString()}
            </span>
            <span className="text-slate-400">events</span>
            <span className="text-slate-600">|</span>
            <span className="font-mono text-slate-300">
              {data_coverage.location_coverage_pct}%
            </span>
            <span className="text-slate-400">geo-located</span>
          </div>

          {data_coverage.xg_coverage_status === 'AVAILABLE' ? (
            <Badge variant="blue" size="sm">
              <span className="flex items-center gap-1 font-mono">
                <Award className="w-3.5 h-3.5" />
                xG Verified
              </span>
            </Badge>
          ) : (
            <Badge variant="gray" size="sm">
              <span className="flex items-center gap-1">
                <Info className="w-3.5 h-3.5" />
                xG Not Provided
              </span>
            </Badge>
          )}

          <button
            onClick={onRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-950/50 hover:bg-emerald-900/60 border border-emerald-500/30 text-emerald-300 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50"
            title="Recalculate analytics directly from StatsBomb open data engine"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Recalculate</span>
          </button>
        </div>
      </div>
    </div>
  );
};
