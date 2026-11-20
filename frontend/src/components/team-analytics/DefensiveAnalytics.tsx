import React from 'react';
import { Shield, Flame, Activity } from 'lucide-react';
import type { DefensiveAnalytics as DefensiveAnalyticsType } from '../../types/teamAnalytics';

interface DefensiveAnalyticsProps {
  homeDefending: DefensiveAnalyticsType;
  awayDefending: DefensiveAnalyticsType;
  homeTeamName: string;
  awayTeamName: string;
}

export const DefensiveAnalytics: React.FC<DefensiveAnalyticsProps> = ({
  homeDefending,
  awayDefending,
  homeTeamName,
  awayTeamName,
}) => {
  const renderDefRow = (
    label: string,
    homeMetric: { value: number | null; unit?: string | null; numerator?: number | null; denominator?: number | null; status: string },
    awayMetric: { value: number | null; unit?: string | null; numerator?: number | null; denominator?: number | null; status: string },
    sublabel?: string
  ) => {
    const isHomeAvail = homeMetric.status === 'AVAILABLE' && homeMetric.value !== null;
    const isAwayAvail = awayMetric.status === 'AVAILABLE' && awayMetric.value !== null;

    return (
      <div className="py-2 px-3 rounded-lg hover:bg-slate-800/40 transition-colors flex items-center justify-between text-xs border-b border-slate-800/40 last:border-b-0">
        <div className="w-24 text-left font-mono">
          <span className={`font-bold ${isHomeAvail ? 'text-emerald-400' : 'text-slate-500 italic text-[11px]'}`}>
            {isHomeAvail ? `${homeMetric.value}${homeMetric.unit || ''}` : 'N/A'}
          </span>
          {homeMetric.numerator !== undefined && homeMetric.denominator !== undefined && homeMetric.numerator !== null && homeMetric.denominator !== null && (
            <div className="text-[10px] text-slate-500">
              ({homeMetric.numerator}/{homeMetric.denominator})
            </div>
          )}
        </div>

        <div className="flex-1 text-center">
          <div className="font-medium text-slate-200">{label}</div>
          {sublabel && <div className="text-[10px] text-slate-500">{sublabel}</div>}
        </div>

        <div className="w-24 text-right font-mono">
          <span className={`font-bold ${isAwayAvail ? 'text-sky-400' : 'text-slate-500 italic text-[11px]'}`}>
            {isAwayAvail ? `${awayMetric.value}${awayMetric.unit || ''}` : 'N/A'}
          </span>
          {awayMetric.numerator !== undefined && awayMetric.denominator !== undefined && awayMetric.numerator !== null && awayMetric.denominator !== null && (
            <div className="text-[10px] text-slate-500">
              ({awayMetric.numerator}/{awayMetric.denominator})
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="p-6 rounded-xl bg-slate-900/80 border border-emerald-950/40 shadow-xl backdrop-blur-sm space-y-6">
      <div className="flex items-center justify-between border-b border-emerald-950/40 pb-4">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-emerald-950/50 text-emerald-400">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-100">Defensive Actions & Duel Dominance</h3>
            <p className="text-xs text-slate-400">Tackling efficiency, ball recoveries, aerial contests, and active pressing pressure</p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono">
          <span className="text-emerald-400 font-bold">{homeTeamName}</span>
          <span className="text-slate-600">vs</span>
          <span className="text-sky-400 font-bold">{awayTeamName}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Ball Winning & Interventions */}
        <div className="p-4 rounded-xl bg-slate-950/50 border border-slate-800/80 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300 uppercase tracking-wider pb-2 border-b border-slate-800/60">
            <Activity className="w-4 h-4 text-emerald-400" />
            <span>Interventions & Regains</span>
          </div>
          <div className="space-y-1">
            {renderDefRow('Tackles Attempted', homeDefending.tackles_attempted, awayDefending.tackles_attempted)}
            {renderDefRow('Tackles Won', homeDefending.tackles_won, awayDefending.tackles_won, 'Tackles resulting in ball retention')}
            {renderDefRow('Interceptions', homeDefending.interceptions, awayDefending.interceptions, 'Cutting out opponent passes')}
            {renderDefRow('Ball Recoveries', homeDefending.ball_recoveries, awayDefending.ball_recoveries, 'Uncontested loose ball regains')}
            {renderDefRow('Clearances', homeDefending.clearances, awayDefending.clearances, 'Kicking/heading ball away from danger')}
            {renderDefRow('Blocks', homeDefending.blocks, awayDefending.blocks, 'Shots, crosses, or passes blocked')}
          </div>
        </div>

        {/* Pressing & Duels */}
        <div className="p-4 rounded-xl bg-slate-950/50 border border-slate-800/80 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300 uppercase tracking-wider pb-2 border-b border-slate-800/60">
            <Flame className="w-4 h-4 text-rose-400" />
            <span>Pressing & Duels</span>
          </div>
          <div className="space-y-1">
            {renderDefRow('Pressures Applied', homeDefending.pressures, awayDefending.pressures, 'Applying pressing pressure on ball carrier')}
            {renderDefRow('Counterpressures', homeDefending.counterpressures, awayDefending.counterpressures, 'Pressures within 5s of ball loss')}
            {renderDefRow('Ground Duels', homeDefending.ground_duels, awayDefending.ground_duels, 'Ground physical challenges')}
            {renderDefRow('Aerial Duels Won', homeDefending.aerial_duels_won, awayDefending.aerial_duels_won, 'Headers won')}
            {renderDefRow('Aerial Duels Lost', homeDefending.aerial_duels_lost, awayDefending.aerial_duels_lost, 'Headers lost to opponent')}
            {renderDefRow('Aerial Duel Win Rate', homeDefending.aerial_duel_win_rate, awayDefending.aerial_duel_win_rate, 'Won / Total Aerial Duels')}
          </div>
        </div>
      </div>
    </div>
  );
};
