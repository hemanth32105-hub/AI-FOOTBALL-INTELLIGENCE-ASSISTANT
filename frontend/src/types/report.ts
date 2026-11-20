export interface ReportMatchFacts {
  match_id: number;
  competition_name: string;
  season_name: string;
  match_date: string;
  kick_off?: string;
  home_team_name: string;
  away_team_name: string;
  home_score: number;
  away_score: number;
  stadium_name?: string;
  stadium_country?: string;
  referee_name?: string;
  referee_country?: string;
  duration_minutes: number;
  has_extra_time: boolean;
  has_shootout: boolean;
  statsbomb_attribution: string;
}

export type StatStatus = 'AVAILABLE' | 'NOT_PROVIDED' | 'INSUFFICIENT_DATA';

export interface ReportStatRow {
  metric: string;
  home_value: string | number | null;
  away_value: string | number | null;
  unit?: string;
  status: StatStatus;
  context?: string;
}

export interface ReportExecutiveSummary {
  outcome_headline: string;
  match_winner?: string;
  key_events_summary: string[];
  major_statistical_differences: string[];
  attacking_observations: string[];
  defensive_observations: string[];
  tactical_developments: string[];
  data_coverage_status: Record<string, string>;
}

export interface ReportTeamPerformance {
  team_name: string;
  formation: string;
  total_shots: number;
  shots_on_target: number;
  goals: number;
  xg?: number;
  shooting_efficiency_pct?: number;
  passes_attempted: number;
  passes_completed: number;
  pass_accuracy_pct?: number;
  tackles: number;
  interceptions: number;
  fouls_committed: number;
  ppda?: number;
  field_tilt_pct?: number;
  yellow_cards: number;
  red_cards: number;
}

export interface ReportPlayerHighlight {
  player_id: number;
  player_name: string;
  team_name: string;
  role: string;
  minutes_played: number;
  overall_rating: number;
  confidence: 'HIGH' | 'MEDIUM' | 'PARTIAL' | 'INSUFFICIENT';
  goals: number;
  assists: number;
  shots: number;
  passes_completed: number;
  tackles: number;
  key_contributions: string[];
}

export interface ReportTimelineEvent {
  clock_display: string;
  period: number;
  period_name: string;
  team_name: string;
  event_type: string;
  description: string;
  is_important: boolean;
  importance_category?: string;
}

export interface ReportAICommentary {
  is_available: boolean;
  model_used: string;
  tactical_observations: string[];
  team_strengths: Record<string, string[]>;
  team_weaknesses: Record<string, string[]>;
  coaching_recommendations: string[];
  citations: Array<Record<string, any>>;
  full_narrative: string;
  disclaimer: string;
}

export interface ReportTacticalAnalysis {
  home_formation: string;
  away_formation: string;
  shot_map_summary: string;
  passing_network_summary: string;
  field_dominance_summary: string;
  visualization_notes: string[];
}

export interface MatchReportOut {
  report_id: string;
  match_id: number;
  created_at: string;
  title: string;
  version: string;
  facts: ReportMatchFacts;
  executive_summary: ReportExecutiveSummary;
  match_statistics: ReportStatRow[];
  home_performance: ReportTeamPerformance;
  away_performance: ReportTeamPerformance;
  tactical_analysis: ReportTacticalAnalysis;
  top_performers: ReportPlayerHighlight[];
  timeline_events: ReportTimelineEvent[];
  ai_commentary: ReportAICommentary;
  pdf_available: boolean;
  pdf_size_bytes?: number;
  pdf_download_url?: string;
}

export interface MatchReportSummary {
  report_id: string;
  match_id: number;
  created_at: string;
  home_team_name: string;
  away_team_name: string;
  home_score: number;
  away_score: number;
  has_ai_commentary: boolean;
  pdf_size_bytes?: number;
}

export interface GenerateReportRequest {
  include_ai_commentary?: boolean;
  include_player_details?: boolean;
  include_tactical_visualizations?: boolean;
  force_regenerate?: boolean;
}
