import React, { useState } from 'react';
import { Users, Crosshair, ArrowRightLeft, ShieldAlert, Award, Compass } from 'lucide-react';
import type { ReportTeamPerformance } from '../../types/api';

interface ReportTeamAnalysisProps {
  homePerformance: ReportTeamPerformance;
  awayPerformance: ReportTeamPerformance;
}

export const ReportTeamAnalysis: React.FC<ReportTeamAnalysisProps> = ({
  homePerformance,
  awayPerformance,
}) => {
  const [selectedTeam, setSelectedTeam] = useState<'both' | 'home' | 'away'>('both');

  const renderTeamCard = (team: ReportTeamPerformance, isHome: boolean) => {
    return (
      <div className="bg-[#0b1710] border border-emerald-900/40 rounded-xl p-5 space-y-4 shadow-lg flex-1">
        {/* Team Banner */}
        <div className="flex items-center justify-between border-b border-emerald-950 pb-3">
          <div>
            <span className="text-[11px] font-mono uppercase text-emerald-400/80 tracking-wider">
              {isHome ? 'Home Team' : 'Away Team'}
            </span>
            <h4 className="text-xl font-bold text-white tracking-tight">
              {team.team_name}
            </h4>
          </div>
          <span className="px-2.5 py-1 rounded bg-slate-900 text-slate-200 border border-slate-800 text-xs font-mono font-medium flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-emerald-400" />
            {team.formation}
          </span>
        </div>

        {/* Tactical Metrics Grid */}
        <div className="grid grid-cols-2 gap-3 text-xs">
          {/* Attacking Card */}
          <div className="bg-slate-950/70 p-3 rounded-lg border border-slate-800/80 space-y-2">
            <div className="flex items-center gap-1.5 text-emerald-400 font-semibold border-b border-slate-800 pb-1">
              <Crosshair className="w-3.5 h-3.5" />
              <span>Attacking Output</span>
            </div>
            <div className="space-y-1 font-mono">
              <div className="flex justify-between text-slate-300">
                <span>Shots (On Target):</span>
                <span className="text-white font-bold">{team.total_shots} ({team.shots_on_target})</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Expected Goals (xG):</span>
                <span className="text-emerald-300 font-bold">{team.xg !== undefined && team.xg !== null ? team.xg.toFixed(2) : 'N/A'}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Goals Scored:</span>
                <span className="text-white font-bold">{team.goals}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Shooting Efficiency:</span>
                <span className="text-slate-300">
                  {team.shooting_efficiency_pct !== undefined && team.shooting_efficiency_pct !== null
                    ? `${team.shooting_efficiency_pct.toFixed(1)}%`
                    : 'N/A'}
                </span>
              </div>
            </div>
          </div>

          {/* Passing Card */}
          <div className="bg-slate-950/70 p-3 rounded-lg border border-slate-800/80 space-y-2">
            <div className="flex items-center gap-1.5 text-sky-400 font-semibold border-b border-slate-800 pb-1">
              <ArrowRightLeft className="w-3.5 h-3.5" />
              <span>Passing & Distribution</span>
            </div>
            <div className="space-y-1 font-mono">
              <div className="flex justify-between text-slate-300">
                <span>Attempted Passes:</span>
                <span className="text-white font-bold">{team.passes_attempted}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Completed Passes:</span>
                <span className="text-white font-bold">{team.passes_completed}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Completion Rate:</span>
                <span className="text-sky-300 font-bold">
                  {team.pass_accuracy_pct !== undefined && team.pass_accuracy_pct !== null
                    ? `${team.pass_accuracy_pct.toFixed(1)}%`
                    : 'N/A'}
                </span>
              </div>
            </div>
          </div>

          {/* Defensive Card */}
          <div className="bg-slate-950/70 p-3 rounded-lg border border-slate-800/80 space-y-2">
            <div className="flex items-center gap-1.5 text-amber-400 font-semibold border-b border-slate-800 pb-1">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Defending & Pressing</span>
            </div>
            <div className="space-y-1 font-mono">
              <div className="flex justify-between text-slate-300">
                <span>Tackles & Interceptions:</span>
                <span className="text-white font-bold">{team.tackles} / {team.interceptions}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>PPDA (Pressing):</span>
                <span className="text-amber-300 font-bold">
                  {team.ppda !== undefined && team.ppda !== null ? team.ppda.toFixed(1) : 'N/A'}
                </span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Fouls Committed:</span>
                <span className="text-slate-300 font-bold">{team.fouls_committed}</span>
              </div>
            </div>
          </div>

          {/* Territorial Card */}
          <div className="bg-slate-950/70 p-3 rounded-lg border border-slate-800/80 space-y-2">
            <div className="flex items-center gap-1.5 text-purple-400 font-semibold border-b border-slate-800 pb-1">
              <Award className="w-3.5 h-3.5" />
              <span>Territory & Discipline</span>
            </div>
            <div className="space-y-1 font-mono">
              <div className="flex justify-between text-slate-300">
                <span>Field Tilt (Territory):</span>
                <span className="text-purple-300 font-bold">
                  {team.field_tilt_pct !== undefined && team.field_tilt_pct !== null
                    ? `${team.field_tilt_pct.toFixed(1)}%`
                    : 'N/A'}
                </span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Discipline:</span>
                <span className="text-slate-300">
                  <span className="text-yellow-400 font-bold">{team.yellow_cards}Y</span>{' '}
                  <span className="text-red-400 font-bold">{team.red_cards}R</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div id="team-performance" className="space-y-4 scroll-mt-20">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-emerald-950 pb-2">
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-emerald-400" />
          <h3 className="text-lg font-bold text-white tracking-tight">
            Team Performance & Tactical Profiles
          </h3>
        </div>

        {/* View Switcher */}
        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs font-mono">
          <button
            onClick={() => setSelectedTeam('both')}
            className={`px-3 py-1 rounded transition cursor-pointer ${
              selectedTeam === 'both'
                ? 'bg-emerald-950 text-emerald-300 border border-emerald-700/50'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Comparative View
          </button>
          <button
            onClick={() => setSelectedTeam('home')}
            className={`px-3 py-1 rounded transition cursor-pointer ${
              selectedTeam === 'home'
                ? 'bg-emerald-950 text-emerald-300 border border-emerald-700/50'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {homePerformance.team_name}
          </button>
          <button
            onClick={() => setSelectedTeam('away')}
            className={`px-3 py-1 rounded transition cursor-pointer ${
              selectedTeam === 'away'
                ? 'bg-emerald-950 text-emerald-300 border border-emerald-700/50'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {awayPerformance.team_name}
          </button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-5">
        {(selectedTeam === 'both' || selectedTeam === 'home') &&
          renderTeamCard(homePerformance, true)}
        {(selectedTeam === 'both' || selectedTeam === 'away') &&
          renderTeamCard(awayPerformance, false)}
      </div>
    </div>
  );
};
