import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, act, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { MatchProvider } from '../context/MatchContext';
import { useMatch } from '../hooks/useMatch';
import { TacticalVizPage } from '../pages/TacticalVizPage';
import * as api from '../services/api';
import type {
  ShotMapOut,
  HeatmapOut,
  PassingNetworkOut,
  TacticalFormationsOut,
  EventDistributionOut,
} from '../types/tactical';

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
        Select Match
      </button>
      <button data-testid="test-clear" onClick={() => clearSelectedMatch()}>
        Clear
      </button>
    </div>
  );
};

// Mock data fixtures
const mockShotMap: ShotMapOut = {
  match_id: 3857276,
  shots: [
    {
      id: 'shot-1',
      index: 10,
      minute: 4,
      second: 15,
      period: 1,
      team_id: 788,
      team_name: 'Morocco',
      player_id: 555,
      player_name: 'Hakim Ziyech',
      x: 88.5,
      y: 42.0,
      end_x: 120.0,
      end_y: 40.0,
      end_z: 1.5,
      xg: 0.65,
      outcome: 'Goal',
      type: 'Open Play',
      body_part: 'Left Foot',
      technique: 'Lob',
      is_goal: true,
      is_penalty_shootout: false,
    },
    {
      id: 'shot-2',
      index: 45,
      minute: 23,
      second: 30,
      period: 1,
      team_id: 788,
      team_name: 'Morocco',
      player_id: 556,
      player_name: 'Youssef En-Nesyri',
      x: 105.0,
      y: 38.0,
      end_x: 120.0,
      end_y: 39.5,
      end_z: 0.2,
      xg: 0.38,
      outcome: 'Goal',
      type: 'Open Play',
      body_part: 'Right Foot',
      technique: 'Normal',
      is_goal: true,
      is_penalty_shootout: false,
    },
    {
      id: 'shot-3',
      index: 80,
      minute: 71,
      second: 10,
      period: 2,
      team_id: 1833,
      team_name: 'Canada',
      player_id: 777,
      player_name: 'Atiba Hutchinson',
      x: 114.0,
      y: 40.0,
      end_x: 120.0,
      end_y: 40.0,
      end_z: 2.6,
      xg: 0.42,
      outcome: 'Post',
      type: 'Corner',
      body_part: 'Head',
      technique: 'Normal',
      is_goal: false,
      is_penalty_shootout: false,
    },
  ],
  summary: {
    total_shots: 3,
    goals: 2,
    total_xg: 1.45,
    avg_xg: 0.483,
    on_target_count: 2,
    blocked_count: 0,
    off_target_count: 1,
  },
  teams: [
    { team_id: 1833, team_name: 'Canada', is_home: true },
    { team_id: 788, team_name: 'Morocco', is_home: false },
  ],
  metadata: { coordinate_system: 'StatsBomb [0, 120] x [0, 80]' },
};

const mockHeatmap: HeatmapOut = {
  match_id: 3857276,
  team_id: null,
  team_name: 'Both Teams',
  player_id: null,
  player_name: null,
  category: 'all',
  period: null,
  grid_cols: 12,
  grid_rows: 8,
  cell_width: 10.0,
  cell_height: 10.0,
  total_events: 150,
  max_cell_count: 25,
  cells: Array.from({ length: 96 }, (_, i) => ({
    x_bin: i % 12,
    y_bin: Math.floor(i / 12),
    x_min: (i % 12) * 10,
    x_max: (i % 12 + 1) * 10,
    y_min: Math.floor(i / 12) * 10,
    y_max: (Math.floor(i / 12) + 1) * 10,
    count: i === 10 ? 25 : i === 20 ? 12 : 1,
    density: i === 10 ? 1.0 : i === 20 ? 0.48 : 0.04,
  })),
  metadata: {},
};

const mockPassingNetwork: PassingNetworkOut = {
  match_id: 3857276,
  team_id: 788,
  team_name: 'Morocco',
  period: null,
  completed_only: true,
  min_pass_threshold: 1,
  total_network_passes: 45,
  nodes: [
    {
      player_id: 551,
      player_name: 'Achraf Hakimi',
      jersey_number: 2,
      position_name: 'Right Back',
      avg_x: 48.0,
      avg_y: 71.0,
      total_passes: 22,
      completed_passes: 19,
      pass_accuracy: 86.4,
      is_starter: true,
    },
    {
      player_id: 552,
      player_name: 'Sofyan Amrabat',
      jersey_number: 4,
      position_name: 'Center Defensive Midfield',
      avg_x: 44.0,
      avg_y: 40.0,
      total_passes: 26,
      completed_passes: 24,
      pass_accuracy: 92.3,
      is_starter: true,
    },
  ],
  edges: [
    {
      passer_id: 551,
      passer_name: 'Achraf Hakimi',
      recipient_id: 552,
      recipient_name: 'Sofyan Amrabat',
      pass_count: 8,
      completed_count: 7,
      completion_rate: 87.5,
    },
  ],
  metadata: {},
};

const mockFormations: TacticalFormationsOut = {
  match_id: 3857276,
  home_team: {
    team_id: 1833,
    team_name: 'Canada',
    formation: '4-4-1-1',
    starters: [
      {
        player_id: 701,
        player_name: 'Milan Borjan',
        jersey_number: 18,
        position_id: 1,
        position_name: 'Goalkeeper',
        x: 10.0,
        y: 40.0,
        is_starter: true,
      },
    ],
    substitutes: [
      {
        player_id: 715,
        player_name: 'Liam Fraser',
        jersey_number: 6,
        position_name: 'Midfielder',
      },
    ],
  },
  away_team: {
    team_id: 788,
    team_name: 'Morocco',
    formation: '4-3-3',
    starters: [
      {
        player_id: 501,
        player_name: 'Yassine Bounou',
        jersey_number: 1,
        position_id: 1,
        position_name: 'Goalkeeper',
        x: 10.0,
        y: 40.0,
        is_starter: true,
      },
    ],
    substitutes: [
      {
        player_id: 520,
        player_name: 'Munir El Kajoui',
        jersey_number: 12,
        position_name: 'Goalkeeper',
      },
    ],
  },
  metadata: {},
};

const mockDistribution: EventDistributionOut = {
  match_id: 3857276,
  period: null,
  home_team: {
    team_id: 1833,
    team_name: 'Canada',
    passes: 560,
    carries: 420,
    shots: 5,
    pressures: 140,
    tackles: 18,
    interceptions: 12,
    clearances: 15,
    ball_recoveries: 45,
    blocks: 8,
    fouls_committed: 14,
    aerial_duels: 22,
  },
  away_team: {
    team_id: 788,
    team_name: 'Morocco',
    passes: 395,
    carries: 310,
    shots: 7,
    pressures: 165,
    tackles: 24,
    interceptions: 16,
    clearances: 28,
    ball_recoveries: 52,
    blocks: 11,
    fouls_committed: 12,
    aerial_duels: 19,
  },
  metadata: {},
};

describe('Tactical Visualizations Module', () => {
  beforeEach(() => {
    vi.spyOn(api, 'getMatchDetails').mockResolvedValue({
      match_id: 3857276,
      match_date: '2022-12-01',
      competition_id: 43,
      competition_name: 'FIFA World Cup',
      season_id: 106,
      season_name: '2022',
      home_team: { team_id: 1833, team_name: 'Canada' },
      away_team: { team_id: 788, team_name: 'Morocco' },
      home_score: 1,
      away_score: 2,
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

    vi.spyOn(api, 'getShotMap').mockResolvedValue(mockShotMap);
    vi.spyOn(api, 'getHeatmap').mockResolvedValue(mockHeatmap);
    vi.spyOn(api, 'getPassingNetwork').mockResolvedValue(mockPassingNetwork);
    vi.spyOn(api, 'getFormations').mockResolvedValue(mockFormations);
    vi.spyOn(api, 'getEventDistribution').mockResolvedValue(mockDistribution);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const renderPage = (initialMatchId?: number | null) => {
    return render(
      <BrowserRouter>
        <MatchProvider>
          <MatchSelectorHelper initialMatchId={initialMatchId} />
          <TacticalVizPage />
        </MatchProvider>
      </BrowserRouter>
    );
  };

  it('renders TacticalEmptyState when no match is selected', () => {
    renderPage(null);
    expect(screen.getByText('No Match Selected')).toBeTruthy();
    expect(screen.getByText('Go to Match Centre')).toBeTruthy();
  });

  it('renders Tactical Toolbar and Shot Map sub-view when match is selected', async () => {
    renderPage(3857276);

    await waitFor(() => {
      expect(screen.getByText('Shot Map')).toBeTruthy();
      expect(screen.getByText('Spatial Heatmaps')).toBeTruthy();
      expect(screen.getByText('Passing Networks')).toBeTruthy();
      expect(screen.getByText('Starting Formations')).toBeTruthy();
      expect(screen.getByText('Event Distribution')).toBeTruthy();
    });

    // Check KPI strip values
    await waitFor(() => {
      expect(screen.getByText('Total Shots')).toBeTruthy();
      expect(screen.getByText('Cumulative xG')).toBeTruthy();
      expect(screen.getByText('Hakim Ziyech')).toBeTruthy();
      expect(screen.getByText('Youssef En-Nesyri')).toBeTruthy();
    });
  });

  it('allows switching to Spatial Heatmaps sub-view and renders 2D grid', async () => {
    renderPage(3857276);

    await waitFor(() => {
      expect(screen.getByText('Spatial Heatmaps')).toBeTruthy();
    });

    const heatmapTab = screen.getByText('Spatial Heatmaps');
    await act(async () => {
      fireEvent.click(heatmapTab);
    });

    await waitFor(() => {
      expect(screen.getByText('Intensity Gradient')).toBeTruthy();
      expect(screen.getByText('All Events')).toBeTruthy();
      expect(screen.getByText('Defensive Actions')).toBeTruthy();
    });
  });

  it('allows switching to Passing Networks sub-view and changes threshold', async () => {
    renderPage(3857276);

    await waitFor(() => {
      expect(screen.getByText('Passing Networks')).toBeTruthy();
    });

    const passingTab = screen.getByText('Passing Networks');
    await act(async () => {
      fireEvent.click(passingTab);
    });

    await waitFor(() => {
      expect(screen.getByText('Min Passes:')).toBeTruthy();
      expect(screen.getByText('Completed Passes Only')).toBeTruthy();
      expect(screen.getByText('Team Network Volume')).toBeTruthy();
    });
  });

  it('allows switching to Starting Formations sub-view and displays formations', async () => {
    renderPage(3857276);

    await waitFor(() => {
      expect(screen.getByText('Starting Formations')).toBeTruthy();
    });

    const formationsTab = screen.getByText('Starting Formations');
    await act(async () => {
      fireEvent.click(formationsTab);
    });

    await waitFor(() => {
      expect(screen.getAllByText('4-4-1-1')[0]).toBeTruthy();
      expect(screen.getByText('Milan Borjan')).toBeTruthy();
      expect(screen.getByText('Liam Fraser')).toBeTruthy();
    });
  });

  it('allows switching to Event Distribution sub-view and shows comparison metrics', async () => {
    renderPage(3857276);

    await waitFor(() => {
      expect(screen.getByText('Event Distribution')).toBeTruthy();
    });

    const distTab = screen.getByText('Event Distribution');
    await act(async () => {
      fireEvent.click(distTab);
    });

    await waitFor(() => {
      expect(screen.getByText('Passes')).toBeTruthy();
      expect(screen.getByText('Pressures')).toBeTruthy();
      expect(screen.getByText('Tackles')).toBeTruthy();
    });
  });

  it('handles API errors gracefully and allows retry', async () => {
    vi.spyOn(api, 'getShotMap').mockRejectedValueOnce(new Error('Network connection timeout'));

    renderPage(3857276);

    await waitFor(() => {
      expect(screen.getByText('Network connection timeout')).toBeTruthy();
      expect(screen.getByText('Retry')).toBeTruthy();
    });
  });
});
