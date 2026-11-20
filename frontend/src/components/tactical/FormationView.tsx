import React, { useState } from 'react';
import type { TacticalFormationsOut, TeamFormationData } from '../../types/tactical';
import { TacticalPitch } from './TacticalPitch';

interface FormationViewProps {
  data: TacticalFormationsOut;
}

export const FormationView: React.FC<FormationViewProps> = ({ data }) => {
  const [activeTeam, setActiveTeam] = useState<'home' | 'away'>('home');

  const teamData: TeamFormationData =
    activeTeam === 'home' ? data.home_team : data.away_team;

  return (
    <div className="space-y-6">
      {/* Team Toggle and Formation Badge */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="inline-flex rounded-lg bg-slate-950 p-1 border border-slate-800">
            <button
              onClick={() => setActiveTeam('home')}
              className={`px-4 py-1.5 text-xs font-semibold rounded-md transition ${
                activeTeam === 'home'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {data.home_team.team_name} (Home)
            </button>
            <button
              onClick={() => setActiveTeam('away')}
              className={`px-4 py-1.5 text-xs font-semibold rounded-md transition ${
                activeTeam === 'away'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {data.away_team.team_name} (Away)
            </button>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Formation:</span>
          <span className="text-sm font-bold font-mono text-emerald-400 bg-emerald-950/60 border border-emerald-800/80 px-3 py-1 rounded-lg">
            {teamData.formation}
          </span>
        </div>
      </div>

      {/* Main Formation Pitch & Lineup Details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Pitch Tactical Starting Positions (Takes 2 cols) */}
        <div className="lg:col-span-2">
          <TacticalPitch
            title={`${teamData.team_name} Starting XI (${teamData.formation})`}
            subtitle="Schematic formation layout mapped from official starting roles. Attacking Left-to-Right."
            theme="tactical"
          >
            {teamData.starters.map((player) => {
              const r = 4.2;

              return (
                <g key={player.player_id} className="cursor-pointer">
                  {/* Outer circle */}
                  <circle
                    cx={player.x}
                    cy={player.y}
                    r={r}
                    fill="#1e293b"
                    stroke="#38bdf8"
                    strokeWidth={1.2}
                    filter="url(#pitch-glow)"
                  />

                  {/* Jersey number */}
                  <text
                    x={player.x}
                    y={player.y + 1.2}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize={r * 0.75}
                    fontWeight="bold"
                    fontFamily="monospace"
                    pointerEvents="none"
                  >
                    {player.jersey_number ?? '?'}
                  </text>

                  {/* Player Name */}
                  <text
                    x={player.x}
                    y={player.y + r + 3.0}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="2.4"
                    fontWeight="bold"
                    fontFamily="sans-serif"
                    pointerEvents="none"
                  >
                    {player.player_name.split(' ').slice(-1)[0]}
                  </text>

                  {/* Position Tag */}
                  <text
                    x={player.x}
                    y={player.y + r + 5.5}
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize="1.9"
                    fontFamily="sans-serif"
                    pointerEvents="none"
                  >
                    {player.position_name}
                  </text>
                </g>
              );
            })}
          </TacticalPitch>
        </div>

        {/* Starting XI and Substitutes List */}
        <div className="space-y-4">
          {/* Starting XI List */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-xl">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center justify-between">
              <span>Starting XI (11)</span>
              <span className="font-mono text-emerald-400 font-bold">{teamData.formation}</span>
            </h4>

            <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
              {teamData.starters.map((p) => (
                <div
                  key={p.player_id}
                  className="flex items-center justify-between p-2 rounded-lg bg-slate-950/60 border border-slate-800/60 text-xs"
                >
                  <div className="flex items-center space-x-2.5">
                    <span className="font-mono font-bold text-slate-300 w-5 text-center">
                      #{p.jersey_number ?? '-'}
                    </span>
                    <span className="font-semibold text-white">{p.player_name}</span>
                  </div>
                  <span className="text-[11px] text-slate-400">{p.position_name}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Substitutes Bench */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-xl">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center justify-between">
              <span>Substitutes Bench ({teamData.substitutes.length})</span>
            </h4>

            <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
              {teamData.substitutes.length === 0 ? (
                <p className="text-xs text-slate-500 italic py-2">No substitute data available.</p>
              ) : (
                teamData.substitutes.map((p) => (
                  <div
                    key={p.player_id}
                    className="flex items-center justify-between p-1.5 rounded-lg bg-slate-950/40 border border-slate-800/40 text-xs"
                  >
                    <div className="flex items-center space-x-2">
                      <span className="font-mono text-slate-400 w-5 text-center">
                        #{p.jersey_number ?? '-'}
                      </span>
                      <span className="text-slate-300">{p.player_name}</span>
                    </div>
                    {p.position_name && (
                      <span className="text-[10px] text-slate-500">{p.position_name}</span>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
