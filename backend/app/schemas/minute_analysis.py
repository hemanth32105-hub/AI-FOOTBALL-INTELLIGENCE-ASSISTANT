from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field

from backend.app.schemas.team_analytics import MetricStatus


class MatchClock(BaseModel):
    """
    Standardized, normalized football match clock.
    Handles regulation, stoppage time, extra time, and penalty shootouts deterministically.
    """
    minute: int = Field(..., description="Chronological match minute from event data")
    second: int = Field(..., description="Match second within the minute")
    period: int = Field(..., description="Match period (1: 1st Half, 2: 2nd Half, 3: ET1, 4: ET2, 5: Shootout)")
    stoppage_minute: Optional[int] = Field(None, description="Stoppage minute offset if elapsed time is beyond regulation")
    display_time: str = Field(..., description="Standardized display string (e.g. 12', 45+2', 90+4', 105', 120+1', PEN)")
    is_stoppage: bool = Field(False, description="True if event occurred during additional/stoppage time")
    is_extra_time: bool = Field(False, description="True if event occurred during extra time periods (3 or 4)")
    is_shootout: bool = Field(False, description="True if event occurred during penalty shootout (period 5)")


class ImportantEventClassification(BaseModel):
    """
    Deterministic rule-based classification identifying critical match turning points.
    """
    is_important: bool = Field(..., description="True if event is classified as key match action")
    category: Optional[str] = Field(None, description="Category: GOAL, OWN_GOAL, PENALTY_GOAL, RED_CARD, SECOND_YELLOW, YELLOW_CARD, SUBSTITUTION, VAR, WOODWORK, BIG_CHANCE")
    badge_label: Optional[str] = Field(None, description="Short UI pill label (e.g. 'Goal', 'Red Card', 'Sub')")
    reason: Optional[str] = Field(None, description="Detailed justification for classification")


class MinuteEventOut(BaseModel):
    """
    Normalized chronological match event with normalized clock and human-readable description.
    """
    id: str = Field(..., description="StatsBomb unique event UUID")
    index: int = Field(..., description="Sequential event sequence index for tie-breaking")
    period: int = Field(..., description="Match period")
    timestamp: str = Field(..., description="Period timestamp (HH:MM:SS.mmm)")
    clock: MatchClock = Field(..., description="Normalized match clock")
    team_id: int = Field(..., description="Team ID")
    team_name: str = Field(..., description="Team name")
    player_id: Optional[int] = Field(None, description="Acting player ID")
    player_name: Optional[str] = Field(None, description="Acting player name")
    event_type: str = Field(..., description="Event type name (e.g. Pass, Shot, Foul Committed)")
    event_outcome: Optional[str] = Field(None, description="Outcome of the action (e.g. Goal, Saved, Incomplete)")
    description: str = Field(..., description="Deterministic human-readable event description")
    location: Optional[List[float]] = Field(None, description="Event coordinates [x, y] on StatsBomb grid [0-120, 0-80]")
    importance: ImportantEventClassification = Field(..., description="Key event classification")
    details: Dict[str, Any] = Field(default_factory=dict, description="Domain-specific technical attributes")
    status: MetricStatus = Field(default=MetricStatus.AVAILABLE, description="Availability status")


class MinuteSummaryItem(BaseModel):
    """
    Chronological minute-by-minute aggregation container for momentum and distribution analytics.
    """
    period: int = Field(..., description="Period number")
    minute: int = Field(..., description="Elapsed minute")
    display_time: str = Field(..., description="Display time label (e.g. 23', 45+1')")
    home_events_count: int = Field(0, description="Total events for home team in this minute")
    away_events_count: int = Field(0, description="Total events for away team in this minute")
    total_events_count: int = Field(0, description="Sum of both teams' events")
    goals: int = Field(0, description="Goals scored in this minute")
    shots: int = Field(0, description="Shot attempts in this minute")
    shots_on_target: int = Field(0, description="Shots on target in this minute")
    fouls: int = Field(0, description="Fouls committed in this minute")
    cards: int = Field(0, description="Cards issued in this minute")
    corners: int = Field(0, description="Corner kicks awarded in this minute")
    substitutions: int = Field(0, description="Substitutions made in this minute")
    event_type_breakdown: Dict[str, int] = Field(default_factory=dict, description="Count per event type")
    important_events: List[MinuteEventOut] = Field(default_factory=list, description="Key turning points in this minute")
    home_activity_score: float = Field(0.0, description="Event-based attacking activity score for home team")
    away_activity_score: float = Field(0.0, description="Event-based attacking activity score for away team")
    net_momentum: float = Field(0.0, description="Net attacking balance (home minus away)")


class MinuteAnalysisSummaryOut(BaseModel):
    """
    Complete minute-by-minute narrative and activity summary for the match.
    """
    match_id: int = Field(..., description="StatsBomb match ID")
    home_team_id: int = Field(..., description="Home team ID")
    home_team_name: str = Field(..., description="Home team name")
    away_team_id: int = Field(..., description="Away team ID")
    away_team_name: str = Field(..., description="Away team name")
    total_minutes: int = Field(..., description="Total nominal match minutes")
    minutes: List[MinuteSummaryItem] = Field(default_factory=list, description="Chronological minute slices")
    metadata: Dict[str, Any] = Field(default_factory=dict, description="Analytical methodology context")


class PeriodSummaryItem(BaseModel):
    """
    Segmented summary for each distinct match period (1st half, 2nd half, extra times, shootout).
    """
    period: int = Field(..., description="Period identifier (1..5)")
    period_name: str = Field(..., description="Formal period title")
    start_minute: int = Field(..., description="Starting minute recorded")
    end_minute: int = Field(..., description="Ending minute recorded")
    duration_minutes: int = Field(..., description="Elapsed duration including stoppage time")
    total_events: int = Field(..., description="Total events logged in period")
    home_events: int = Field(..., description="Home events count")
    away_events: int = Field(..., description="Away events count")
    home_goals: int = Field(..., description="Home goals scored")
    away_goals: int = Field(..., description="Away goals scored")
    home_shots: int = Field(..., description="Home shots attempted")
    away_shots: int = Field(..., description="Away shots attempted")
    home_cards: int = Field(..., description="Home cards issued")
    away_cards: int = Field(..., description="Away cards issued")
    home_substitutions: int = Field(..., description="Home substitutions executed")
    away_substitutions: int = Field(..., description="Away substitutions executed")
    first_event_timestamp: Optional[str] = Field(None, description="First recorded timestamp in period")
    last_event_timestamp: Optional[str] = Field(None, description="Last recorded timestamp in period")
    first_event_clock: Optional[str] = Field(None, description="Clock display of first event (e.g. 0', 45')")
    last_event_clock: Optional[str] = Field(None, description="Clock display of last event (e.g. 45+6', 90+4', 105+2', 120+5')")
    elapsed_event_span_seconds: Optional[float] = Field(None, description="Precise seconds elapsed between first and last event timestamp")
    observed_minute_bucket_count: Optional[int] = Field(None, description="Count of integer minute buckets spanned in this period")
    nominal_duration_minutes: Optional[int] = Field(None, description="Official nominal regulation minutes for period (45 for halves, 15 for ET)")
    penalty_kicks_attempted: Optional[int] = Field(None, description="Shootout only: penalty kicks taken")
    penalty_kicks_scored: Optional[int] = Field(None, description="Shootout only: penalty kicks scored")
    penalty_kicks_missed: Optional[int] = Field(None, description="Shootout only: penalty kicks missed or saved")
    status: MetricStatus = Field(default=MetricStatus.AVAILABLE, description="Period data availability")


class PeriodAnalysisOut(BaseModel):
    """
    Period breakdown analysis container separating regular, extra time, and shootouts.
    """
    match_id: int = Field(..., description="StatsBomb match ID")
    periods: List[PeriodSummaryItem] = Field(default_factory=list, description="Period summaries")
    metadata: Dict[str, Any] = Field(default_factory=dict, description="Metadata and period notes")


class MinuteChronologyResponse(BaseModel):
    """
    Paginated and filtered chronological event timeline response.
    """
    match_id: int = Field(..., description="Match ID")
    total_events: int = Field(..., description="Total events in match")
    filtered_events: int = Field(..., description="Events matching applied filters")
    page: int = Field(..., description="Current page (1-based)")
    page_size: int = Field(..., description="Items per page")
    total_pages: int = Field(..., description="Total pages available")
    events: List[MinuteEventOut] = Field(default_factory=list, description="Ordered chronological events")
