import React from 'react';
import { Download, RefreshCw, FileText, CheckCircle2, Clock, Shield } from 'lucide-react';
import type { MatchReportOut } from '../../types/api';

interface ReportHeaderProps {
  report: MatchReportOut;
  isGenerating: boolean;
  isDownloading: boolean;
  onRegenerate: () => void;
  onDownloadPDF: () => void;
}

export const ReportHeader: React.FC<ReportHeaderProps> = ({
  report,
  isGenerating,
  isDownloading,
  onRegenerate,
  onDownloadPDF,
}) => {
  const { facts } = report;

  return (
    <div className="bg-[#0b1710] border border-emerald-900/50 rounded-xl p-6 shadow-xl relative overflow-hidden">
      {/* Background subtle decoration */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        {/* Left: Title & Match Banner */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-1 rounded bg-emerald-950/80 text-emerald-400 border border-emerald-500/30 text-xs font-mono font-medium flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" />
              Phase 9 Dossier v{report.version}
            </span>
            <span className="text-slate-500 text-xs font-mono">•</span>
            <span className="text-slate-400 text-xs font-mono">
              Report ID: {report.report_id.slice(0, 8)}
            </span>
            <span className="text-slate-500 text-xs font-mono">•</span>
            <span className="text-emerald-400/90 text-xs font-mono flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              StatsBomb Verified
            </span>
          </div>

          <div>
            <h1 className="text-2xl lg:text-3xl font-bold text-white tracking-tight">
              {facts.home_team_name}{' '}
              <span className="text-emerald-400 font-mono px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-800/40">
                {facts.home_score} - {facts.away_score}
              </span>{' '}
              {facts.away_team_name}
            </h1>
            <p className="text-sm text-slate-300 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>{facts.competition_name} ({facts.season_name})</span>
              <span>•</span>
              <span>{facts.match_date}</span>
              {facts.stadium_name && (
                <>
                  <span>•</span>
                  <span>{facts.stadium_name}{facts.stadium_country ? `, ${facts.stadium_country}` : ''}</span>
                </>
              )}
              {facts.referee_name && (
                <>
                  <span>•</span>
                  <span>Ref: {facts.referee_name}</span>
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="px-2 py-0.5 rounded bg-slate-900 text-slate-300 text-xs font-mono border border-slate-800 flex items-center gap-1">
              <Clock className="w-3 h-3 text-slate-400" />
              Duration: {facts.duration_minutes}&apos;
            </span>
            {facts.has_extra_time && (
              <span className="px-2 py-0.5 rounded bg-amber-950/70 text-amber-300 text-xs font-mono border border-amber-800/40">
                Extra Time (AET)
              </span>
            )}
            {facts.has_shootout && (
              <span className="px-2 py-0.5 rounded bg-purple-950/70 text-purple-300 text-xs font-mono border border-purple-800/40">
                Penalty Shootout
              </span>
            )}
            {report.ai_commentary.is_available && (
              <span className="px-2 py-0.5 rounded bg-emerald-950/60 text-emerald-300 text-xs font-mono border border-emerald-800/40 flex items-center gap-1">
                <Shield className="w-3 h-3 text-emerald-400" />
                AI Commentary Active
              </span>
            )}
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={onRegenerate}
            disabled={isGenerating}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900/90 text-slate-200 hover:text-white hover:bg-slate-800 border border-slate-700/80 text-sm font-medium transition disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
          >
            <RefreshCw className={`w-4 h-4 text-emerald-400 ${isGenerating ? 'animate-spin' : ''}`} />
            <span>{isGenerating ? 'Re-analyzing...' : 'Re-generate'}</span>
          </button>

          <button
            onClick={onDownloadPDF}
            disabled={isDownloading || !report.pdf_available}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm transition shadow-lg shadow-emerald-900/40 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <Download className={`w-4 h-4 ${isDownloading ? 'animate-bounce' : ''}`} />
            <span>
              {isDownloading
                ? 'Exporting...'
                : report.pdf_size_bytes
                ? `Download PDF (${Math.round(report.pdf_size_bytes / 1024)} KB)`
                : 'Download PDF'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
