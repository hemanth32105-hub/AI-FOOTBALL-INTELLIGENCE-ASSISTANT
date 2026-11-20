export interface HealthResponse {
  status: string;
  app: string;
  version: string;
  environment: string;
  timestamp: string;
  system: {
    python_version: string;
    platform: string;
    api_prefix: string;
  };
}

export interface NavigationItem {
  name: string;
  path: string;
  icon: string;
  description: string;
  phase: string;
}

export interface SeasonInfo {
  season_id: number;
  season_name: string;
  competition_id?: number;
  competition_name?: string;
  match_updated?: string;
  match_updated_360?: string;
  match_available_360?: string;
  match_available?: string;
}

export interface CompetitionInfo {
  competition_id: number;
  competition_name: string;
  country_name?: string;
  competition_gender?: string;
  competition_youth?: boolean;
  competition_international?: boolean;
  available_seasons: SeasonInfo[];
}

export interface TeamDetails {
  team_id: number;
  team_name: string;
  team_gender?: string;
  team_group?: string;
  country?: {
    id: number;
    name: string;
  };
  managers?: Array<{
    id: number;
    name: string;
    nickname?: string;
    dob?: string;
    country?: {
      id: number;
      name: string;
    };
  }>;
}

export interface MatchInfo {
  match_id: number;
  match_date: string;
  kick_off?: string;
  competition_id: number;
  competition_name: string;
  season_id: number;
  season_name: string;
  home_team: TeamDetails;
  away_team: TeamDetails;
  home_score?: number | null;
  away_score?: number | null;
  match_status?: string;
  match_week?: number;
  competition_stage?: {
    id: number;
    name: string;
  };
  stadium?: {
    id: number;
    name: string;
    country?: {
      id: number;
      name: string;
    };
  };
  referee?: {
    id: number;
    name: string;
    country?: {
      id: number;
      name: string;
    };
  };
  has_360: boolean;
  metadata?: Record<string, any>;
}

export type ResourceStatus = 'AVAILABLE' | 'NOT_DOWNLOADED' | 'NOT_PROVIDED' | 'FAILED';

export interface MatchAvailabilityInfo {
  match_id: number;
  metadata: ResourceStatus;
  events: ResourceStatus;
  lineups: ResourceStatus;
  three_sixty: ResourceStatus;
  retrieved_at?: string;
  notes?: string;
}

export interface TeamMatchStats {
  team_id: number;
  team_name: string;
  score?: number | null;
  shots: number;
  shots_on_target: number;
  xg?: number | null;
  passes: number;
  passes_completed: number;
  pass_completion_rate?: number | null;
  yellow_cards: number;
  red_cards: number;
  substitutions: number;
  fouls_committed: number;
  corners: number;
  formation?: string | null;
  possession_pct?: number | null;
}

export interface MatchStatisticsInfo {
  match_id: number;
  home_team: TeamMatchStats;
  away_team: TeamMatchStats;
  has_xg: boolean;
  possession_available: boolean;
  notes?: string | null;
}

export interface PositionRecord {
  position_id: number;
  position: string;
  from?: string;
  to?: string;
  from_period?: number;
  to_period?: number;
  start_reason?: string;
  end_reason?: string;
}

export interface CardRecord {
  time: string;
  card_type: string;
  reason?: string;
  period?: number;
}

export interface PlayerLineup {
  player_id: number;
  player_name: string;
  player_nickname?: string | null;
  jersey_number: number;
  country?: {
    id: number;
    name: string;
  };
  positions: PositionRecord[];
  cards: CardRecord[];
}

export interface TeamLineupInfo {
  team_id: number;
  team_name: string;
  lineup: PlayerLineup[];
}

export interface EventInfo {
  id: string;
  index: number;
  period: number;
  timestamp: string;
  minute: number;
  second: number;
  type: {
    id: number;
    name: string;
  };
  team: {
    id: number;
    name: string;
  };
  possession?: number;
  possession_team?: {
    id: number;
    name: string;
  };
  play_pattern?: {
    id: number;
    name: string;
  };
  player?: {
    id: number;
    name: string;
  };
  position?: {
    id: number;
    name: string;
  };
  location?: [number, number];
  duration?: number;
  under_pressure?: boolean;
  out?: boolean;
  pass_details?: Record<string, any>;
  shot_details?: Record<string, any>;
  carry_details?: Record<string, any>;
  dribble_details?: Record<string, any>;
  foul_committed_details?: Record<string, any>;
  substitution_details?: Record<string, any>;
  tactics_details?: Record<string, any>;
  goalkeeper_details?: Record<string, any>;
  raw_event: Record<string, any>;
}

export interface EventListResponse {
  match_id: number;
  total_events: number;
  filtered_events: number;
  limit: number;
  offset: number;
  events: EventInfo[];
}

export * from './teamAnalytics';
export * from './tactical';
export * from './playerAnalytics';
export * from './ai';
export * from './report';

