import type { MatchInfo } from './api';

export type MetricStatus =
  | 'AVAILABLE'
  | 'PARTIAL'
  | 'NOT_PROVIDED'
  | 'NOT_SUPPORTED'
  | 'INSUFFICIENT_DATA';

export interface AnalyticsMetric {
  metric: string;
  label: string;
  value: number | null;
  unit?: string | null;
  status: MetricStatus;
  numerator?: number | null;
  denominator?: number | null;
  methodology: string;
  source_fields: string[];
  notes?: string | null;
}

export interface AttackingAnalytics {
  goals: AnalyticsMetric;
  open_play_goals: AnalyticsMetric;
  penalty_goals: AnalyticsMetric;
  own_goals_received: AnalyticsMetric;
  total_shots: AnalyticsMetric;
  shots_on_target: AnalyticsMetric;
  shots_off_target: AnalyticsMetric;
  blocked_shots: AnalyticsMetric;
  saved_shots: AnalyticsMetric;
  xg: AnalyticsMetric;
  xg_per_shot: AnalyticsMetric;
  shot_conversion_rate: AnalyticsMetric;
  shot_accuracy_rate: AnalyticsMetric;
}

export interface PassingAnalytics {
  total_passes: AnalyticsMetric;
  completed_passes: AnalyticsMetric;
  incomplete_passes: AnalyticsMetric;
  pass_completion_rate: AnalyticsMetric;
  forward_passes: AnalyticsMetric;
  backward_passes: AnalyticsMetric;
  lateral_passes: AnalyticsMetric;
  short_passes: AnalyticsMetric;
  medium_passes: AnalyticsMetric;
  long_passes: AnalyticsMetric;
  crosses: AnalyticsMetric;
  through_balls: AnalyticsMetric;
  switches: AnalyticsMetric;
  key_passes: AnalyticsMetric;
  assists: AnalyticsMetric;
  progressive_passes: AnalyticsMetric;
}

export interface DefensiveAnalytics {
  tackles_attempted: AnalyticsMetric;
  tackles_won: AnalyticsMetric;
  interceptions: AnalyticsMetric;
  clearances: AnalyticsMetric;
  blocks: AnalyticsMetric;
  ball_recoveries: AnalyticsMetric;
  pressures: AnalyticsMetric;
  counterpressures: AnalyticsMetric;
  ground_duels: AnalyticsMetric;
  aerial_duels_won: AnalyticsMetric;
  aerial_duels_lost: AnalyticsMetric;
  aerial_duel_win_rate: AnalyticsMetric;
}

export interface DisciplineAnalytics {
  fouls_committed: AnalyticsMetric;
  yellow_cards: AnalyticsMetric;
  second_yellow_cards: AnalyticsMetric;
  straight_red_cards: AnalyticsMetric;
  total_dismissals: AnalyticsMetric;
  offsides: AnalyticsMetric;
  penalties_conceded: AnalyticsMetric;
  penalties_won: AnalyticsMetric;
}

export interface TerritorialAnalytics {
  field_tilt_pct: AnalyticsMetric;
  final_third_entries: AnalyticsMetric;
  final_third_passes: AnalyticsMetric;
  final_third_carries: AnalyticsMetric;
  progressive_carries: AnalyticsMetric;
}

export interface AdvancedAnalytics {
  ppda: AnalyticsMetric;
  attack_efficiency: AnalyticsMetric;
  xg_difference: AnalyticsMetric;
  shot_volume_difference: AnalyticsMetric;
}

export interface TeamAnalyticsSection {
  team_id: number;
  team_name: string;
  is_home: boolean;
  attacking: AttackingAnalytics;
  passing: PassingAnalytics;
  defending: DefensiveAnalytics;
  discipline: DisciplineAnalytics;
  territorial: TerritorialAnalytics;
  advanced: AdvancedAnalytics;
}

export interface TeamComparisonItem {
  metric: string;
  label: string;
  unit?: string | null;
  home_value: number | null;
  away_value: number | null;
  home_status: MetricStatus;
  away_status: MetricStatus;
  methodology: string;
  higher_is_better: boolean;
}

export interface DataCoverageSummary {
  total_events: number;
  events_with_team: number;
  events_with_location: number;
  location_coverage_pct: number;
  xg_coverage_status: MetricStatus;
  coordinate_reference: string;
  notes?: string | null;
}

export interface TeamAnalyticsOut {
  match_id: number;
  match: MatchInfo;
  home_team: TeamAnalyticsSection;
  away_team: TeamAnalyticsSection;
  comparison: TeamComparisonItem[];
  data_coverage: DataCoverageSummary;
  notes: string[];
  generated_at: string;
}
