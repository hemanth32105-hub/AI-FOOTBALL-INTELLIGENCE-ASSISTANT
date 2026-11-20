import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { MatchProvider } from '../context/MatchContext';
import { useMatch } from '../hooks/useMatch';
import { MinuteAnalysisPage } from '../pages/MinuteAnalysisPage';
import * as api from '../services/api';
import type {
  MinuteAnalysisSummaryOut,
  PeriodAnalysisOut,
  MinuteChronologyResponse,
} from '../types/minuteAnalysis';

// Helper component to control MatchContext in tests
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
      <button
        data-testid="test-select-3869685"
        onClick={() => selectMatch(3869685)}
      >
        Select 3869685
      </button>
      <button data-testid="test-clear" onClick={() => clearSelectedMatch()}>
        Clear
      </button>
    </div>
  );
};

// Mock fixtures
const mockSummary: MinuteAnalysisSummaryOut = {
  match_id: 3857276,
  home_team_id: 1833,
  home_team_name: 'Canada',
  away_team_id: 788,
  away_team_name: 'Morocco',
  total_minutes: 94,
  minutes: [
    {
      period: 1,
      minute: 4,
      display_time: "4'",
      home_events_count: 5,
      away_events_count: 12,
      total_events_count: 17,
      goals: 1,
      shots: 1,
      shots_on_target: 1,
      fouls: 0,
      cards: 0,
      corners: 0,
      substitutions: 0,
      event_type_breakdown: { Pass: 10, Shot: 1, Carry: 6 },
      important_events: [
        {
          id: 'goal-1',
          index: 55,
          period: 1,
          timestamp: '00:03:29.120',
          clock: {
            minute: 4,
            second: 29,
            period: 1,
            stoppage_minute: null,
            display_time: "4'",
            is_stoppage: false,
            is_extra_time: false,
            is_shootout: false,
          },
          team_id: 788,
          team_name: 'Morocco',
          player_id: 555,
          player_name: 'Hakim Ziyech',
          event_type: 'Shot',
          event_outcome: 'Goal',
          description: 'GOAL! Hakim Ziyech (Morocco) scores with a left footed shot (0.45 xG).',
          location: [88.5, 42.0],
          importance: {
            is_important: true,
            category: 'GOAL',
            badge_label: 'Goal',
            reason: 'Goal scored by Hakim Ziyech',
          },
          details: { xg: 0.45, outcome: 'Goal', body_part: 'Left Foot' },
          status: 'AVAILABLE',
        },
      ],
      home_activity_score: 1.0,
      away_activity_score: 5.5,
      net_momentum: -4.5,
    },
    {
      period: 1,
      minute: 23,
      display_time: "23'",
      home_events_count: 6,
      away_events_count: 14,
      total_events_count: 20,
      goals: 1,
      shots: 1,
      shots_on_target: 1,
      fouls: 1,
      cards: 0,
      corners: 0,
      substitutions: 0,
      event_type_breakdown: { Pass: 12, Shot: 1 },
      important_events: [],
      home_activity_score: 0.5,
      away_activity_score: 5.0,
      net_momentum: -4.5,
    },
  ],
  metadata: { methodology: 'Event-based attacking activity momentum calculation' },
};

const mockPeriods: PeriodAnalysisOut = {
  match_id: 3857276,
  periods: [
    {
      period: 1,
      period_name: 'First Half',
      start_minute: 0,
      end_minute: 50,
      duration_minutes: 51,
      total_events: 1750,
      home_events: 800,
      away_events: 950,
      home_goals: 1,
      away_goals: 2,
      home_shots: 2,
      away_shots: 4,
      home_cards: 2,
      away_cards: 0,
      home_substitutions: 0,
      away_substitutions: 0,
      first_event_timestamp: '00:00:00.000',
      last_event_timestamp: '00:50:05.100',
      status: 'AVAILABLE',
    },
    {
      period: 2,
      period_name: 'Second Half',
      start_minute: 45,
      end_minute: 94,
      duration_minutes: 50,
      total_events: 1638,
      home_events: 750,
      away_events: 888,
      home_goals: 0,
      away_goals: 0,
      home_shots: 3,
      away_shots: 3,
      home_cards: 1,
      away_cards: 0,
      home_substitutions: 3,
      away_substitutions: 4,
      first_event_timestamp: '00:45:00.000',
      last_event_timestamp: '00:94:10.000',
      status: 'AVAILABLE',
    },
  ],
  metadata: { periods_detected: 2, has_extra_time: false, has_shootout: false },
};

const mockChronology: MinuteChronologyResponse = {
  match_id: 3857276,
  total_events: 3388,
  filtered_events: 2,
  page: 1,
  page_size: 50,
  total_pages: 1,
  events: [
    {
      id: 'evt-1',
      index: 10,
      period: 1,
      timestamp: '00:03:29.120',
      clock: {
        minute: 4,
        second: 29,
        period: 1,
        stoppage_minute: null,
        display_time: "4'",
        is_stoppage: false,
        is_extra_time: false,
        is_shootout: false,
      },
      team_id: 788,
      team_name: 'Morocco',
      player_id: 555,
      player_name: 'Hakim Ziyech',
      event_type: 'Shot',
      event_outcome: 'Goal',
      description: 'GOAL! Hakim Ziyech (Morocco) scores with a left footed shot (0.45 xG).',
      location: [88.5, 42.0],
      importance: {
        is_important: true,
        category: 'GOAL',
        badge_label: 'Goal',
        reason: 'Goal scored by Hakim Ziyech',
      },
      details: { xg: 0.45, outcome: 'Goal', body_part: 'Left Foot' },
      status: 'AVAILABLE',
    },
    {
      id: 'evt-2',
      index: 15,
      period: 1,
      timestamp: '00:05:12.000',
      clock: {
        minute: 5,
        second: 12,
        period: 1,
        stoppage_minute: null,
        display_time: "5'",
        is_stoppage: false,
        is_extra_time: false,
        is_shootout: false,
      },
      team_id: 1833,
      team_name: 'Canada',
      player_id: 999,
      player_name: 'Alphonso Davies',
      event_type: 'Carry',
      event_outcome: null,
      description: 'Carry: Alphonso Davies (Canada) drives the ball forward.',
      location: [45.0, 12.0],
      importance: {
        is_important: false,
        category: null,
        badge_label: null,
        reason: null,
      },
      details: {},
      status: 'AVAILABLE',
    },
  ],
};

// Mock Recharts ResponsiveContainer to avoid 0x0 size warning in JSDOM
vi.mock('recharts', async () => {
  const original = await vi.importActual<any>('recharts');
  return {
    ...original,
    ResponsiveContainer: ({ children }: any) => (
      <div style={{ width: 800, height: 300 }}>{children}</div>
    ),
  };
});

describe('MinuteAnalysisPage & Components (Phase 7)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(api, 'getMinuteSummary').mockResolvedValue(mockSummary);
    vi.spyOn(api, 'getPeriodAnalysis').mockResolvedValue(mockPeriods);
    vi.spyOn(api, 'getMinuteChronology').mockResolvedValue(mockChronology);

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

  it('1. renders empty state when no match is selected', () => {
    render(
      <BrowserRouter>
        <MatchProvider>
          <MinuteAnalysisPage />
        </MatchProvider>
      </BrowserRouter>
    );

    expect(screen.getByText('No Match Selected')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: /Navigate to Match Centre/i })
    ).toBeTruthy();
  });

  it('2. renders match telemetry and overview bar when match is selected', async () => {
    render(
      <BrowserRouter>
        <MatchProvider>
          <MatchSelectorHelper initialMatchId={3857276} />
          <MinuteAnalysisPage />
        </MatchProvider>
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Minute-by-Minute Analysis/i)).toBeTruthy();
    });

    await waitFor(() => {
      expect(screen.getByText('Match ID: 3857276')).toBeTruthy();
    });
  });

  it('3. renders PeriodSelector and enables period filtering', async () => {
    render(
      <BrowserRouter>
        <MatchProvider>
          <MatchSelectorHelper initialMatchId={3857276} />
          <MinuteAnalysisPage />
        </MatchProvider>
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('All Periods')).toBeTruthy();
      expect(screen.getByText('First Half')).toBeTruthy();
      expect(screen.getByText('Second Half')).toBeTruthy();
    });

    // Click Second Half pill
    fireEvent.click(screen.getByText('Second Half'));

    await waitFor(() => {
      expect(api.getMinuteChronology).toHaveBeenCalledWith(
        3857276,
        expect.objectContaining({ period: 2 }),
        1,
        50,
        expect.any(AbortSignal)
      );
    });
  });

  it('4. renders Attacking Momentum Wave and key turning points', async () => {
    render(
      <BrowserRouter>
        <MatchProvider>
          <MatchSelectorHelper initialMatchId={3857276} />
          <MinuteAnalysisPage />
        </MatchProvider>
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(
        screen.getByText(/Attacking Momentum Wave/i)
      ).toBeTruthy();
      expect(
        screen.getByText(/Match Highlights & Turning Points/i)
      ).toBeTruthy();
    });
  });

  it('5. renders EventFilterBar and allows event type and team filtering', async () => {
    render(
      <BrowserRouter>
        <MatchProvider>
          <MatchSelectorHelper initialMatchId={3857276} />
          <MinuteAnalysisPage />
        </MatchProvider>
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Timeline Filters')).toBeTruthy();
    });

    // Select 'Shot' from event type filter
    const selects = screen.getAllByRole('combobox');
    const typeSelect = selects[1];
    fireEvent.change(typeSelect, { target: { value: 'Shot' } });

    await waitFor(() => {
      expect(api.getMinuteChronology).toHaveBeenCalledWith(
        3857276,
        expect.objectContaining({ event_type: 'Shot' }),
        1,
        50,
        expect.any(AbortSignal)
      );
    });
  });

  it('6. renders MatchEventTimeline with events and opens modal on event click', async () => {
    render(
      <BrowserRouter>
        <MatchProvider>
          <MatchSelectorHelper initialMatchId={3857276} />
          <MinuteAnalysisPage />
        </MatchProvider>
      </BrowserRouter>
    );

    await waitFor(() => {
      const goalElements = screen.getAllByText(
        /GOAL! Hakim Ziyech \(Morocco\) scores with a left footed shot/i
      );
      expect(goalElements.length).toBeGreaterThan(0);
    });

    // Click event to open detail modal
    const goalElements = screen.getAllByText(
      /GOAL! Hakim Ziyech \(Morocco\) scores with a left footed shot/i
    );
    fireEvent.click(goalElements[0]);

    await waitFor(() => {
      expect(screen.getByText('Verified Event Summary')).toBeTruthy();
      expect(screen.getByText(/Pitch Location/i)).toBeTruthy();
    });

    // Close modal
    const closeButtons = screen.getAllByRole('button');
    const closeBtn = closeButtons.find((btn) => btn.querySelector('svg'));
    if (closeBtn) {
      fireEvent.click(closeBtn);
    }
  });

  it('7. displays error alert when API call fails', async () => {
    vi.spyOn(api, 'getMinuteSummary').mockRejectedValueOnce(
      new Error('Failed to retrieve summary from server')
    );

    render(
      <BrowserRouter>
        <MatchProvider>
          <MatchSelectorHelper initialMatchId={3857276} />
          <MinuteAnalysisPage />
        </MatchProvider>
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(
        screen.getByText(/Failed to retrieve summary from server/i)
      ).toBeTruthy();
    });
  });

  it('8. resets local state immediately when match is cleared', async () => {
    render(
      <BrowserRouter>
        <MatchProvider>
          <MatchSelectorHelper initialMatchId={3857276} />
          <MinuteAnalysisPage />
        </MatchProvider>
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Match ID: 3857276')).toBeTruthy();
    });

    // Clear match
    fireEvent.click(screen.getByTestId('test-clear'));

    await waitFor(() => {
      expect(screen.getByText('No Match Selected')).toBeTruthy();
    });
  });
});
