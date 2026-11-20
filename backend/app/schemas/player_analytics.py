from enum import Enum
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field

from backend.app.schemas.team_analytics import AnalyticsMetric, MetricStatus


class AppearanceStatus(str, Enum):
    STARTER = "STARTER"
    SUBSTITUTE_USED = "SUBSTITUTE_USED"
    UNUSED_SUBSTITUTE = "UNUSED_SUBSTITUTE"


class PlayerRole(str, Enum):
    GOALKEEPER = "goalkeeper"
    CENTRE_BACK = "centre_back"
    FULL_BACK = "full_back"
    DEFENSIVE_MIDFIELDER = "defensive_midfielder"
    CENTRAL_MIDFIELDER = "central_midfielder"
    ATTACKING_MIDFIELDER = "attacking_midfielder"
    WINGER = "winger"
    STRIKER = "striker"
    UNKNOWN = "unknown"


# ==============================================================================
# PLAYER PARTICIPATION & ROSTER SCHEMAS
# ==============================================================================

class PlayerParticipation(BaseModel):
    """
    Roster entry and participation telemetry for an individual player in a match.
    """
    player_id: int = Field(..., description="Unique StatsBomb Player ID")
    player_name: str = Field(..., description="Player display name")
    player_nickname: Optional[str] = Field(None, description="Player nickname / common name")
    team_id: int = Field(..., description="Team ID")
    team_name: str = Field(..., description="Team Name")
    jersey_number: Optional[int] = Field(None, description="Squad shirt number")
    position_id: Optional[int] = Field(None, description="Primary StatsBomb position ID")
    position_name: Optional[str] = Field(None, description="Primary StatsBomb position name")
    role: PlayerRole = Field(default=PlayerRole.UNKNOWN, description="Classified tactical role category")
    is_starter: bool = Field(False, description="True if included in starting XI")
    appearance_status: AppearanceStatus = Field(..., description="Appearance category")
    minutes_played: int = Field(0, description="Calculated actual on-pitch minutes played")
    sub_in_minute: Optional[int] = Field(None, description="Match minute player was substituted on")
    sub_out_minute: Optional[int] = Field(None, description="Match minute player was substituted off")
    event_count: int = Field(0, description="Count of recorded match events involving this player")


class MatchPlayerListOut(BaseModel):
    """
    Response model for all players in a match grouped by team.
    """
    match_id: int = Field(..., description="StatsBomb Match ID")
    home_team_id: int = Field(..., description="Home team ID")
    home_team_name: str = Field(..., description="Home team name")
    away_team_id: int = Field(..., description="Away team ID")
    away_team_name: str = Field(..., description="Away team name")
    home_players: List[PlayerParticipation] = Field(default_factory=list, description="Home squad players")
    away_players: List[PlayerParticipation] = Field(default_factory=list, description="Away squad players")
    metadata: Dict[str, Any] = Field(default_factory=dict, description="Match roster metadata")


# ==============================================================================
# STATISTICAL SECTION SCHEMAS
# ==============================================================================

class PlayerAttackingStats(BaseModel):
    """Individual player attacking metrics."""
    goals: AnalyticsMetric
    open_play_goals: AnalyticsMetric
    penalty_goals: AnalyticsMetric
    assists: AnalyticsMetric
    total_shots: AnalyticsMetric
    shots_on_target: AnalyticsMetric
    shots_off_target: AnalyticsMetric
    blocked_shots: AnalyticsMetric
    xg: AnalyticsMetric
    xg_per_shot: AnalyticsMetric
    goals_minus_xg: AnalyticsMetric
    shot_conversion_rate: AnalyticsMetric
    shot_accuracy_rate: AnalyticsMetric
    key_passes: AnalyticsMetric
    successful_carries: AnalyticsMetric
    progressive_carries: AnalyticsMetric
    crosses: AnalyticsMetric
    successful_crosses: AnalyticsMetric
    through_balls: AnalyticsMetric


class PlayerPassingStats(BaseModel):
    """Individual player passing telemetry."""
    total_passes: AnalyticsMetric
    completed_passes: AnalyticsMetric
    incomplete_passes: AnalyticsMetric
    pass_completion_rate: AnalyticsMetric
    key_passes: AnalyticsMetric
    progressive_passes: AnalyticsMetric
    forward_passes: AnalyticsMetric
    backward_passes: AnalyticsMetric
    lateral_passes: AnalyticsMetric
    through_balls: AnalyticsMetric
    crosses: AnalyticsMetric
    switches: AnalyticsMetric
    passes_into_final_third: AnalyticsMetric
    passes_into_penalty_area: AnalyticsMetric
    passes_received: AnalyticsMetric


class PlayerDefensiveStats(BaseModel):
    """Individual player defensive actions."""
    tackles: AnalyticsMetric
    successful_tackles: AnalyticsMetric
    interceptions: AnalyticsMetric
    clearances: AnalyticsMetric
    ball_recoveries: AnalyticsMetric
    blocks: AnalyticsMetric
    pressures: AnalyticsMetric
    counterpressures: AnalyticsMetric
    fouls_committed: AnalyticsMetric
    ground_duels_contested: AnalyticsMetric
    ground_duels_won: AnalyticsMetric
    aerial_duels_contested: AnalyticsMetric
    aerial_duels_won: AnalyticsMetric
    aerial_duel_win_rate: AnalyticsMetric


class PlayerDisciplineStats(BaseModel):
    """Individual player disciplinary records."""
    yellow_cards: AnalyticsMetric
    second_yellow_red_cards: AnalyticsMetric
    straight_red_cards: AnalyticsMetric
    total_dismissals: AnalyticsMetric
    fouls_committed: AnalyticsMetric
    fouls_won: AnalyticsMetric
    offsides: AnalyticsMetric
    penalties_conceded: AnalyticsMetric
    penalties_won: AnalyticsMetric


class PlayerGoalkeeperStats(BaseModel):
    """Goalkeeper-specific telemetry."""
    saves: AnalyticsMetric
    goals_conceded: AnalyticsMetric
    shots_faced_on_target: AnalyticsMetric
    save_percentage: AnalyticsMetric
    penalties_saved: AnalyticsMetric
    punches: AnalyticsMetric
    claims: AnalyticsMetric
    keeper_sweeper_actions: AnalyticsMetric
    distribution_passes: AnalyticsMetric
    distribution_accuracy: AnalyticsMetric


class PlayerPer90Stats(BaseModel):
    """Per-90 normalized metrics for players with sufficient playing time."""
    minutes_basis: int = Field(..., description="Playing time denominator used for per-90 scaling")
    is_statistically_reliable: bool = Field(True, description="True if player played >= 15 minutes")
    goals_per_90: AnalyticsMetric
    assists_per_90: AnalyticsMetric
    shots_per_90: AnalyticsMetric
    xg_per_90: AnalyticsMetric
    key_passes_per_90: AnalyticsMetric
    total_passes_per_90: AnalyticsMetric
    completed_passes_per_90: AnalyticsMetric
    tackles_per_90: AnalyticsMetric
    interceptions_per_90: AnalyticsMetric
    ball_recoveries_per_90: AnalyticsMetric
    pressures_per_90: AnalyticsMetric


# ==============================================================================
# PLAYER RATING SCHEMAS
# ==============================================================================

class RatingConfidence(str, Enum):
    HIGH = "HIGH"         # 60+ minutes
    MEDIUM = "MEDIUM"     # 30-59 minutes
    PARTIAL = "PARTIAL"   # 15-29 minutes
    INSUFFICIENT = "INSUFFICIENT" # < 15 minutes


class PlayerRatingComponent(BaseModel):
    """Score contribution for a tactical dimension (0.0 to 10.0 scale)."""
    name: str = Field(..., description="Component name, e.g., 'Attacking'")
    score: float = Field(..., description="Computed score [1.0, 10.0]")
    weight: float = Field(..., description="Role-specific weighting fraction [0.0, 1.0]")
    weighted_score: float = Field(..., description="Component contribution to total rating")
    status: MetricStatus = Field(default=MetricStatus.AVAILABLE, description="Availability status of component metrics")
    notes: Optional[str] = Field(None, description="Diagnostic notes or missing metric explanations")


class MetricContribution(BaseModel):
    """Specific metric that influenced the rating."""
    metric_label: str = Field(..., description="Metric display name")
    value: float = Field(..., description="Recorded metric value")
    impact: str = Field(..., description="'POSITIVE', 'NEGATIVE', or 'NEUTRAL'")
    delta: float = Field(..., description="Score adjustment amount")
    reason: str = Field(..., description="Documented justification for adjustment")


class PlayerRatingOut(BaseModel):
    """
    Transparent, deterministic player rating model (0.0 to 10.0).
    """
    player_id: int = Field(..., description="Player ID")
    player_name: str = Field(..., description="Player name")
    role: PlayerRole = Field(..., description="Role profile evaluated")
    overall_rating: Optional[float] = Field(None, description="Calculated 1.0 to 10.0 rating for active players, or None if unrated/insufficient")
    confidence: RatingConfidence = Field(..., description="Multi-factor reliability classification based on minutes, feed completeness, and role metric availability")
    status: MetricStatus = Field(default=MetricStatus.AVAILABLE, description="Rating availability")
    minutes_played: int = Field(..., description="Actual match minutes evaluated")
    components: List[PlayerRatingComponent] = Field(default_factory=list, description="Component score breakdown")
    key_contributions: List[MetricContribution] = Field(default_factory=list, description="Primary positive/negative metric factors")
    methodology: str = Field(..., description="Documented deterministic rating formula and weighting rules")
    limitations: Optional[str] = Field(None, description="Analytical constraints and caveats")


# ==============================================================================
# COMPLETE PLAYER PROFILE & COMPARISON SCHEMAS
# ==============================================================================

class PlayerAnalyticsOut(BaseModel):
    """
    Comprehensive analytical profile for a single player in a match.
    """
    match_id: int = Field(..., description="StatsBomb match ID")
    participation: PlayerParticipation = Field(..., description="Player participation details")
    attacking: PlayerAttackingStats = Field(..., description="Attacking telemetry")
    passing: PlayerPassingStats = Field(..., description="Passing telemetry")
    defensive: PlayerDefensiveStats = Field(..., description="Defensive telemetry")
    discipline: PlayerDisciplineStats = Field(..., description="Disciplinary records")
    goalkeeping: Optional[PlayerGoalkeeperStats] = Field(None, description="Goalkeeper telemetry if applicable")
    per_90: Optional[PlayerPer90Stats] = Field(None, description="Per-90 normalized metrics")
    rating: PlayerRatingOut = Field(..., description="Deterministic performance rating")
    metadata: Dict[str, Any] = Field(default_factory=dict, description="Calculation provenance and timestamps")


class PlayerComparisonOut(BaseModel):
    """
    Direct head-to-head comparison between two players from the same match.
    """
    match_id: int = Field(..., description="StatsBomb match ID")
    player_1: PlayerAnalyticsOut = Field(..., description="First player profile")
    player_2: PlayerAnalyticsOut = Field(..., description="Second player profile")
    is_compatible_roles: bool = Field(True, description="True if both players share compatible role groups")
    compatibility_note: Optional[str] = Field(None, description="Context note when comparing different roles or minute disparity")
    radar_metrics: List[Dict[str, Any]] = Field(default_factory=list, description="Normalized metrics (0-100) for radar visualization")
    metadata: Dict[str, Any] = Field(default_factory=dict, description="Comparison parameters")
