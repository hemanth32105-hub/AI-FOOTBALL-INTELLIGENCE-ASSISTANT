import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, act, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { MatchProvider } from '../context/MatchContext';
import { useMatch } from '../hooks/useMatch';
import { TeamAnalyticsPage } from '../pages/TeamAnalyticsPage';
import * as api from '../services/api';
import type { TeamAnalyticsOut, MetricStatus } from '../types/teamAnalytics';

// Helper component that allows programmatic match selection inside tests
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
        Select Canada vs Morocco
      </button>
      <button data-testid="test-select-9999999" onClick={() => selectMatch(9999999)}>
        Select Error Match
      </button>
      <button data-testid="test-clear" onClick={() => clearSelectedMatch()}>
        Clear
      </button>
    </div>
  );
};

const createMockMetric = (
  metric: string,
  label: string,
  value: number | null,
  unit?: string,
  numerator?: number,
  denominator?: number,
  status: MetricStatus = 'AVAILABLE'
) => ({
  metric,
  label,
  value,
  unit: unit || null,
  status,
  numerator: numerator ?? null,
  denominator: denominator ?? null,
  methodology: `Calculated from ${metric}`,
  source_fields: ['event.field'],
  notes: null,
});

const mockTeamAnalytics: TeamAnalyticsOut = {
  match_id: 3857276,
  match: {
    match_id: 3857276,
    match_date: '2022-12-01',
    kick_off: '16:00:00.000',
    competition_id: 43,
    competition_name: 'FIFA World Cup',
    season_id: 106,
    season_name: '2022',
    home_team: { team_id: 1833, team_name: 'Canada' },
    away_team: { team_id: 31, team_name: 'Morocco' },
    home_score: 1,
    away_score: 2,
    match_status: 'available',
    match_week: 3,
    competition_stage: { id: 10, name: 'Group Stage' },
    stadium: { id: 1001, name: 'Al Thumama Stadium' },
    has_360: true,
  },
  home_team: {
    team_id: 1833,
    team_name: 'Canada',
    is_home: true,
    attacking: {
      goals: createMockMetric('goals', 'Total Goals', 1, 'goals'),
      open_play_goals: createMockMetric('open_play_goals', 'Open Play Goals', 0, 'goals'),
      penalty_goals: createMockMetric('penalty_goals', 'Penalty Goals', 0, 'goals'),
      own_goals_received: createMockMetric('own_goals_received', 'Own Goals Received', 1, 'goals'),
      total_shots: createMockMetric('total_shots', 'Total Shots Attempted', 5, 'shots'),
      shots_on_target: createMockMetric('shots_on_target', 'Shots on Target', 0, 'shots'),
      shots_off_target: createMockMetric('shots_off_target', 'Shots Off Target', 4, 'shots'),
      blocked_shots: createMockMetric('blocked_shots', 'Blocked Shots', 1, 'shots'),
      saved_shots: createMockMetric('saved_shots', 'Saved Shots', 0, 'shots'),
      xg: createMockMetric('xg', 'Expected Goals (xG)', 1.05, 'xG'),
      xg_per_shot: createMockMetric('xg_per_shot', 'xG per Shot', 0.21, 'xG/shot'),
      shot_conversion_rate: createMockMetric('shot_conversion_rate', 'Shot Conversion Rate', 0.0, '%', 0, 5),
      shot_accuracy_rate: createMockMetric('shot_accuracy_rate', 'Shot Accuracy Rate', 0.0, '%', 0, 5),
    },
    passing: {
      total_passes: createMockMetric('total_passes', 'Total Passes Attempted', 544, 'passes'),
      completed_passes: createMockMetric('completed_passes', 'Completed Passes', 469, 'passes'),
      incomplete_passes: createMockMetric('incomplete_passes', 'Incomplete Passes', 75, 'passes'),
      pass_completion_rate: createMockMetric('pass_completion_rate', 'Pass Completion Rate', 86.2, '%', 469, 544),
      forward_passes: createMockMetric('forward_passes', 'Forward Passes', 198, 'passes'),
      backward_passes: createMockMetric('backward_passes', 'Backward Passes', 88, 'passes'),
      lateral_passes: createMockMetric('lateral_passes', 'Lateral Passes', 258, 'passes'),
      short_passes: createMockMetric('short_passes', 'Short Passes', 133, 'passes'),
      medium_passes: createMockMetric('medium_passes', 'Medium Passes', 319, 'passes'),
      long_passes: createMockMetric('long_passes', 'Long Passes', 92, 'passes'),
      crosses: createMockMetric('crosses', 'Crosses', 14, 'crosses'),
      through_balls: createMockMetric('through_balls', 'Through Balls', 2, 'passes'),
      switches: createMockMetric('switches', 'Switches', 11, 'passes'),
      key_passes: createMockMetric('key_passes', 'Key Passes', 3, 'passes'),
      assists: createMockMetric('assists', 'Assists', 0, 'assists'),
      progressive_passes: createMockMetric('progressive_passes', 'Progressive Passes', 36, 'passes'),
    },
    defending: {
      tackles_attempted: createMockMetric('tackles_attempted', 'Tackles Attempted', 12, 'tackles'),
      tackles_won: createMockMetric('tackles_won', 'Tackles Won', 6, 'tackles'),
      interceptions: createMockMetric('interceptions', 'Interceptions', 8, 'interceptions'),
      clearances: createMockMetric('clearances', 'Clearances', 14, 'clearances'),
      blocks: createMockMetric('blocks', 'Blocks', 5, 'blocks'),
      ball_recoveries: createMockMetric('ball_recoveries', 'Ball Recoveries', 54, 'recoveries'),
      pressures: createMockMetric('pressures', 'Pressures Applied', 142, 'pressures'),
      counterpressures: createMockMetric('counterpressures', 'Counterpressures', 28, 'pressures'),
      ground_duels: createMockMetric('ground_duels', 'Ground Duels', 24, 'duels'),
      aerial_duels_won: createMockMetric('aerial_duels_won', 'Aerial Duels Won', 15, 'headers'),
      aerial_duels_lost: createMockMetric('aerial_duels_lost', 'Aerial Duels Lost', 9, 'headers'),
      aerial_duel_win_rate: createMockMetric('aerial_duel_win_rate', 'Aerial Duel Win Rate', 62.5, '%', 15, 24),
    },
    discipline: {
      fouls_committed: createMockMetric('fouls_committed', 'Fouls Committed', 14, 'fouls'),
      yellow_cards: createMockMetric('yellow_cards', 'Yellow Cards', 2, 'cards'),
      second_yellow_cards: createMockMetric('second_yellow_cards', 'Second Yellow Dismissals', 0, 'cards'),
      straight_red_cards: createMockMetric('straight_red_cards', 'Straight Red Cards', 0, 'cards'),
      total_dismissals: createMockMetric('total_dismissals', 'Total Dismissals', 0, 'cards'),
      offsides: createMockMetric('offsides', 'Offsides Conceded', 2, 'offsides'),
      penalties_conceded: createMockMetric('penalties_conceded', 'Penalties Conceded', 0, 'penalties'),
      penalties_won: createMockMetric('penalties_won', 'Penalties Won', 0, 'penalties'),
    },
    territorial: {
      field_tilt_pct: createMockMetric('field_tilt_pct', 'Field Tilt Share', 63.5, '%', 66, 104),
      final_third_entries: createMockMetric('final_third_entries', 'Final Third Entries', 59, 'entries'),
      final_third_passes: createMockMetric('final_third_passes', 'Final Third Completed Passes', 66, 'passes'),
      final_third_carries: createMockMetric('final_third_carries', 'Final Third Carries', 90, 'carries'),
      progressive_carries: createMockMetric('progressive_carries', 'Progressive Carries', 32, 'carries'),
    },
    advanced: {
      ppda: createMockMetric('ppda', 'PPDA (Pressing Intensity)', 15.57, 'passes/action', 327, 21),
      attack_efficiency: createMockMetric('attack_efficiency', 'Attack Efficiency', null, 'goals/SoT', 1, 0, 'INSUFFICIENT_DATA'),
      xg_difference: createMockMetric('xg_difference', 'Expected Goals Differential', 0.67, 'xG'),
      shot_volume_difference: createMockMetric('shot_volume_difference', 'Shot Volume Differential', -2, 'shots'),
    },
  },
  away_team: {
    team_id: 31,
    team_name: 'Morocco',
    is_home: false,
    attacking: {
      goals: createMockMetric('goals', 'Total Goals', 2, 'goals'),
      open_play_goals: createMockMetric('open_play_goals', 'Open Play Goals', 2, 'goals'),
      penalty_goals: createMockMetric('penalty_goals', 'Penalty Goals', 0, 'goals'),
      own_goals_received: createMockMetric('own_goals_received', 'Own Goals Received', 0, 'goals'),
      total_shots: createMockMetric('total_shots', 'Total Shots Attempted', 7, 'shots'),
      shots_on_target: createMockMetric('shots_on_target', 'Shots on Target', 2, 'shots'),
      shots_off_target: createMockMetric('shots_off_target', 'Shots Off Target', 4, 'shots'),
      blocked_shots: createMockMetric('blocked_shots', 'Blocked Shots', 1, 'shots'),
      saved_shots: createMockMetric('saved_shots', 'Saved Shots', 0, 'shots'),
      xg: createMockMetric('xg', 'Expected Goals (xG)', 0.38, 'xG'),
      xg_per_shot: createMockMetric('xg_per_shot', 'xG per Shot', 0.05, 'xG/shot'),
      shot_conversion_rate: createMockMetric('shot_conversion_rate', 'Shot Conversion Rate', 28.6, '%', 2, 7),
      shot_accuracy_rate: createMockMetric('shot_accuracy_rate', 'Shot Accuracy Rate', 28.6, '%', 2, 7),
    },
    passing: {
      total_passes: createMockMetric('total_passes', 'Total Passes Attempted', 356, 'passes'),
      completed_passes: createMockMetric('completed_passes', 'Completed Passes', 284, 'passes'),
      incomplete_passes: createMockMetric('incomplete_passes', 'Incomplete Passes', 72, 'passes'),
      pass_completion_rate: createMockMetric('pass_completion_rate', 'Pass Completion Rate', 79.8, '%', 284, 356),
      forward_passes: createMockMetric('forward_passes', 'Forward Passes', 134, 'passes'),
      backward_passes: createMockMetric('backward_passes', 'Backward Passes', 52, 'passes'),
      lateral_passes: createMockMetric('lateral_passes', 'Lateral Passes', 170, 'passes'),
      short_passes: createMockMetric('short_passes', 'Short Passes', 94, 'passes'),
      medium_passes: createMockMetric('medium_passes', 'Medium Passes', 188, 'passes'),
      long_passes: createMockMetric('long_passes', 'Long Passes', 74, 'passes'),
      crosses: createMockMetric('crosses', 'Crosses', 6, 'crosses'),
      through_balls: createMockMetric('through_balls', 'Through Balls', 1, 'passes'),
      switches: createMockMetric('switches', 'Switches', 8, 'passes'),
      key_passes: createMockMetric('key_passes', 'Key Passes', 4, 'passes'),
      assists: createMockMetric('assists', 'Assists', 2, 'assists'),
      progressive_passes: createMockMetric('progressive_passes', 'Progressive Passes', 21, 'passes'),
    },
    defending: {
      tackles_attempted: createMockMetric('tackles_attempted', 'Tackles Attempted', 18, 'tackles'),
      tackles_won: createMockMetric('tackles_won', 'Tackles Won', 11, 'tackles'),
      interceptions: createMockMetric('interceptions', 'Interceptions', 14, 'interceptions'),
      clearances: createMockMetric('clearances', 'Clearances', 32, 'clearances'),
      blocks: createMockMetric('blocks', 'Blocks', 7, 'blocks'),
      ball_recoveries: createMockMetric('ball_recoveries', 'Ball Recoveries', 49, 'recoveries'),
      pressures: createMockMetric('pressures', 'Pressures Applied', 168, 'pressures'),
      counterpressures: createMockMetric('counterpressures', 'Counterpressures', 31, 'pressures'),
      ground_duels: createMockMetric('ground_duels', 'Ground Duels', 30, 'duels'),
      aerial_duels_won: createMockMetric('aerial_duels_won', 'Aerial Duels Won', 9, 'headers'),
      aerial_duels_lost: createMockMetric('aerial_duels_lost', 'Aerial Duels Lost', 15, 'headers'),
      aerial_duel_win_rate: createMockMetric('aerial_duel_win_rate', 'Aerial Duel Win Rate', 37.5, '%', 9, 24),
    },
    discipline: {
      fouls_committed: createMockMetric('fouls_committed', 'Fouls Committed', 15, 'fouls'),
      yellow_cards: createMockMetric('yellow_cards', 'Yellow Cards', 1, 'cards'),
      second_yellow_cards: createMockMetric('second_yellow_cards', 'Second Yellow Dismissals', 0, 'cards'),
      straight_red_cards: createMockMetric('straight_red_cards', 'Straight Red Cards', 0, 'cards'),
      total_dismissals: createMockMetric('total_dismissals', 'Total Dismissals', 0, 'cards'),
      offsides: createMockMetric('offsides', 'Offsides Conceded', 3, 'offsides'),
      penalties_conceded: createMockMetric('penalties_conceded', 'Penalties Conceded', 0, 'penalties'),
      penalties_won: createMockMetric('penalties_won', 'Penalties Won', 0, 'penalties'),
    },
    territorial: {
      field_tilt_pct: createMockMetric('field_tilt_pct', 'Field Tilt Share', 36.5, '%', 38, 104),
      final_third_entries: createMockMetric('final_third_entries', 'Final Third Entries', 31, 'entries'),
      final_third_passes: createMockMetric('final_third_passes', 'Final Third Completed Passes', 38, 'passes'),
      final_third_carries: createMockMetric('final_third_carries', 'Final Third Carries', 42, 'carries'),
      progressive_carries: createMockMetric('progressive_carries', 'Progressive Carries', 16, 'carries'),
    },
    advanced: {
      ppda: createMockMetric('ppda', 'PPDA (Pressing Intensity)', 18.50, 'passes/action', 481, 26),
      attack_efficiency: createMockMetric('attack_efficiency', 'Attack Efficiency', 1.0, 'goals/SoT', 2, 2),
      xg_difference: createMockMetric('xg_difference', 'Expected Goals Differential', -0.67, 'xG'),
      shot_volume_difference: createMockMetric('shot_volume_difference', 'Shot Volume Differential', 2, 'shots'),
    },
  },
  comparison: [
    {
      metric: 'goals',
      label: 'Goals',
      home_value: 1,
      away_value: 2,
      home_status: 'AVAILABLE',
      away_status: 'AVAILABLE',
      methodology: 'Total regulation goals',
      higher_is_better: true,
    },
    {
      metric: 'xg',
      label: 'Expected Goals (xG)',
      unit: 'xG',
      home_value: 1.05,
      away_value: 0.38,
      home_status: 'AVAILABLE',
      away_status: 'AVAILABLE',
      methodology: 'StatsBomb xG',
      higher_is_better: true,
    },
    {
      metric: 'field_tilt_pct',
      label: 'Field Tilt Share',
      unit: '%',
      home_value: 63.5,
      away_value: 36.5,
      home_status: 'AVAILABLE',
      away_status: 'AVAILABLE',
      methodology: 'Share of final-third completed passes',
      higher_is_better: true,
    },
    {
      metric: 'ppda',
      label: 'PPDA (Pressing Intensity)',
      unit: 'passes/action',
      home_value: 15.57,
      away_value: 18.5,
      home_status: 'AVAILABLE',
      away_status: 'AVAILABLE',
      methodology: 'Opponent passes per defensive action',
      higher_is_better: false,
    },
  ],
  data_coverage: {
    total_events: 3388,
    events_with_team: 3386,
    events_with_location: 3330,
    location_coverage_pct: 98.3,
    xg_coverage_status: 'AVAILABLE',
    coordinate_reference: 'StatsBomb unitless 120 x 80 continuous pitch grid',
    notes: 'Regulation and Extra Time only',
  },
  notes: [
    'Match ID 3857276: Canada vs Morocco',
    'Coordinate system: StatsBomb unitless 120 x 80 pitch grid.',
    'Possession percentage: Not provided directly; field tilt and pass counts provided.',
  ],
  generated_at: '2026-11-20T16:30:00Z',
};

describe('TeamAnalyticsPage Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(api, 'getMatchDetails').mockResolvedValue(mockTeamAnalytics.match);
    vi.spyOn(api, 'getMatchAvailability').mockResolvedValue({
      match_id: 3857276,
      metadata: 'AVAILABLE',
      events: 'AVAILABLE',
      lineups: 'AVAILABLE',
      three_sixty: 'AVAILABLE',
    });
    vi.spyOn(api, 'getMatchStatistics').mockResolvedValue({} as any);
    vi.spyOn(api, 'getMatchLineups').mockResolvedValue([]);
    vi.spyOn(api, 'getMatchEvents').mockResolvedValue({ match_id: 3857276, total_events: 0, filtered_events: 0, limit: 100, offset: 0, events: [] });
    vi.spyOn(api, 'getTeamAnalytics').mockResolvedValue(mockTeamAnalytics);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders empty state when no match is active in MatchContext', () => {
    render(
      <BrowserRouter>
        <MatchProvider>
          <TeamAnalyticsPage />
        </MatchProvider>
      </BrowserRouter>
    );

    const emptyState = screen.getByTestId('team-analytics-empty-state');
    expect(emptyState).toBeTruthy();
    expect(emptyState.textContent).toContain('No Active Match Selected');
    expect(emptyState.textContent).toContain('Go to Match Centre');
  });

  it('renders loading skeleton while fetching team analytics', async () => {
    // Delay promise resolution
    let resolvePromise: (value: any) => void;
    vi.spyOn(api, 'getTeamAnalytics').mockImplementation(() => new Promise((resolve) => {
      resolvePromise = resolve;
    }));

    render(
      <BrowserRouter>
        <MatchProvider>
          <MatchSelectorHelper initialMatchId={3857276} />
          <TeamAnalyticsPage />
        </MatchProvider>
      </BrowserRouter>
    );

    expect(screen.getByTestId('team-analytics-loading-skeleton')).toBeTruthy();

    await act(async () => {
      resolvePromise!(mockTeamAnalytics);
    });

    await waitFor(() => {
      expect(screen.queryByTestId('team-analytics-loading-skeleton')).toBeNull();
      expect(screen.getByTestId('team-analytics-dashboard')).toBeTruthy();
    });
  });

  it('renders complete dashboard with all sections for selected match', async () => {
    render(
      <BrowserRouter>
        <MatchProvider>
          <MatchSelectorHelper initialMatchId={3857276} />
          <TeamAnalyticsPage />
        </MatchProvider>
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('team-analytics-dashboard')).toBeTruthy();
    });

    const dashboard = screen.getByTestId('team-analytics-dashboard');
    expect(dashboard.textContent).toContain('Canada');
    expect(dashboard.textContent).toContain('Morocco');
    expect(dashboard.textContent).toContain('1 : 2');
    expect(dashboard.textContent).toContain('FIFA World Cup');
    expect(dashboard.textContent).toContain('3,388');
    expect(dashboard.textContent).toContain('xG Verified');

    // Module headings
    expect(dashboard.textContent).toContain('Tactical Comparison Overview');
    expect(dashboard.textContent).toContain('Attacking & Shot Analytics');
    expect(dashboard.textContent).toContain('Passing & Circulation Dynamics');
    expect(dashboard.textContent).toContain('Defensive Actions & Duel Dominance');
    expect(dashboard.textContent).toContain('Discipline & Infractions');
    expect(dashboard.textContent).toContain('Territorial Dominance & Spatial Progression');
    expect(dashboard.textContent).toContain('Advanced Tactical & Pressing Metrics');
    expect(dashboard.textContent).toContain('Data Coverage & Mathematical Provenance');
  });

  it('filters active modules when clicking navigation tabs', async () => {
    render(
      <BrowserRouter>
        <MatchProvider>
          <MatchSelectorHelper initialMatchId={3857276} />
          <TeamAnalyticsPage />
        </MatchProvider>
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('team-analytics-dashboard')).toBeTruthy();
    });

    // Click on "Attacking" tab
    const attackingTab = screen.getByRole('button', { name: 'Attacking' });
    fireEvent.click(attackingTab);

    // Attacking should be visible, Passing should not be visible
    const dashboard = screen.getByTestId('team-analytics-dashboard');
    expect(dashboard.textContent).toContain('Attacking & Shot Analytics');
    expect(dashboard.textContent).not.toContain('Passing & Circulation Dynamics');
    expect(dashboard.textContent).not.toContain('Tactical Comparison Overview');

    // Click on "All Modules" tab
    const allTab = screen.getByRole('button', { name: 'All Modules' });
    fireEvent.click(allTab);

    // Both should be visible
    expect(dashboard.textContent).toContain('Attacking & Shot Analytics');
    expect(dashboard.textContent).toContain('Passing & Circulation Dynamics');
  });

  it('handles error state properly and provides retry button', async () => {
    vi.spyOn(api, 'getTeamAnalytics').mockRejectedValueOnce(new Error('StatsBomb API timeout'));

    render(
      <BrowserRouter>
        <MatchProvider>
          <MatchSelectorHelper initialMatchId={9999999} />
          <TeamAnalyticsPage />
        </MatchProvider>
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Analytics Calculation Failed')).toBeTruthy();
      expect(screen.getByText('StatsBomb API timeout')).toBeTruthy();
      expect(screen.getByRole('button', { name: /try again/i })).toBeTruthy();
    });
  });

  it('purges previous analytics and resets state when match changes or is cleared', async () => {
    render(
      <BrowserRouter>
        <MatchProvider>
          <MatchSelectorHelper initialMatchId={3857276} />
          <TeamAnalyticsPage />
        </MatchProvider>
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('team-analytics-dashboard')).toBeTruthy();
    });

    // Clear match
    const clearBtn = screen.getByTestId('test-clear');
    fireEvent.click(clearBtn);

    await waitFor(() => {
      expect(screen.queryByTestId('team-analytics-dashboard')).toBeNull();
      expect(screen.getByTestId('team-analytics-empty-state')).toBeTruthy();
    });
  });
});
