import React from 'react';
import { Trophy, Activity, Target, Shield, AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { ReportExecutiveSummary as ExecSummaryType, ReportMatchFacts } from '../../types/api';

interface ReportExecutiveSummaryProps {
  summary: ExecSummaryType;
  facts: ReportMatchFacts;
}

export const ReportExecutiveSummary: React.FC<ReportExecutiveSummaryProps> = ({
  summary,
  facts,
}) => {
  return (
    <div id="executive-summary" className="space-y-6 scroll-mt-20">
      {/* Outcome Headline Banner */}
      <div className="bg-gradient-to-r from-emerald-950/60 via-slate-900/60 to-emerald-950/40 border border-emerald-800/40 rounded-xl p-5 shadow-md">
        <div className="flex items-start gap-4">
          <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 shrink-0 mt-0.5">
            <Trophy className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-white tracking-tight">
              {summary.outcome_headline}
            </h3>
            {summary.match_winner && (
              <p className="text-xs text-slate-300 font-mono">
                Decisive Outcome:{' '}
                <span className="text-emerald-400 font-semibold">
                  {summary.match_winner}
                </span>{' '}
                {facts.has_shootout ? '(after Penalty Shootout)' : facts.has_extra_time ? '(after Extra Time)' : '(Regular Time)'}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Grid of Key Observations */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Key Events & Developments */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-emerald-400 text-sm font-semibold border-b border-slate-800 pb-2">
            <Activity className="w-4 h-4" />
            <span>Key Match Events</span>
          </div>
          {summary.key_events_summary.length > 0 ? (
            <ul className="space-y-2 text-xs text-slate-300">
              {summary.key_events_summary.map((event, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 shrink-0" />
                  <span className="leading-relaxed">{event}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500 italic">No major turning points recorded.</p>
          )}
        </div>

        {/* Statistical Divergence */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-emerald-400 text-sm font-semibold border-b border-slate-800 pb-2">
            <Target className="w-4 h-4" />
            <span>Statistical Disparities</span>
          </div>
          {summary.major_statistical_differences.length > 0 ? (
            <ul className="space-y-2 text-xs text-slate-300">
              {summary.major_statistical_differences.map((diff, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 shrink-0" />
                  <span className="leading-relaxed">{diff}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500 italic">Balanced statistical distribution across both teams.</p>
          )}
        </div>

        {/* Attacking Dynamics */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-emerald-400 text-sm font-semibold border-b border-slate-800 pb-2">
            <Target className="w-4 h-4" />
            <span>Attacking Dynamics</span>
          </div>
          {summary.attacking_observations.length > 0 ? (
            <ul className="space-y-2 text-xs text-slate-300">
              {summary.attacking_observations.map((obs, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 shrink-0" />
                  <span className="leading-relaxed">{obs}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500 italic">No specific attacking patterns highlighted.</p>
          )}
        </div>

        {/* Defensive Structure */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-emerald-400 text-sm font-semibold border-b border-slate-800 pb-2">
            <Shield className="w-4 h-4" />
            <span>Defensive Structure</span>
          </div>
          {summary.defensive_observations.length > 0 ? (
            <ul className="space-y-2 text-xs text-slate-300">
              {summary.defensive_observations.map((obs, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 shrink-0" />
                  <span className="leading-relaxed">{obs}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500 italic">No specific defensive breakdowns recorded.</p>
          )}
        </div>
      </div>

      {/* Data Coverage Audit Banner */}
      {summary.data_coverage_status && Object.keys(summary.data_coverage_status).length > 0 && (
        <div className="bg-[#08120d] border border-emerald-950 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-slate-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              Source Data Integrity & Metric Audit
            </span>
            <span className="text-emerald-500 text-[11px]">Strict Compliance</span>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {Object.entries(summary.data_coverage_status).map(([metric, status]) => {
              const isMissing = status === 'NOT_PROVIDED' || status === 'INSUFFICIENT_DATA';
              return (
                <span
                  key={metric}
                  className={`text-[11px] font-mono px-2.5 py-1 rounded border flex items-center gap-1.5 ${
                    isMissing
                      ? 'bg-amber-950/40 text-amber-300 border-amber-800/40'
                      : 'bg-emerald-950/40 text-emerald-300 border-emerald-800/30'
                  }`}
                >
                  {isMissing ? (
                    <AlertTriangle className="w-3 h-3 text-amber-400" />
                  ) : (
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  )}
                  <span>
                    {metric}: <strong>{status}</strong>
                  </span>
                </span>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
