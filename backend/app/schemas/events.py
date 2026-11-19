from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class EventOut(BaseModel):
    id: str = Field(..., description="Unique StatsBomb UUID for this event")
    index: int = Field(..., description="Chronological sequential event index")
    period: int = Field(..., description="Match period (1 = 1st Half, 2 = 2nd Half, 3/4 = Extra Time, 5 = Penalties)")
    timestamp: str = Field(..., description="Match time offset within period (HH:MM:SS.mmm)")
    minute: int = Field(..., description="Current match minute")
    second: int = Field(..., description="Current match second")
    type: Dict[str, Any] = Field(..., description="Event type object containing 'id' and 'name'")
    team: Dict[str, Any] = Field(..., description="Acting team object containing 'id' and 'name'")
    possession: Optional[int] = Field(None, description="Possession sequence identifier")
    possession_team: Optional[Dict[str, Any]] = Field(None, description="Team in possession during this sequence")
    play_pattern: Optional[Dict[str, Any]] = Field(None, description="Play pattern, e.g., 'Regular Play', 'From Corner'")
    player: Optional[Dict[str, Any]] = Field(None, description="Acting player object containing 'id' and 'name'")
    position: Optional[Dict[str, Any]] = Field(None, description="Position object where the player was operating")
    location: Optional[List[float]] = Field(None, description="Pitch location coordinates [x, y] on the standardized StatsBomb [0, 120] x [0, 80] reference grid")
    duration: Optional[float] = Field(None, description="Event action duration in seconds")
    under_pressure: Optional[bool] = Field(None, description="Flag indicating if the player was pressured by opponent")
    off_camera: Optional[bool] = Field(None, description="Flag indicating if event occurred out of broadcast view")
    out: Optional[bool] = Field(None, description="Flag indicating if ball left the field of play")
    related_events: Optional[List[str]] = Field(None, description="UUIDs of linked companion events")

    # Domain-specific nested structures preserved directly
    pass_details: Optional[Dict[str, Any]] = Field(None, description="Pass technical metrics, recipient, angle, length")
    shot_details: Optional[Dict[str, Any]] = Field(None, description="Shot xG, body part, outcome, freeze frame")
    carry_details: Optional[Dict[str, Any]] = Field(None, description="Ball carry trajectory and end coordinates")
    dribble_details: Optional[Dict[str, Any]] = Field(None, description="Dribble duel outcome and details")
    duel_details: Optional[Dict[str, Any]] = Field(None, description="Aerial / ground duel categorization")
    interception_details: Optional[Dict[str, Any]] = Field(None, description="Interception outcome")
    ball_recovery_details: Optional[Dict[str, Any]] = Field(None, description="Recovery details")
    clearance_details: Optional[Dict[str, Any]] = Field(None, description="Clearance details")
    foul_committed_details: Optional[Dict[str, Any]] = Field(None, description="Foul type and card information")
    foul_won_details: Optional[Dict[str, Any]] = Field(None, description="Foul won details")
    substitution_details: Optional[Dict[str, Any]] = Field(None, description="Substitution replacement and reason")
    tactics_details: Optional[Dict[str, Any]] = Field(None, description="Formation shifts and positional lineup grid")
    goalkeeper_details: Optional[Dict[str, Any]] = Field(None, description="Goalkeeper positioning and intervention metrics")

    # Complete unmodified original source event
    raw_event: Dict[str, Any] = Field(
        ...,
        description="Complete original StatsBomb raw JSON payload preserved without any data loss or reduction",
    )


class EventListResponse(BaseModel):
    match_id: int = Field(..., description="Match ID")
    total_events: int = Field(..., description="Total events available in match source")
    filtered_events: int = Field(..., description="Events matching applied query criteria")
    limit: int = Field(..., description="Page limit applied")
    offset: int = Field(..., description="Offset applied")
    events: List[EventOut] = Field(..., description="List of normalized events")
