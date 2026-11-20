// ==============================================================================
// MINUTE-BY-MINUTE MATCH ANALYSIS TYPES
// ==============================================================================

export interface MatchClock {
  minute: number;
  second: number;
  period: number;
  stoppage_minute?: number | null;
  display_time: string;
  is_stoppage: boolean;
  is_extra_time: boolean;
  is_shootout: boolean;
}

export interface ImportantEventClassification {
  is_important: boolean;
  category?: string | null;
  badge_label?: string | null;
  reason?: string | null;
}

export interface MinuteEventOut {
  id: string;
  index: number;
  period: number;
  timestamp: string;
  clock: MatchClock;
  team_id: number;
  team_name: string;
  player_id?: number | null;
  player_name?: string | null;
  event_type: string;
  event_outcome?: string | null;
  description: string;
  location?: [number, number] | null;
  importance: ImportantEventClassification;
  details: Record<string, any>;
  status: string;
}

export interface MinuteSummaryItem {
  period: number;
  minute: number;
  display_time: string;
  home_events_count: number;
  away_events_count: number;
  total_events_count: number;
  goals: number;
  shots: number;
  shots_on_target: number;
  fouls: number;
  cards: number;
  corners: number;
  substitutions: number;
  event_type_breakdown: Record<string, number>;
  important_events: MinuteEventOut[];
  home_activity_score: number;
  away_activity_score: number;
  net_momentum: number;
}

export interface MinuteAnalysisSummaryOut {
  match_id: number;
  home_team_id: number;
  home_team_name: string;
  away_team_id: number;
  away_team_name: string;
  total_minutes: number;
  minutes: MinuteSummaryItem[];
  metadata: Record<string, any>;
}

export interface PeriodSummaryItem {
  period: number;
  period_name: string;
  start_minute: number;
  end_minute: number;
  duration_minutes: number;
  total_events: number;
  home_events: number;
  away_events: number;
  home_goals: number;
  away_goals: number;
  home_shots: number;
  away_shots: number;
  home_cards: number;
  away_cards: number;
  home_substitutions: number;
  away_substitutions: number;
  first_event_timestamp?: string | null;
  last_event_timestamp?: string | null;
  first_event_clock?: string | null;
  last_event_clock?: string | null;
  elapsed_event_span_seconds?: number | null;
  observed_minute_bucket_count?: number | null;
  nominal_duration_minutes?: number | null;
  penalty_kicks_attempted?: number | null;
  penalty_kicks_scored?: number | null;
  penalty_kicks_missed?: number | null;
  status: string;
}

export interface PeriodAnalysisOut {
  match_id: number;
  periods: PeriodSummaryItem[];
  metadata: Record<string, any>;
}

export interface MinuteChronologyResponse {
  match_id: number;
  total_events: number;
  filtered_events: number;
  page: number;
  page_size: number;
  total_pages: number;
  events: MinuteEventOut[];
}

export interface MinuteAnalysisFilters {
  period?: number | null;
  team_id?: number | null;
  player_id?: number | null;
  event_type?: string | null;
  minute_from?: number | null;
  minute_to?: number | null;
  important_only?: boolean;
}
