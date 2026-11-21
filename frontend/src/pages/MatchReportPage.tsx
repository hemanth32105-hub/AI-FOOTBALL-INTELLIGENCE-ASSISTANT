import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, AlertCircle, RefreshCw, Compass, ArrowRight } from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader';
import { useMatch } from '../hooks/useMatch';
import {
  generateMatchReport,
  downloadMatchReportPDF,
} from '../services/api';
import type { MatchReportOut } from '../types/api';
import {
  ReportHeader,
  ReportSectionNavigation,
  ReportExecutiveSummary,
  ReportStatisticsSection,
  ReportTeamAnalysis,
  ReportTacticalSection,
  ReportPlayerSection,
  ReportTimelineSection,
  ReportAICommentary,
} from '../components/match-report';

export const MatchReportPage: React.FC = () => {
  const navigate = useNavigate();
  const { selectedMatchId } = useMatch();

  const [report, setReport] = useState<MatchReportOut | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<string>('executive-summary');

  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchOrCreateReport = useCallback(
    async (matchId: number, forceRegenerate: boolean = false) => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;

      // Synchronously clear previous report so stale match data is not visible
      setReport(null);
      setIsLoading(true);
      setError(null);

      try {
        const reportData = await generateMatchReport(
          matchId,
          {
            include_ai_commentary: true,
            include_player_details: true,
            include_tactical_visualizations: true,
            force_regenerate: forceRegenerate,
          },
          controller.signal
        );

        if (!controller.signal.aborted) {
          setReport(reportData);
        }
      } catch (err: any) {
        if (err.name === 'CanceledError' || err.name === 'AbortError') {
          return;
        }
        setError(
          err.response?.data?.detail ||
            err.message ||
            'Failed to generate match report. Please try again.'
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    if (selectedMatchId) {
      fetchOrCreateReport(selectedMatchId, false);
    } else {
      setReport(null);
    }

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [selectedMatchId, fetchOrCreateReport]);

  const handleRegenerate = () => {
    if (selectedMatchId) {
      fetchOrCreateReport(selectedMatchId, true);
    }
  };

  const handleDownloadPDF = async () => {
    if (!report) return;
    setIsDownloading(true);
    try {
      await downloadMatchReportPDF(report.match_id, report.report_id);
    } catch (err: any) {
      alert(`Failed to download PDF: ${err.message || 'Unknown error'}`);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleSelectSection = (sectionId: string) => {
    setActiveSection(sectionId);
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Page Header */}
      <PageHeader
        title="Professional Match Reports"
        subtitle="Automated, evidence-grounded football match dossiers and publication-quality PDF export"
        phase="Phase 9"
        icon={<FileText className="w-6 h-6" />}
      />

      {/* No Match Selected State */}
      {!selectedMatchId && (
        <div className="bg-[#0b1710] border border-emerald-950 rounded-xl p-8 text-center space-y-4 max-w-xl mx-auto my-12 shadow-xl">
          <div className="w-12 h-12 rounded-full bg-emerald-950/80 border border-emerald-700/50 flex items-center justify-center mx-auto text-emerald-400">
            <Compass className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-white">No Match Selected</h3>
            <p className="text-sm text-slate-400">
              Select a fixture in the Match Centre to generate and review full analytical dossiers.
            </p>
          </div>
          <button
            onClick={() => navigate('/match-centre')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm transition shadow-lg shadow-emerald-950/50 cursor-pointer"
          >
            <span>Go to Match Centre</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Loading State */}
      {selectedMatchId && isLoading && !report && (
        <div className="bg-[#0b1710] border border-emerald-900/30 rounded-xl p-16 text-center space-y-4">
          <RefreshCw className="w-8 h-8 text-emerald-400 animate-spin mx-auto" />
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-white">
              Synthesizing Match Dossier...
            </h3>
            <p className="text-xs text-slate-400 font-mono">
              Aggregating event telemetry, tactical formations, player ratings, canonical timeline, and AI commentary
            </p>
          </div>
        </div>
      )}

      {/* Error State */}
      {selectedMatchId && error && (
        <div className="bg-red-950/40 border border-red-900/60 rounded-xl p-6 text-center space-y-4 max-w-lg mx-auto">
          <div className="w-10 h-10 rounded-full bg-red-900/50 border border-red-700/50 flex items-center justify-center mx-auto text-red-400">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h4 className="text-sm font-semibold text-white">Report Generation Error</h4>
            <p className="text-xs text-red-300 font-mono">{error}</p>
          </div>
          <button
            onClick={() => selectedMatchId && fetchOrCreateReport(selectedMatchId, true)}
            className="px-4 py-2 rounded-lg bg-red-900/80 hover:bg-red-800 text-white text-xs font-semibold transition cursor-pointer"
          >
            Retry Generation
          </button>
        </div>
      )}

      {/* Report Content */}
      {report && (
        <div className="space-y-8">
          {/* Header Action Bar */}
          <ReportHeader
            report={report}
            isGenerating={isLoading}
            isDownloading={isDownloading}
            onRegenerate={handleRegenerate}
            onDownloadPDF={handleDownloadPDF}
          />

          {/* Quick Section Navigation Bar */}
          <ReportSectionNavigation
            activeSection={activeSection}
            onSelectSection={handleSelectSection}
          />

          {/* 1. Executive Summary */}
          <ReportExecutiveSummary
            summary={report.executive_summary}
            facts={report.facts}
          />

          {/* 2. Comprehensive Match Statistics */}
          <ReportStatisticsSection
            stats={report.match_statistics}
            facts={report.facts}
          />

          {/* 3. Team Performance & Tactical Profiles */}
          <ReportTeamAnalysis
            homePerformance={report.home_performance}
            awayPerformance={report.away_performance}
          />

          {/* 4. Tactical Systems & Spatial Visualizations */}
          <ReportTacticalSection
            tactical={report.tactical_analysis}
            homeTeamName={report.facts.home_team_name}
            awayTeamName={report.facts.away_team_name}
          />

          {/* 5. Top Performers & Player Ratings */}
          <ReportPlayerSection players={report.top_performers} />

          {/* 6. Canonical Timeline */}
          <ReportTimelineSection events={report.timeline_events} />

          {/* 7. AI Commentary */}
          <ReportAICommentary
            commentary={report.ai_commentary}
            homeTeamName={report.facts.home_team_name}
            awayTeamName={report.facts.away_team_name}
          />

          {/* StatsBomb Legal Compliance Footer */}
          <div className="border-t border-emerald-950/70 pt-6 text-center text-xs text-slate-500 font-mono space-y-1">
            <p>{report.facts.statsbomb_attribution}</p>
            <p className="text-slate-600">
              e-RegragAI V2 Professional Dossier Generator • Deterministic Analytical Engine
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default MatchReportPage;
