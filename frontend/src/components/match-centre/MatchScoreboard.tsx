import React from 'react';
import { Calendar, MapPin, Trophy, UserCheck, Shield, Zap } from 'lucide-react';
import type { MatchInfo } from '../../types/api';
import { Badge } from '../common/Badge';

interface MatchScoreboardProps {
  match: MatchInfo;
}

export const MatchScoreboard: React.FC<MatchScoreboardProps> = ({ match }) => {
  const hasScore =
    match.home_score !== null &&
    match.home_score !== undefined &&
    match.away_score !== null &&
    match.away_score !== undefined;

  const stadiumName = match.stadium?.name || null;
  const refereeName = match.referee?.name || null;
  const stageName = match.competition_stage?.name || null;

  return (
    <div className="relative rounded-2xl border border-emerald-950/80 bg-gradient-to-b from-[#0e1913]/95 to-[#080f0b]/95 backdrop-blur-md p-6 md:p-8 shadow-2xl overflow-hidden">
      {/* Subtle Pitch Markings Background */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.03] bg-[radial-gradient(#10b981_1px,transparent_1px)] [background-size:16px_16px]" />

      <div className="relative z-10 flex flex-col items-center space-y-6">
        {/* Top Badges: Competition, Season, Stage, 360 */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Badge variant="green" size="sm">
            <span className="flex items-center gap-1">
              <Trophy className="w-3 h-3" />
              {match.competition_name}
            </span>
          </Badge>
          <Badge variant="gray" size="sm">
            {match.season_name}
          </Badge>
          {stageName && (
            <Badge variant="blue" size="sm">
              {stageName}
            </Badge>
          )}
          {match.has_360 && (
            <Badge variant="yellow" size="sm">
              <span className="flex items-center gap-1 font-mono">
                <Zap className="w-3 h-3 text-amber-400" />
                360 Data Available
              </span>
            </Badge>
          )}
        </div>

        {/* Teams and Score Grid */}
        <div className="w-full grid grid-cols-1 md:grid-cols-7 items-center gap-6">
          {/* Home Team */}
          <div className="md:col-span-3 flex flex-col md:flex-row items-center justify-center md:justify-end gap-3 md:gap-4 text-center md:text-right">
            <div>
              <h2 className="text-xl md:text-2xl font-bold tracking-tight text-slate-100">
                {match.home_team.team_name}
              </h2>
              <div className="flex items-center justify-center md:justify-end gap-2 mt-1">
                {match.home_team.team_group && (
                  <span className="text-[11px] text-slate-400 font-mono">
                    {match.home_team.team_group}
                  </span>
                )}
                <span className="text-[10px] uppercase font-semibold text-emerald-400/80 bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-900/40">
                  Home
                </span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-xl bg-emerald-950/50 border border-emerald-800/40 flex items-center justify-center text-emerald-400 shrink-0">
              <Shield className="w-6 h-6" />
            </div>
          </div>

          {/* Central Scoreboard */}
          <div className="md:col-span-1 flex flex-col items-center justify-center">
            {hasScore ? (
              <div className="flex flex-col items-center bg-[#060a08]/90 px-6 py-2.5 rounded-xl border border-emerald-900/60 shadow-inner">
                <div className="text-3xl md:text-4xl font-extrabold font-mono tracking-tight text-emerald-400">
                  <span>{match.home_score}</span>
                  <span className="text-slate-600 mx-2">-</span>
                  <span>{match.away_score}</span>
                </div>
                <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-400 mt-0.5">
                  Full Time
                </span>
              </div>
            ) : (
              <div className="bg-[#060a08]/90 px-5 py-2 rounded-xl border border-emerald-950 text-slate-400 text-xs font-mono">
                {match.match_status || 'Scheduled'}
              </div>
            )}
          </div>

          {/* Away Team */}
          <div className="md:col-span-3 flex flex-col-reverse md:flex-row items-center justify-center md:justify-start gap-3 md:gap-4 text-center md:text-left">
            <div className="w-12 h-12 rounded-xl bg-emerald-950/50 border border-emerald-800/40 flex items-center justify-center text-emerald-400 shrink-0">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl md:text-2xl font-bold tracking-tight text-slate-100">
                {match.away_team.team_name}
              </h2>
              <div className="flex items-center justify-center md:justify-start gap-2 mt-1">
                <span className="text-[10px] uppercase font-semibold text-sky-400/80 bg-sky-950/60 px-1.5 py-0.5 rounded border border-sky-900/40">
                  Away
                </span>
                {match.away_team.team_group && (
                  <span className="text-[11px] text-slate-400 font-mono">
                    {match.away_team.team_group}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Metadata: Date, Kick-off, Stadium, Referee */}
        <div className="w-full pt-4 border-t border-emerald-950/60 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-400">
          <div className="flex items-center gap-1.5 font-mono">
            <Calendar className="w-3.5 h-3.5 text-emerald-400" />
            <span>{match.match_date}</span>
            {match.kick_off && <span>• {match.kick_off}</span>}
          </div>

          <div className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-emerald-400" />
            <span>{stadiumName || 'Stadium venue not provided'}</span>
          </div>

          {refereeName && (
            <div className="flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Referee: {refereeName}</span>
            </div>
          )}

          <div className="text-[11px] font-mono text-slate-500">
            StatsBomb Match ID: #{match.match_id}
          </div>
        </div>
      </div>
    </div>
  );
};
