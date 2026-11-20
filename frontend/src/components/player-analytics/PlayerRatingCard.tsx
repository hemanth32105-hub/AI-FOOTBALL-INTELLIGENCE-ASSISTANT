import React from 'react';
import { Star, Award, TrendingUp, TrendingDown, Info, CheckCircle } from 'lucide-react';
import type { PlayerRatingOut } from '../../types/playerAnalytics';

interface PlayerRatingCardProps {
  rating: PlayerRatingOut;
}

export const PlayerRatingCard: React.FC<PlayerRatingCardProps> = ({ rating }) => {
  const getScoreColor = (score: number | null) => {
    if (score === null) return 'text-slate-400';
    if (score >= 8.0) return 'text-emerald-400';
    if (score >= 7.0) return 'text-sky-400';
    if (score >= 6.0) return 'text-amber-400';
    return 'text-rose-400';
  };

  const getScoreBg = (score: number) => {
    if (score >= 8.0) return 'bg-emerald-500';
    if (score >= 7.0) return 'bg-sky-500';
    if (score >= 6.0) return 'bg-amber-500';
    return 'bg-rose-500';
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-6">
      {/* Top Banner: Score & Confidence */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800">
        <div className="flex items-center space-x-4">
          <div className="w-16 h-16 rounded-xl bg-slate-950 border border-indigo-500/40 flex flex-col items-center justify-center flex-shrink-0 shadow-lg">
            <Star className="w-4 h-4 text-amber-400 fill-amber-400 mb-0.5" />
            <span className={`text-xl font-black font-mono leading-none ${getScoreColor(rating.overall_rating)}`}>
              {rating.overall_rating !== null ? rating.overall_rating.toFixed(1) : 'N/A'}
            </span>
            <span className="text-[9px] text-slate-500 font-mono mt-0.5">/ 10.0</span>
          </div>

          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-base font-bold text-white">Deterministic Performance Rating</h3>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 uppercase">
                {rating.role}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Role-adaptive multi-component evaluation based on {rating.minutes_played} minutes played.
            </p>
          </div>
        </div>

        <div className="flex sm:flex-col items-center sm:items-end justify-between text-xs">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Confidence Rating</span>
          <span className="font-mono font-bold text-slate-300">
            {rating.confidence} ({rating.minutes_played}' played)
          </span>
        </div>
      </div>

      {/* Component Breakdown Bars */}
      <div>
        <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3 flex items-center space-x-2">
          <Award className="w-3.5 h-3.5 text-indigo-400" />
          <span>Role Weighted Components</span>
        </h4>

        <div className="space-y-3">
          {rating.components.map((comp) => {
            const weightPercent = Math.round(comp.weight * 100);
            const barWidth = Math.min(100, Math.max(0, comp.score * 10));

            return (
              <div key={comp.name} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-2">
                    <span className="font-medium text-slate-200">{comp.name}</span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      (weight: {weightPercent}%)
                    </span>
                  </div>
                  <div className="font-mono text-xs">
                    <span className="font-bold text-slate-100">{comp.score.toFixed(1)}</span>
                    <span className="text-slate-500 text-[10px]"> / 10 </span>
                    <span className="text-indigo-400 text-[11px] font-semibold">
                      (+{comp.weighted_score.toFixed(2)})
                    </span>
                  </div>
                </div>

                {/* Progress bar track */}
                <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${getScoreBg(comp.score)}`}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Key Metric Contributions */}
      {rating.key_contributions.length > 0 && (
        <div>
          <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3 flex items-center space-x-2">
            <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
            <span>Key Event Contributions</span>
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {rating.key_contributions.map((contrib, i) => {
              const isPositive = contrib.impact === 'POSITIVE';
              return (
                <div
                  key={i}
                  className={`p-2.5 rounded-lg border text-xs flex items-start space-x-2.5 ${
                    isPositive
                      ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-300'
                      : 'bg-rose-950/20 border-rose-500/30 text-rose-300'
                  }`}
                >
                  <div className="mt-0.5 flex-shrink-0">
                    {isPositive ? (
                      <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <TrendingDown className="w-3.5 h-3.5 text-rose-400" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center space-x-1.5">
                      <span className="font-bold text-slate-100">{contrib.metric_label}:</span>
                      <span className="font-mono font-semibold">
                        {contrib.delta > 0 ? `+${contrib.delta}` : contrib.delta}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{contrib.reason}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Methodology Documentation Note */}
      <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 text-[11px] text-slate-400 flex items-start space-x-2">
        <Info className="w-4 h-4 text-indigo-400 flex-shrink-0 mt-0.5" />
        <div className="space-y-1">
          <span className="font-semibold text-slate-300">Methodology & Formula: </span>
          <span>{rating.methodology}</span>
        </div>
      </div>
    </div>
  );
};
