from typing import List, Optional
from pydantic import BaseModel, Field


class SeasonOut(BaseModel):
    season_id: int = Field(..., description="StatsBomb Season ID")
    season_name: str = Field(..., description="Season name / year, e.g., '2022/2023'")
    competition_id: Optional[int] = Field(None, description="Associated Competition ID")
    competition_name: Optional[str] = Field(None, description="Associated Competition name")
    match_updated: Optional[str] = Field(None, description="Last update timestamp from source")
    match_updated_360: Optional[str] = Field(None, description="Last update timestamp for 360 data")
    match_available_360: Optional[str] = Field(None, description="Availability flag for 360 data")
    match_available: Optional[str] = Field(None, description="Availability flag for match data")


class CompetitionOut(BaseModel):
    competition_id: int = Field(..., description="StatsBomb Competition ID")
    competition_name: str = Field(..., description="Competition name, e.g., 'FIFA World Cup'")
    country_name: Optional[str] = Field(None, description="Country or host region name")
    competition_gender: Optional[str] = Field(None, description="'male' or 'female'")
    competition_youth: Optional[bool] = Field(None, description="Whether this is a youth competition")
    competition_international: Optional[bool] = Field(None, description="Whether this is an international tournament")
    available_seasons: List[SeasonOut] = Field(
        default_factory=list, description="Seasons available for this competition"
    )
