import React from 'react';
import { Calculator, AlertCircle, CheckCircle2 } from 'lucide-react';
import type { PlayerPer90Stats } from '../../types/playerAnalytics';

interface PlayerPer90TableProps {
  per90: PlayerPer90Stats | null | undefined;
}

export const PlayerPer90Table: React.FC<PlayerPer90TableProps> = ({ per90 }) => {
  if (!per90) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center">
        <AlertCircle className="w-8 h-8 text-amber-400 mx-auto mb-3" />
        <h4 className="text-sm font-bold text-slate-200 mb-1">Per-90 Telemetry Unavailable</h4>
        <p className="text-xs text-slate-400 max-w-md mx-auto">
          Per-90 normalization is only computed for players with positive on-pitch match minutes.
        </p>
      </div>
    );
  }

  const { is_statistically_reliable, minutes_basis } = per90;

  const rows = [
    { label: 'Expected Goals (xG) / 90', metric: per90.xg_per_90 },
    { label: 'Goals / 90', metric: per90.goals_per_90 },
    { label: 'Assists / 90', metric: per90.assists_per_90 },
    { label: 'Shots / 90', metric: per90.shots_per_90 },
    { label: 'Key Passes / 90', metric: per90.key_passes_per_90 },
    { label: 'Passes / 90', metric: per90.total_passes_per_90 },
    { label: 'Completed Passes / 90', metric: per90.completed_passes_per_90 },
    { label: 'Tackles / 90', metric: per90.tackles_per_90 },
    { label: 'Interceptions / 90', metric: per90.interceptions_per_90 },
    { label: 'Ball Recoveries / 90', metric: per90.ball_recoveries_per_90 },
    { label: 'Pressures / 90', metric: per90.pressures_per_90 },
  ];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden space-y-4 p-5">
      {/* Header and Reliability Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
        <div className="flex items-center space-x-3">
          <div className="p-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20">
            <Calculator className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Per-90 Normalized Performance</h3>
            <p className="text-xs text-slate-400">
              Rates normalized to a standard 90-minute basis: <span className="font-mono text-indigo-300 font-semibold">(metric / {minutes_basis}') * 90</span>
            </p>
          </div>
        </div>

        <div>
          {is_statistically_reliable ? (
            <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Reliable Sample ({minutes_basis}' &ge; 15')</span>
            </span>
          ) : (
            <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 text-xs font-semibold">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>Small Sample Caution ({minutes_basis}' &lt; 15')</span>
            </span>
          )}
        </div>
      </div>

      {/* Per-90 Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="text-[11px] uppercase font-bold text-slate-400 bg-slate-950/60 border-y border-slate-800">
            <tr>
              <th className="py-2.5 px-4">Metric</th>
              <th className="py-2.5 px-4 text-center">Match Total</th>
              <th className="py-2.5 px-4 text-right">Per-90 Rate</th>
              <th className="py-2.5 px-4 text-left hidden md:table-cell">Methodology Formula</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/40 font-mono">
            {rows.map(({ label, metric }) => {
              const rawTotal = metric.numerator ?? '0';
              const per90Val = metric.value !== null ? metric.value.toFixed(2) : 'N/A';

              return (
                <tr key={metric.metric} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-2.5 px-4 font-sans font-medium text-slate-200">
                    {label}
                  </td>
                  <td className="py-2.5 px-4 text-center text-slate-400">
                    {rawTotal}
                  </td>
                  <td className="py-2.5 px-4 text-right font-bold text-indigo-300 text-sm">
                    {per90Val}
                  </td>
                  <td className="py-2.5 px-4 text-slate-500 text-[10px] hidden md:table-cell">
                    {metric.methodology}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
