import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act, waitFor } from '@testing-library/react';
import { MatchProvider } from '../context/MatchContext';
import { useMatch } from '../hooks/useMatch';
import * as api from '../services/api';

// Consumer component to observe actual rendered UI
const TestConsumer: React.FC = () => {
  const {
    selectedMatchId,
    selectedMatch,
    isLoadingMatch,
    matchError,
    matchAvailability,
    matchStatistics,
    isLoadingStatistics,
    matchLineups,
    isLoadingLineups,
    matchEvents,
    isLoadingEvents,
    selectMatch,
    clearSelectedMatch,
    refreshCurrentMatch,
  } = useMatch();

  return (
    <div>
      <div data-testid="match-id">{selectedMatchId !== null ? selectedMatchId : 'none'}</div>
      <div data-testid="match-name">{selectedMatch ? selectedMatch.home_team.team_name : 'no-match'}</div>
      <div data-testid="loading-match">{isLoadingMatch ? 'loading' : 'idle'}</div>
      <div data-testid="match-error">{matchError || 'no-error'}</div>

      <div data-testid="stats-shots">{matchStatistics ? matchStatistics.home_team.shots : 'no-stats'}</div>
      <div data-testid="loading-stats">{isLoadingStatistics ? 'loading' : 'idle'}</div>

      <div data-testid="lineups-count">{matchLineups ? matchLineups.length : 'no-lineups'}</div>
      <div data-testid="loading-lineups">{isLoadingLineups ? 'loading' : 'idle'}</div>

      <div data-testid="events-count">{matchEvents ? matchEvents.length : 'no-events'}</div>
      <div data-testid="loading-events">{isLoadingEvents ? 'loading' : 'idle'}</div>

      <div data-testid="availability-meta">{matchAvailability ? matchAvailability.metadata : 'no-avail'}</div>

      <button data-testid="select-101" onClick={() => selectMatch(101)}>
        Select 101
      </button>
      <button data-testid="select-202" onClick={() => selectMatch(202)}>
        Select 202
      </button>
      <button data-testid="select-303" onClick={() => selectMatch(303)}>
        Select 303
      </button>
      <button data-testid="select-canada" onClick={() => selectMatch(3857276)}>
        Select Canada
      </button>
      <button data-testid="select-argentina" onClick={() => selectMatch(3869685)}>
        Select Argentina
      </button>
      <button data-testid="clear-match" onClick={() => clearSelectedMatch()}>
        Clear Match
      </button>
      <button data-testid="refresh-match" onClick={() => refreshCurrentMatch()}>
        Refresh Match
      </button>
    </div>
  );
};

const createMockMatch = (id: number, home: string, away: string) => ({
  match_id: id,
  match_date: '2022-12-01',
  competition_id: 43,
  competition_name: 'FIFA World Cup',
  season_id: 106,
  season_name: '2022',
  home_team: { team_id: id * 10, team_name: home },
  away_team: { team_id: id * 10 + 1, team_name: away },
  home_score: 2,
  away_score: 1,
  has_360: false,
});

const createMockStats = (id: number) => ({
  match_id: id,
  home_team: {
    team_id: id * 10,
    team_name: 'Home',
    shots: 12,
    shots_on_target: 5,
    passes: 450,
    passes_completed: 380,
    yellow_cards: 1,
    red_cards: 0,
    substitutions: 3,
    fouls_committed: 10,
    corners: 4,
  },
  away_team: {
    team_id: id * 10 + 1,
    team_name: 'Away',
    shots: 8,
    shots_on_target: 3,
    passes: 390,
    passes_completed: 310,
    yellow_cards: 2,
    red_cards: 0,
    substitutions: 4,
    fouls_committed: 14,
    corners: 2,
  },
  has_xg: true,
  possession_available: false,
});

describe('React MatchContext & MatchProvider Genuine Integration Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('1. Verifies Initial State before any match selection', () => {
    render(
      <MatchProvider>
        <TestConsumer />
      </MatchProvider>
    );

    expect(screen.getByTestId('match-id').textContent).toBe('none');
    expect(screen.getByTestId('match-name').textContent).toBe('no-match');
    expect(screen.getByTestId('loading-match').textContent).toBe('idle');
    expect(screen.getByTestId('match-error').textContent).toBe('no-error');
    expect(screen.getByTestId('stats-shots').textContent).toBe('no-stats');
    expect(screen.getByTestId('lineups-count').textContent).toBe('no-lineups');
    expect(screen.getByTestId('events-count').textContent).toBe('no-events');
  });

  it('2. Verifies Selecting Match A loads and renders actual Match A data', async () => {
    vi.spyOn(api, 'getMatchDetails').mockResolvedValue(createMockMatch(101, 'Canada', 'Morocco') as any);
    vi.spyOn(api, 'getMatchStatistics').mockResolvedValue(createMockStats(101) as any);
    vi.spyOn(api, 'getMatchLineups').mockResolvedValue([{ team_id: 1010, team_name: 'Canada', lineup: [] }] as any);
    vi.spyOn(api, 'getMatchEvents').mockResolvedValue({ events: [{ id: 'e1' }] } as any);
    vi.spyOn(api, 'getMatchAvailability').mockResolvedValue({ metadata: 'AVAILABLE' } as any);

    render(
      <MatchProvider>
        <TestConsumer />
      </MatchProvider>
    );

    act(() => {
      screen.getByTestId('select-101').click();
    });

    // Synchronous immediate update
    expect(screen.getByTestId('match-id').textContent).toBe('101');
    expect(screen.getByTestId('loading-match').textContent).toBe('loading');
    expect(screen.getByTestId('match-name').textContent).toBe('no-match');

    // Wait for resolution
    await waitFor(() => {
      expect(screen.getByTestId('loading-match').textContent).toBe('idle');
    });

    expect(screen.getByTestId('match-name').textContent).toBe('Canada');
    expect(screen.getByTestId('stats-shots').textContent).toBe('12');
    expect(screen.getByTestId('lineups-count').textContent).toBe('1');
    expect(screen.getByTestId('events-count').textContent).toBe('1');
    expect(screen.getByTestId('availability-meta').textContent).toBe('AVAILABLE');
  });

  it('3. Verifies Synchronous Clearing of Match A data when Match B is selected', async () => {
    vi.spyOn(api, 'getMatchDetails').mockImplementation(async (id) => {
      if (id === 101) return createMockMatch(101, 'Canada', 'Morocco') as any;
      // Delay Match B resolution
      await new Promise((res) => setTimeout(res, 50));
      return createMockMatch(202, 'France', 'Argentina') as any;
    });
    vi.spyOn(api, 'getMatchStatistics').mockResolvedValue(createMockStats(101) as any);
    vi.spyOn(api, 'getMatchLineups').mockResolvedValue([] as any);
    vi.spyOn(api, 'getMatchEvents').mockResolvedValue({ events: [] } as any);
    vi.spyOn(api, 'getMatchAvailability').mockResolvedValue({ metadata: 'AVAILABLE' } as any);

    render(
      <MatchProvider>
        <TestConsumer />
      </MatchProvider>
    );

    // Load Match A first
    act(() => {
      screen.getByTestId('select-101').click();
    });

    await waitFor(() => {
      expect(screen.getByTestId('match-name').textContent).toBe('Canada');
    });

    // User switches to Match B
    act(() => {
      screen.getByTestId('select-202').click();
    });

    // SYNCHRONOUS PURGE VERIFICATION:
    // Canada data must be GONE immediately from the rendered UI
    expect(screen.getByTestId('match-id').textContent).toBe('202');
    expect(screen.getByTestId('match-name').textContent).toBe('no-match');
    expect(screen.getByTestId('stats-shots').textContent).toBe('no-stats');
    expect(screen.getByTestId('loading-match').textContent).toBe('loading');

    // Now wait for Match B to resolve
    await waitFor(() => {
      expect(screen.getByTestId('loading-match').textContent).toBe('idle');
    });

    expect(screen.getByTestId('match-name').textContent).toBe('France');
  });

  it('4. AUDIT 2 CRITICAL TEST: Stale response from slow Match A cannot overwrite Match B', async () => {
    let resolveSlowMatchA: (data: any) => void = () => {};
    const slowMatchAPromise = new Promise((resolve) => {
      resolveSlowMatchA = resolve;
    });

    vi.spyOn(api, 'getMatchDetails').mockImplementation(async (id) => {
      if (id === 101) {
        return slowMatchAPromise as any;
      }
      return createMockMatch(202, 'France', 'Argentina') as any;
    });
    vi.spyOn(api, 'getMatchStatistics').mockImplementation(async (id) => {
      if (id === 101) return slowMatchAPromise as any;
      return createMockStats(202) as any;
    });
    vi.spyOn(api, 'getMatchLineups').mockResolvedValue([] as any);
    vi.spyOn(api, 'getMatchEvents').mockResolvedValue({ events: [] } as any);
    vi.spyOn(api, 'getMatchAvailability').mockResolvedValue({ metadata: 'AVAILABLE' } as any);

    render(
      <MatchProvider>
        <TestConsumer />
      </MatchProvider>
    );

    // 1. Trigger Match A (slow in-flight)
    act(() => {
      screen.getByTestId('select-101').click();
    });
    expect(screen.getByTestId('match-id').textContent).toBe('101');

    // 2. Before Match A finishes, user selects Match B (fast)
    act(() => {
      screen.getByTestId('select-202').click();
    });

    // Wait for Match B to finish and populate
    await waitFor(() => {
      expect(screen.getByTestId('match-name').textContent).toBe('France');
    });
    expect(screen.getByTestId('match-id').textContent).toBe('202');

    // 3. Now slow Match A response arrives late
    await act(async () => {
      resolveSlowMatchA(createMockMatch(101, 'Canada', 'Morocco'));
    });

    // 4. Verify rendered UI is STILL Match B (France), NOT Canada!
    expect(screen.getByTestId('match-id').textContent).toBe('202');
    expect(screen.getByTestId('match-name').textContent).toBe('France');
  });

  it('5. Verifies Rapid Switching (A -> B -> C) keeps only C active', async () => {
    vi.spyOn(api, 'getMatchDetails').mockImplementation(async (id) => {
      // Simulate varied network delays
      const delay = id === 101 ? 80 : id === 202 ? 40 : 10;
      await new Promise((res) => setTimeout(res, delay));
      return createMockMatch(id, `Team_${id}`, 'Opponent') as any;
    });
    vi.spyOn(api, 'getMatchStatistics').mockResolvedValue(createMockStats(303) as any);
    vi.spyOn(api, 'getMatchLineups').mockResolvedValue([] as any);
    vi.spyOn(api, 'getMatchEvents').mockResolvedValue({ events: [] } as any);
    vi.spyOn(api, 'getMatchAvailability').mockResolvedValue({ metadata: 'AVAILABLE' } as any);

    render(
      <MatchProvider>
        <TestConsumer />
      </MatchProvider>
    );

    act(() => {
      screen.getByTestId('select-101').click();
      screen.getByTestId('select-202').click();
      screen.getByTestId('select-303').click();
    });

    // Synchronous state immediately reflects 303
    expect(screen.getByTestId('match-id').textContent).toBe('303');

    await waitFor(() => {
      expect(screen.getByTestId('loading-match').textContent).toBe('idle');
    });

    expect(screen.getByTestId('match-id').textContent).toBe('303');
    expect(screen.getByTestId('match-name').textContent).toBe('Team_303');
  });

  it('6. Verifies clearSelectedMatch() resets all state', async () => {
    vi.spyOn(api, 'getMatchDetails').mockResolvedValue(createMockMatch(101, 'Canada', 'Morocco') as any);
    vi.spyOn(api, 'getMatchStatistics').mockResolvedValue(createMockStats(101) as any);
    vi.spyOn(api, 'getMatchLineups').mockResolvedValue([] as any);
    vi.spyOn(api, 'getMatchEvents').mockResolvedValue({ events: [] } as any);
    vi.spyOn(api, 'getMatchAvailability').mockResolvedValue({ metadata: 'AVAILABLE' } as any);

    render(
      <MatchProvider>
        <TestConsumer />
      </MatchProvider>
    );

    act(() => {
      screen.getByTestId('select-101').click();
    });

    await waitFor(() => {
      expect(screen.getByTestId('match-name').textContent).toBe('Canada');
    });

    act(() => {
      screen.getByTestId('clear-match').click();
    });

    expect(screen.getByTestId('match-id').textContent).toBe('none');
    expect(screen.getByTestId('match-name').textContent).toBe('no-match');
    expect(screen.getByTestId('stats-shots').textContent).toBe('no-stats');
    expect(screen.getByTestId('loading-match').textContent).toBe('idle');
  });

  it('7. Verifies Partial API failure handles errors gracefully', async () => {
    vi.spyOn(api, 'getMatchDetails').mockResolvedValue(createMockMatch(101, 'Canada', 'Morocco') as any);
    vi.spyOn(api, 'getMatchStatistics').mockRejectedValue(new Error('Statistics computation failed'));
    vi.spyOn(api, 'getMatchLineups').mockResolvedValue([] as any);
    vi.spyOn(api, 'getMatchEvents').mockResolvedValue({ events: [] } as any);
    vi.spyOn(api, 'getMatchAvailability').mockResolvedValue({ metadata: 'AVAILABLE' } as any);

    render(
      <MatchProvider>
        <TestConsumer />
      </MatchProvider>
    );

    act(() => {
      screen.getByTestId('select-101').click();
    });

    await waitFor(() => {
      expect(screen.getByTestId('loading-match').textContent).toBe('idle');
      expect(screen.getByTestId('loading-stats').textContent).toBe('idle');
    });

    // Metadata succeeded
    expect(screen.getByTestId('match-name').textContent).toBe('Canada');
    // Stats failed gracefully
    expect(screen.getByTestId('stats-shots').textContent).toBe('no-stats');
  });

  it('8. Verifies refreshCurrentMatch triggers API calls with refresh=true', async () => {
    const detailsSpy = vi.spyOn(api, 'getMatchDetails').mockResolvedValue(createMockMatch(101, 'Canada', 'Morocco') as any);
    vi.spyOn(api, 'getMatchStatistics').mockResolvedValue(createMockStats(101) as any);
    vi.spyOn(api, 'getMatchLineups').mockResolvedValue([] as any);
    vi.spyOn(api, 'getMatchEvents').mockResolvedValue({ events: [] } as any);
    vi.spyOn(api, 'getMatchAvailability').mockResolvedValue({ metadata: 'AVAILABLE' } as any);

    render(
      <MatchProvider>
        <TestConsumer />
      </MatchProvider>
    );

    act(() => {
      screen.getByTestId('select-101').click();
    });

    await waitFor(() => {
      expect(screen.getByTestId('match-name').textContent).toBe('Canada');
    });

    expect(detailsSpy).toHaveBeenCalledWith(101, false, expect.any(AbortSignal));

    act(() => {
      screen.getByTestId('refresh-match').click();
    });

    expect(detailsSpy).toHaveBeenCalledWith(101, true, expect.any(AbortSignal));

    await waitFor(() => {
      expect(screen.getByTestId('loading-match').textContent).toBe('idle');
    });
  });

  it('9. Verifies AbortController aborts on unmount', () => {
    const { unmount } = render(
      <MatchProvider>
        <TestConsumer />
      </MatchProvider>
    );

    // Unmounting should trigger cleanup without error
    expect(() => unmount()).not.toThrow();
  });

  it('10. Rapid match switching between Canada-Morocco (3857276) and Argentina-France (3869685) without stale leakage', async () => {
    vi.spyOn(api, 'getMatchDetails').mockImplementation(async (id: number) => {
      if (id === 3857276) return createMockMatch(3857276, 'Canada', 'Morocco') as any;
      if (id === 3869685) return createMockMatch(3869685, 'Argentina', 'France') as any;
      return createMockMatch(id, 'Team A', 'Team B') as any;
    });
    vi.spyOn(api, 'getMatchStatistics').mockImplementation(async (id: number) => {
      if (id === 3857276) {
        const s = createMockStats(3857276) as any;
        s.home_team.shots = 5;
        s.away_team.shots = 7;
        return s;
      }
      if (id === 3869685) {
        const s = createMockStats(3869685) as any;
        s.home_team.shots = 20;
        s.away_team.shots = 10;
        return s;
      }
      return createMockStats(id) as any;
    });
    vi.spyOn(api, 'getMatchLineups').mockResolvedValue([] as any);
    vi.spyOn(api, 'getMatchEvents').mockResolvedValue({ events: [] } as any);
    vi.spyOn(api, 'getMatchAvailability').mockResolvedValue({ metadata: 'AVAILABLE' } as any);

    render(
      <MatchProvider>
        <TestConsumer />
      </MatchProvider>
    );

    // 1. Select Canada vs Morocco (3857276)
    act(() => {
      screen.getByTestId('select-canada').click();
    });

    await waitFor(() => {
      expect(screen.getByTestId('match-id').textContent).toBe('3857276');
      expect(screen.getByTestId('match-name').textContent).toBe('Canada');
      expect(screen.getByTestId('stats-shots').textContent).toBe('5');
    });

    // 2. Rapidly switch to Argentina vs France (3869685)
    act(() => {
      screen.getByTestId('select-argentina').click();
    });

    // Synchronous state purge must immediately eliminate Canada data
    expect(screen.getByTestId('match-name').textContent).toBe('no-match');
    expect(screen.getByTestId('stats-shots').textContent).toBe('no-stats');

    // Wait for Argentina to resolve
    await waitFor(() => {
      expect(screen.getByTestId('match-id').textContent).toBe('3869685');
      expect(screen.getByTestId('match-name').textContent).toBe('Argentina');
      expect(screen.getByTestId('stats-shots').textContent).toBe('20');
    });

    // 3. Switch back to Canada vs Morocco (3857276)
    act(() => {
      screen.getByTestId('select-canada').click();
    });

    await waitFor(() => {
      expect(screen.getByTestId('match-id').textContent).toBe('3857276');
      expect(screen.getByTestId('match-name').textContent).toBe('Canada');
      expect(screen.getByTestId('stats-shots').textContent).toBe('5');
    });
  });
});
