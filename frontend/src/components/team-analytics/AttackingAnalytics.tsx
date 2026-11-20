import React from 'react';
import { Target, Crosshair, Sparkles } from 'lucide-react';
import type { AttackingAnalytics as AttackingAnalyticsType } from '../../types/teamAnalytics';

interface AttackingAnalyticsProps {
  homeAttacking: AttackingAnalyticsType;
  awayAttacking: AttackingAnalyticsType;
  homeTeamName: string;
  awayTeamName: string;
}

export const AttackingAnalytics: React.FC<AttackingAnalyticsProps> = ({
  homeAttacking,
  awayAttacking,
  homeTeamName,
  awayTeamName,
}) => {
  const renderMetricRow = (
    label: string,
    homeMetric: { value: number | null; unit?: string | null; numerator?: number | null; denominator?: number | null; status: string },
    awayMetric: { value: number | null; unit?: string | null; numerator?: number | null; denominator?: number | null; status: string },
    sublabel?: string
  ) => {
    const isHomeAvail = homeMetric.status === 'AVAILABLE' && homeMetric.value !== null;
    const isAwayAvail = awayMetric.status === 'AVAILABLE' && awayMetric.value !== null;

    return (
      <div className="py-2 px-3 rounded-lg hover:bg-slate-800/40 transition-colors flex items-center justify-between text-xs border-b border-slate-800/40 last:border-b-0">
        {/* Home Value */}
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

        {/* Center Label */}
        <div className="flex-1 text-center">
          <div className="font-medium text-slate-200">{label}</div>
          {sublabel && <div className="text-[10px] text-slate-500">{sublabel}</div>}
        </div>

        {/* Away Value */}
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
            <Target className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-100">Attacking & Shot Analytics</h3>
            <p className="text-xs text-slate-400">Goal generation, shot volume, targeting efficiency, and expected goals (xG)</p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono">
          <span className="text-emerald-400 font-bold">{homeTeamName}</span>
          <span className="text-slate-600">vs</span>
          <span className="text-sky-400 font-bold">{awayTeamName}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Goal Profile & Efficiency */}
        <div className="p-4 rounded-xl bg-slate-950/50 border border-slate-800/80 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300 uppercase tracking-wider pb-2 border-b border-slate-800/60">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <span>Goal Profile & Quality Metrics</span>
          </div>
          <div className="space-y-1">
            {renderMetricRow('Total Goals', homeAttacking.goals, awayAttacking.goals, 'All regulation and extra time goals')}
            {renderMetricRow('Open Play Goals', homeAttacking.open_play_goals, awayAttacking.open_play_goals)}
            {renderMetricRow('Penalty Goals', homeAttacking.penalty_goals, awayAttacking.penalty_goals)}
            {renderMetricRow('Own Goals Conceded to Team', homeAttacking.own_goals_received, awayAttacking.own_goals_received, 'Opposition own goals in favor')}
            {renderMetricRow('Expected Goals (xG)', homeAttacking.xg, awayAttacking.xg, 'StatsBomb proprietary model')}
            {renderMetricRow('xG per Shot', homeAttacking.xg_per_shot, awayAttacking.xg_per_shot, 'Average shot quality')}
            {renderMetricRow('Shot Conversion Rate', homeAttacking.shot_conversion_rate, awayAttacking.shot_conversion_rate, 'Goals scored from shots / Total shots')}
            {renderMetricRow('Shot Accuracy Rate', homeAttacking.shot_accuracy_rate, awayAttacking.shot_accuracy_rate, 'Shots on target / Total shots')}
          </div>
        </div>

        {/* Shot Volume & Breakdown */}
        <div className="p-4 rounded-xl bg-slate-950/50 border border-slate-800/80 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300 uppercase tracking-wider pb-2 border-b border-slate-800/60">
            <Crosshair className="w-4 h-4 text-sky-400" />
            <span>Shot Volume & Outcome Breakdown</span>
          </div>
          <div className="space-y-1">
            {renderMetricRow('Total Shots Attempted', homeAttacking.total_shots, awayAttacking.total_shots, 'Excludes penalty shootouts')}
            {renderMetricRow('Shots on Target', homeAttacking.shots_on_target, awayAttacking.shots_on_target, 'Goals + saved shots')}
            {renderMetricRow('Shots Off Target', homeAttacking.shots_off_target, awayAttacking.shots_off_target, 'Wide or over the bar')}
            {renderMetricRow('Blocked Shots', homeAttacking.blocked_shots, awayAttacking.blocked_shots, 'Blocked by outfield defenders')}
            {renderMetricRow('Saved by Goalkeeper', homeAttacking.saved_shots, awayAttacking.saved_shots)}
          </div>
        </div>
      </div>
    </div>
  );
};
