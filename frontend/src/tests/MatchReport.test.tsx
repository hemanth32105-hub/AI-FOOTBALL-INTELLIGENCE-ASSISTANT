import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { MatchProvider } from '../context/MatchContext';
import { useMatch } from '../hooks/useMatch';
import { MatchReportPage } from '../pages/MatchReportPage';
import * as api from '../services/api';
import type { MatchReportOut } from '../types/api';

const MatchSelectorHelper: React.FC<{ initialMatchId?: number | null }> = ({
  initialMatchId,
}) => {
  const { selectMatch, clearSelectedMatch } = useMatch();

  React.useEffect(() => {
    if (initialMatchId) {
      selectMatch(initialMatchId);
    }
  }, [initialMatchId, selectMatch]);

  return (
    <div className="hidden">
      <button
        data-testid="test-select-3857276"
        onClick={() => selectMatch(3857276)}
      >
        Select 3857276
      </button>
      <button data-testid="test-clear" onClick={() => clearSelectedMatch()}>
        Clear
      </button>
    </div>
  );
};

const mockCanadaMoroccoReport: MatchReportOut = {
  report_id: 'rep-cm-3857276-abc12345',
  match_id: 3857276,
  created_at: '2026-11-20T21:00:00Z',
  title: 'Professional Football Match Analysis Dossier',
  version: '2.0',
  facts: {
    match_id: 3857276,
    competition_name: 'FIFA World Cup',
    season_name: '2022',
    match_date: '2022-12-01',
    kick_off: '16:00:00',
    home_team_name: 'Canada',
    away_team_name: 'Morocco',
    home_score: 1,
    away_score: 2,
    stadium_name: 'Al Thumama Stadium',
    stadium_country: 'Qatar',
    referee_name: 'Raphael Claus',
    referee_country: 'Brazil',
    duration_minutes: 90,
    has_extra_time: false,
    has_shootout: false,
    statsbomb_attribution:
      'Match event telemetry, 360 freeze frames, and player rosters provided by StatsBomb Services Ltd under the official StatsBomb Open Data Public User Agreement.',
  },
  executive_summary: {
    outcome_headline: 'Morocco secured a 2 - 1 victory over Canada',
    match_winner: 'Morocco',
    key_events_summary: [
      'Goal scored in the 4th minute (Hakim Ziyech).',
      'Goal scored in the 23rd minute (Youssef En-Nesyri).',
    ],
    major_statistical_differences: ['Morocco exhibited higher clinical finishing.'],
    attacking_observations: ['Rapid vertical transition exploiting defensive turnover.'],
    defensive_observations: ['Compact mid-block preserving central territory.'],
    tactical_developments: ['Canada pressed higher in the second half.'],
    data_coverage_status: {
      'Possession %': 'NOT_PROVIDED',
      xG: 'AVAILABLE',
      'Player Ratings': 'AVAILABLE',
    },
  },
  match_statistics: [
    {
      metric: 'Goals',
      home_value: 1,
      away_value: 2,
      unit: '',
      status: 'AVAILABLE',
    },
    {
      metric: 'Possession %',
      home_value: 'N/A',
      away_value: 'N/A',
      unit: '%',
      status: 'NOT_PROVIDED',
      context: 'Missing from StatsBomb open events',
    },
    {
      metric: 'Total Shots',
      home_value: 5,
      away_value: 6,
      unit: '',
      status: 'AVAILABLE',
    },
  ],
  home_performance: {
    team_name: 'Canada',
    formation: '4-4-2',
    total_shots: 5,
    shots_on_target: 0,
    goals: 1,
    xg: 0.45,
    shooting_efficiency_pct: 0.0,
    passes_attempted: 495,
    passes_completed: 407,
    pass_accuracy_pct: 82.2,
    tackles: 14,
    interceptions: 8,
    fouls_committed: 14,
    ppda: 11.2,
    field_tilt_pct: 54.3,
    yellow_cards: 4,
    red_cards: 0,
  },
  away_performance: {
    team_name: 'Morocco',
    formation: '4-3-3',
    total_shots: 6,
    shots_on_target: 2,
    goals: 2,
    xg: 0.61,
    shooting_efficiency_pct: 33.3,
    passes_attempted: 350,
    passes_completed: 275,
    pass_accuracy_pct: 78.6,
    tackles: 19,
    interceptions: 12,
    fouls_committed: 13,
    ppda: 14.8,
    field_tilt_pct: 45.7,
    yellow_cards: 0,
    red_cards: 0,
  },
  tactical_analysis: {
    home_formation: '4-4-2',
    away_formation: '4-3-3',
    shot_map_summary: 'Canada generated 5 shot attempts with zero on target.',
    passing_network_summary: 'Morocco maintained secure passing links.',
    field_dominance_summary: 'Canada had territorial advantage.',
    visualization_notes: ['Generated via StatsBomb 360 positional data.'],
  },
  top_performers: [
    {
      player_id: 3546,
      player_name: 'Hakim Ziyech',
      team_name: 'Morocco',
      role: 'Right Wing',
      minutes_played: 76,
      overall_rating: 8.24,
      confidence: 'HIGH',
      goals: 1,
      assists: 0,
      shots: 2,
      passes_completed: 24,
      tackles: 2,
      key_contributions: ['4th minute clinical chipped goal'],
    },
  ],
  timeline_events: [
    {
      clock_display: "4'",
      period: 1,
      period_name: 'First Half',
      team_name: 'Morocco',
      event_type: 'Goal',
      description: 'Goal scored by Hakim Ziyech from outside penalty box.',
      is_important: true,
      importance_category: 'GOAL',
    },
    {
      clock_display: "23'",
      period: 1,
      period_name: 'First Half',
      team_name: 'Morocco',
      event_type: 'Goal',
      description: 'Goal scored by Youssef En-Nesyri.',
      is_important: true,
      importance_category: 'GOAL',
    },
    {
      clock_display: "45+1'",
      period: 1,
      period_name: 'First Half',
      team_name: 'Morocco',
      event_type: 'Disallowed Goal',
      description: 'Offside flag in stoppage time.',
      is_important: true,
      importance_category: 'KEY_EVENT',
    },
  ],
  ai_commentary: {
    is_available: true,
    model_used: 'deterministic-evidence-engine',
    tactical_observations: ['Morocco deployed an organized 4-3-3 mid-block shape.'],
    team_strengths: {
      Morocco: ['Rapid transitions'],
      Canada: ['Wide overloads'],
    },
    team_weaknesses: {
      Morocco: ['Conceded possession in late second half'],
      Canada: ['Turnovers in first third'],
    },
    coaching_recommendations: [
      'Maintain compact vertical distances between lines under pressure.',
    ],
    citations: [],
    full_narrative:
      'Executive Match Analysis Dossier for Canada vs Morocco.\nMorocco capitalized on early transitional opportunities.',
    disclaimer:
      'AI analyst commentary is generated by local machine intelligence grounded in verified StatsBomb event data.',
  },
  pdf_available: true,
  pdf_size_bytes: 45056,
  pdf_download_url: '/api/matches/3857276/reports/rep-cm-3857276-abc12345/pdf',
};

describe('MatchReportPage (Phase 9)', () => {
  beforeEach(() => {
    vi.clearAllMocks();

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
    vi.spyOn(api, 'getMatchEvents').mockResolvedValue({
      match_id: 3857276,
      total_events: 0,
      filtered_events: 0,
      limit: 100,
      offset: 0,
      events: [],
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const renderWithContext = (initialMatchId: number | null = null) => {
    return render(
      <BrowserRouter>
        <MatchProvider>
          <MatchSelectorHelper initialMatchId={initialMatchId} />
          <MatchReportPage />
        </MatchProvider>
      </BrowserRouter>
    );
  };

  it('renders "No Match Selected" state when no fixture is selected', () => {
    renderWithContext(null);

    expect(screen.getByText('Professional Match Reports')).toBeTruthy();
    expect(screen.getByText('No Match Selected')).toBeTruthy();
    expect(screen.getByText('Go to Match Centre')).toBeTruthy();
  });

  it('loads and displays the match report when a fixture is selected', async () => {
    const generateSpy = vi
      .spyOn(api, 'generateMatchReport')
      .mockResolvedValue(mockCanadaMoroccoReport);

    renderWithContext(3857276);

    await waitFor(() => {
      expect(generateSpy).toHaveBeenCalled();
    });

    // Verify Title & Score
    await waitFor(() => {
      expect(screen.getByText('Phase 9 Dossier v2.0')).toBeTruthy();
      expect(screen.getByText('1 - 2')).toBeTruthy();
    });

    // Verify Executive Summary
    expect(
      screen.getByText('Morocco secured a 2 - 1 victory over Canada')
    ).toBeTruthy();

    // Verify Possession status is NOT_PROVIDED
    expect(screen.getByText(/Possession %:/)).toBeTruthy();
    expect(screen.getAllByText('NOT_PROVIDED').length).toBeGreaterThanOrEqual(1);

    // Verify Top Performers
    expect(screen.getByText('Hakim Ziyech')).toBeTruthy();
    expect(screen.getByText('8.24')).toBeTruthy();
    expect(screen.getByText('HIGH CONFIDENCE')).toBeTruthy();

    // Verify Canonical Timeline clock displays
    expect(screen.getByText("4'")).toBeTruthy();
    expect(screen.getByText("23'")).toBeTruthy();
    expect(screen.getByText("45+1'")).toBeTruthy();

    // Verify AI Commentary narrative
    expect(
      screen.getByText(/Executive Match Analysis Dossier for Canada vs Morocco/)
    ).toBeTruthy();
  });

  it('triggers download when Download PDF button is clicked', async () => {
    vi.spyOn(api, 'generateMatchReport').mockResolvedValue(mockCanadaMoroccoReport);
    const downloadSpy = vi
      .spyOn(api, 'downloadMatchReportPDF')
      .mockResolvedValue(undefined);

    renderWithContext(3857276);

    await waitFor(() => {
      expect(screen.getByText(/Download PDF/)).toBeTruthy();
    });

    const downloadButton = screen.getByRole('button', { name: /Download PDF/i });
    fireEvent.click(downloadButton);

    await waitFor(() => {
      expect(downloadSpy).toHaveBeenCalledWith(
        3857276,
        'rep-cm-3857276-abc12345'
      );
    });
  });

  it('triggers re-generate when user clicks Re-generate button', async () => {
    const generateSpy = vi
      .spyOn(api, 'generateMatchReport')
      .mockResolvedValue(mockCanadaMoroccoReport);

    renderWithContext(3857276);

    await waitFor(() => {
      expect(screen.getByText('Re-generate')).toBeTruthy();
    });

    const regenButton = screen.getByText('Re-generate');
    fireEvent.click(regenButton);

    await waitFor(() => {
      expect(generateSpy).toHaveBeenCalledWith(
        3857276,
        expect.objectContaining({
          force_regenerate: true,
        }),
        expect.any(AbortSignal)
      );
    });
  });

  it('displays error state and allows retry when API fails', async () => {
    const generateSpy = vi
      .spyOn(api, 'generateMatchReport')
      .mockRejectedValue(new Error('Backend connection failed'));

    renderWithContext(3857276);

    await waitFor(() => {
      expect(screen.getByText('Report Generation Error')).toBeTruthy();
      expect(screen.getByText('Backend connection failed')).toBeTruthy();
      expect(screen.getByText('Retry Generation')).toBeTruthy();
    });

    // Test retry
    generateSpy.mockResolvedValueOnce(mockCanadaMoroccoReport);
    const retryButton = screen.getByText('Retry Generation');
    fireEvent.click(retryButton);

    await waitFor(() => {
      expect(screen.getByText('1 - 2')).toBeTruthy();
    });
  });
});
