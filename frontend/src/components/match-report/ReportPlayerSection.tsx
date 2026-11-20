import React, { useState } from 'react';
import { Star, ShieldCheck, User, Zap, Activity } from 'lucide-react';
import type { ReportPlayerHighlight } from '../../types/api';

interface ReportPlayerSectionProps {
  players: ReportPlayerHighlight[];
}

export const ReportPlayerSection: React.FC<ReportPlayerSectionProps> = ({ players }) => {
  const [filterTeam, setFilterTeam] = useState<string>('ALL');

  const teams = Array.from(new Set(players.map((p) => p.team_name)));
  const filteredPlayers =
    filterTeam === 'ALL' ? players : players.filter((p) => p.team_name === filterTeam);

  const getConfidenceBadge = (confidence: string) => {
    switch (confidence) {
      case 'HIGH':
        return (
          <span className="px-2 py-0.5 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-700/50 text-[10px] font-mono font-medium flex items-center gap-1">
            <ShieldCheck className="w-3 h-3 text-emerald-400" />
            HIGH CONFIDENCE
          </span>
        );
      case 'MEDIUM':
        return (
          <span className="px-2 py-0.5 rounded bg-sky-950/80 text-sky-300 border border-sky-700/50 text-[10px] font-mono font-medium flex items-center gap-1">
            <ShieldCheck className="w-3 h-3 text-sky-400" />
            MEDIUM CONFIDENCE
          </span>
        );
      case 'PARTIAL':
        return (
          <span className="px-2 py-0.5 rounded bg-amber-950/80 text-amber-300 border border-amber-700/50 text-[10px] font-mono font-medium flex items-center gap-1">
            <Activity className="w-3 h-3 text-amber-400" />
            PARTIAL EVIDENCE
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-700 text-[10px] font-mono font-medium">
            INSUFFICIENT
          </span>
        );
    }
  };

  return (
    <div id="top-performers" className="space-y-4 scroll-mt-20">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-emerald-950 pb-2">
        <div className="flex items-center gap-2">
          <Star className="w-5 h-5 text-emerald-400" />
          <h3 className="text-lg font-bold text-white tracking-tight">
            Top Performers & Deterministic Player Ratings
          </h3>
        </div>

        {/* Team filter */}
        {teams.length > 1 && (
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs font-mono">
            <button
              onClick={() => setFilterTeam('ALL')}
              className={`px-3 py-1 rounded transition cursor-pointer ${
                filterTeam === 'ALL'
                  ? 'bg-emerald-950 text-emerald-300 border border-emerald-700/50'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              All Players
            </button>
            {teams.map((team) => (
              <button
                key={team}
                onClick={() => setFilterTeam(team)}
                className={`px-3 py-1 rounded transition cursor-pointer ${
                  filterTeam === team
                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-700/50'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {team}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Players Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredPlayers.map((player) => (
          <div
            key={player.player_id}
            className="bg-[#0b1710] border border-emerald-900/40 hover:border-emerald-700/60 transition-all rounded-xl p-4 flex flex-col justify-between space-y-3 shadow-md"
          >
            {/* Player Header */}
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-0.5">
                  <span className="text-[10px] font-mono text-emerald-400/80 uppercase">
                    {player.team_name}
                  </span>
                  <h4 className="text-sm font-bold text-white leading-tight flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{player.player_name}</span>
                  </h4>
                </div>

                {/* Rating Badge */}
                <div className="px-2.5 py-1 rounded-lg bg-emerald-950 border border-emerald-600/50 text-emerald-300 font-mono font-bold text-sm shrink-0 flex items-center gap-1 shadow-sm">
                  <Star className="w-3.5 h-3.5 fill-emerald-400 text-emerald-400" />
                  <span>{player.overall_rating.toFixed(2)}</span>
                </div>
              </div>

              {/* Sub-info: Role & Confidence */}
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-800">
                  {player.role} ({player.minutes_played}&apos;)
                </span>
                {getConfidenceBadge(player.confidence)}
              </div>
            </div>

            {/* Quick Metrics Chips */}
            <div className="grid grid-cols-3 gap-1.5 py-2 border-y border-slate-800/80 text-center font-mono text-xs">
              <div className="bg-slate-950/60 p-1.5 rounded">
                <span className="text-[10px] text-slate-400 block">Goals/Ast</span>
                <span className="text-white font-bold">{player.goals} / {player.assists}</span>
              </div>
              <div className="bg-slate-950/60 p-1.5 rounded">
                <span className="text-[10px] text-slate-400 block">Passes</span>
                <span className="text-white font-bold">{player.passes_completed}</span>
              </div>
              <div className="bg-slate-950/60 p-1.5 rounded">
                <span className="text-[10px] text-slate-400 block">Tackles</span>
                <span className="text-white font-bold">{player.tackles}</span>
              </div>
            </div>

            {/* Key Contributions List */}
            {player.key_contributions.length > 0 && (
              <div className="space-y-1">
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block flex items-center gap-1">
                  <Zap className="w-3 h-3 text-amber-400" />
                  Key Contributions
                </span>
                <ul className="space-y-1 text-xs text-slate-300">
                  {player.key_contributions.slice(0, 3).map((contrib, idx) => (
                    <li key={idx} className="flex items-start gap-1.5 leading-snug">
                      <span className="w-1 h-1 rounded-full bg-emerald-400 mt-1.5 shrink-0" />
                      <span>{contrib}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
