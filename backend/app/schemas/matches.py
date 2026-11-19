from enum import Enum
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class ResourceStatus(str, Enum):
    AVAILABLE = "AVAILABLE"
    NOT_DOWNLOADED = "NOT_DOWNLOADED"
    NOT_PROVIDED = "NOT_PROVIDED"
    FAILED = "FAILED"


class TeamInfo(BaseModel):
    team_id: int = Field(..., description="StatsBomb Team ID")
    team_name: str = Field(..., description="Full team name")
    team_gender: Optional[str] = Field(None, description="Gender classification")
    team_group: Optional[str] = Field(None, description="Tournament group, e.g., 'Group F'")
    country: Optional[Dict[str, Any]] = Field(None, description="Country object from source")
    managers: Optional[List[Dict[str, Any]]] = Field(None, description="Coaching staff details")


class MatchOut(BaseModel):
    match_id: int = Field(..., description="Unique StatsBomb Match ID")
    match_date: str = Field(..., description="Match calendar date (YYYY-MM-DD)")
    kick_off: Optional[str] = Field(None, description="Kickoff time")
    competition_id: int = Field(..., description="Competition ID")
    competition_name: str = Field(..., description="Competition name")
    season_id: int = Field(..., description="Season ID")
    season_name: str = Field(..., description="Season label")
    home_team: TeamInfo = Field(..., description="Home team details")
    away_team: TeamInfo = Field(..., description="Away team details")
    home_score: Optional[int] = Field(None, description="Official final home score")
    away_score: Optional[int] = Field(None, description="Official final away score")
    match_status: Optional[str] = Field(None, description="Status string, e.g., 'available'")
    match_week: Optional[int] = Field(None, description="Matchday / week number")
    competition_stage: Optional[Dict[str, Any]] = Field(None, description="Stage info (group, knockout)")
    stadium: Optional[Dict[str, Any]] = Field(None, description="Stadium venue details")
    referee: Optional[Dict[str, Any]] = Field(None, description="Match referee details")
    has_360: bool = Field(default=False, description="Whether 360 data is available")
    metadata: Dict[str, Any] = Field(default_factory=dict, description="Additional unmapped match metadata")


class MatchAvailabilityOut(BaseModel):
    match_id: int = Field(..., description="Match ID")
    metadata: ResourceStatus = Field(..., description="Status of match metadata")
    events: ResourceStatus = Field(..., description="Status of match events")
    lineups: ResourceStatus = Field(..., description="Status of match lineups")
    three_sixty: ResourceStatus = Field(..., description="Status of 360 frames")
    retrieved_at: Optional[str] = Field(None, description="Timestamp of most recent cache retrieval")
    notes: Optional[str] = Field(None, description="Availability diagnostics")
