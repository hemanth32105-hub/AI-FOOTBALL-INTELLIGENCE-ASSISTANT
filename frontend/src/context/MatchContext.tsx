import React, { useState, useRef, useCallback, useEffect } from 'react';
import axios from 'axios';
import {
  getMatchDetails,
  getMatchAvailability,
  getMatchStatistics,
  getMatchLineups,
  getMatchEvents,
} from '../services/api';
import type {
  MatchInfo,
  MatchAvailabilityInfo,
  MatchStatisticsInfo,
  TeamLineupInfo,
  EventInfo,
} from '../types/api';
import { MatchContext } from './matchContextBase';
import type { MatchContextType } from './matchContextBase';

export const MatchProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [selectedMatchId, setSelectedMatchId] = useState<number | null>(null);
  const [selectedMatch, setSelectedMatch] = useState<MatchInfo | null>(null);
  const [isLoadingMatch, setIsLoadingMatch] = useState<boolean>(false);
  const [matchError, setMatchError] = useState<string | null>(null);

  const [matchAvailability, setMatchAvailability] = useState<MatchAvailabilityInfo | null>(null);
  const [isLoadingAvailability, setIsLoadingAvailability] = useState<boolean>(false);
  const [availabilityError, setAvailabilityError] = useState<string | null>(null);

  const [matchStatistics, setMatchStatistics] = useState<MatchStatisticsInfo | null>(null);
  const [isLoadingStatistics, setIsLoadingStatistics] = useState<boolean>(false);
  const [statisticsError, setStatisticsError] = useState<string | null>(null);

  const [matchLineups, setMatchLineups] = useState<TeamLineupInfo[] | null>(null);
  const [isLoadingLineups, setIsLoadingLineups] = useState<boolean>(false);
  const [lineupsError, setLineupsError] = useState<string | null>(null);

  const [matchEvents, setMatchEvents] = useState<EventInfo[] | null>(null);
  const [isLoadingEvents, setIsLoadingEvents] = useState<boolean>(false);
  const [eventsError, setEventsError] = useState<string | null>(null);

  // Safety tracking for rapid switching and cancellation
  const abortControllerRef = useRef<AbortController | null>(null);
  const sequenceRef = useRef<number>(0);
  const activeMatchIdRef = useRef<number | null>(null);

  const clearSelectedMatch = useCallback(() => {
    // Abort any pending async requests
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    sequenceRef.current += 1;
    activeMatchIdRef.current = null;

    setSelectedMatchId(null);
    setSelectedMatch(null);
    setIsLoadingMatch(false);
    setMatchError(null);

    setMatchAvailability(null);
    setIsLoadingAvailability(false);
    setAvailabilityError(null);

    setMatchStatistics(null);
    setIsLoadingStatistics(false);
    setStatisticsError(null);

    setMatchLineups(null);
    setIsLoadingLineups(false);
    setLineupsError(null);

    setMatchEvents(null);
    setIsLoadingEvents(false);
    setEventsError(null);
  }, []);

  const selectMatch = useCallback(async (matchId: number, refresh: boolean = false) => {
    // 1. Cancel previous requests
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    // 2. Increment sequence number and update active match ID
    const currentSeq = ++sequenceRef.current;
    activeMatchIdRef.current = matchId;

    // 3. SYNCHRONOUS STATE PURGE — eliminate any data belonging to previous match
    setSelectedMatchId(matchId);
    setSelectedMatch(null);
    setMatchAvailability(null);
    setMatchStatistics(null);
    setMatchLineups(null);
    setMatchEvents(null);

    setMatchError(null);
    setAvailabilityError(null);
    setStatisticsError(null);
    setLineupsError(null);
    setEventsError(null);

    setIsLoadingMatch(true);
    setIsLoadingAvailability(true);
    setIsLoadingStatistics(true);
    setIsLoadingLineups(true);
    setIsLoadingEvents(true);

    const isStale = () =>
      sequenceRef.current !== currentSeq ||
      activeMatchIdRef.current !== matchId ||
      controller.signal.aborted;

    // 4. Fetch Match Metadata
    getMatchDetails(matchId, refresh, controller.signal)
      .then((data) => {
        if (!isStale()) {
          setSelectedMatch(data);
          setIsLoadingMatch(false);
        }
      })
      .catch((err) => {
        if (!isStale() && !axios.isCancel(err)) {
          setMatchError(err?.response?.data?.detail || err?.message || 'Failed to load match metadata');
          setIsLoadingMatch(false);
        }
      });

    // 5. Fetch Availability Audit
    getMatchAvailability(matchId, controller.signal)
      .then((data) => {
        if (!isStale()) {
          setMatchAvailability(data);
          setIsLoadingAvailability(false);
        }
      })
      .catch((err) => {
        if (!isStale() && !axios.isCancel(err)) {
          setAvailabilityError(err?.response?.data?.detail || err?.message || 'Failed to assess availability');
          setIsLoadingAvailability(false);
        }
      });

    // 6. Fetch Match Statistics
    getMatchStatistics(matchId, refresh, controller.signal)
      .then((data) => {
        if (!isStale()) {
          setMatchStatistics(data);
          setIsLoadingStatistics(false);
        }
      })
      .catch((err) => {
        if (!isStale() && !axios.isCancel(err)) {
          setStatisticsError(err?.response?.data?.detail || err?.message || 'Failed to calculate match statistics');
          setIsLoadingStatistics(false);
        }
      });

    // 7. Fetch Lineups
    getMatchLineups(matchId, refresh, controller.signal)
      .then((data) => {
        if (!isStale()) {
          setMatchLineups(data);
          setIsLoadingLineups(false);
        }
      })
      .catch((err) => {
        if (!isStale() && !axios.isCancel(err)) {
          setLineupsError(err?.response?.data?.detail || err?.message || 'Failed to load match lineups');
          setIsLoadingLineups(false);
        }
      });

    // 8. Fetch Match Events (up to 1000 for timeline and telemetry)
    getMatchEvents(matchId, { limit: 1000, refresh }, controller.signal)
      .then((resp) => {
        if (!isStale()) {
          setMatchEvents(resp.events);
          setIsLoadingEvents(false);
        }
      })
      .catch((err) => {
        if (!isStale() && !axios.isCancel(err)) {
          setEventsError(err?.response?.data?.detail || err?.message || 'Failed to retrieve match events');
          setIsLoadingEvents(false);
        }
      });
  }, []);

  const refreshCurrentMatch = useCallback(async () => {
    if (selectedMatchId !== null) {
      await selectMatch(selectedMatchId, true);
    }
  }, [selectedMatchId, selectMatch]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const contextValue: MatchContextType = {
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
  };

  return <MatchContext.Provider value={contextValue}>{children}</MatchContext.Provider>;
};
