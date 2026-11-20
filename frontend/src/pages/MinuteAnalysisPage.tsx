import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock3, RefreshCw, AlertCircle, Compass } from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader';
import { useMatch } from '../hooks/useMatch';
import {
  getMinuteChronology,
  getMinuteSummary,
  getPeriodAnalysis,
} from '../services/api';
import type {
  MinuteAnalysisSummaryOut,
  PeriodAnalysisOut,
  MinuteChronologyResponse,
  MinuteEventOut,
  MinuteAnalysisFilters,
  MinuteSummaryItem,
} from '../types/minuteAnalysis';
import {
  PeriodSelector,
  EventFilterBar,
  EventBasedActivityChart,
  MinuteBreakdownPanel,
  ImportantEventsList,
  EventDetailModal,
  MatchEventTimeline,
} from '../components/minute-analysis';

export const MinuteAnalysisPage: React.FC = () => {
  const navigate = useNavigate();
  const { selectedMatchId, selectedMatch } = useMatch();

  // Summary & Period State
  const [summary, setSummary] = useState<MinuteAnalysisSummaryOut | null>(null);
  const [periodAnalysis, setPeriodAnalysis] = useState<PeriodAnalysisOut | null>(null);
  const [isLoadingSummary, setIsLoadingSummary] = useState<boolean>(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  // Chronology State
  const [chronology, setChronology] = useState<MinuteChronologyResponse | null>(null);
  const [isLoadingChronology, setIsLoadingChronology] = useState<boolean>(false);
  const [chronologyError, setChronologyError] = useState<string | null>(null);

  // UI / Filter State
  const [selectedPeriod, setSelectedPeriod] = useState<number | null>(null);
  const [selectedMinute, setSelectedMinute] = useState<number | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<MinuteEventOut | null>(null);
  const [page, setPage] = useState<number>(1);
  const [filters, setFilters] = useState<MinuteAnalysisFilters>({
    period: null,
    team_id: null,
    player_id: null,
    event_type: null,
    minute_from: null,
    minute_to: null,
    important_only: false,
  });

  // Track active controllers for request cancellation on match switch
  const abortControllerRef = useRef<AbortController | null>(null);

  // ---------------------------------------------------------------------------
  // Load Match Summary & Periods
  // ---------------------------------------------------------------------------
  const loadMatchSummary = useCallback(
    async (matchId: number, signal: AbortSignal) => {
      setIsLoadingSummary(true);
      setSummaryError(null);
      try {
        const [sumRes, periodRes] = await Promise.all([
          getMinuteSummary(matchId, signal),
          getPeriodAnalysis(matchId, signal),
        ]);
        if (!signal.aborted) {
          setSummary(sumRes);
          setPeriodAnalysis(periodRes);
        }
      } catch (err: any) {
        if (!signal.aborted) {
          setSummaryError(err.message || 'Failed to load minute analysis data.');
        }
      } finally {
        if (!signal.aborted) {
          setIsLoadingSummary(false);
        }
      }
    },
    []
  );

  // ---------------------------------------------------------------------------
  // Load Chronology Events
  // ---------------------------------------------------------------------------
  const loadChronology = useCallback(
    async (
      matchId: number,
      activeFilters: MinuteAnalysisFilters,
      pageNum: number,
      signal: AbortSignal
    ) => {
      setIsLoadingChronology(true);
      setChronologyError(null);
      try {
        const res = await getMinuteChronology(
          matchId,
          activeFilters,
          pageNum,
          50,
          signal
        );
        if (!signal.aborted) {
          setChronology(res);
        }
      } catch (err: any) {
        if (!signal.aborted) {
          setChronologyError(
            err.message || 'Failed to load chronological event feed.'
          );
        }
      } finally {
        if (!signal.aborted) {
          setIsLoadingChronology(false);
        }
      }
    },
    []
  );

  // ---------------------------------------------------------------------------
  // Match Switch Effect (Immediate reset and fetch)
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    // Reset local state cleanly
    setSummary(null);
    setPeriodAnalysis(null);
    setChronology(null);
    setSelectedPeriod(null);
    setSelectedMinute(null);
    setSelectedEvent(null);
    setPage(1);
    setFilters({
      period: null,
      team_id: null,
      player_id: null,
      event_type: null,
      minute_from: null,
      minute_to: null,
      important_only: false,
    });

    if (selectedMatchId) {
      loadMatchSummary(selectedMatchId, controller.signal);
      loadChronology(
        selectedMatchId,
        { period: null },
        1,
        controller.signal
      );
    }

    return () => {
      controller.abort();
    };
  }, [selectedMatchId, loadMatchSummary, loadChronology]);

  // ---------------------------------------------------------------------------
  // Re-fetch chronology when filters or page change
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (!selectedMatchId) return;

    const controller = new AbortController();
    const activeFilters: MinuteAnalysisFilters = {
      ...filters,
      period: selectedPeriod,
      minute_from: selectedMinute !== null ? selectedMinute : filters.minute_from,
      minute_to: selectedMinute !== null ? selectedMinute : filters.minute_to,
    };

    loadChronology(selectedMatchId, activeFilters, page, controller.signal);

    return () => {
      controller.abort();
    };
  }, [selectedMatchId, filters, selectedPeriod, selectedMinute, page, loadChronology]);

  // Handle period selector change
  const handleSelectPeriod = (p: number | null) => {
    setSelectedPeriod(p);
    setSelectedMinute(null);
    setPage(1);
  };

  // Handle minute bar click on momentum wave
  const handleSelectMinute = (m: number | null) => {
    setSelectedMinute(m);
    setPage(1);
  };

  // Handle filter bar updates
  const handleFilterChange = (updated: Partial<MinuteAnalysisFilters>) => {
    setFilters((prev) => ({ ...prev, ...updated }));
    setPage(1);
  };

  const handleResetFilters = () => {
    setFilters({
      period: null,
      team_id: null,
      player_id: null,
      event_type: null,
      minute_from: null,
      minute_to: null,
      important_only: false,
    });
    setSelectedPeriod(null);
    setSelectedMinute(null);
    setPage(1);
  };

  // Extract selected minute item for inspector
  const activeMinuteItem: MinuteSummaryItem | null =
    summary && selectedMinute !== null
      ? summary.minutes.find((m) => m.minute === selectedMinute) || null
      : null;

  // Extract important turning points across the match
  const importantTurningPoints: MinuteEventOut[] = summary
    ? summary.minutes
        .flatMap((m) => m.important_events)
        .slice(0, 12)
    : [];

  const homeName = summary?.home_team_name || selectedMatch?.home_team.team_name || 'Home Team';
  const awayName = summary?.away_team_name || selectedMatch?.away_team.team_name || 'Away Team';
  const homeId = summary?.home_team_id || selectedMatch?.home_team.team_id || 0;
  const awayId = summary?.away_team_id || selectedMatch?.away_team.team_id || 0;
  const maxMinute = summary?.total_minutes || 90;

  // ---------------------------------------------------------------------------
  // Empty State: No Match Selected
  // ---------------------------------------------------------------------------
  if (!selectedMatchId) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Minute-by-Minute Analysis"
          subtitle="Granular chronological timeline, momentum swings, tactical event clustering, and phase shift breakdowns."
          phase="Phase 7"
          icon={<Clock3 className="w-6 h-6 text-emerald-400" />}
        />

        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-12 text-center space-y-4">
          <Compass className="w-12 h-12 text-slate-500 mx-auto" />
          <div className="space-y-1">
            <h3 className="text-lg font-semibold text-slate-200">
              No Match Selected
            </h3>
            <p className="text-sm text-slate-400 max-w-md mx-auto">
              Select a fixture in the Match Centre to inspect chronological match actions, momentum waves, and turning points.
            </p>
          </div>
          <button
            onClick={() => navigate('/match-centre')}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs transition-colors shadow-lg shadow-emerald-900/30"
          >
            Navigate to Match Centre
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Minute-by-Minute Analysis"
        subtitle="Granular chronological timeline, momentum swings, tactical event clustering, and phase shift breakdowns."
        phase="Phase 7"
        icon={<Clock3 className="w-6 h-6 text-emerald-400" />}
      />

      {/* Match Overview Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-slate-900/80 border border-slate-800 shadow-md">
        <div className="flex items-center gap-3">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
          <span className="text-base font-bold text-slate-100">{homeName}</span>
          <span className="px-2.5 py-0.5 rounded-lg text-sm font-bold bg-slate-800 text-emerald-400 border border-slate-700">
            {selectedMatch?.home_score ?? 0} - {selectedMatch?.away_score ?? 0}
          </span>
          <span className="text-base font-bold text-slate-100">{awayName}</span>
          <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>Match ID: {selectedMatchId}</span>
            <span>•</span>
            <span>Nominal Minutes: {maxMinute}'</span>
          </div>

          <button
            onClick={() => {
              if (selectedMatchId) {
                const c = new AbortController();
                loadMatchSummary(selectedMatchId, c.signal);
                loadChronology(selectedMatchId, filters, page, c.signal);
              }
            }}
            disabled={isLoadingSummary || isLoadingChronology}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${
                isLoadingSummary || isLoadingChronology ? 'animate-spin' : ''
              }`}
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Error Banners */}
      {(summaryError || chronologyError) && (
        <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{summaryError || chronologyError}</span>
        </div>
      )}

      {/* Period Selector */}
      {periodAnalysis && (
        <PeriodSelector
          periods={periodAnalysis.periods}
          selectedPeriod={selectedPeriod}
          onSelectPeriod={handleSelectPeriod}
        />
      )}

      {/* Attacking Momentum Wave Chart */}
      {summary && (
        <EventBasedActivityChart
          summary={summary}
          selectedMinute={selectedMinute}
          onSelectMinute={handleSelectMinute}
          homeTeamName={homeName}
          awayTeamName={awayName}
        />
      )}

      {/* Selected Minute Inspector Panel */}
      {activeMinuteItem && (
        <MinuteBreakdownPanel
          minuteItem={activeMinuteItem}
          onClose={() => setSelectedMinute(null)}
          homeTeamName={homeName}
          awayTeamName={awayName}
          onSelectEvent={(evt) => setSelectedEvent(evt)}
        />
      )}

      {/* Key Turning Points Reel */}
      {importantTurningPoints.length > 0 && !selectedMinute && (
        <ImportantEventsList
          events={importantTurningPoints}
          onSelectEvent={(evt) => setSelectedEvent(evt)}
          homeTeamId={homeId}
        />
      )}

      {/* Filter Controls */}
      <EventFilterBar
        filters={filters}
        onFilterChange={handleFilterChange}
        onResetFilters={handleResetFilters}
        homeTeamId={homeId}
        homeTeamName={homeName}
        awayTeamId={awayId}
        awayTeamName={awayName}
        maxMinute={maxMinute}
      />

      {/* Chronological Event Timeline */}
      <MatchEventTimeline
        chronology={chronology}
        isLoading={isLoadingChronology}
        onPageChange={(newPage) => setPage(newPage)}
        onSelectEvent={(evt) => setSelectedEvent(evt)}
        homeTeamId={homeId}
      />

      {/* Detailed Modal on Event Click */}
      <EventDetailModal
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
      />
    </div>
  );
};

export default MinuteAnalysisPage;
