import axios from 'axios';
import type {
  HealthResponse,
  CompetitionInfo,
  SeasonInfo,
  MatchInfo,
  MatchAvailabilityInfo,
  MatchStatisticsInfo,
  TeamLineupInfo,
  EventListResponse,
  TeamAnalyticsOut,
} from '../types/api';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Fetch backend health status
 */
export async function checkBackendHealth(): Promise<HealthResponse> {
  const response = await apiClient.get<HealthResponse>('/health');
  return response.data;
}

/**
 * Retrieve verified StatsBomb competitions
 */
export async function getCompetitions(refresh: boolean = false, signal?: AbortSignal): Promise<CompetitionInfo[]> {
  const response = await apiClient.get<CompetitionInfo[]>('/competitions', {
    params: { refresh },
    signal,
  });
  return response.data;
}

/**
 * Retrieve seasons for a specific competition
 */
export async function getSeasons(
  competitionId: number,
  refresh: boolean = false,
  signal?: AbortSignal
): Promise<SeasonInfo[]> {
  const response = await apiClient.get<SeasonInfo[]>(`/competitions/${competitionId}/seasons`, {
    params: { refresh },
    signal,
  });
  return response.data;
}

/**
 * Retrieve matches for a given competition and season
 */
export async function getMatches(
  competitionId: number,
  seasonId: number,
  refresh: boolean = false,
  signal?: AbortSignal
): Promise<MatchInfo[]> {
  const response = await apiClient.get<MatchInfo[]>(
    `/competitions/${competitionId}/seasons/${seasonId}/matches`,
    { params: { refresh }, signal }
  );
  return response.data;
}

/**
 * Retrieve individual match metadata and score
 */
export async function getMatchDetails(
  matchId: number,
  refresh: boolean = false,
  signal?: AbortSignal
): Promise<MatchInfo> {
  const response = await apiClient.get<MatchInfo>(`/matches/${matchId}`, {
    params: { refresh },
    signal,
  });
  return response.data;
}

/**
 * Retrieve match events with optional filtering and pagination
 */
export async function getMatchEvents(
  matchId: number,
  options?: {
    period?: number;
    team?: string;
    event_type?: string;
    limit?: number;
    offset?: number;
    refresh?: boolean;
  },
  signal?: AbortSignal
): Promise<EventListResponse> {
  const response = await apiClient.get<EventListResponse>(`/matches/${matchId}/events`, {
    params: options,
    signal,
  });
  return response.data;
}

/**
 * Retrieve match squad lineups
 */
export async function getMatchLineups(
  matchId: number,
  refresh: boolean = false,
  signal?: AbortSignal
): Promise<TeamLineupInfo[]> {
  const response = await apiClient.get<TeamLineupInfo[]>(`/matches/${matchId}/lineups`, {
    params: { refresh },
    signal,
  });
  return response.data;
}

/**
 * Retrieve verified match statistics computed by backend
 */
export async function getMatchStatistics(
  matchId: number,
  refresh: boolean = false,
  signal?: AbortSignal
): Promise<MatchStatisticsInfo> {
  const response = await apiClient.get<MatchStatisticsInfo>(`/matches/${matchId}/statistics`, {
    params: { refresh },
    signal,
  });
  return response.data;
}

/**
 * Retrieve resource availability audit for a match
 */
export async function getMatchAvailability(
  matchId: number,
  signal?: AbortSignal
): Promise<MatchAvailabilityInfo> {
  const response = await apiClient.get<MatchAvailabilityInfo>(`/matches/${matchId}/availability`, {
    signal,
  });
  return response.data;
}

/**
 * Retrieve verified team analytics (attacking, passing, defending, territorial, advanced)
 */
export async function getTeamAnalytics(
  matchId: number,
  refresh: boolean = false,
  signal?: AbortSignal
): Promise<TeamAnalyticsOut> {
  const response = await apiClient.get<TeamAnalyticsOut>(`/matches/${matchId}/team-analytics`, {
    params: { refresh },
    signal,
  });
  return response.data;
}

export default apiClient;
