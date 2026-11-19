import React from 'react';
import { MapPin, UserCheck, Calendar, Trophy, User } from 'lucide-react';
import type { MatchInfo } from '../../types/api';
import { Card } from '../common/Card';

interface MatchInformationProps {
  match: MatchInfo;
}

export const MatchInformation: React.FC<MatchInformationProps> = ({ match }) => {
  const homeManagers = match.home_team.managers || [];
  const awayManagers = match.away_team.managers || [];

  return (
    <Card title="Official Match Information" subtitle="Upstream StatsBomb metadata and verified match context">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        {/* Tournament & Stage */}
        <div className="p-3 rounded-lg bg-[#070c09] border border-emerald-950/60 space-y-1">
          <div className="flex items-center gap-1.5 text-slate-400 font-semibold uppercase text-[10px]">
            <Trophy className="w-3.5 h-3.5 text-emerald-400" />
            <span>Tournament Stage</span>
          </div>
          <p className="font-semibold text-slate-200">
            {match.competition_stage?.name || 'Standard Matchday'}
          </p>
          <p className="text-[11px] text-slate-400">
            {match.competition_name} ({match.season_name})
          </p>
        </div>

        {/* Stadium & Location */}
        <div className="p-3 rounded-lg bg-[#070c09] border border-emerald-950/60 space-y-1">
          <div className="flex items-center gap-1.5 text-slate-400 font-semibold uppercase text-[10px]">
            <MapPin className="w-3.5 h-3.5 text-emerald-400" />
            <span>Venue / Stadium</span>
          </div>
          <p className="font-semibold text-slate-200">
            {match.stadium?.name || 'Venue not provided'}
          </p>
          <p className="text-[11px] text-slate-400">
            {match.stadium?.country?.name || 'Country not specified'}
          </p>
        </div>

        {/* Referee & Officials */}
        <div className="p-3 rounded-lg bg-[#070c09] border border-emerald-950/60 space-y-1">
          <div className="flex items-center gap-1.5 text-slate-400 font-semibold uppercase text-[10px]">
            <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Match Referee</span>
          </div>
          <p className="font-semibold text-slate-200">
            {match.referee?.name || 'Referee not recorded'}
          </p>
          <p className="text-[11px] text-slate-400">
            {match.referee?.country?.name ? `Origin: ${match.referee.country.name}` : 'Country not recorded'}
          </p>
        </div>

        {/* Kickoff & Week */}
        <div className="p-3 rounded-lg bg-[#070c09] border border-emerald-950/60 space-y-1">
          <div className="flex items-center gap-1.5 text-slate-400 font-semibold uppercase text-[10px]">
            <Calendar className="w-3.5 h-3.5 text-emerald-400" />
            <span>Match Schedule</span>
          </div>
          <p className="font-mono text-slate-200">
            {match.match_date} {match.kick_off ? `at ${match.kick_off}` : ''}
          </p>
          <p className="text-[11px] text-slate-400">
            {match.match_week ? `Matchweek ${match.match_week}` : `Status: ${match.match_status || 'Completed'}`}
          </p>
        </div>
      </div>

      {/* Coaching Staff / Managers if available */}
      {(homeManagers.length > 0 || awayManagers.length > 0) && (
        <div className="mt-4 pt-3 border-t border-emerald-950/40 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {homeManagers.length > 0 && (
            <div className="flex items-center gap-2">
              <User className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="text-slate-400">
                {match.home_team.team_name} Manager:
              </span>
              <span className="font-semibold text-slate-200">
                {homeManagers.map((m) => m.name).join(', ')}
              </span>
            </div>
          )}

          {awayManagers.length > 0 && (
            <div className="flex items-center gap-2">
              <User className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span className="text-slate-400">
                {match.away_team.team_name} Manager:
              </span>
              <span className="font-semibold text-slate-200">
                {awayManagers.map((m) => m.name).join(', ')}
              </span>
            </div>
          )}
        </div>
      )}
    </Card>
  );
};
