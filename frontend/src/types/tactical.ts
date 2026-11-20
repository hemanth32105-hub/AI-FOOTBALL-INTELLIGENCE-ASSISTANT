// ==============================================================================
// TACTICAL VISUALIZATIONS TYPES (StatsBomb [0, 120] x [0, 80] pitch coordinates)
// ==============================================================================

export type TacticalViewMode =
  | 'shot_map'
  | 'heatmap'
  | 'passing_network'
  | 'formations'
  | 'event_distribution';

export type HeatmapCategory =
  | 'all'
  | 'passes'
  | 'carries'
  | 'shots'
  | 'defensive'
  | 'pressures'
  | 'recoveries'
  | 'interceptions'
  | 'tackles';

// ------------------------------------------------------------------------------
// Shot Map
// ------------------------------------------------------------------------------
export interface ShotMarkerData {
  id: string;
  index: number;
  minute: number;
  second: number;
  period: number;
  team_id: number;
  team_name: string;
  player_id?: number | null;
  player_name?: string | null;
  x: number;
  y: number;
  end_x?: number | null;
  end_y?: number | null;
  end_z?: number | null;
  xg: number;
  outcome: string;
  type: string;
  body_part?: string | null;
  technique?: string | null;
  is_goal: boolean;
  is_penalty_shootout: boolean;
}

export interface ShotMapSummary {
  total_shots: number;
  goals: number;
  total_xg: number;
  avg_xg: number;
  on_target_count: number;
  blocked_count: number;
  off_target_count: number;
}

export interface ShotMapOut {
  match_id: number;
  shots: ShotMarkerData[];
  summary: ShotMapSummary;
  teams: Array<{
    team_id: number;
    team_name: string;
    is_home: boolean;
  }>;
  metadata: Record<string, any>;
}

// ------------------------------------------------------------------------------
// Heatmap
// ------------------------------------------------------------------------------
export interface HeatmapCell {
  x_bin: number;
  y_bin: number;
  x_min: number;
  x_max: number;
  y_min: number;
  y_max: number;
  count: number;
  density: number; // 0.0 to 1.0
}

export interface HeatmapOut {
  match_id: number;
  team_id?: number | null;
  team_name?: string | null;
  player_id?: number | null;
  player_name?: string | null;
  category: string;
  period?: number | null;
  grid_cols: number;
  grid_rows: number;
  cell_width: number;
  cell_height: number;
  total_events: number;
  max_cell_count: number;
  cells: HeatmapCell[];
  metadata: Record<string, any>;
}

// ------------------------------------------------------------------------------
// Passing Network
// ------------------------------------------------------------------------------
export interface PassingNetworkNode {
  player_id: number;
  player_name: string;
  jersey_number?: number | null;
  position_name?: string | null;
  avg_x: number;
  avg_y: number;
  total_passes: number;
  completed_passes: number;
  pass_accuracy: number;
  is_starter: boolean;
}

export interface PassingNetworkEdge {
  passer_id: number;
  passer_name: string;
  recipient_id: number;
  recipient_name: string;
  pass_count: number;
  completed_count: number;
  completion_rate: number;
}

export interface PassingNetworkOut {
  match_id: number;
  team_id: number;
  team_name: string;
  period?: number | null;
  completed_only: boolean;
  min_pass_threshold: number;
  total_network_passes: number;
  nodes: PassingNetworkNode[];
  edges: PassingNetworkEdge[];
  metadata: Record<string, any>;
}

// ------------------------------------------------------------------------------
// Formations & Starting Positions
// ------------------------------------------------------------------------------
export interface FormationPlayerPosition {
  player_id: number;
  player_name: string;
  jersey_number?: number | null;
  position_id?: number | null;
  position_name?: string | null;
  x: number;
  y: number;
  is_starter: boolean;
}

export interface SubstitutePlayerData {
  player_id: number;
  player_name: string;
  jersey_number?: number | null;
  position_name?: string | null;
}

export interface TeamFormationData {
  team_id: number;
  team_name: string;
  formation: string;
  starters: FormationPlayerPosition[];
  substitutes: SubstitutePlayerData[];
}

export interface TacticalFormationsOut {
  match_id: number;
  home_team: TeamFormationData;
  away_team: TeamFormationData;
  metadata: Record<string, any>;
}

// ------------------------------------------------------------------------------
// Tactical Event Distribution
// ------------------------------------------------------------------------------
export interface TeamEventDistribution {
  team_id: number;
  team_name: string;
  passes: number;
  carries: number;
  shots: number;
  pressures: number;
  tackles: number;
  interceptions: number;
  clearances: number;
  ball_recoveries: number;
  blocks: number;
  fouls_committed: number;
  aerial_duels: number;
}

export interface EventDistributionOut {
  match_id: number;
  period?: number | null;
  home_team: TeamEventDistribution;
  away_team: TeamEventDistribution;
  metadata: Record<string, any>;
}
