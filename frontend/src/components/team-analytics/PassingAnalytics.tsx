import React from 'react';
import { GitCommit, Compass, MoveRight, Zap } from 'lucide-react';
import type { PassingAnalytics as PassingAnalyticsType } from '../../types/teamAnalytics';

interface PassingAnalyticsProps {
  homePassing: PassingAnalyticsType;
  awayPassing: PassingAnalyticsType;
  homeTeamName: string;
  awayTeamName: string;
}

export const PassingAnalytics: React.FC<PassingAnalyticsProps> = ({
  homePassing,
  awayPassing,
  homeTeamName,
  awayTeamName,
}) => {
  const renderPassRow = (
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
            <GitCommit className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-100">Passing & Circulation Dynamics</h3>
            <p className="text-xs text-slate-400">Ball distribution volume, completion rates, spatial directionality, and progressive advancement</p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono">
          <span className="text-emerald-400 font-bold">{homeTeamName}</span>
          <span className="text-slate-600">vs</span>
          <span className="text-sky-400 font-bold">{awayTeamName}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Pass Volume & Rates */}
        <div className="p-4 rounded-xl bg-slate-950/50 border border-slate-800/80 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300 uppercase tracking-wider pb-2 border-b border-slate-800/60">
            <Compass className="w-4 h-4 text-emerald-400" />
            <span>Volume & Accuracy</span>
          </div>
          <div className="space-y-1">
            {renderPassRow('Total Passes Attempted', homePassing.total_passes, awayPassing.total_passes)}
            {renderPassRow('Completed Passes', homePassing.completed_passes, awayPassing.completed_passes, 'Passes reaching a teammate')}
            {renderPassRow('Incomplete Passes', homePassing.incomplete_passes, awayPassing.incomplete_passes, 'Intercepted / out')}
            {renderPassRow('Pass Completion Rate', homePassing.pass_completion_rate, awayPassing.pass_completion_rate, 'Completed / Attempted')}
            {renderPassRow('Key Passes (Shot Assists)', homePassing.key_passes, awayPassing.key_passes, 'Passes leading directly to shots')}
            {renderPassRow('Goal Assists', homePassing.assists, awayPassing.assists, 'Passes directly assisting goals')}
          </div>
        </div>

        {/* Directional Distribution */}
        <div className="p-4 rounded-xl bg-slate-950/50 border border-slate-800/80 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300 uppercase tracking-wider pb-2 border-b border-slate-800/60">
            <MoveRight className="w-4 h-4 text-sky-400" />
            <span>Direction & Distances</span>
          </div>
          <div className="space-y-1">
            {renderPassRow('Forward Passes', homePassing.forward_passes, awayPassing.forward_passes, 'Advancement > 5.0 units')}
            {renderPassRow('Lateral Passes', homePassing.lateral_passes, awayPassing.lateral_passes, 'Cross-pitch circulation')}
            {renderPassRow('Backward Passes', homePassing.backward_passes, awayPassing.backward_passes, 'Defensive retention')}
            {renderPassRow('Short Passes (<15u)', homePassing.short_passes, awayPassing.short_passes)}
            {renderPassRow('Medium Passes (15-30u)', homePassing.medium_passes, awayPassing.medium_passes)}
            {renderPassRow('Long Passes (>=30u)', homePassing.long_passes, awayPassing.long_passes)}
          </div>
        </div>

        {/* Creation & Progression */}
        <div className="p-4 rounded-xl bg-slate-950/50 border border-slate-800/80 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300 uppercase tracking-wider pb-2 border-b border-slate-800/60">
            <Zap className="w-4 h-4 text-amber-400" />
            <span>Progression & Creation</span>
          </div>
          <div className="space-y-1">
            {renderPassRow('Progressive Passes', homePassing.progressive_passes, awayPassing.progressive_passes, 'Significant advancement towards goal')}
            {renderPassRow('Crosses', homePassing.crosses, awayPassing.crosses, 'Deliveries into penalty area')}
            {renderPassRow('Through Balls', homePassing.through_balls, awayPassing.through_balls, 'Passes splitting opponent defense')}
            {renderPassRow('Switches of Play', homePassing.switches, awayPassing.switches, 'Cross-pitch switches >= 35u')}
          </div>
        </div>
      </div>
    </div>
  );
};
