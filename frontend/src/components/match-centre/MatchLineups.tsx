import React, { useState } from 'react';
import { Shield } from 'lucide-react';
import type { TeamLineupInfo, PlayerLineup, MatchInfo } from '../../types/api';
import { Card } from '../common/Card';

interface MatchLineupsProps {
  lineups: TeamLineupInfo[] | null;
  match: MatchInfo;
  loading?: boolean;
  error?: string | null;
}

export const MatchLineups: React.FC<MatchLineupsProps> = ({
  lineups,
  match,
  loading = false,
  error = null,
}) => {
  const [activeTab, setActiveTab] = useState<'both' | 'home' | 'away'>('both');

  if (loading) {
    return (
      <Card title="Team Lineups" subtitle="Loading official team squads...">
        <div className="py-8 text-center text-xs text-amber-400 font-mono">
          Parsing verified squad lineups...
        </div>
      </Card>
    );
  }

  if (error || !lineups || lineups.length === 0) {
    return (
      <Card title="Team Lineups" subtitle="Match Squads">
        <p className="text-xs text-slate-400 py-6 text-center">
          {error || 'No official squad lineups available for this game.'}
        </p>
      </Card>
    );
  }

  const homeId = match.home_team.team_id;
  const awayId = match.away_team.team_id;

  const homeLineup = lineups.find((l) => l.team_id === homeId) || lineups[0];
  const awayLineup = lineups.find((l) => l.team_id === awayId) || lineups[1] || null;

  const categorizePlayers = (players: PlayerLineup[]) => {
    const starters: PlayerLineup[] = [];
    const usedSubs: PlayerLineup[] = [];
    const unusedSubs: PlayerLineup[] = [];

    players.forEach((p) => {
      const pos = p.positions || [];
      const isStarter = pos.some(
        (po) => po.start_reason === 'Starting XI' || po.from === '00:00:00.000'
      );
      if (isStarter) {
        starters.push(p);
      } else if (pos.length > 0) {
        usedSubs.push(p);
      } else {
        unusedSubs.push(p);
      }
    });

    return { starters, usedSubs, unusedSubs };
  };

  const renderTeamSquad = (team: TeamLineupInfo, isHomeTeam: boolean) => {
    const { starters, usedSubs, unusedSubs } = categorizePlayers(team.lineup);

    return (
      <div className="space-y-4">
        {/* Team Banner */}
        <div
          className={`flex items-center justify-between p-3 rounded-xl border ${
            isHomeTeam
              ? 'bg-[#08120c] border-emerald-950 text-emerald-400'
              : 'bg-[#080f14] border-sky-950 text-sky-400'
          }`}
        >
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 shrink-0" />
            <span className="font-bold text-sm tracking-wide text-slate-100">
              {team.team_name}
            </span>
            <span className="text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded bg-[#060a08] border border-emerald-900/40">
              {isHomeTeam ? 'Home' : 'Away'}
            </span>
          </div>
          <span className="text-xs font-mono text-slate-400">
            {team.lineup.length} Players Listed
          </span>
        </div>

        {/* Starting XI Section */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between pb-1 border-b border-emerald-950/40 text-xs font-semibold text-slate-300">
            <span>Starting XI ({starters.length})</span>
            <span className="text-[11px] text-slate-500 font-mono">Position</span>
          </div>

          <div className="space-y-1">
            {starters.map((player) => {
              const primaryPos = player.positions?.[0]?.position || 'Starter';
              const hasYellow = player.cards?.some((c) => c.card_type === 'Yellow Card');
              const hasRed = player.cards?.some((c) =>
                ['Red Card', 'Second Yellow'].includes(c.card_type)
              );

              return (
                <div
                  key={player.player_id}
                  className="flex items-center justify-between py-1.5 px-2 rounded-lg bg-[#070c09] hover:bg-emerald-950/20 border border-emerald-950/40 text-xs transition"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-5 text-center font-mono font-bold text-slate-400 text-[11px] shrink-0">
                      {player.jersey_number}
                    </span>
                    <span className="truncate text-slate-200 font-medium">
                      {player.player_name}
                    </span>
                    {hasYellow && (
                      <span
                        title="Yellow Card"
                        className="w-2.5 h-3.5 bg-amber-400 rounded-sm shrink-0 shadow-sm"
                      />
                    )}
                    {hasRed && (
                      <span
                        title="Red Card"
                        className="w-2.5 h-3.5 bg-rose-500 rounded-sm shrink-0 shadow-sm"
                      />
                    )}
                  </div>

                  <span className="text-[11px] font-mono text-slate-400 shrink-0">
                    {primaryPos}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Substitutes Section */}
        <div className="space-y-1.5 pt-2">
          <div className="flex items-center justify-between pb-1 border-b border-emerald-950/40 text-xs font-semibold text-slate-400">
            <span>Substitutes ({usedSubs.length + unusedSubs.length})</span>
            <span className="text-[11px] text-slate-500 font-mono">
              {usedSubs.length} Used
            </span>
          </div>

          <div className="space-y-1">
            {/* Used Substitutes */}
            {usedSubs.map((player) => {
              const posLabel = player.positions?.[0]?.position || 'Sub On';
              return (
                <div
                  key={player.player_id}
                  className="flex items-center justify-between py-1 px-2 rounded-lg bg-[#060a08] border border-emerald-950/30 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-5 text-center font-mono text-emerald-400 text-[11px] shrink-0">
                      {player.jersey_number}
                    </span>
                    <span className="truncate text-slate-300">{player.player_name}</span>
                    <span className="text-[9px] uppercase px-1 rounded bg-emerald-950 text-emerald-400 border border-emerald-800/40 font-mono">
                      Sub On
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-500">{posLabel}</span>
                </div>
              );
            })}

            {/* Unused Substitutes */}
            {unusedSubs.map((player) => (
              <div
                key={player.player_id}
                className="flex items-center justify-between py-1 px-2 rounded-lg bg-[#050806]/60 text-slate-500 text-xs opacity-75"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-5 text-center font-mono text-slate-600 text-[11px] shrink-0">
                    {player.jersey_number}
                  </span>
                  <span className="truncate">{player.player_name}</span>
                </div>
                <span className="text-[10px] font-mono text-slate-600">Unused</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  return (
    <Card
      pitchAccent
      title="Team Lineups & Squads"
      subtitle="Starting XI, Tactical Positions, Jersey Numbers, Substitutions, and Disciplinary Records"
      action={
        <div className="flex items-center gap-1.5">
          {(['both', 'home', 'away'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setActiveTab(mode)}
              className={`px-2.5 py-1 text-xs rounded-md font-medium uppercase tracking-wider transition cursor-pointer ${
                activeTab === mode
                  ? 'bg-emerald-600 text-white shadow'
                  : 'bg-[#060a08] text-slate-400 hover:text-slate-200 border border-emerald-950/80'
              }`}
            >
              {mode === 'both' ? 'Both Teams' : mode === 'home' ? 'Home Only' : 'Away Only'}
            </button>
          ))}
        </div>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
        {(activeTab === 'both' || activeTab === 'home') && homeLineup && (
          <div className={activeTab === 'home' ? 'md:col-span-2' : ''}>
            {renderTeamSquad(homeLineup, true)}
          </div>
        )}

        {(activeTab === 'both' || activeTab === 'away') && awayLineup && (
          <div className={activeTab === 'away' ? 'md:col-span-2' : ''}>
            {renderTeamSquad(awayLineup, false)}
          </div>
        )}
      </div>
    </Card>
  );
};
