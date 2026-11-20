import React from 'react';
import { Target, Zap, Shield, Crosshair, Award, ArrowUpRight } from 'lucide-react';
import type { PlayerAnalyticsOut } from '../../types/playerAnalytics';

interface PlayerOverviewCardsProps {
  analytics: PlayerAnalyticsOut;
}

export const PlayerOverviewCards: React.FC<PlayerOverviewCardsProps> = ({ analytics }) => {
  const { participation, attacking, passing, defensive, goalkeeping, rating } = analytics;
  const isGK = participation.role === 'goalkeeper' && goalkeeping !== null && goalkeeping !== undefined;

  interface KpiItem {
    label: string;
    value: string;
    subtext?: string;
    icon: React.ReactNode;
    color: string;
    border: string;
    methodology: string;
  }

  const kpis: KpiItem[] = isGK && goalkeeping
    ? [
        {
          label: 'Saves Made',
          value: goalkeeping.saves.value !== null ? `${goalkeeping.saves.value}` : '0',
          subtext: `${goalkeeping.shots_faced_on_target.value ?? 0} faced`,
          icon: <Shield className="w-4 h-4 text-emerald-400" />,
          color: 'text-emerald-400',
          border: 'border-emerald-500/20',
          methodology: goalkeeping.saves.methodology,
        },
        {
          label: 'Goals Conceded',
          value: goalkeeping.goals_conceded.value !== null ? `${goalkeeping.goals_conceded.value}` : '0',
          subtext: 'Open play + penalty',
          icon: <Target className="w-4 h-4 text-rose-400" />,
          color: 'text-rose-400',
          border: 'border-rose-500/20',
          methodology: goalkeeping.goals_conceded.methodology,
        },
        {
          label: 'Save %',
          value: goalkeeping.save_percentage.value !== null ? `${goalkeeping.save_percentage.value}%` : 'N/A',
          subtext: goalkeeping.save_percentage.numerator !== null && goalkeeping.save_percentage.denominator !== null
            ? `(${goalkeeping.save_percentage.numerator}/${goalkeeping.save_percentage.denominator})`
            : undefined,
          icon: <Crosshair className="w-4 h-4 text-sky-400" />,
          color: 'text-sky-400',
          border: 'border-sky-500/20',
          methodology: goalkeeping.save_percentage.methodology,
        },
        {
          label: 'Sweeper Actions',
          value: goalkeeping.keeper_sweeper_actions.value !== null ? `${goalkeeping.keeper_sweeper_actions.value}` : '0',
          subtext: 'Defensive clearances',
          icon: <Zap className="w-4 h-4 text-amber-400" />,
          color: 'text-amber-400',
          border: 'border-amber-500/20',
          methodology: goalkeeping.keeper_sweeper_actions.methodology,
        },
        {
          label: 'Pass Accuracy',
          value: goalkeeping.distribution_accuracy.value !== null ? `${goalkeeping.distribution_accuracy.value}%` : 'N/A',
          subtext: `${goalkeeping.distribution_passes.value ?? 0} distributions`,
          icon: <ArrowUpRight className="w-4 h-4 text-indigo-400" />,
          color: 'text-indigo-400',
          border: 'border-indigo-500/20',
          methodology: goalkeeping.distribution_accuracy.methodology,
        },
        {
          label: 'Rating',
          value: rating.overall_rating !== null ? `${rating.overall_rating.toFixed(1)}` : 'N/A',
          subtext: rating.confidence.toLowerCase(),
          icon: <Award className="w-4 h-4 text-yellow-400" />,
          color: 'text-yellow-400',
          border: 'border-yellow-500/20',
          methodology: rating.methodology,
        },
      ]
    : [
        {
          label: 'Goals',
          value: attacking.goals.value !== null ? `${attacking.goals.value}` : '0',
          subtext: `${attacking.total_shots.value ?? 0} shots`,
          icon: <Target className="w-4 h-4 text-emerald-400" />,
          color: 'text-emerald-400',
          border: 'border-emerald-500/20',
          methodology: attacking.goals.methodology,
        },
        {
          label: 'Assists',
          value: attacking.assists.value !== null ? `${attacking.assists.value}` : '0',
          subtext: `${attacking.key_passes.value ?? 0} key passes`,
          icon: <Zap className="w-4 h-4 text-sky-400" />,
          color: 'text-sky-400',
          border: 'border-sky-500/20',
          methodology: attacking.assists.methodology,
        },
        {
          label: 'Expected Goals (xG)',
          value: attacking.xg.value !== null ? `${attacking.xg.value.toFixed(2)}` : '0.00',
          subtext: attacking.goals_minus_xg.value !== null ? `G-xG: ${attacking.goals_minus_xg.value > 0 ? '+' : ''}${attacking.goals_minus_xg.value.toFixed(2)}` : undefined,
          icon: <Crosshair className="w-4 h-4 text-purple-400" />,
          color: 'text-purple-400',
          border: 'border-purple-500/20',
          methodology: attacking.xg.methodology,
        },
        {
          label: 'Pass Completion',
          value: passing.pass_completion_rate.value !== null ? `${passing.pass_completion_rate.value}%` : 'N/A',
          subtext: passing.completed_passes.value !== null && passing.total_passes.value !== null
            ? `(${passing.completed_passes.value}/${passing.total_passes.value})`
            : undefined,
          icon: <ArrowUpRight className="w-4 h-4 text-indigo-400" />,
          color: 'text-indigo-400',
          border: 'border-indigo-500/20',
          methodology: passing.pass_completion_rate.methodology,
        },
        {
          label: 'Tackles Won',
          value: defensive.successful_tackles.value !== null ? `${defensive.successful_tackles.value}` : '0',
          subtext: `${defensive.tackles.value ?? 0} attempted`,
          icon: <Shield className="w-4 h-4 text-teal-400" />,
          color: 'text-teal-400',
          border: 'border-teal-500/20',
          methodology: defensive.successful_tackles.methodology,
        },
        {
          label: 'Performance Rating',
          value: rating.overall_rating !== null ? `${rating.overall_rating.toFixed(1)}` : 'N/A',
          subtext: rating.confidence.toLowerCase(),
          icon: <Award className="w-4 h-4 text-yellow-400" />,
          color: 'text-yellow-400',
          border: 'border-yellow-500/20',
          methodology: rating.methodology,
        },
      ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
      {kpis.map((kpi, idx) => (
        <div
          key={idx}
          className={`bg-slate-900 border ${kpi.border} rounded-xl p-3.5 flex flex-col justify-between hover:bg-slate-850 transition-colors group relative`}
          title={kpi.methodology}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider truncate">
              {kpi.label}
            </span>
            <div className="p-1 rounded bg-slate-950 border border-slate-800">
              {kpi.icon}
            </div>
          </div>

          <div>
            <div className={`text-2xl font-black font-mono tracking-tight ${kpi.color}`}>
              {kpi.value}
            </div>
            {kpi.subtext && (
              <div className="text-[10px] text-slate-500 font-mono mt-0.5 truncate">
                {kpi.subtext}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};
