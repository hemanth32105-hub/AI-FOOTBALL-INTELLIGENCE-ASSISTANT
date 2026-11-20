import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, act, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { MatchProvider } from '../context/MatchContext';
import { useMatch } from '../hooks/useMatch';
import { PlayerAnalyticsPage } from '../pages/PlayerAnalyticsPage';
import * as api from '../services/api';
import type {
  MatchPlayerListOut,
  PlayerAnalyticsOut,
  PlayerComparisonOut,
} from '../types/playerAnalytics';

// Helper component to programmatically set active match inside MatchContext
const MatchSelectorHelper: React.FC<{ initialMatchId?: number | null }> = ({ initialMatchId }) => {
  const { selectMatch, clearSelectedMatch } = useMatch();

  React.useEffect(() => {
    if (initialMatchId) {
      selectMatch(initialMatchId);
    }
  }, [initialMatchId, selectMatch]);

  return (
    <div className="hidden">
      <button data-testid="test-select-3857276" onClick={() => selectMatch(3857276)}>
        Select Match 3857276
      </button>
      <button data-testid="test-select-3869685" onClick={() => selectMatch(3869685)}>
        Select Match 3869685
      </button>
      <button data-testid="test-clear" onClick={() => clearSelectedMatch()}>
        Clear
      </button>
    </div>
  );
};

// Mock data fixtures
const mockRoster: MatchPlayerListOut = {
  match_id: 3857276,
  home_team_id: 788,
  home_team_name: 'Morocco',
  away_team_id: 1833,
  away_team_name: 'Canada',
  home_players: [
    {
      player_id: 5237,
      player_name: 'Hakim Ziyech',
      player_nickname: null,
      team_id: 788,
      team_name: 'Morocco',
      jersey_number: 7,
      position_id: 17,
      position_name: 'Right Wing',
      role: 'winger',
      is_starter: true,
      appearance_status: 'STARTER',
      minutes_played: 76,
      sub_in_minute: null,
      sub_out_minute: 75,
      event_count: 151,
    },
    {
      player_id: 5245,
      player_name: 'Achraf Hakimi Mouh',
      player_nickname: 'Achraf Hakimi',
      team_id: 788,
      team_name: 'Morocco',
      jersey_number: 2,
      position_id: 2,
      position_name: 'Right Back',
      role: 'full_back',
      is_starter: true,
      appearance_status: 'STARTER',
      minutes_played: 85,
      sub_in_minute: null,
      sub_out_minute: 85,
      event_count: 120,
    },
    {
      player_id: 6785,
      player_name: 'Yassine Bounou',
      player_nickname: 'Bono',
      team_id: 788,
      team_name: 'Morocco',
      jersey_number: 1,
      position_id: 1,
      position_name: 'Goalkeeper',
      role: 'goalkeeper',
      is_starter: true,
      appearance_status: 'STARTER',
      minutes_played: 90,
      sub_in_minute: null,
      sub_out_minute: null,
      event_count: 45,
    },
  ],
  away_players: [
    {
      player_id: 5501,
      player_name: 'Alphonso Davies',
      player_nickname: null,
      team_id: 1833,
      team_name: 'Canada',
      jersey_number: 19,
      position_id: 16,
      position_name: 'Left Wing',
      role: 'winger',
      is_starter: true,
      appearance_status: 'STARTER',
      minutes_played: 90,
      sub_in_minute: null,
      sub_out_minute: null,
      event_count: 85,
    },
    {
      player_id: 5502,
      player_name: 'Milan Borjan',
      player_nickname: null,
      team_id: 1833,
      team_name: 'Canada',
      jersey_number: 18,
      position_id: 1,
      position_name: 'Goalkeeper',
      role: 'goalkeeper',
      is_starter: true,
      appearance_status: 'STARTER',
      minutes_played: 90,
      sub_in_minute: null,
      sub_out_minute: null,
      event_count: 32,
    },
  ],
  metadata: { total_players: 5 },
};

const mockZiyechAnalytics: PlayerAnalyticsOut = {
  match_id: 3857276,
  participation: {
    player_id: 5237,
    player_name: 'Hakim Ziyech',
    player_nickname: null,
    team_id: 788,
    team_name: 'Morocco',
    jersey_number: 7,
    position_id: 17,
    position_name: 'Right Wing',
    role: 'winger',
    is_starter: true,
    appearance_status: 'STARTER',
    minutes_played: 76,
    sub_in_minute: null,
    sub_out_minute: 75,
    event_count: 151,
  },
  attacking: {
    goals: { metric: 'goals', label: 'Goals', value: 1.0, status: 'AVAILABLE', methodology: 'Open play and penalty goals', source_fields: [] },
    open_play_goals: { metric: 'open_play_goals', label: 'Open Play Goals', value: 1.0, status: 'AVAILABLE', methodology: 'Open play goals', source_fields: [] },
    penalty_goals: { metric: 'penalty_goals', label: 'Penalty Goals', value: 0.0, status: 'AVAILABLE', methodology: 'Penalty goals', source_fields: [] },
    assists: { metric: 'assists', label: 'Assists', value: 0.0, status: 'AVAILABLE', methodology: 'Assists', source_fields: [] },
    total_shots: { metric: 'total_shots', label: 'Total Shots', value: 2.0, status: 'AVAILABLE', methodology: 'Total shots', source_fields: [] },
    shots_on_target: { metric: 'shots_on_target', label: 'Shots on Target', value: 1.0, status: 'AVAILABLE', methodology: 'Shots on target', source_fields: [] },
    shots_off_target: { metric: 'shots_off_target', label: 'Shots off Target', value: 1.0, status: 'AVAILABLE', methodology: 'Shots off target', source_fields: [] },
    blocked_shots: { metric: 'blocked_shots', label: 'Blocked Shots', value: 0.0, status: 'AVAILABLE', methodology: 'Blocked shots', source_fields: [] },
    xg: { metric: 'xg', label: 'Expected Goals (xG)', value: 0.05, status: 'AVAILABLE', methodology: 'Sum of shot xG', source_fields: [] },
    xg_per_shot: { metric: 'xg_per_shot', label: 'xG per Shot', value: 0.025, status: 'AVAILABLE', methodology: 'xG / shots', source_fields: [] },
    goals_minus_xg: { metric: 'goals_minus_xg', label: 'Goals - xG', value: 0.95, status: 'AVAILABLE', methodology: 'Goals minus xG', source_fields: [] },
    shot_conversion_rate: { metric: 'shot_conversion_rate', label: 'Shot Conversion %', value: 50.0, unit: '%', status: 'AVAILABLE', methodology: 'Goals / shots', source_fields: [] },
    shot_accuracy_rate: { metric: 'shot_accuracy_rate', label: 'Shot Accuracy %', value: 50.0, unit: '%', status: 'AVAILABLE', methodology: 'Shots on target / total', source_fields: [] },
    key_passes: { metric: 'key_passes', label: 'Key Passes', value: 0.0, status: 'AVAILABLE', methodology: 'Passes leading directly to shots', source_fields: [] },
    successful_carries: { metric: 'successful_carries', label: 'Carries', value: 14.0, status: 'AVAILABLE', methodology: 'Ball carries', source_fields: [] },
    progressive_carries: { metric: 'progressive_carries', label: 'Progressive Carries', value: 4.0, status: 'AVAILABLE', methodology: 'Progressive carries', source_fields: [] },
    crosses: { metric: 'crosses', label: 'Crosses', value: 3.0, status: 'AVAILABLE', methodology: 'Crosses', source_fields: [] },
    successful_crosses: { metric: 'successful_crosses', label: 'Successful Crosses', value: 1.0, status: 'AVAILABLE', methodology: 'Completed crosses', source_fields: [] },
    through_balls: { metric: 'through_balls', label: 'Through Balls', value: 0.0, status: 'AVAILABLE', methodology: 'Through balls', source_fields: [] },
  },
  passing: {
    total_passes: { metric: 'total_passes', label: 'Total Passes', value: 40.0, status: 'AVAILABLE', methodology: 'Pass attempts', source_fields: [] },
    completed_passes: { metric: 'completed_passes', label: 'Completed Passes', value: 26.0, status: 'AVAILABLE', methodology: 'Passes completed', source_fields: [] },
    incomplete_passes: { metric: 'incomplete_passes', label: 'Incomplete Passes', value: 14.0, status: 'AVAILABLE', methodology: 'Incomplete passes', source_fields: [] },
    pass_completion_rate: { metric: 'pass_completion_rate', label: 'Pass Completion %', value: 65.0, unit: '%', status: 'AVAILABLE', methodology: 'Completed / Total', source_fields: [] },
    key_passes: { metric: 'key_passes', label: 'Key Passes', value: 0.0, status: 'AVAILABLE', methodology: 'Key passes', source_fields: [] },
    progressive_passes: { metric: 'progressive_passes', label: 'Progressive Passes', value: 3.0, status: 'AVAILABLE', methodology: 'Progressive passes', source_fields: [] },
    forward_passes: { metric: 'forward_passes', label: 'Forward Passes', value: 18.0, status: 'AVAILABLE', methodology: 'Forward passes', source_fields: [] },
    backward_passes: { metric: 'backward_passes', label: 'Backward Passes', value: 8.0, status: 'AVAILABLE', methodology: 'Backward passes', source_fields: [] },
    lateral_passes: { metric: 'lateral_passes', label: 'Lateral Passes', value: 14.0, status: 'AVAILABLE', methodology: 'Lateral passes', source_fields: [] },
    through_balls: { metric: 'through_balls', label: 'Through Balls', value: 0.0, status: 'AVAILABLE', methodology: 'Through balls', source_fields: [] },
    crosses: { metric: 'crosses', label: 'Crosses', value: 3.0, status: 'AVAILABLE', methodology: 'Crosses', source_fields: [] },
    switches: { metric: 'switches', label: 'Switches', value: 2.0, status: 'AVAILABLE', methodology: 'Switches of play', source_fields: [] },
    passes_into_final_third: { metric: 'passes_into_final_third', label: 'Passes into Final Third', value: 4.0, status: 'AVAILABLE', methodology: 'Final third entries', source_fields: [] },
    passes_into_penalty_area: { metric: 'passes_into_penalty_area', label: 'Passes into Box', value: 1.0, status: 'AVAILABLE', methodology: 'Box entries', source_fields: [] },
    passes_received: { metric: 'passes_received', label: 'Passes Received', value: 35.0, status: 'AVAILABLE', methodology: 'Passes received', source_fields: [] },
  },
  defensive: {
    tackles: { metric: 'tackles', label: 'Tackles', value: 3.0, status: 'AVAILABLE', methodology: 'Tackle attempts', source_fields: [] },
    successful_tackles: { metric: 'successful_tackles', label: 'Tackles Won', value: 2.0, status: 'AVAILABLE', methodology: 'Won tackles', source_fields: [] },
    interceptions: { metric: 'interceptions', label: 'Interceptions', value: 1.0, status: 'AVAILABLE', methodology: 'Interceptions', source_fields: [] },
    clearances: { metric: 'clearances', label: 'Clearances', value: 0.0, status: 'AVAILABLE', methodology: 'Clearances', source_fields: [] },
    ball_recoveries: { metric: 'ball_recoveries', label: 'Ball Recoveries', value: 4.0, status: 'AVAILABLE', methodology: 'Recoveries', source_fields: [] },
    blocks: { metric: 'blocks', label: 'Blocks', value: 0.0, status: 'AVAILABLE', methodology: 'Blocks', source_fields: [] },
    pressures: { metric: 'pressures', label: 'Pressures', value: 18.0, status: 'AVAILABLE', methodology: 'Pressures', source_fields: [] },
    counterpressures: { metric: 'counterpressures', label: 'Counterpressures', value: 3.0, status: 'AVAILABLE', methodology: 'Counterpressures', source_fields: [] },
    fouls_committed: { metric: 'fouls_committed', label: 'Fouls Committed', value: 1.0, status: 'AVAILABLE', methodology: 'Fouls', source_fields: [] },
    ground_duels_contested: { metric: 'ground_duels_contested', label: 'Ground Duels', value: 5.0, status: 'AVAILABLE', methodology: 'Ground duels', source_fields: [] },
    ground_duels_won: { metric: 'ground_duels_won', label: 'Ground Duels Won', value: 3.0, status: 'AVAILABLE', methodology: 'Duels won', source_fields: [] },
    aerial_duels_contested: { metric: 'aerial_duels_contested', label: 'Aerial Duels', value: 1.0, status: 'AVAILABLE', methodology: 'Aerial duels', source_fields: [] },
    aerial_duels_won: { metric: 'aerial_duels_won', label: 'Aerial Duels Won', value: 0.0, status: 'AVAILABLE', methodology: 'Aerials won', source_fields: [] },
    aerial_duel_win_rate: { metric: 'aerial_duel_win_rate', label: 'Aerial Win %', value: 0.0, unit: '%', status: 'AVAILABLE', methodology: 'Aerial win rate', source_fields: [] },
  },
  discipline: {
    yellow_cards: { metric: 'yellow_cards', label: 'Yellow Cards', value: 0.0, status: 'AVAILABLE', methodology: 'Yellow cards', source_fields: [] },
    second_yellow_red_cards: { metric: 'second_yellow_red_cards', label: 'Second Yellows', value: 0.0, status: 'AVAILABLE', methodology: 'Second yellows', source_fields: [] },
    straight_red_cards: { metric: 'straight_red_cards', label: 'Straight Red Cards', value: 0.0, status: 'AVAILABLE', methodology: 'Straight reds', source_fields: [] },
    total_dismissals: { metric: 'total_dismissals', label: 'Total Red Cards', value: 0.0, status: 'AVAILABLE', methodology: 'Dismissals', source_fields: [] },
    fouls_committed: { metric: 'fouls_committed', label: 'Fouls Committed', value: 1.0, status: 'AVAILABLE', methodology: 'Fouls committed', source_fields: [] },
    fouls_won: { metric: 'fouls_won', label: 'Fouls Won', value: 2.0, status: 'AVAILABLE', methodology: 'Fouls won', source_fields: [] },
    offsides: { metric: 'offsides', label: 'Offsides', value: 0.0, status: 'AVAILABLE', methodology: 'Offsides', source_fields: [] },
    penalties_conceded: { metric: 'penalties_conceded', label: 'Penalties Conceded', value: 0.0, status: 'AVAILABLE', methodology: 'Penalties conceded', source_fields: [] },
    penalties_won: { metric: 'penalties_won', label: 'Penalties Won', value: 0.0, status: 'AVAILABLE', methodology: 'Penalties won', source_fields: [] },
  },
  goalkeeping: null,
  per_90: {
    minutes_basis: 76,
    is_statistically_reliable: true,
    goals_per_90: { metric: 'goals_per_90', label: 'Goals / 90', value: 1.18, status: 'AVAILABLE', numerator: 1.0, denominator: 76.0, methodology: '(Goals / 76) * 90', source_fields: [] },
    assists_per_90: { metric: 'assists_per_90', label: 'Assists / 90', value: 0.0, status: 'AVAILABLE', numerator: 0.0, denominator: 76.0, methodology: '(Assists / 76) * 90', source_fields: [] },
    shots_per_90: { metric: 'shots_per_90', label: 'Shots / 90', value: 2.37, status: 'AVAILABLE', numerator: 2.0, denominator: 76.0, methodology: '(Shots / 76) * 90', source_fields: [] },
    xg_per_90: { metric: 'xg_per_90', label: 'xG / 90', value: 0.06, status: 'AVAILABLE', numerator: 0.05, denominator: 76.0, methodology: '(xG / 76) * 90', source_fields: [] },
    key_passes_per_90: { metric: 'key_passes_per_90', label: 'Key Passes / 90', value: 0.0, status: 'AVAILABLE', numerator: 0.0, denominator: 76.0, methodology: '(Key Passes / 76) * 90', source_fields: [] },
    total_passes_per_90: { metric: 'total_passes_per_90', label: 'Passes / 90', value: 47.37, status: 'AVAILABLE', numerator: 40.0, denominator: 76.0, methodology: '(Passes / 76) * 90', source_fields: [] },
    completed_passes_per_90: { metric: 'completed_passes_per_90', label: 'Completed Passes / 90', value: 30.79, status: 'AVAILABLE', numerator: 26.0, denominator: 76.0, methodology: '(Completed / 76) * 90', source_fields: [] },
    tackles_per_90: { metric: 'tackles_per_90', label: 'Tackles / 90', value: 3.55, status: 'AVAILABLE', numerator: 3.0, denominator: 76.0, methodology: '(Tackles / 76) * 90', source_fields: [] },
    interceptions_per_90: { metric: 'interceptions_per_90', label: 'Interceptions / 90', value: 1.18, status: 'AVAILABLE', numerator: 1.0, denominator: 76.0, methodology: '(Interceptions / 76) * 90', source_fields: [] },
    ball_recoveries_per_90: { metric: 'ball_recoveries_per_90', label: 'Recoveries / 90', value: 4.74, status: 'AVAILABLE', numerator: 4.0, denominator: 76.0, methodology: '(Recoveries / 76) * 90', source_fields: [] },
    pressures_per_90: { metric: 'pressures_per_90', label: 'Pressures / 90', value: 21.32, status: 'AVAILABLE', numerator: 18.0, denominator: 76.0, methodology: '(Pressures / 76) * 90', source_fields: [] },
  },
  rating: {
    player_id: 5237,
    player_name: 'Hakim Ziyech',
    role: 'winger',
    overall_rating: 7.9,
    confidence: 'HIGH',
    status: 'AVAILABLE',
    minutes_played: 76,
    components: [
      { name: 'Attacking', score: 7.8, weight: 0.4, weighted_score: 3.12 },
      { name: 'Progression', score: 9.0, weight: 0.25, weighted_score: 2.25 },
      { name: 'Passing', score: 7.1, weight: 0.2, weighted_score: 1.42 },
      { name: 'Defending', score: 9.8, weight: 0.05, weighted_score: 0.49 },
      { name: 'Discipline', score: 6.0, weight: 0.1, weighted_score: 0.60 },
    ],
    key_contributions: [
      { metric_label: 'Goals Scored', value: 1.0, impact: 'POSITIVE', delta: 1.5, reason: '+1.5 for 1 goal(s)' },
      { metric_label: 'Tackles Won', value: 2.0, impact: 'POSITIVE', delta: 1.0, reason: '+1.0 for winning 2 tackles' },
    ],
    methodology: 'Deterministic role-weighted formula for winger.',
    limitations: null,
  },
  metadata: { match_id: 3857276, player_id: 5237 },
};

const mockComparisonData: PlayerComparisonOut = {
  match_id: 3857276,
  player_1: mockZiyechAnalytics,
  player_2: {
    ...mockZiyechAnalytics,
    participation: {
      ...mockZiyechAnalytics.participation,
      player_id: 5501,
      player_name: 'Alphonso Davies',
      team_name: 'Canada',
    },
    rating: {
      ...mockZiyechAnalytics.rating,
      player_id: 5501,
      player_name: 'Alphonso Davies',
      overall_rating: 7.2,
    },
  },
  is_compatible_roles: true,
  compatibility_note: null,
  radar_metrics: [
    { metric: 'scoring', label: 'Scoring (xG)', player_1_raw: 0.05, player_2_raw: 0.02, player_1_norm: 50.0, player_2_norm: 20.0, unit: 'xG' },
    { metric: 'passing', label: 'Passing Acc', player_1_raw: 65.0, player_2_raw: 75.0, player_1_norm: 65.0, player_2_norm: 75.0, unit: '%' },
    { metric: 'creation', label: 'Shot Creation', player_1_raw: 0.0, player_2_raw: 1.0, player_1_norm: 0.0, player_2_norm: 50.0, unit: 'KP' },
    { metric: 'defending', label: 'Defensive Actions', player_1_raw: 3.0, player_2_raw: 4.0, player_1_norm: 60.0, player_2_norm: 80.0, unit: 'tackles' },
    { metric: 'progression', label: 'Ball Progression', player_1_raw: 7.0, player_2_raw: 8.0, player_1_norm: 70.0, player_2_norm: 80.0, unit: 'carries+passes' },
    { metric: 'discipline', label: 'Discipline', player_1_raw: 100.0, player_2_raw: 100.0, player_1_norm: 100.0, player_2_norm: 100.0, unit: 'pts' },
  ],
  metadata: {},
};

describe('PlayerAnalyticsPage Integration Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(api, 'checkBackendHealth').mockResolvedValue({
      status: 'healthy',
      app: 'AI Football Intelligence API',
      version: '2.0.0',
      environment: 'development',
      timestamp: new Date().toISOString(),
      system: { python_version: '3.12.0', platform: 'win32', api_prefix: '/api' },
    });
    vi.spyOn(api, 'getMatchDetails').mockResolvedValue({
      match_id: 3857276,
      match_date: '2022-12-01',
      competition_id: 43,
      competition_name: 'FIFA World Cup',
      season_id: 106,
      season_name: '2022',
      home_team: { team_id: 788, team_name: 'Morocco' },
      away_team: { team_id: 1833, team_name: 'Canada' },
      home_score: 2,
      away_score: 1,
      has_360: true,
    } as any);
    vi.spyOn(api, 'getMatchAvailability').mockResolvedValue({
      match_id: 3857276,
      metadata: 'AVAILABLE',
      events: 'AVAILABLE',
      lineups: 'AVAILABLE',
      three_sixty: 'AVAILABLE',
    } as any);
    vi.spyOn(api, 'getMatchStatistics').mockResolvedValue({} as any);
    vi.spyOn(api, 'getMatchLineups').mockResolvedValue([]);
    vi.spyOn(api, 'getMatchEvents').mockResolvedValue({ match_id: 3857276, total_events: 0, filtered_events: 0, limit: 100, offset: 0, events: [] });

    vi.spyOn(api, 'getMatchPlayers').mockResolvedValue(mockRoster);
    vi.spyOn(api, 'getPlayerAnalytics').mockResolvedValue(mockZiyechAnalytics);
    vi.spyOn(api, 'comparePlayers').mockResolvedValue(mockComparisonData);
    vi.spyOn(api, 'getHeatmap').mockResolvedValue({
      match_id: 3857276,
      category: 'all',
      total_events: 151,
      max_cell_count: 12,
      grid_cols: 12,
      grid_rows: 8,
      cell_width: 10,
      cell_height: 10,
      cells: [],
      metadata: {},
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const renderPage = (initialMatchId: number | null = null) => {
    return render(
      <BrowserRouter>
        <MatchProvider>
          <MatchSelectorHelper initialMatchId={initialMatchId} />
          <PlayerAnalyticsPage />
        </MatchProvider>
      </BrowserRouter>
    );
  };

  it('renders empty state when no match is selected', async () => {
    renderPage(null);

    await waitFor(() => {
      expect(screen.getByText('No Match Selected')).toBeTruthy();
      expect(
        screen.getByText(
          'Please select a match from the Match Centre to view player profiles, performance ratings, and comparative telemetry.'
        )
      ).toBeTruthy();
    });
  });

  it('fetches roster and displays squad players when match is selected', async () => {
    renderPage(3857276);

    await waitFor(() => {
      expect(api.getMatchPlayers).toHaveBeenCalledWith(3857276, expect.any(AbortSignal));
    });

    await waitFor(() => {
      expect(screen.getByText('Morocco vs Canada — Individual player performance telemetry & ratings.')).toBeTruthy();
      expect(screen.getAllByText('Canada')[0]).toBeTruthy();
      expect(screen.getAllByText('Morocco')[0]).toBeTruthy();
      expect(screen.getAllByText('Hakim Ziyech')[0]).toBeTruthy();
    });
  });

  it('displays player profile header and performance rating for selected player', async () => {
    renderPage(3857276);

    await waitFor(() => {
      expect(screen.getAllByText('Hakim Ziyech')[0]).toBeTruthy();
      expect(screen.getAllByText('7.9')[0]).toBeTruthy();
      expect(screen.getByText("76' played (off 75')")).toBeTruthy();
    });
  });

  it('allows switching to Detailed Metrics sub-tab and displays categories', async () => {
    renderPage(3857276);

    await waitFor(() => {
      expect(screen.getByText('Detailed Metrics')).toBeTruthy();
    });

    const metricsTab = screen.getByText('Detailed Metrics');
    await act(async () => {
      fireEvent.click(metricsTab);
    });

    await waitFor(() => {
      expect(screen.getByText('Attacking')).toBeTruthy();
      expect(screen.getByText('Passing & Creation')).toBeTruthy();
      expect(screen.getByText('Defending')).toBeTruthy();
      expect(screen.getByText('Discipline & Duels')).toBeTruthy();
    });
  });

  it('allows switching to Performance Rating sub-tab and shows role weights and contributions', async () => {
    renderPage(3857276);

    await waitFor(() => {
      expect(screen.getAllByText('Performance Rating')[0]).toBeTruthy();
    });

    const ratingTabButtons = screen.getAllByText('Performance Rating');
    const tabBtn = ratingTabButtons.find((el) => el.closest('button'))?.closest('button') || ratingTabButtons[0];
    await act(async () => {
      fireEvent.click(tabBtn);
    });

    await waitFor(() => {
      expect(screen.getByText('Deterministic Performance Rating')).toBeTruthy();
      expect(screen.getByText('Role Weighted Components')).toBeTruthy();
      expect(screen.getByText('Goals Scored:')).toBeTruthy();
    });
  });

  it('allows switching to Head-to-Head Comparison sub-tab and loads comparison radar', async () => {
    renderPage(3857276);

    await waitFor(() => {
      expect(screen.getByText('Head-to-Head Comparison')).toBeTruthy();
    });

    const compTab = screen.getByText('Head-to-Head Comparison');
    await act(async () => {
      fireEvent.click(compTab);
    });

    await waitFor(() => {
      expect(api.comparePlayers).toHaveBeenCalled();
      expect(screen.getByText('Multi-Dimensional Tactical Radar')).toBeTruthy();
      expect(screen.getByText('Compatible Tactical Roles (winger vs winger)')).toBeTruthy();
    });
  });

  it('synchronously clears state and cancels in-flight queries when active match is cleared', async () => {
    renderPage(3857276);

    await waitFor(() => {
      expect(screen.getAllByText('Hakim Ziyech')[0]).toBeTruthy();
    });

    const clearBtn = screen.getByTestId('test-clear');
    await act(async () => {
      fireEvent.click(clearBtn);
    });

    await waitFor(() => {
      expect(screen.getByText('No Match Selected')).toBeTruthy();
      expect(screen.queryAllByText('Hakim Ziyech').length).toBe(0);
    });
  });

  it('handles API errors gracefully when roster fetch fails', async () => {
    vi.spyOn(api, 'getMatchPlayers').mockRejectedValueOnce(new Error('StatsBomb upstream timeout'));

    renderPage(3857276);

    await waitFor(() => {
      expect(screen.getByText('Failed to Load Roster')).toBeTruthy();
      expect(screen.getByText('StatsBomb upstream timeout')).toBeTruthy();
    });
  });
});
