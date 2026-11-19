from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class PositionInfo(BaseModel):
    position_id: int = Field(..., description="Position ID")
    position: str = Field(..., description="Position label, e.g., 'Center Forward'")
    from_time: Optional[str] = Field(None, alias="from", description="Match timestamp started playing this position")
    to_time: Optional[str] = Field(None, alias="to", description="Match timestamp stopped playing this position")
    from_period: Optional[int] = Field(None, description="Starting period for position")
    to_period: Optional[int] = Field(None, description="Ending period for position")
    start_reason: Optional[str] = Field(None, description="Start reason (e.g. 'Starting XI')")
    end_reason: Optional[str] = Field(None, description="End reason (e.g. 'Tactical Shift', 'Substitution')")


class CardInfo(BaseModel):
    time: str = Field(..., description="Match timestamp when card was received")
    card_type: str = Field(..., description="Card classification (Yellow Card, Red Card)")
    reason: Optional[str] = Field(None, description="Card infraction reason")
    period: Optional[int] = Field(None, description="Match period")


class PlayerLineupOut(BaseModel):
    player_id: int = Field(..., description="Player ID")
    player_name: str = Field(..., description="Player name")
    player_nickname: Optional[str] = Field(None, description="Player nickname / common name")
    jersey_number: int = Field(..., description="Squad jersey number")
    country: Optional[Dict[str, Any]] = Field(None, description="Country representation")
    positions: List[Dict[str, Any]] = Field(default_factory=list, description="Positional stints during match")
    cards: List[Dict[str, Any]] = Field(default_factory=list, description="Disciplinary card entries")


class TeamLineupOut(BaseModel):
    team_id: int = Field(..., description="Team ID")
    team_name: str = Field(..., description="Team name")
    lineup: List[PlayerLineupOut] = Field(default_factory=list, description="Team players in squad")
