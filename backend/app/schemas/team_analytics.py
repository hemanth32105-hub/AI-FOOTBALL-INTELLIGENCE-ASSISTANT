from enum import Enum
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field

from backend.app.schemas.matches import MatchOut


class MetricStatus(str, Enum):
    AVAILABLE = "AVAILABLE"
    PARTIAL = "PARTIAL"
    NOT_PROVIDED = "NOT_PROVIDED"
    NOT_SUPPORTED = "NOT_SUPPORTED"
    INSUFFICIENT_DATA = "INSUFFICIENT_DATA"


class AnalyticsMetric(BaseModel):
    """
    Standardized typed model for a football analytics metric.
    Guarantees transparent methodology, sample denominators, and clear availability status.
    """
    metric: str = Field(..., description="Unique machine-readable metric key")
    label: str = Field(..., description="Human-readable display name")
    value: Optional[float] = Field(None, description="Computed numerical value, or None if unavailable")
    unit: Optional[str] = Field(None, description="Metric unit (e.g. '%', 'passes', 'goals', 'xG')")
    status: MetricStatus = Field(default=MetricStatus.AVAILABLE, description="Availability classification")
    numerator: Optional[float] = Field(None, description="Numerator of the calculation if applicable")
    denominator: Optional[float] = Field(None, description="Denominator of the calculation if applicable")
    methodology: str = Field(..., description="Documented calculation rule and formula")
    source_fields: List[str] = Field(default_factory=list, description="StatsBomb event fields utilized")
    notes: Optional[str] = Field(None, description="Diagnostic context or reasons for partial/missing state")


class AttackingAnalytics(BaseModel):
    goals: AnalyticsMetric
    open_play_goals: AnalyticsMetric
    penalty_goals: AnalyticsMetric
    own_goals_received: AnalyticsMetric
    total_shots: AnalyticsMetric
    shots_on_target: AnalyticsMetric
    shots_off_target: AnalyticsMetric
    blocked_shots: AnalyticsMetric
    saved_shots: AnalyticsMetric
    xg: AnalyticsMetric
    xg_per_shot: AnalyticsMetric
    shot_conversion_rate: AnalyticsMetric
    shot_accuracy_rate: AnalyticsMetric


class PassingAnalytics(BaseModel):
    total_passes: AnalyticsMetric
    completed_passes: AnalyticsMetric
    incomplete_passes: AnalyticsMetric
    pass_completion_rate: AnalyticsMetric
    forward_passes: AnalyticsMetric
    backward_passes: AnalyticsMetric
    lateral_passes: AnalyticsMetric
    short_passes: AnalyticsMetric
    medium_passes: AnalyticsMetric
    long_passes: AnalyticsMetric
    crosses: AnalyticsMetric
    through_balls: AnalyticsMetric
    switches: AnalyticsMetric
    key_passes: AnalyticsMetric
    assists: AnalyticsMetric
    progressive_passes: AnalyticsMetric


class DefensiveAnalytics(BaseModel):
    tackles_attempted: AnalyticsMetric
    tackles_won: AnalyticsMetric
    interceptions: AnalyticsMetric
    clearances: AnalyticsMetric
    blocks: AnalyticsMetric
    ball_recoveries: AnalyticsMetric
    pressures: AnalyticsMetric
    counterpressures: AnalyticsMetric
    ground_duels: AnalyticsMetric
    aerial_duels_won: AnalyticsMetric
    aerial_duels_lost: AnalyticsMetric
    aerial_duel_win_rate: AnalyticsMetric


class DisciplineAnalytics(BaseModel):
    fouls_committed: AnalyticsMetric
    yellow_cards: AnalyticsMetric
    second_yellow_cards: AnalyticsMetric
    straight_red_cards: AnalyticsMetric
    total_dismissals: AnalyticsMetric
    offsides: AnalyticsMetric
    penalties_conceded: AnalyticsMetric
    penalties_won: AnalyticsMetric


class TerritorialAnalytics(BaseModel):
    field_tilt_pct: AnalyticsMetric
    final_third_entries: AnalyticsMetric
    final_third_passes: AnalyticsMetric
    final_third_carries: AnalyticsMetric
    progressive_carries: AnalyticsMetric


class AdvancedAnalytics(BaseModel):
    ppda: AnalyticsMetric
    attack_efficiency: AnalyticsMetric
    xg_difference: AnalyticsMetric
    shot_volume_difference: AnalyticsMetric


class TeamAnalyticsSection(BaseModel):
    team_id: int
    team_name: str
    is_home: bool
    attacking: AttackingAnalytics
    passing: PassingAnalytics
    defending: DefensiveAnalytics
    discipline: DisciplineAnalytics
    territorial: TerritorialAnalytics
    advanced: AdvancedAnalytics


class TeamComparisonItem(BaseModel):
    metric: str
    label: str
    unit: Optional[str] = None
    home_value: Optional[float] = None
    away_value: Optional[float] = None
    home_status: MetricStatus = MetricStatus.AVAILABLE
    away_status: MetricStatus = MetricStatus.AVAILABLE
    methodology: str
    higher_is_better: bool = True


class DataCoverageSummary(BaseModel):
    total_events: int
    events_with_team: int
    events_with_location: int
    location_coverage_pct: float
    xg_coverage_status: MetricStatus
    coordinate_reference: str = "StatsBomb unitless 120 x 80 continuous pitch grid"
    notes: Optional[str] = None


class TeamAnalyticsOut(BaseModel):
    match_id: int
    match: MatchOut
    home_team: TeamAnalyticsSection
    away_team: TeamAnalyticsSection
    comparison: List[TeamComparisonItem]
    data_coverage: DataCoverageSummary
    notes: List[str] = Field(default_factory=list, description="Match-wide analytical notes and caveats")
    generated_at: str
