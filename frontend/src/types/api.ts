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

export interface MatchInfo {
  match_id: number;
  match_date: string;
  kick_off?: string;
  competition_id: number;
  competition_name: string;
  season_id: number;
  season_name: string;
  home_team: {
    team_id: number;
    team_name: string;
    team_gender?: string;
    team_group?: string;
  };
  away_team: {
    team_id: number;
    team_name: string;
    team_gender?: string;
    team_group?: string;
  };
  home_score?: number;
  away_score?: number;
  match_status?: string;
  has_360: boolean;
}
