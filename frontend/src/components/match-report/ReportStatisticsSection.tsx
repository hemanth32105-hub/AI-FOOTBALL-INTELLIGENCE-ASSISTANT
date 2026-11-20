import React from 'react';
import { BarChart3, Info } from 'lucide-react';
import type { ReportStatRow, ReportMatchFacts } from '../../types/api';

interface ReportStatisticsSectionProps {
  stats: ReportStatRow[];
  facts: ReportMatchFacts;
}

export const ReportStatisticsSection: React.FC<ReportStatisticsSectionProps> = ({
  stats,
  facts,
}) => {
  return (
    <div id="match-statistics" className="space-y-4 scroll-mt-20">
      <div className="flex items-center justify-between border-b border-emerald-950 pb-2">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-emerald-400" />
          <h3 className="text-lg font-bold text-white tracking-tight">
            Comprehensive Match Statistics
          </h3>
        </div>
        <span className="text-xs font-mono text-slate-400">
          Normalized Telemetry
        </span>
      </div>

      <div className="bg-[#0b1710] border border-emerald-900/40 rounded-xl overflow-hidden shadow-lg">
        {/* Table Header */}
        <div className="grid grid-cols-12 bg-slate-950/80 px-4 py-3 border-b border-emerald-950 text-xs font-mono font-medium text-slate-300">
          <div className="col-span-3 text-left">
            <span className="text-white font-semibold">{facts.home_team_name}</span>
          </div>
          <div className="col-span-6 text-center text-slate-400">Metric</div>
          <div className="col-span-3 text-right">
            <span className="text-white font-semibold">{facts.away_team_name}</span>
          </div>
        </div>

        {/* Rows */}
        <div className="divide-y divide-emerald-950/50">
          {stats.map((row, idx) => {
            const isMissing = row.status !== 'AVAILABLE';
            const homeNum = typeof row.home_value === 'number' ? row.home_value : null;
            const awayNum = typeof row.away_value === 'number' ? row.away_value : null;
            const total = homeNum !== null && awayNum !== null ? homeNum + awayNum : 0;
            const homePct = total > 0 && homeNum !== null ? (homeNum / total) * 100 : 50;
            const awayPct = total > 0 && awayNum !== null ? (awayNum / total) * 100 : 50;

            return (
              <div
                key={idx}
                className="grid grid-cols-12 items-center px-4 py-3 hover:bg-emerald-950/20 transition-colors text-sm"
              >
                {/* Home Value */}
                <div className="col-span-3 text-left font-mono">
                  {isMissing ? (
                    <span className="text-xs px-2 py-0.5 rounded bg-amber-950/50 text-amber-300 border border-amber-800/40">
                      N/A
                    </span>
                  ) : (
                    <span className="font-semibold text-white">
                      {row.home_value}
                      {row.unit ? ` ${row.unit}` : ''}
                    </span>
                  )}
                </div>

                {/* Metric Name & Visual Comparison Bar */}
                <div className="col-span-6 flex flex-col items-center justify-center px-2">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300 mb-1.5 text-center">
                    <span>{row.metric}</span>
                    {isMissing && (
                      <span className="text-[10px] font-mono text-amber-400/80">
                        ({row.status})
                      </span>
                    )}
                  </div>

                  {!isMissing && total > 0 && (
                    <div className="w-full max-w-xs h-1.5 bg-slate-900 rounded-full overflow-hidden flex">
                      <div
                        className="bg-emerald-400 h-full transition-all duration-300"
                        style={{ width: `${homePct}%` }}
                      />
                      <div
                        className="bg-sky-400 h-full transition-all duration-300"
                        style={{ width: `${awayPct}%` }}
                      />
                    </div>
                  )}
                </div>

                {/* Away Value */}
                <div className="col-span-3 text-right font-mono">
                  {isMissing ? (
                    <span className="text-xs px-2 py-0.5 rounded bg-amber-950/50 text-amber-300 border border-amber-800/40">
                      N/A
                    </span>
                  ) : (
                    <span className="font-semibold text-white">
                      {row.away_value}
                      {row.unit ? ` ${row.unit}` : ''}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Note */}
        <div className="p-3 bg-slate-950/60 border-t border-emerald-950/60 text-xs text-slate-400 flex items-start gap-2">
          <Info className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            Possession percentages and exact ball-clock duration are not supplied in StatsBomb Open Data event collections and are strictly preserved as <code className="text-amber-300">NOT_PROVIDED</code> (N/A) without false mathematical coercion.
          </p>
        </div>
      </div>
    </div>
  );
};
