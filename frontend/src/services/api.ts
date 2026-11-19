import axios from 'axios';
import type { HealthResponse, CompetitionInfo, SeasonInfo, MatchInfo } from '../types/api';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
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
export async function getCompetitions(refresh: boolean = false): Promise<CompetitionInfo[]> {
  const response = await apiClient.get<CompetitionInfo[]>('/competitions', {
    params: { refresh },
  });
  return response.data;
}

/**
 * Retrieve seasons for a specific competition
 */
export async function getSeasons(competitionId: number, refresh: boolean = false): Promise<SeasonInfo[]> {
  const response = await apiClient.get<SeasonInfo[]>(`/competitions/${competitionId}/seasons`, {
    params: { refresh },
  });
  return response.data;
}

/**
 * Retrieve matches for a given competition and season
 */
export async function getMatches(
  competitionId: number,
  seasonId: number,
  refresh: boolean = false
): Promise<MatchInfo[]> {
  const response = await apiClient.get<MatchInfo[]>(
    `/competitions/${competitionId}/seasons/${seasonId}/matches`,
    { params: { refresh } }
  );
  return response.data;
}

export default apiClient;
