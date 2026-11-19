import { createContext, useContext } from 'react';
import type {
  MatchInfo,
  MatchAvailabilityInfo,
  MatchStatisticsInfo,
  TeamLineupInfo,
  EventInfo,
} from '../types/api';

export interface MatchContextType {
  // Primary selection state
  selectedMatchId: number | null;
  selectedMatch: MatchInfo | null;
  isLoadingMatch: boolean;
  matchError: string | null;

  // Resource-specific states
  matchAvailability: MatchAvailabilityInfo | null;
  isLoadingAvailability: boolean;
  availabilityError: string | null;

  matchStatistics: MatchStatisticsInfo | null;
  isLoadingStatistics: boolean;
  statisticsError: string | null;

  matchLineups: TeamLineupInfo[] | null;
  isLoadingLineups: boolean;
  lineupsError: string | null;

  matchEvents: EventInfo[] | null;
  isLoadingEvents: boolean;
  eventsError: string | null;

  // Actions
  selectMatch: (matchId: number) => Promise<void>;
  clearSelectedMatch: () => void;
  refreshCurrentMatch: () => Promise<void>;
}

export const MatchContext = createContext<MatchContextType | undefined>(undefined);

export const useMatchContext = (): MatchContextType => {
  const context = useContext(MatchContext);
  if (!context) {
    throw new Error('useMatchContext must be used within a MatchProvider');
  }
  return context;
};
