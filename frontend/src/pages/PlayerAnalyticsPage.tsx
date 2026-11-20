import React, { useState, useEffect, useRef, useCallback } from 'react';
import { UserCheck, Award, ArrowRightLeft, MapPin, BarChart2, Shield } from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader';
import { useMatch } from '../hooks/useMatch';
import {
  getMatchPlayers,
  getPlayerAnalytics,
  comparePlayers,
} from '../services/api';
import type {
  MatchPlayerListOut,
  PlayerParticipation,
  PlayerAnalyticsOut,
  PlayerComparisonOut,
} from '../types/playerAnalytics';
import {
  PlayerSelector,
  PlayerProfileHeader,
  PlayerOverviewCards,
  PlayerStatisticalSections,
  PlayerRatingCard,
  PlayerPer90Table,
  PlayerComparisonView,
  PlayerHeatmapWrapper,
  PlayerAnalyticsLoading,
  PlayerAnalyticsEmptyState,
} from '../components/player-analytics';

export const PlayerAnalyticsPage: React.FC = () => {
  const { selectedMatchId } = useMatch();

  // Roster state
  const [roster, setRoster] = useState<MatchPlayerListOut | null>(null);
  const [selectedPlayer, setSelectedPlayer] = useState<PlayerParticipation | null>(null);
  const [rosterLoading, setRosterLoading] = useState<boolean>(false);
  const [rosterError, setRosterError] = useState<string | null>(null);

  // Player analytics state
  const [playerAnalytics, setPlayerAnalytics] = useState<PlayerAnalyticsOut | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState<boolean>(false);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);

  // Head-to-Head comparison state
  const [comparisonPlayerId, setComparisonPlayerId] = useState<number | null>(null);
  const [comparisonData, setComparisonData] = useState<PlayerComparisonOut | null>(null);
  const [comparisonLoading, setComparisonLoading] = useState<boolean>(false);

  // Active view tab
  const [activeTab, setActiveTab] = useState<'overview' | 'metrics' | 'rating' | 'heatmap' | 'comparison'>('overview');

  // Abort controller refs for cancelling in-flight queries
  const rosterAbortRef = useRef<AbortController | null>(null);
  const analyticsAbortRef = useRef<AbortController | null>(null);
  const comparisonAbortRef = useRef<AbortController | null>(null);

  // 1. Fetch match roster whenever selectedMatchId changes
  useEffect(() => {
    // Synchronously purge previous match state
    if (rosterAbortRef.current) rosterAbortRef.current.abort();
    if (analyticsAbortRef.current) analyticsAbortRef.current.abort();
    if (comparisonAbortRef.current) comparisonAbortRef.current.abort();

    setRoster(null);
    setSelectedPlayer(null);
    setPlayerAnalytics(null);
    setComparisonData(null);
    setComparisonPlayerId(null);
    setRosterError(null);
    setAnalyticsError(null);

    if (!selectedMatchId) {
      setRosterLoading(false);
      return;
    }

    const controller = new AbortController();
    rosterAbortRef.current = controller;
    setRosterLoading(true);

    getMatchPlayers(selectedMatchId, controller.signal)
      .then((data) => {
        setRoster(data);
        setRosterLoading(false);
        // Default select first starter from home squad, or away squad
        const defaultPlayer =
          data.home_players.find((p) => p.is_starter) ||
          data.away_players.find((p) => p.is_starter) ||
          data.home_players[0] ||
          data.away_players[0] ||
          null;

        if (defaultPlayer) {
          setSelectedPlayer(defaultPlayer);
        }
      })
      .catch((err) => {
        if (err.name === 'CanceledError' || err.name === 'AbortError') return;
        setRosterError(err?.response?.data?.detail || err?.message || 'Failed to load match player roster.');
        setRosterLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, [selectedMatchId]);

  // 2. Fetch selected player analytics whenever selectedPlayer or selectedMatchId changes
  useEffect(() => {
    if (analyticsAbortRef.current) analyticsAbortRef.current.abort();

    if (!selectedMatchId || !selectedPlayer) {
      setPlayerAnalytics(null);
      setAnalyticsLoading(false);
      return;
    }

    const controller = new AbortController();
    analyticsAbortRef.current = controller;
    setAnalyticsLoading(true);
    setAnalyticsError(null);

    getPlayerAnalytics(selectedMatchId, selectedPlayer.player_id, controller.signal)
      .then((data) => {
        setPlayerAnalytics(data);
        setAnalyticsLoading(false);
      })
      .catch((err) => {
        if (err.name === 'CanceledError' || err.name === 'AbortError') return;
        setAnalyticsError(err?.response?.data?.detail || err?.message || 'Failed to load player analytics.');
        setAnalyticsLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, [selectedMatchId, selectedPlayer]);

  // 3. Fetch comparison data when in 'comparison' tab
  const fetchComparison = useCallback(
    (p1Id: number, p2Id: number) => {
      if (!selectedMatchId) return;
      if (comparisonAbortRef.current) comparisonAbortRef.current.abort();

      const controller = new AbortController();
      comparisonAbortRef.current = controller;
      setComparisonLoading(true);

      comparePlayers(selectedMatchId, p1Id, p2Id, controller.signal)
        .then((data) => {
          setComparisonData(data);
          setComparisonLoading(false);
        })
        .catch((err) => {
          if (err.name === 'CanceledError' || err.name === 'AbortError') return;
          setComparisonLoading(false);
        });
    },
    [selectedMatchId]
  );

  useEffect(() => {
    if (activeTab === 'comparison' && selectedPlayer && roster) {
      const allSquad = [...roster.home_players, ...roster.away_players];
      // Pick another player if not chosen
      const defaultP2 =
        comparisonPlayerId && comparisonPlayerId !== selectedPlayer.player_id
          ? comparisonPlayerId
          : allSquad.find((p) => p.player_id !== selectedPlayer.player_id)?.player_id;

      if (defaultP2) {
        setComparisonPlayerId(defaultP2);
        fetchComparison(selectedPlayer.player_id, defaultP2);
      }
    }
  }, [activeTab, selectedPlayer, roster, comparisonPlayerId, fetchComparison]);

  // Empty match state
  if (!selectedMatchId) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Player Analytics"
          subtitle="Individual player telemetry, deterministic rating engine, per-90 normalizations, spatial heatmaps, and head-to-head comparisons."
          phase="Phase 6"
          icon={<UserCheck className="w-6 h-6 text-indigo-400" />}
        />
        <PlayerAnalyticsEmptyState
          message="No Match Selected"
          subtext="Please select a match from the Match Centre to view player profiles, performance ratings, and comparative telemetry."
        />
      </div>
    );
  }

  // Loading match roster
  if (rosterLoading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Player Analytics"
          subtitle="Individual player telemetry, deterministic rating engine, per-90 normalizations, spatial heatmaps, and head-to-head comparisons."
          phase="Phase 6"
          icon={<UserCheck className="w-6 h-6 text-indigo-400" />}
        />
        <PlayerAnalyticsLoading message="Loading match squad rosters..." />
      </div>
    );
  }

  // Error loading roster
  if (rosterError || !roster) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Player Analytics"
          subtitle="Individual player telemetry, deterministic rating engine, per-90 normalizations, spatial heatmaps, and head-to-head comparisons."
          phase="Phase 6"
          icon={<UserCheck className="w-6 h-6 text-indigo-400" />}
        />
        <PlayerAnalyticsEmptyState
          message="Failed to Load Roster"
          subtext={rosterError || 'Unable to load players for the selected match.'}
        />
      </div>
    );
  }

  const allPlayersList = [...roster.home_players, ...roster.away_players];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Player Analytics"
        subtitle={`${roster.home_team_name} vs ${roster.away_team_name} — Individual player performance telemetry & ratings.`}
        phase="Phase 6"
        icon={<UserCheck className="w-6 h-6 text-indigo-400" />}
      />

      {/* Main Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Player Selector Sidebar (4 Cols) */}
        <div className="lg:col-span-4 xl:col-span-3">
          <PlayerSelector
            homeTeamName={roster.home_team_name}
            awayTeamName={roster.away_team_name}
            homePlayers={roster.home_players}
            awayPlayers={roster.away_players}
            selectedPlayerId={selectedPlayer?.player_id ?? null}
            onSelectPlayer={(p) => setSelectedPlayer(p)}
          />
        </div>

        {/* Right Column: Active Player Analytics Pane (8 Cols) */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-6">
          {selectedPlayer ? (
            <>
              {/* Profile Header */}
              <PlayerProfileHeader
                participation={selectedPlayer}
                rating={playerAnalytics?.rating ?? null}
              />

              {/* Sub-Tabs Navigation */}
              <div className="flex items-center space-x-1.5 bg-slate-900 border border-slate-800 rounded-xl p-1.5 overflow-x-auto">
                <button
                  onClick={() => setActiveTab('overview')}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                    activeTab === 'overview'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <BarChart2 className="w-4 h-4" />
                  <span>Overview & Per-90</span>
                </button>

                <button
                  onClick={() => setActiveTab('metrics')}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                    activeTab === 'metrics'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Shield className="w-4 h-4" />
                  <span>Detailed Metrics</span>
                </button>

                <button
                  onClick={() => setActiveTab('rating')}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                    activeTab === 'rating'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Award className="w-4 h-4" />
                  <span>Performance Rating</span>
                </button>

                <button
                  onClick={() => setActiveTab('heatmap')}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                    activeTab === 'heatmap'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <MapPin className="w-4 h-4" />
                  <span>Spatial Heatmap</span>
                </button>

                <button
                  onClick={() => setActiveTab('comparison')}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                    activeTab === 'comparison'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <ArrowRightLeft className="w-4 h-4" />
                  <span>Head-to-Head Comparison</span>
                </button>
              </div>

              {/* Sub-Tab Content */}
              {analyticsLoading ? (
                <PlayerAnalyticsLoading message={`Calculating telemetry for ${selectedPlayer.player_name}...`} />
              ) : analyticsError ? (
                <PlayerAnalyticsEmptyState
                  message="Failed to Compute Player Telemetry"
                  subtext={analyticsError}
                  onRetry={() => {
                    if (selectedMatchId && selectedPlayer) {
                      setAnalyticsLoading(true);
                      getPlayerAnalytics(selectedMatchId, selectedPlayer.player_id)
                        .then((data) => {
                          setPlayerAnalytics(data);
                          setAnalyticsLoading(false);
                        })
                        .catch((err) => {
                          setAnalyticsError(err?.message || 'Error retrying player analytics.');
                          setAnalyticsLoading(false);
                        });
                    }
                  }}
                />
              ) : playerAnalytics ? (
                <>
                  {/* Overview Tab */}
                  {activeTab === 'overview' && (
                    <div className="space-y-6">
                      <PlayerOverviewCards analytics={playerAnalytics} />
                      <PlayerPer90Table
                        per90={playerAnalytics.per_90}
                      />
                    </div>
                  )}

                  {/* Detailed Metrics Tab */}
                  {activeTab === 'metrics' && (
                    <div className="space-y-6">
                      <PlayerStatisticalSections
                        attacking={playerAnalytics.attacking}
                        passing={playerAnalytics.passing}
                        defensive={playerAnalytics.defensive}
                        discipline={playerAnalytics.discipline}
                        goalkeeping={playerAnalytics.goalkeeping}
                        isGoalkeeper={selectedPlayer.role === 'goalkeeper'}
                      />
                    </div>
                  )}

                  {/* Performance Rating Tab */}
                  {activeTab === 'rating' && (
                    <div className="space-y-6">
                      <PlayerRatingCard rating={playerAnalytics.rating} />
                    </div>
                  )}

                  {/* Spatial Heatmap Tab */}
                  {activeTab === 'heatmap' && (
                    <div className="space-y-6">
                      <PlayerHeatmapWrapper
                        matchId={selectedMatchId}
                        playerId={selectedPlayer.player_id}
                        playerName={selectedPlayer.player_name}
                        teamName={selectedPlayer.team_name}
                      />
                    </div>
                  )}

                  {/* Head-to-Head Comparison Tab */}
                  {activeTab === 'comparison' && (
                    <div className="space-y-6">
                      {comparisonLoading ? (
                        <PlayerAnalyticsLoading message="Generating comparative radar chart & metrics..." />
                      ) : comparisonData ? (
                        <PlayerComparisonView
                          comparison={comparisonData}
                          allPlayers={allPlayersList}
                          onSelectPlayer1={(p1Id) => {
                            const p1 = allPlayersList.find((p) => p.player_id === p1Id);
                            if (p1) {
                              setSelectedPlayer(p1);
                              if (comparisonPlayerId) {
                                fetchComparison(p1Id, comparisonPlayerId);
                              }
                            }
                          }}
                          onSelectPlayer2={(p2Id) => {
                            setComparisonPlayerId(p2Id);
                            if (selectedPlayer) {
                              fetchComparison(selectedPlayer.player_id, p2Id);
                            }
                          }}
                        />
                      ) : (
                        <PlayerAnalyticsEmptyState
                          message="No Comparison Data"
                          subtext="Select two players to compare performance profiles and tactical radars."
                        />
                      )}
                    </div>
                  )}
                </>
              ) : null}
            </>
          ) : (
            <PlayerAnalyticsEmptyState
              message="No Player Selected"
              subtext="Please choose a player from the squad roster on the left to inspect detailed performance telemetry."
            />
          )}
        </div>
      </div>
    </div>
  );
};
