import React, { useEffect, useState, useCallback } from 'react';
import { CalendarDays, RefreshCw, AlertCircle } from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';

import { useMatch } from '../hooks/useMatch';
import { getCompetitions, getSeasons, getMatches } from '../services/api';
import type { CompetitionInfo, SeasonInfo, MatchInfo } from '../types/api';

import { CompetitionSelector } from '../components/match-centre/CompetitionSelector';
import { SeasonSelector } from '../components/match-centre/SeasonSelector';
import { MatchSelector } from '../components/match-centre/MatchSelector';
import { MatchScoreboard } from '../components/match-centre/MatchScoreboard';
import { MatchStatistics } from '../components/match-centre/MatchStatistics';
import { MatchTimeline } from '../components/match-centre/MatchTimeline';
import { MatchLineups } from '../components/match-centre/MatchLineups';
import { MatchAvailability } from '../components/match-centre/MatchAvailability';
import { MatchInformation } from '../components/match-centre/MatchInformation';
import { MatchLoadingSkeleton } from '../components/match-centre/MatchLoadingSkeleton';
import { MatchEmptyState } from '../components/match-centre/MatchEmptyState';

export const MatchCentrePage: React.FC = () => {
  // Cascading Selector State
  const [competitions, setCompetitions] = useState<CompetitionInfo[]>([]);
  const [selectedCompetitionId, setSelectedCompetitionId] = useState<number | null>(null);
  const [seasons, setSeasons] = useState<SeasonInfo[]>([]);
  const [selectedSeasonId, setSelectedSeasonId] = useState<number | null>(null);
  const [matches, setMatches] = useState<MatchInfo[]>([]);

  // Loading and Error States for Selectors
  const [loadingCompetitions, setLoadingCompetitions] = useState<boolean>(true);
  const [loadingSeasons, setLoadingSeasons] = useState<boolean>(false);
  const [loadingMatches, setLoadingMatches] = useState<boolean>(false);
  const [selectorError, setSelectorError] = useState<string | null>(null);

  // Centralized MatchContext
  const {
    selectedMatchId,
    selectedMatch,
    isLoadingMatch,
    matchError,
    matchAvailability,
    isLoadingAvailability,
    availabilityError,
    matchStatistics,
    isLoadingStatistics,
    statisticsError,
    matchLineups,
    isLoadingLineups,
    lineupsError,
    matchEvents,
    isLoadingEvents,
    eventsError,
    selectMatch,
    clearSelectedMatch,
    refreshCurrentMatch,
  } = useMatch();

  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  // 1. Initial Load: Fetch Competitions
  useEffect(() => {
    let isMounted = true;
    async function fetchComps() {
      try {
        setLoadingCompetitions(true);
        const data = await getCompetitions();
        if (isMounted) {
          setCompetitions(data);
          setSelectorError(null);
        }
      } catch (err: any) {
        if (isMounted) {
          setSelectorError(err?.message || 'Failed to load competitions from StatsBomb data engine');
        }
      } finally {
        if (isMounted) {
          setLoadingCompetitions(false);
        }
      }
    }
    fetchComps();
    return () => {
      isMounted = false;
    };
  }, []);

  // 2. Cascade: When Competition changes -> Fetch Seasons & reset dependent state
  const handleCompetitionChange = useCallback(
    async (compId: number) => {
      setSelectedCompetitionId(compId);
      setSelectedSeasonId(null);
      setSeasons([]);
      setMatches([]);
      clearSelectedMatch();

      try {
        setLoadingSeasons(true);
        const seasonData = await getSeasons(compId);
        setSeasons(seasonData);
        setSelectorError(null);
      } catch (err: any) {
        setSelectorError(err?.message || 'Failed to load seasons for this competition');
      } finally {
        setLoadingSeasons(false);
      }
    },
    [clearSelectedMatch]
  );

  // 3. Cascade: When Season changes -> Fetch Matches & reset match state
  const handleSeasonChange = useCallback(
    async (seasonId: number) => {
      if (!selectedCompetitionId) return;
      setSelectedSeasonId(seasonId);
      setMatches([]);
      clearSelectedMatch();

      try {
        setLoadingMatches(true);
        const matchData = await getMatches(selectedCompetitionId, seasonId);
        setMatches(matchData);
        setSelectorError(null);
      } catch (err: any) {
        setSelectorError(err?.message || 'Failed to load matches for this season');
      } finally {
        setLoadingMatches(false);
      }
    },
    [selectedCompetitionId, clearSelectedMatch]
  );

  // 4. Select Match Handler
  const handleMatchSelect = useCallback(
    (matchId: number) => {
      selectMatch(matchId);
    },
    [selectMatch]
  );

  // Quick select example match (World Cup 2022 Canada vs Morocco 3857276)
  const handleQuickSelectExample = useCallback(async () => {
    const wcCompId = 43; // FIFA World Cup
    const wcSeasonId = 106; // 2022
    const targetMatchId = 3857276;

    setSelectedCompetitionId(wcCompId);
    try {
      setLoadingSeasons(true);
      const seasonData = await getSeasons(wcCompId);
      setSeasons(seasonData);
      setSelectedSeasonId(wcSeasonId);

      setLoadingMatches(true);
      const matchData = await getMatches(wcCompId, wcSeasonId);
      setMatches(matchData);

      selectMatch(targetMatchId);
    } catch (err: any) {
      setSelectorError(err?.message || 'Failed to load example match');
    } finally {
      setLoadingSeasons(false);
      setLoadingMatches(false);
    }
  }, [selectMatch]);

  // Refresh active match
  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshCurrentMatch();
    setIsRefreshing(false);
  };

  const isGlobalLoading = isLoadingMatch && !selectedMatch;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Match Centre"
        subtitle="Match overview, scoreboard, lineups, chronological key events, and official StatsBomb telemetry."
        phase="Phase 3 Target"
        icon={<CalendarDays className="w-6 h-6" />}
      />

      {/* Cascading Match Selection Toolbar */}
      <Card pitchAccent className="relative z-20 p-4 md:p-6 bg-[#08100c]/90">
        <div className="space-y-4">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-end gap-4">
            <CompetitionSelector
              competitions={competitions}
              selectedId={selectedCompetitionId}
              onChange={handleCompetitionChange}
              loading={loadingCompetitions}
            />

            <SeasonSelector
              seasons={seasons}
              selectedId={selectedSeasonId}
              onChange={handleSeasonChange}
              disabled={!selectedCompetitionId}
              loading={loadingSeasons}
            />

            <MatchSelector
              matches={matches}
              selectedMatchId={selectedMatchId}
              onSelectMatch={handleMatchSelect}
              disabled={!selectedSeasonId}
              loading={loadingMatches}
            />

            {/* Refresh Active Match Button */}
            {selectedMatchId && (
              <div className="shrink-0 flex items-end">
                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={isRefreshing || isLoadingMatch}
                  className="w-full lg:w-auto flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg border border-emerald-950/80 bg-[#09110d] hover:bg-emerald-950/40 text-xs font-medium text-emerald-400 transition cursor-pointer disabled:opacity-50"
                  title="Bypass cache and refresh this match from StatsBomb upstream"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>
            )}
          </div>

          {/* Selector Diagnostic / Error Banner */}
          {selectorError && (
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-rose-950/40 border border-rose-900/60 text-xs text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{selectorError}</span>
            </div>
          )}

          {/* Active Match Identifier Banner */}
          {selectedMatch && (
            <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-emerald-950/40 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-semibold text-slate-200">
                  Active Match Context: {selectedMatch.home_team.team_name} vs {selectedMatch.away_team.team_name}
                </span>
                <span className="font-mono text-slate-500">#{selectedMatch.match_id}</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="green" size="sm">Single Source of Truth</Badge>
                <Badge variant="gray" size="sm">StatsBomb Open Data</Badge>
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Main Content Area */}
      {isGlobalLoading ? (
        <MatchLoadingSkeleton type="full" />
      ) : matchError ? (
        <Card>
          <div className="flex items-center gap-3 p-6 rounded-xl bg-rose-950/30 border border-rose-900/60 text-sm text-rose-300">
            <AlertCircle className="w-6 h-6 text-rose-400 shrink-0" />
            <div>
              <h4 className="font-bold text-rose-200">Failed to Load Match</h4>
              <p className="text-xs text-rose-400 mt-1">{matchError}</p>
            </div>
          </div>
        </Card>
      ) : selectedMatch ? (
        <div className="space-y-6">
          {/* 1. Scoreboard */}
          <MatchScoreboard match={selectedMatch} />

          {/* 2. Grid: Statistics & Availability */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <MatchStatistics
                statistics={matchStatistics}
                loading={isLoadingStatistics}
                error={statisticsError}
              />
            </div>
            <div>
              <MatchAvailability
                availability={matchAvailability}
                loading={isLoadingAvailability}
                error={availabilityError}
              />
            </div>
          </div>

          {/* 3. Match Timeline */}
          <MatchTimeline
            events={matchEvents}
            match={selectedMatch}
            loading={isLoadingEvents}
            error={eventsError}
          />

          {/* 4. Team Lineups */}
          <MatchLineups
            lineups={matchLineups}
            match={selectedMatch}
            loading={isLoadingLineups}
            error={lineupsError}
          />

          {/* 5. Match Information & Metadata */}
          <MatchInformation match={selectedMatch} />
        </div>
      ) : (
        <MatchEmptyState
          onQuickSelectExample={handleQuickSelectExample}
          hasExampleMatch={true}
        />
      )}
    </div>
  );
};
