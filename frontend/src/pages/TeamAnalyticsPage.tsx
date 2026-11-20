import React, { useState, useEffect, useRef, useCallback } from 'react';
import { BarChart3, AlertCircle, RefreshCw } from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader';
import { useMatch } from '../hooks/useMatch';
import { getTeamAnalytics } from '../services/api';
import type { TeamAnalyticsOut } from '../types/teamAnalytics';
import {
  TeamAnalyticsEmptyState,
  TeamAnalyticsLoadingSkeleton,
  TeamAnalyticsHeader,
  TeamComparisonOverview,
  AttackingAnalytics,
  PassingAnalytics,
  DefensiveAnalytics,
  DisciplineAnalytics,
  TerritorialAnalytics,
  AdvancedAnalytics,
  DataCoveragePanel,
} from '../components/team-analytics';

export const TeamAnalyticsPage: React.FC = () => {
  const { selectedMatchId } = useMatch();

  const [analytics, setAnalytics] = useState<TeamAnalyticsOut | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<string>('all');

  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchAnalytics = useCallback(async (matchId: number, refresh: boolean = false) => {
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
      // Purge old match analytics to avoid showing stale data from previous match
      setAnalytics(null);
    }

    try {
      const data = await getTeamAnalytics(matchId, refresh, controller.signal);
      setAnalytics(data);
      setError(null);
    } catch (err: any) {
      if (err.name === 'CanceledError' || err.name === 'AbortError') {
        return;
      }
      setError(err?.response?.data?.detail || err?.message || 'Failed to load team analytics.');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (selectedMatchId) {
      fetchAnalytics(selectedMatchId);
    } else {
      setAnalytics(null);
      setLoading(false);
      setError(null);
    }

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [selectedMatchId, fetchAnalytics]);

  const handleRefresh = () => {
    if (selectedMatchId) {
      fetchAnalytics(selectedMatchId, true);
    }
  };

  const tabs = [
    { id: 'all', label: 'All Modules' },
    { id: 'overview', label: 'Comparison' },
    { id: 'attacking', label: 'Attacking' },
    { id: 'passing', label: 'Passing' },
    { id: 'defending', label: 'Defending' },
    { id: 'discipline', label: 'Discipline' },
    { id: 'territorial', label: 'Territorial' },
    { id: 'advanced', label: 'Advanced' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Team Analytics"
        subtitle="In-depth comparative team intelligence derived deterministically from StatsBomb event data."
        phase="Phase 4"
        icon={<BarChart3 className="w-6 h-6" />}
      />

      {/* No Match Selected State */}
      {!selectedMatchId && <TeamAnalyticsEmptyState />}

      {/* Loading Skeleton */}
      {selectedMatchId && loading && <TeamAnalyticsLoadingSkeleton />}

      {/* Error State */}
      {selectedMatchId && !loading && error && (
        <div className="p-6 rounded-xl bg-rose-950/40 border border-rose-900/60 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-rose-900/40 border border-rose-500/30 flex items-center justify-center mx-auto text-rose-400">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-100">Analytics Calculation Failed</h3>
            <p className="text-xs text-rose-300 mt-1 max-w-md mx-auto">{error}</p>
          </div>
          <button
            onClick={() => selectedMatchId && fetchAnalytics(selectedMatchId)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-900/60 hover:bg-rose-800/80 text-rose-200 text-xs font-semibold transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Try Again
          </button>
        </div>
      )}

      {/* Loaded Analytics View */}
      {selectedMatchId && !loading && analytics && (
        <div data-testid="team-analytics-dashboard" className="space-y-6">
          {/* Active Match Header */}
          <TeamAnalyticsHeader
            analytics={analytics}
            onRefresh={handleRefresh}
            isRefreshing={isRefreshing}
          />

          {/* Module Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-900/70 border border-emerald-950/40">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-950/60'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Content Panels based on Active Tab */}
          {(activeTab === 'all' || activeTab === 'overview') && (
            <TeamComparisonOverview
              comparison={analytics.comparison}
              homeTeamName={analytics.home_team.team_name}
              awayTeamName={analytics.away_team.team_name}
            />
          )}

          {(activeTab === 'all' || activeTab === 'attacking') && (
            <AttackingAnalytics
              homeAttacking={analytics.home_team.attacking}
              awayAttacking={analytics.away_team.attacking}
              homeTeamName={analytics.home_team.team_name}
              awayTeamName={analytics.away_team.team_name}
            />
          )}

          {(activeTab === 'all' || activeTab === 'passing') && (
            <PassingAnalytics
              homePassing={analytics.home_team.passing}
              awayPassing={analytics.away_team.passing}
              homeTeamName={analytics.home_team.team_name}
              awayTeamName={analytics.away_team.team_name}
            />
          )}

          {(activeTab === 'all' || activeTab === 'defending') && (
            <DefensiveAnalytics
              homeDefending={analytics.home_team.defending}
              awayDefending={analytics.away_team.defending}
              homeTeamName={analytics.home_team.team_name}
              awayTeamName={analytics.away_team.team_name}
            />
          )}

          {(activeTab === 'all' || activeTab === 'discipline') && (
            <DisciplineAnalytics
              homeDiscipline={analytics.home_team.discipline}
              awayDiscipline={analytics.away_team.discipline}
              homeTeamName={analytics.home_team.team_name}
              awayTeamName={analytics.away_team.team_name}
            />
          )}

          {(activeTab === 'all' || activeTab === 'territorial') && (
            <TerritorialAnalytics
              homeTerritorial={analytics.home_team.territorial}
              awayTerritorial={analytics.away_team.territorial}
              homeTeamName={analytics.home_team.team_name}
              awayTeamName={analytics.away_team.team_name}
            />
          )}

          {(activeTab === 'all' || activeTab === 'advanced') && (
            <AdvancedAnalytics
              homeAdvanced={analytics.home_team.advanced}
              awayAdvanced={analytics.away_team.advanced}
              homeTeamName={analytics.home_team.team_name}
              awayTeamName={analytics.away_team.team_name}
            />
          )}

          {/* Provenance & Coverage Panel */}
          <DataCoveragePanel
            coverage={analytics.data_coverage}
            notes={analytics.notes}
          />
        </div>
      )}
    </div>
  );
};
