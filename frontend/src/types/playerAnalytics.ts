import type { AnalyticsMetric, MetricStatus } from './teamAnalytics';

export type AppearanceStatus = 'STARTER' | 'SUBSTITUTE_USED' | 'UNUSED_SUBSTITUTE';

export type PlayerRole =
  | 'goalkeeper'
  | 'centre_back'
  | 'full_back'
  | 'defensive_midfielder'
  | 'central_midfielder'
  | 'attacking_midfielder'
  | 'winger'
  | 'striker'
  | 'unknown';

export type RatingConfidence = 'HIGH' | 'MEDIUM' | 'PARTIAL' | 'INSUFFICIENT';

export interface PlayerParticipation {
  player_id: number;
  player_name: string;
  player_nickname?: string | null;
  team_id: number;
  team_name: string;
  jersey_number?: number | null;
  position_id?: number | null;
  position_name?: string | null;
  role: PlayerRole;
  is_starter: boolean;
  appearance_status: AppearanceStatus;
  minutes_played: number;
  sub_in_minute?: number | null;
  sub_out_minute?: number | null;
  event_count: number;
}

export interface MatchPlayerListOut {
  match_id: number;
  home_team_id: number;
  home_team_name: string;
  away_team_id: number;
  away_team_name: string;
  home_players: PlayerParticipation[];
  away_players: PlayerParticipation[];
  metadata: Record<string, any>;
}

export interface PlayerAttackingStats {
  goals: AnalyticsMetric;
  open_play_goals: AnalyticsMetric;
  penalty_goals: AnalyticsMetric;
  assists: AnalyticsMetric;
  total_shots: AnalyticsMetric;
  shots_on_target: AnalyticsMetric;
  shots_off_target: AnalyticsMetric;
  blocked_shots: AnalyticsMetric;
  xg: AnalyticsMetric;
  xg_per_shot: AnalyticsMetric;
  goals_minus_xg: AnalyticsMetric;
  shot_conversion_rate: AnalyticsMetric;
  shot_accuracy_rate: AnalyticsMetric;
  key_passes: AnalyticsMetric;
  successful_carries: AnalyticsMetric;
  progressive_carries: AnalyticsMetric;
  crosses: AnalyticsMetric;
  successful_crosses: AnalyticsMetric;
  through_balls: AnalyticsMetric;
}

export interface PlayerPassingStats {
  total_passes: AnalyticsMetric;
  completed_passes: AnalyticsMetric;
  incomplete_passes: AnalyticsMetric;
  pass_completion_rate: AnalyticsMetric;
  key_passes: AnalyticsMetric;
  progressive_passes: AnalyticsMetric;
  forward_passes: AnalyticsMetric;
  backward_passes: AnalyticsMetric;
  lateral_passes: AnalyticsMetric;
  through_balls: AnalyticsMetric;
  crosses: AnalyticsMetric;
  switches: AnalyticsMetric;
  passes_into_final_third: AnalyticsMetric;
  passes_into_penalty_area: AnalyticsMetric;
  passes_received: AnalyticsMetric;
}

export interface PlayerDefensiveStats {
  tackles: AnalyticsMetric;
  successful_tackles: AnalyticsMetric;
  interceptions: AnalyticsMetric;
  clearances: AnalyticsMetric;
  ball_recoveries: AnalyticsMetric;
  blocks: AnalyticsMetric;
  pressures: AnalyticsMetric;
  counterpressures: AnalyticsMetric;
  fouls_committed: AnalyticsMetric;
  ground_duels_contested: AnalyticsMetric;
  ground_duels_won: AnalyticsMetric;
  aerial_duels_contested: AnalyticsMetric;
  aerial_duels_won: AnalyticsMetric;
  aerial_duel_win_rate: AnalyticsMetric;
}

export interface PlayerDisciplineStats {
  yellow_cards: AnalyticsMetric;
  second_yellow_red_cards: AnalyticsMetric;
  straight_red_cards: AnalyticsMetric;
  total_dismissals: AnalyticsMetric;
  fouls_committed: AnalyticsMetric;
  fouls_won: AnalyticsMetric;
  offsides: AnalyticsMetric;
  penalties_conceded: AnalyticsMetric;
  penalties_won: AnalyticsMetric;
}

export interface PlayerGoalkeeperStats {
  saves: AnalyticsMetric;
  goals_conceded: AnalyticsMetric;
  shots_faced_on_target: AnalyticsMetric;
  save_percentage: AnalyticsMetric;
  penalties_saved: AnalyticsMetric;
  punches: AnalyticsMetric;
  claims: AnalyticsMetric;
  keeper_sweeper_actions: AnalyticsMetric;
  distribution_passes: AnalyticsMetric;
  distribution_accuracy: AnalyticsMetric;
}

export interface PlayerPer90Stats {
  minutes_basis: number;
  is_statistically_reliable: boolean;
  goals_per_90: AnalyticsMetric;
  assists_per_90: AnalyticsMetric;
  shots_per_90: AnalyticsMetric;
  xg_per_90: AnalyticsMetric;
  key_passes_per_90: AnalyticsMetric;
  total_passes_per_90: AnalyticsMetric;
  completed_passes_per_90: AnalyticsMetric;
  tackles_per_90: AnalyticsMetric;
  interceptions_per_90: AnalyticsMetric;
  ball_recoveries_per_90: AnalyticsMetric;
  pressures_per_90: AnalyticsMetric;
}

export interface PlayerRatingComponent {
  name: string;
  score: number;
  weight: number;
  weighted_score: number;
  status?: MetricStatus;
  notes?: string | null;
}

export interface MetricContribution {
  metric_label: string;
  value: number;
  impact: 'POSITIVE' | 'NEGATIVE' | 'NEUTRAL';
  delta: number;
  reason: string;
}

export interface PlayerRatingOut {
  player_id: number;
  player_name: string;
  role: PlayerRole;
  overall_rating: number | null;
  confidence: RatingConfidence;
  status: MetricStatus;
  minutes_played: number;
  components: PlayerRatingComponent[];
  key_contributions: MetricContribution[];
  methodology: string;
  limitations?: string | null;
}

export interface PlayerAnalyticsOut {
  match_id: number;
  participation: PlayerParticipation;
  attacking: PlayerAttackingStats;
  passing: PlayerPassingStats;
  defensive: PlayerDefensiveStats;
  discipline: PlayerDisciplineStats;
  goalkeeping?: PlayerGoalkeeperStats | null;
  per_90?: PlayerPer90Stats | null;
  rating: PlayerRatingOut;
  metadata: Record<string, any>;
}

export interface PlayerComparisonOut {
  match_id: number;
  player_1: PlayerAnalyticsOut;
  player_2: PlayerAnalyticsOut;
  is_compatible_roles: boolean;
  compatibility_note?: string | null;
  radar_metrics: Array<{
    metric: string;
    label: string;
    player_1_raw: number;
    player_2_raw: number;
    player_1_norm: number;
    player_2_norm: number;
    unit?: string | null;
  }>;
  metadata: Record<string, any>;
}
