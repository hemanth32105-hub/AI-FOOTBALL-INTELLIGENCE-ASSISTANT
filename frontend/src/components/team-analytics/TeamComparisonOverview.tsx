import React from 'react';
import { Scale, Info } from 'lucide-react';
import type { TeamComparisonItem } from '../../types/teamAnalytics';

interface TeamComparisonOverviewProps {
  comparison: TeamComparisonItem[];
  homeTeamName: string;
  awayTeamName: string;
}

export const TeamComparisonOverview: React.FC<TeamComparisonOverviewProps> = ({
  comparison,
  homeTeamName,
  awayTeamName,
}) => {
  return (
    <div className="p-6 rounded-xl bg-slate-900/80 border border-emerald-950/40 shadow-xl backdrop-blur-sm space-y-5">
      <div className="flex items-center justify-between border-b border-emerald-950/40 pb-4">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-emerald-950/50 text-emerald-400">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-100">Tactical Comparison Overview</h3>
            <p className="text-xs text-slate-400">Side-by-side statistical evaluation across key match performance vectors</p>
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 text-xs font-mono">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
            <span className="text-slate-300 font-semibold">{homeTeamName}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-400"></span>
            <span className="text-slate-300 font-semibold">{awayTeamName}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
        {comparison.map((item) => {
          const homeVal = item.home_value;
          const awayVal = item.away_value;

          const isHomeAvail = item.home_status === 'AVAILABLE' && homeVal !== null;
          const isAwayAvail = item.away_status === 'AVAILABLE' && awayVal !== null;

          // Relative bar width calculation
          let homeShare = 50;
          let awayShare = 50;

          if (isHomeAvail && isAwayAvail && (homeVal > 0 || awayVal > 0)) {
            const sum = homeVal + awayVal;
            if (sum > 0) {
              homeShare = Math.round((homeVal / sum) * 100);
              awayShare = 100 - homeShare;
            }
          }

          // Advantage detection
          let homeLeads = false;
          let awayLeads = false;
          if (isHomeAvail && isAwayAvail && homeVal !== awayVal) {
            if (item.higher_is_better) {
              homeLeads = homeVal > awayVal;
              awayLeads = awayVal > homeVal;
            } else {
              // Lower is better (e.g. PPDA or Fouls)
              homeLeads = homeVal < awayVal;
              awayLeads = awayVal < homeVal;
            }
          }

          return (
            <div
              key={item.metric}
              className="p-3 rounded-lg bg-slate-950/40 border border-slate-800/60 hover:border-slate-700/60 transition-colors space-y-2"
            >
              {/* Values and Label Header */}
              <div className="flex items-center justify-between text-xs">
                {/* Home Value */}
                <span
                  className={`w-16 text-left font-mono font-bold ${
                    !isHomeAvail
                      ? 'text-slate-500 italic text-[11px]'
                      : homeLeads
                      ? 'text-emerald-400 font-black'
                      : 'text-slate-200'
                  }`}
                >
                  {isHomeAvail ? `${homeVal}${item.unit && item.unit !== '%' ? ` ${item.unit}` : item.unit || ''}` : 'N/A'}
                </span>

                {/* Metric Label with Methodology Tooltip */}
                <div className="flex-1 text-center px-2 group relative cursor-help">
                  <span className="font-medium text-slate-300 group-hover:text-emerald-300 transition-colors">
                    {item.label}
                  </span>
                  <div className="hidden group-hover:block absolute z-20 bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-2 bg-slate-950 border border-slate-700 rounded text-[11px] text-slate-300 shadow-xl pointer-events-none">
                    <div className="font-semibold text-emerald-400 mb-1 flex items-center gap-1">
                      <Info className="w-3 h-3" /> Methodology
                    </div>
                    {item.methodology}
                  </div>
                </div>

                {/* Away Value */}
                <span
                  className={`w-16 text-right font-mono font-bold ${
                    !isAwayAvail
                      ? 'text-slate-500 italic text-[11px]'
                      : awayLeads
                      ? 'text-sky-400 font-black'
                      : 'text-slate-200'
                  }`}
                >
                  {isAwayAvail ? `${awayVal}${item.unit && item.unit !== '%' ? ` ${item.unit}` : item.unit || ''}` : 'N/A'}
                </span>
              </div>

              {/* Comparative Dual Bar */}
              <div className="h-1.5 w-full bg-slate-800/80 rounded-full flex overflow-hidden">
                {isHomeAvail && isAwayAvail ? (
                  <>
                    <div
                      className={`h-full transition-all duration-500 ${
                        homeLeads ? 'bg-emerald-400' : 'bg-emerald-600/70'
                      }`}
                      style={{ width: `${homeShare}%` }}
                    />
                    <div
                      className={`h-full transition-all duration-500 ${
                        awayLeads ? 'bg-sky-400' : 'bg-sky-600/70'
                      }`}
                      style={{ width: `${awayShare}%` }}
                    />
                  </>
                ) : (
                  <div className="w-full h-full bg-slate-800" />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
