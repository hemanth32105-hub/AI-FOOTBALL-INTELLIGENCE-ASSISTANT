import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Compass, RefreshCw, AlertCircle } from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader';
import { useMatch } from '../hooks/useMatch';
import {
  getShotMap,
  getHeatmap,
  getPassingNetwork,
  getFormations,
  getEventDistribution,
} from '../services/api';
import type {
  TacticalViewMode,
  HeatmapCategory,
  ShotMapOut,
  HeatmapOut,
  PassingNetworkOut,
  TacticalFormationsOut,
  EventDistributionOut,
} from '../types/tactical';
import {
  TacticalToolbar,
  TacticalLoadingSkeleton,
  TacticalEmptyState,
  ShotMap,
  TeamHeatmap,
  PlayerHeatmap,
  PassingNetwork,
  FormationView,
  EventDistribution,
} from '../components/tactical';

export const TacticalVizPage: React.FC = () => {
  const navigate = useNavigate();
  const { selectedMatchId, selectedMatch } = useMatch();

  // Active sub-view navigation
  const [activeView, setActiveView] = useState<TacticalViewMode>('shot_map');
  const [heatmapSubMode, setHeatmapSubMode] = useState<'team' | 'player'>('team');

  // Tactical data states
  const [shotMapData, setShotMapData] = useState<ShotMapOut | null>(null);
  const [heatmapData, setHeatmapData] = useState<HeatmapOut | null>(null);
  const [playerHeatmapData, setPlayerHeatmapData] = useState<HeatmapOut | null>(null);
  const [passingNetworkData, setPassingNetworkData] = useState<PassingNetworkOut | null>(null);
  const [formationsData, setFormationsData] = useState<TacticalFormationsOut | null>(null);
  const [distributionData, setDistributionData] = useState<EventDistributionOut | null>(null);

  // Filter states
  const [heatmapCategory, setHeatmapCategory] = useState<HeatmapCategory>('all');
  const [heatmapPeriod, setHeatmapPeriod] = useState<number | null>(null);
  const [heatmapTeamId, setHeatmapTeamId] = useState<number | null>(null);

  const [selectedPlayerId, setSelectedPlayerId] = useState<number | null>(null);
  const [playerCategory, setPlayerCategory] = useState<HeatmapCategory>('all');

  const [passingTeamId, setPassingTeamId] = useState<number | null>(null);
  const [passingMinThreshold, setPassingMinThreshold] = useState<number>(1);
  const [passingCompletedOnly, setPassingCompletedOnly] = useState<boolean>(true);
  const [passingPeriod, setPassingPeriod] = useState<number | null>(null);

  const [distributionPeriod, setDistributionPeriod] = useState<number | null>(null);

  // Status states
  const [loading, setLoading] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  // Master fetch function coordinating active view requirements
  const fetchTacticalData = useCallback(
    async (matchId: number, refresh: boolean = false) => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;

      if (refresh) {
        setIsRefreshing(true);
      } else {
        setLoading(true);
        setError(null);
      }

      try {
        // Fetch core datasets concurrently
        const [shotRes, formationsRes, distRes] = await Promise.all([
          getShotMap(matchId, undefined, controller.signal),
          getFormations(matchId, controller.signal),
          getEventDistribution(matchId, distributionPeriod ?? undefined, controller.signal),
        ]);

        setShotMapData(shotRes);
        setFormationsData(formationsRes);
        setDistributionData(distRes);

        // Determine default passing team if not set
        const defaultTeamId = passingTeamId || formationsRes.home_team.team_id;
        if (!passingTeamId) {
          setPassingTeamId(formationsRes.home_team.team_id);
        }

        // Determine default player for player heatmap if not set
        if (!selectedPlayerId && formationsRes.home_team.starters.length > 0) {
          setSelectedPlayerId(formationsRes.home_team.starters[0].player_id);
        }

        // Fetch passing network for selected team
        const netRes = await getPassingNetwork(
          matchId,
          defaultTeamId,
          {
            completed_only: passingCompletedOnly,
            min_pass_threshold: passingMinThreshold,
            period: passingPeriod ?? undefined,
          },
          controller.signal
        );
        setPassingNetworkData(netRes);

        // Fetch team heatmap
        const heatRes = await getHeatmap(
          matchId,
          {
            category: heatmapCategory,
            period: heatmapPeriod ?? undefined,
            team_id: heatmapTeamId ?? undefined,
          },
          controller.signal
        );
        setHeatmapData(heatRes);

        // Fetch player heatmap if player selected
        const curPlayerId = selectedPlayerId || formationsRes.home_team.starters[0]?.player_id;
        if (curPlayerId) {
          const pHeatRes = await getHeatmap(
            matchId,
            {
              player_id: curPlayerId,
              category: playerCategory,
            },
            controller.signal
          );
          setPlayerHeatmapData(pHeatRes);
        }

        setError(null);
      } catch (err: any) {
        if (err.name === 'CanceledError' || err.name === 'AbortError') {
          return;
        }
        setError(err?.response?.data?.detail || err?.message || 'Failed to load tactical visualizations.');
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    },
    [
      distributionPeriod,
      passingTeamId,
      passingCompletedOnly,
      passingMinThreshold,
      passingPeriod,
      heatmapCategory,
      heatmapPeriod,
      heatmapTeamId,
      selectedPlayerId,
      playerCategory,
    ]
  );

  // Trigger data load when match changes or on mount
  useEffect(() => {
    if (!selectedMatchId) {
      setShotMapData(null);
      setHeatmapData(null);
      setPassingNetworkData(null);
      setFormationsData(null);
      setDistributionData(null);
      setPlayerHeatmapData(null);
      return;
    }

    fetchTacticalData(selectedMatchId);

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [selectedMatchId, fetchTacticalData]);

  // Handle Team change for passing network
  const handlePassingTeamChange = async (teamId: number) => {
    setPassingTeamId(teamId);
    if (!selectedMatchId) return;
    try {
      const netRes = await getPassingNetwork(selectedMatchId, teamId, {
        completed_only: passingCompletedOnly,
        min_pass_threshold: passingMinThreshold,
        period: passingPeriod ?? undefined,
      });
      setPassingNetworkData(netRes);
    } catch (err: any) {
      console.error('Error switching passing team:', err);
    }
  };

  // If no match selected
  if (!selectedMatchId) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Tactical Visualizations"
          subtitle="Interactive pitch shot maps, spatial event heatmaps, passing networks, and tactical formations."
          phase="Phase 5"
          icon={<Compass className="w-6 h-6" />}
        />
        <TacticalEmptyState onSelectMatchClick={() => navigate('/match-centre')} />
      </div>
    );
  }

  const homeName = selectedMatch?.home_team?.team_name || formationsData?.home_team?.team_name || 'Home Team';
  const awayName = selectedMatch?.away_team?.team_name || formationsData?.away_team?.team_name || 'Away Team';
  const homeId = selectedMatch?.home_team?.team_id || formationsData?.home_team?.team_id || 0;
  const awayId = selectedMatch?.away_team?.team_id || formationsData?.away_team?.team_id || 0;

  return (
    <div className="space-y-6">
      {/* Page Header with Match & Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageHeader
          title="Tactical Visualizations"
          subtitle="Real-time StatsBomb pitch visualizations plotted on canonical [0, 120] x [0, 80] pitch coordinates."
          phase="Phase 5"
          icon={<Compass className="w-6 h-6" />}
        />

        <div className="flex items-center space-x-3">
          <button
            onClick={() => selectedMatchId && fetchTacticalData(selectedMatchId, true)}
            disabled={isRefreshing || loading}
            className="flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-indigo-400' : ''}`} />
            <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Primary Tactical Toolbar */}
      <TacticalToolbar
        activeView={activeView}
        onViewChange={setActiveView}
        homeTeamName={homeName}
        awayTeamName={awayName}
      />

      {/* Error Banner */}
      {error && (
        <div className="bg-rose-950/40 border border-rose-800/80 rounded-xl p-4 flex items-center justify-between text-rose-200 text-xs">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={() => selectedMatchId && fetchTacticalData(selectedMatchId)}
            className="px-3 py-1 rounded bg-rose-900/80 hover:bg-rose-800 text-white font-medium"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && !shotMapData ? (
        <TacticalLoadingSkeleton />
      ) : (
        /* Sub-View Component Router */
        <div className="transition-all duration-200">
          {activeView === 'shot_map' && shotMapData && (
            <ShotMap
              data={shotMapData}
              homeTeamName={homeName}
              awayTeamName={awayName}
              homeTeamId={homeId}
              awayTeamId={awayId}
            />
          )}

          {activeView === 'heatmap' && heatmapData && (
            <div className="space-y-4">
              {/* Heatmap Perspective Switcher: Team vs Player */}
              <div className="flex items-center space-x-2 border-b border-slate-800 pb-3">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Scope:
                </span>
                <div className="inline-flex rounded-lg bg-slate-900 p-1 border border-slate-800 text-xs font-semibold">
                  <button
                    onClick={() => setHeatmapSubMode('team')}
                    className={`px-3 py-1 rounded transition ${
                      heatmapSubMode === 'team'
                        ? 'bg-indigo-600 text-white shadow'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Team Heatmaps
                  </button>
                  <button
                    onClick={() => setHeatmapSubMode('player')}
                    className={`px-3 py-1 rounded transition ${
                      heatmapSubMode === 'player'
                        ? 'bg-indigo-600 text-white shadow'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Individual Player Heatmap
                  </button>
                </div>
              </div>

              {heatmapSubMode === 'team' ? (
                <TeamHeatmap
                  data={heatmapData}
                  homeTeamName={homeName}
                  awayTeamName={awayName}
                  homeTeamId={homeId}
                  awayTeamId={awayId}
                  activeCategory={heatmapCategory}
                  onCategoryChange={(cat) => setHeatmapCategory(cat)}
                  activePeriod={heatmapPeriod}
                  onPeriodChange={(p) => setHeatmapPeriod(p)}
                  activeTeamId={heatmapTeamId}
                  onTeamChange={(t) => setHeatmapTeamId(t)}
                />
              ) : (
                playerHeatmapData &&
                formationsData && (
                  <PlayerHeatmap
                    data={playerHeatmapData}
                    starters={formationsData.home_team.starters}
                    substitutes={formationsData.home_team.substitutes}
                    teamName={homeName}
                    selectedPlayerId={selectedPlayerId}
                    onSelectPlayer={(pId) => setSelectedPlayerId(pId)}
                    activeCategory={playerCategory}
                    onCategoryChange={(cat) => setPlayerCategory(cat)}
                  />
                )
              )}
            </div>
          )}

          {activeView === 'passing_network' && passingNetworkData && (
            <div className="space-y-4">
              {/* Team Switcher for Passing Network */}
              <div className="flex items-center space-x-2 border-b border-slate-800 pb-3">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Team Network:
                </span>
                <div className="inline-flex rounded-lg bg-slate-900 p-1 border border-slate-800 text-xs font-semibold">
                  <button
                    onClick={() => handlePassingTeamChange(homeId)}
                    className={`px-3 py-1 rounded transition ${
                      passingTeamId === homeId
                        ? 'bg-indigo-600 text-white shadow'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {homeName} (Home)
                  </button>
                  <button
                    onClick={() => handlePassingTeamChange(awayId)}
                    className={`px-3 py-1 rounded transition ${
                      passingTeamId === awayId
                        ? 'bg-indigo-600 text-white shadow'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {awayName} (Away)
                  </button>
                </div>
              </div>

              <PassingNetwork
                data={passingNetworkData}
                teamName={passingTeamId === homeId ? homeName : awayName}
                minThreshold={passingMinThreshold}
                onMinThresholdChange={setPassingMinThreshold}
                completedOnly={passingCompletedOnly}
                onCompletedOnlyChange={setPassingCompletedOnly}
                periodFilter={passingPeriod}
                onPeriodFilterChange={setPassingPeriod}
              />
            </div>
          )}

          {activeView === 'formations' && formationsData && (
            <FormationView data={formationsData} />
          )}

          {activeView === 'event_distribution' && distributionData && (
            <EventDistribution
              data={distributionData}
              periodFilter={distributionPeriod}
              onPeriodChange={setDistributionPeriod}
            />
          )}
        </div>
      )}
    </div>
  );
};
