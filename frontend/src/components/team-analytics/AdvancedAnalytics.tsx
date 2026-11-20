import React from 'react';
import { Gauge, TrendingUp, Info } from 'lucide-react';
import type { AdvancedAnalytics as AdvancedAnalyticsType } from '../../types/teamAnalytics';

interface AdvancedAnalyticsProps {
  homeAdvanced: AdvancedAnalyticsType;
  awayAdvanced: AdvancedAnalyticsType;
  homeTeamName: string;
  awayTeamName: string;
}

export const AdvancedAnalytics: React.FC<AdvancedAnalyticsProps> = ({
  homeAdvanced,
  awayAdvanced,
  homeTeamName,
  awayTeamName,
}) => {
  const renderAdvRow = (
    label: string,
    homeMetric: { value: number | null; unit?: string | null; numerator?: number | null; denominator?: number | null; status: string; methodology: string },
    awayMetric: { value: number | null; unit?: string | null; numerator?: number | null; denominator?: number | null; status: string; methodology: string },
    sublabel?: string,
    lowerIsBetter: boolean = false
  ) => {
    const isHomeAvail = homeMetric.status === 'AVAILABLE' && homeMetric.value !== null;
    const isAwayAvail = awayMetric.status === 'AVAILABLE' && awayMetric.value !== null;

    let homeHighlight = false;
    let awayHighlight = false;
    if (isHomeAvail && isAwayAvail && homeMetric.value !== awayMetric.value) {
      if (lowerIsBetter) {
        homeHighlight = homeMetric.value! < awayMetric.value!;
        awayHighlight = awayMetric.value! < homeMetric.value!;
      } else {
        homeHighlight = homeMetric.value! > awayMetric.value!;
        awayHighlight = awayMetric.value! > homeMetric.value!;
      }
    }

    return (
      <div className="py-3 px-3 rounded-lg hover:bg-slate-800/40 transition-colors flex items-center justify-between text-xs border-b border-slate-800/40 last:border-b-0">
        <div className="w-24 text-left font-mono">
          <span className={`font-bold ${
            !isHomeAvail
              ? 'text-slate-500 italic text-[11px]'
              : homeHighlight
              ? 'text-emerald-400 font-black'
              : 'text-slate-200'
          }`}>
            {isHomeAvail ? `${homeMetric.value}${homeMetric.unit ? ` ${homeMetric.unit}` : ''}` : 'N/A'}
          </span>
          {homeMetric.numerator !== undefined && homeMetric.denominator !== undefined && homeMetric.numerator !== null && homeMetric.denominator !== null && (
            <div className="text-[10px] text-slate-500">
              ({homeMetric.numerator}/{homeMetric.denominator})
            </div>
          )}
        </div>

        <div className="flex-1 text-center px-2 group relative cursor-help">
          <div className="font-semibold text-slate-200 group-hover:text-emerald-300 transition-colors">{label}</div>
          {sublabel && <div className="text-[10px] text-slate-400">{sublabel}</div>}
          <div className="hidden group-hover:block absolute z-20 bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-2 bg-slate-950 border border-slate-700 rounded text-[11px] text-slate-300 shadow-xl pointer-events-none">
            <div className="font-semibold text-emerald-400 mb-1 flex items-center gap-1">
              <Info className="w-3 h-3" /> Methodology
            </div>
            {homeMetric.methodology}
          </div>
        </div>

        <div className="w-24 text-right font-mono">
          <span className={`font-bold ${
            !isAwayAvail
              ? 'text-slate-500 italic text-[11px]'
              : awayHighlight
              ? 'text-sky-400 font-black'
              : 'text-slate-200'
          }`}>
            {isAwayAvail ? `${awayMetric.value}${awayMetric.unit ? ` ${awayMetric.unit}` : ''}` : 'N/A'}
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
            <Gauge className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-100">Advanced Tactical & Pressing Metrics</h3>
            <p className="text-xs text-slate-400">PPDA pressing intensity, clinical execution ratios, and differential balances</p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono">
          <span className="text-emerald-400 font-bold">{homeTeamName}</span>
          <span className="text-slate-600">vs</span>
          <span className="text-sky-400 font-bold">{awayTeamName}</span>
        </div>
      </div>

      <div className="p-4 rounded-xl bg-slate-950/50 border border-slate-800/80 space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-300 uppercase tracking-wider pb-2 border-b border-slate-800/60">
          <TrendingUp className="w-4 h-4 text-emerald-400" />
          <span>Calculated Synthetic Indicators</span>
        </div>
        <div className="space-y-1">
          {renderAdvRow(
            'PPDA (Pressing Intensity)',
            homeAdvanced.ppda,
            awayAdvanced.ppda,
            'Opponent passes allowed per defensive action in opponent half (lower = more intense)',
            true
          )}
          {renderAdvRow(
            'Attack Efficiency',
            homeAdvanced.attack_efficiency,
            awayAdvanced.attack_efficiency,
            'Goals scored / Shots on target ratio'
          )}
          {renderAdvRow(
            'Expected Goals Differential (xG Diff)',
            homeAdvanced.xg_difference,
            awayAdvanced.xg_difference,
            'Team accumulated xG minus Opponent accumulated xG'
          )}
          {renderAdvRow(
            'Shot Volume Differential',
            homeAdvanced.shot_volume_difference,
            awayAdvanced.shot_volume_difference,
            'Team shots minus Opponent shots'
          )}
        </div>
      </div>
    </div>
  );
};
