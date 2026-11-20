import React from 'react';
import { Sparkles, Brain, CheckCircle2, Shield, Info, ThumbsUp, ThumbsDown } from 'lucide-react';
import type { ReportAICommentary as AICommentaryType } from '../../types/api';

interface ReportAICommentaryProps {
  commentary: AICommentaryType;
  homeTeamName: string;
  awayTeamName: string;
}

export const ReportAICommentary: React.FC<ReportAICommentaryProps> = ({
  commentary,
  homeTeamName,
  awayTeamName,
}) => {
  return (
    <div id="ai-commentary" className="space-y-4 scroll-mt-20">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-emerald-950 pb-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-emerald-400" />
          <h3 className="text-lg font-bold text-white tracking-tight">
            AI Tactical Intelligence & Coaching Analysis
          </h3>
        </div>
        <span className="text-xs font-mono text-emerald-400/90 flex items-center gap-1">
          <Brain className="w-3.5 h-3.5" />
          Engine: {commentary.model_used}
        </span>
      </div>

      <div className="bg-[#0b1710] border border-emerald-900/40 rounded-xl p-5 space-y-6 shadow-lg">
        {/* Full Analytical Narrative */}
        {commentary.full_narrative && (
          <div className="bg-slate-950/80 p-5 rounded-xl border border-slate-800 space-y-3">
            <h4 className="text-sm font-semibold text-emerald-400 flex items-center gap-2">
              <Shield className="w-4 h-4" />
              <span>Executive Tactical Dossier Narrative</span>
            </h4>
            <div className="text-xs text-slate-300 leading-relaxed whitespace-pre-line font-normal space-y-2">
              {commentary.full_narrative}
            </div>
          </div>
        )}

        {/* Strengths & Weaknesses Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Home Team Analysis */}
          <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800 space-y-3">
            <span className="text-xs font-bold text-white uppercase tracking-wider block border-b border-slate-800 pb-2">
              {homeTeamName} Tactical Profile
            </span>

            {/* Strengths */}
            <div className="space-y-1">
              <span className="text-[11px] font-mono text-emerald-400 font-semibold flex items-center gap-1">
                <ThumbsUp className="w-3 h-3" />
                Demonstrated Strengths
              </span>
              <ul className="text-xs text-slate-300 space-y-1 pl-1">
                {(commentary.team_strengths[homeTeamName] || []).length > 0 ? (
                  commentary.team_strengths[homeTeamName].map((str, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="w-1 h-1 rounded-full bg-emerald-400 mt-1.5 shrink-0" />
                      <span>{str}</span>
                    </li>
                  ))
                ) : (
                  <li className="text-slate-500 italic">No specific strengths isolated.</li>
                )}
              </ul>
            </div>

            {/* Weaknesses */}
            <div className="space-y-1 pt-2 border-t border-slate-800/80">
              <span className="text-[11px] font-mono text-amber-400 font-semibold flex items-center gap-1">
                <ThumbsDown className="w-3 h-3" />
                Tactical Vulnerabilities
              </span>
              <ul className="text-xs text-slate-300 space-y-1 pl-1">
                {(commentary.team_weaknesses[homeTeamName] || []).length > 0 ? (
                  commentary.team_weaknesses[homeTeamName].map((w, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="w-1 h-1 rounded-full bg-amber-400 mt-1.5 shrink-0" />
                      <span>{w}</span>
                    </li>
                  ))
                ) : (
                  <li className="text-slate-500 italic">No major vulnerabilities isolated.</li>
                )}
              </ul>
            </div>
          </div>

          {/* Away Team Analysis */}
          <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800 space-y-3">
            <span className="text-xs font-bold text-white uppercase tracking-wider block border-b border-slate-800 pb-2">
              {awayTeamName} Tactical Profile
            </span>

            {/* Strengths */}
            <div className="space-y-1">
              <span className="text-[11px] font-mono text-emerald-400 font-semibold flex items-center gap-1">
                <ThumbsUp className="w-3 h-3" />
                Demonstrated Strengths
              </span>
              <ul className="text-xs text-slate-300 space-y-1 pl-1">
                {(commentary.team_strengths[awayTeamName] || []).length > 0 ? (
                  commentary.team_strengths[awayTeamName].map((str, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="w-1 h-1 rounded-full bg-emerald-400 mt-1.5 shrink-0" />
                      <span>{str}</span>
                    </li>
                  ))
                ) : (
                  <li className="text-slate-500 italic">No specific strengths isolated.</li>
                )}
              </ul>
            </div>

            {/* Weaknesses */}
            <div className="space-y-1 pt-2 border-t border-slate-800/80">
              <span className="text-[11px] font-mono text-amber-400 font-semibold flex items-center gap-1">
                <ThumbsDown className="w-3 h-3" />
                Tactical Vulnerabilities
              </span>
              <ul className="text-xs text-slate-300 space-y-1 pl-1">
                {(commentary.team_weaknesses[awayTeamName] || []).length > 0 ? (
                  commentary.team_weaknesses[awayTeamName].map((w, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="w-1 h-1 rounded-full bg-amber-400 mt-1.5 shrink-0" />
                      <span>{w}</span>
                    </li>
                  ))
                ) : (
                  <li className="text-slate-500 italic">No major vulnerabilities isolated.</li>
                )}
              </ul>
            </div>
          </div>
        </div>

        {/* Coaching Recommendations */}
        {commentary.coaching_recommendations.length > 0 && (
          <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800 space-y-2">
            <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              Pedagogical Coaching Directives
            </span>
            <ul className="space-y-1.5 text-xs text-slate-300 pl-1">
              {commentary.coaching_recommendations.map((rec, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 shrink-0" />
                  <span className="leading-relaxed">{rec}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Disclaimer */}
        <div className="p-3 bg-slate-950/60 border border-slate-800/80 rounded-xl text-xs text-slate-400 flex items-start gap-2">
          <Info className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">{commentary.disclaimer}</p>
        </div>
      </div>
    </div>
  );
};
