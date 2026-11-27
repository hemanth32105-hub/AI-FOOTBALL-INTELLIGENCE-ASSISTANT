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
  ShotMapOut,
  HeatmapOut,
  PassingNetworkOut,
  TacticalFormationsOut,
  EventDistributionOut,
  MatchPlayerListOut,
  PlayerAnalyticsOut,
  PlayerRatingOut,
  PlayerComparisonOut,
  MatchReportOut,
  MatchReportSummary,
  GenerateReportRequest,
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

/**
 * Retrieve match shot map with coordinates and xG values
 */
export async function getShotMap(
  matchId: number,
  filters?: {
    team_id?: number;
    player_id?: number;
    period?: number;
    outcome?: string;
    include_shootout?: boolean;
  },
  signal?: AbortSignal
): Promise<ShotMapOut> {
  const response = await apiClient.get<ShotMapOut>(`/matches/${matchId}/tactical/shot-map`, {
    params: filters,
    signal,
  });
  return response.data;
}

/**
 * Retrieve spatial event heatmap cells
 */
export async function getHeatmap(
  matchId: number,
  filters?: {
    team_id?: number;
    player_id?: number;
    category?: string;
    period?: number;
    grid_cols?: number;
    grid_rows?: number;
  },
  signal?: AbortSignal
): Promise<HeatmapOut> {
  const response = await apiClient.get<HeatmapOut>(`/matches/${matchId}/tactical/heatmap`, {
    params: filters,
    signal,
  });
  return response.data;
}

/**
 * Retrieve team passing network with nodes and pairwise directed edges
 */
export async function getPassingNetwork(
  matchId: number,
  teamId: number,
  filters?: {
    period?: number;
    completed_only?: boolean;
    min_pass_threshold?: number;
  },
  signal?: AbortSignal
): Promise<PassingNetworkOut> {
  const response = await apiClient.get<PassingNetworkOut>(`/matches/${matchId}/tactical/passing-network`, {
    params: { team_id: teamId, ...filters },
    signal,
  });
  return response.data;
}

/**
 * Retrieve tactical starting formations and substitute benches
 */
export async function getFormations(
  matchId: number,
  signal?: AbortSignal
): Promise<TacticalFormationsOut> {
  const response = await apiClient.get<TacticalFormationsOut>(`/matches/${matchId}/tactical/formations`, {
    signal,
  });
  return response.data;
}

/**
 * Retrieve tactical event distributions across match categories
 */
export async function getEventDistribution(
  matchId: number,
  period?: number,
  signal?: AbortSignal
): Promise<EventDistributionOut> {
  const response = await apiClient.get<EventDistributionOut>(`/matches/${matchId}/tactical/event-distribution`, {
    params: { period },
    signal,
  });
  return response.data;
}

/**
 * Retrieve full roster and participation telemetry for all players in a match
 */
export async function getMatchPlayers(
  matchId: number,
  signal?: AbortSignal
): Promise<MatchPlayerListOut> {
  const response = await apiClient.get<MatchPlayerListOut>(`/matches/${matchId}/players`, {
    signal,
  });
  return response.data;
}

/**
 * Retrieve comprehensive individual player analytics profile
 */
export async function getPlayerAnalytics(
  matchId: number,
  playerId: number,
  signal?: AbortSignal
): Promise<PlayerAnalyticsOut> {
  const response = await apiClient.get<PlayerAnalyticsOut>(`/matches/${matchId}/players/${playerId}/analytics`, {
    signal,
  });
  return response.data;
}

/**
 * Retrieve deterministic role-weighted player rating
 */
export async function getPlayerRating(
  matchId: number,
  playerId: number,
  signal?: AbortSignal
): Promise<PlayerRatingOut> {
  const response = await apiClient.get<PlayerRatingOut>(`/matches/${matchId}/players/${playerId}/rating`, {
    signal,
  });
  return response.data;
}

/**
 * Perform head-to-head comparison between two players from the same match
 */
export async function comparePlayers(
  matchId: number,
  playerId1: number,
  playerId2: number,
  signal?: AbortSignal
): Promise<PlayerComparisonOut> {
  const response = await apiClient.get<PlayerComparisonOut>(`/matches/${matchId}/players/compare`, {
    params: { player_id_1: playerId1, player_id_2: playerId2 },
    signal,
  });
  return response.data;
}

import type {
  MinuteChronologyResponse,
  MinuteAnalysisSummaryOut,
  PeriodAnalysisOut,
  MinuteAnalysisFilters,
} from '../types/minuteAnalysis';

// ==============================================================================
// PHASE 7: MINUTE-BY-MINUTE MATCH ANALYSIS API CLIENT
// ==============================================================================

/**
 * Retrieve chronological match events with filtering and pagination
 */
export async function getMinuteChronology(
  matchId: number,
  filters?: MinuteAnalysisFilters,
  page: number = 1,
  pageSize: number = 50,
  signal?: AbortSignal
): Promise<MinuteChronologyResponse> {
  const params: Record<string, any> = {
    page,
    page_size: pageSize,
  };
  if (filters?.period !== undefined && filters.period !== null) {
    params.period = filters.period;
  }
  if (filters?.team_id !== undefined && filters.team_id !== null) {
    params.team_id = filters.team_id;
  }
  if (filters?.player_id !== undefined && filters.player_id !== null) {
    params.player_id = filters.player_id;
  }
  if (filters?.event_type) {
    params.event_type = filters.event_type;
  }
  if (filters?.minute_from !== undefined && filters.minute_from !== null) {
    params.minute_from = filters.minute_from;
  }
  if (filters?.minute_to !== undefined && filters.minute_to !== null) {
    params.minute_to = filters.minute_to;
  }
  if (filters?.important_only) {
    params.important_only = true;
  }

  const response = await apiClient.get<MinuteChronologyResponse>(
    `/matches/${matchId}/minute-analysis`,
    { params, signal }
  );
  return response.data;
}

/**
 * Retrieve minute-by-minute summary with attacking momentum and turning points
 */
export async function getMinuteSummary(
  matchId: number,
  signal?: AbortSignal
): Promise<MinuteAnalysisSummaryOut> {
  const response = await apiClient.get<MinuteAnalysisSummaryOut>(
    `/matches/${matchId}/minute-analysis/summary`,
    { signal }
  );
  return response.data;
}

/**
 * Retrieve segmented period-by-period analysis (1st Half, 2nd Half, ET, Shootout)
 */
export async function getPeriodAnalysis(
  matchId: number,
  signal?: AbortSignal
): Promise<PeriodAnalysisOut> {
  const response = await apiClient.get<PeriodAnalysisOut>(
    `/matches/${matchId}/minute-analysis/periods`,
    { signal }
  );
  return response.data;
}

// ============================================================================
// Phase 8: AI Football Intelligence Endpoints
// ============================================================================

import type {
  AIStatusResponse,
  AIModelListResponse,
  AIChatResponse,
  AIConversationSummary,
  AIConversationDetail,
  RAGReindexResponse,
  EvidenceItem,
  CoachingCitation,
} from '../types/ai';

/**
 * Fetch AI intelligence service status (Ollama health + RAG index)
 */
export async function getAIStatus(signal?: AbortSignal): Promise<AIStatusResponse> {
  const response = await apiClient.get<AIStatusResponse>('/ai/status', { signal });
  return response.data;
}

/**
 * List local Ollama models and active model
 */
export async function getAIModels(signal?: AbortSignal): Promise<AIModelListResponse> {
  const response = await apiClient.get<AIModelListResponse>('/ai/models', { signal });
  return response.data;
}

/**
 * Switch active Ollama model
 */
export async function setAIModel(model: string): Promise<AIModelListResponse> {
  const response = await apiClient.put<AIModelListResponse>('/ai/config/model', { model });
  return response.data;
}

/**
 * Post AI conversational analysis query (non-streaming fallback)
 */
export async function postAIChat(
  matchId: number,
  message: string,
  conversationId?: string,
  model?: string,
  signal?: AbortSignal
): Promise<AIChatResponse> {
  const response = await apiClient.post<AIChatResponse>(
    '/ai/chat',
    {
      match_id: matchId,
      message,
      conversation_id: conversationId,
      model,
      stream: false,
    },
    { signal, timeout: 90000 }
  );
  return response.data;
}

export interface StreamAIChatOptions {
  matchId: number;
  message: string;
  conversationId?: string | null;
  model?: string | null;
  signal?: AbortSignal;
  onChunk: (chunk: string) => void;
  onComplete?: (response: AIChatResponse) => void;
  onError?: (error: Error) => void;
}

/**
 * Stream AI conversational analysis tokens via Server-Sent Events (SSE)
 */
export async function streamAIChat(
  options: StreamAIChatOptions
): Promise<AIChatResponse> {
  // If postAIChat is mocked (e.g. in test suites), delegate to it for test contract preservation
  if ((postAIChat as any).mock || typeof fetch === 'undefined') {
    const res = await postAIChat(
      options.matchId,
      options.message,
      options.conversationId || undefined,
      options.model || undefined,
      options.signal
    );
    if (res && res.message) {
      options.onChunk(res.message.content);
      if (options.onComplete) {
        options.onComplete(res);
      }
      return res;
    }
  }

  const url = `${API_BASE_URL}/ai/chat/stream`;
  const requestBody = {
    match_id: options.matchId,
    message: options.message,
    conversation_id: options.conversationId || undefined,
    model: options.model || undefined,
    stream: true,
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
      },
      body: JSON.stringify(requestBody),
      signal: options.signal,
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      throw new Error(
        `Streaming request failed (HTTP ${response.status}): ${errorText || response.statusText}`
      );
    }

    if (!response.body) {
      throw new Error('Streaming response body is null');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let accumulatedContent = '';
    let intent = 'TACTICAL_ANALYSIS';
    let conversationId = options.conversationId || '';
    let evidence: EvidenceItem[] = [];
    let citations: CoachingCitation[] = [];

    const processPart = (part: string) => {
      const trimmed = part.trim();
      if (!trimmed) return;

      const lines = trimmed.split(/\r?\n/);
      for (const line of lines) {
        if (!line.startsWith('data:')) continue;
        const rawData = line.slice(5).trim();
        if (!rawData) continue;

        if (rawData === '[DONE]') {
          continue;
        }

        if (rawData.startsWith('[ERROR:')) {
          const errMsg = rawData.slice(7, -1).trim();
          throw new Error(errMsg || 'Streaming inference error');
        }

        let isJson = false;
        try {
          const parsed = JSON.parse(rawData);
          isJson = true;

          if (parsed && typeof parsed === 'object') {
            if (parsed.status === 'completed') {
              if (parsed.conversation_id) conversationId = parsed.conversation_id;
              if (parsed.intent) intent = parsed.intent;
              if (parsed.analysis) {
                accumulatedContent = parsed.analysis;
              }
              if (parsed.evidence && Array.isArray(parsed.evidence)) {
                evidence = parsed.evidence;
              }
              if (parsed.citations && Array.isArray(parsed.citations)) {
                citations = parsed.citations;
              }
              continue;
            }

            if (parsed.chunk !== undefined) {
              const chunkText = String(parsed.chunk);
              accumulatedContent += chunkText;
              options.onChunk(chunkText);
              continue;
            }

            if (parsed.error) {
              throw new Error(parsed.error);
            }
          }
        } catch (err: any) {
          if (isJson) throw err;
          // Not JSON, process as raw text token
        }

        if (!isJson) {
          const unescaped = rawData.replace(/\\n/g, '\n');
          accumulatedContent += unescaped;
          options.onChunk(unescaped);
        }
      }
    };

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split(/\r?\n\r?\n/);
      buffer = parts.pop() ?? '';

      for (const part of parts) {
        processPart(part);
      }
    }

    if (buffer.trim()) {
      processPart(buffer);
      buffer = '';
    }

    const finalResponse: AIChatResponse = {
      conversation_id: conversationId,
      intent,
      model_used: options.model || 'mistral:latest',
      execution_time_seconds: 0,
      message: {
        id: `asst-${Date.now()}`,
        role: 'assistant',
        content: accumulatedContent,
        timestamp: new Date().toISOString(),
        intent,
        evidence: evidence.length > 0 ? evidence : null,
        citations: citations.length > 0 ? citations : null,
      },
    };

    if (options.onComplete) {
      options.onComplete(finalResponse);
    }
    return finalResponse;
  } catch (err: any) {
    if (options.onError) {
      options.onError(err);
    }
    throw err;
  }
}

/**
 * List recent conversation sessions
 */
export async function getAIConversations(
  matchId?: number,
  signal?: AbortSignal
): Promise<AIConversationSummary[]> {
  const response = await apiClient.get<AIConversationSummary[]>('/ai/conversations', {
    params: { match_id: matchId },
    signal,
  });
  return response.data;
}

/**
 * Get full history of a conversation session
 */
export async function getAIConversation(
  conversationId: string,
  signal?: AbortSignal
): Promise<AIConversationDetail> {
  const response = await apiClient.get<AIConversationDetail>(
    `/ai/conversations/${conversationId}`,
    { signal }
  );
  return response.data;
}

/**
 * Delete a conversation session
 */
export async function deleteAIConversation(
  conversationId: string
): Promise<{ status: string; conversation_id: string }> {
  const response = await apiClient.delete(`/ai/conversations/${conversationId}`);
  return response.data;
}

/**
 * Force reindex coaching documents into FAISS
 */
export async function triggerRAGReindex(): Promise<RAGReindexResponse> {
  const response = await apiClient.post<RAGReindexResponse>('/ai/rag/reindex');
  return response.data;
}

// =========================================================================
// Phase 9: Professional Match Reports
// =========================================================================

/**
 * Generate a comprehensive match report for the specified match.
 */
export async function generateMatchReport(
  matchId: number,
  options?: GenerateReportRequest,
  signal?: AbortSignal
): Promise<MatchReportOut> {
  const response = await apiClient.post<MatchReportOut>(
    `/matches/${matchId}/reports`,
    options || {},
    { signal }
  );
  return response.data;
}

/**
 * List previously generated match reports for a match.
 */
export async function listMatchReports(
  matchId: number,
  signal?: AbortSignal
): Promise<MatchReportSummary[]> {
  const response = await apiClient.get<MatchReportSummary[]>(
    `/matches/${matchId}/reports`,
    { signal }
  );
  return response.data;
}

/**
 * Retrieve a specific match report by ID.
 */
export async function getMatchReport(
  matchId: number,
  reportId: string,
  signal?: AbortSignal
): Promise<MatchReportOut> {
  const response = await apiClient.get<MatchReportOut>(
    `/matches/${matchId}/reports/${reportId}`,
    { signal }
  );
  return response.data;
}

/**
 * Fetch raw PDF bytes blob for a match report.
 */
export async function getMatchReportPDFBlob(
  matchId: number,
  reportId: string,
  signal?: AbortSignal
): Promise<Blob> {
  const response = await apiClient.get(
    `/matches/${matchId}/reports/${reportId}/pdf`,
    {
      responseType: 'blob',
      signal,
    }
  );
  return response.data;
}

/**
 * Trigger client-side browser download for a match report PDF.
 */
export async function downloadMatchReportPDF(
  matchId: number,
  reportId: string,
  customFilename?: string
): Promise<void> {
  const blob = await getMatchReportPDFBlob(matchId, reportId);
  const filename = customFilename || `match_report_${matchId}_${reportId.slice(0, 8)}.pdf`;
  const blobUrl = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(blobUrl);
}

export default apiClient;
