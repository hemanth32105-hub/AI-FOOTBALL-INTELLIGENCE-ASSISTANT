from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


# ==============================================================================
# SHOT MAP SCHEMAS
# ==============================================================================

class ShotMarkerData(BaseModel):
    """
    Representation of an individual shot event in the StatsBomb pitch coordinate system ([0, 120] x [0, 80]).
    """
    id: str = Field(..., description="Unique StatsBomb event UUID")
    index: int = Field(..., description="Event sequence index")
    minute: int = Field(..., description="Match minute")
    second: int = Field(..., description="Match second")
    period: int = Field(..., description="Match period (1: 1st half, 2: 2nd half, 3: ET1, 4: ET2, 5: Shootout)")
    team_id: int = Field(..., description="Shooting team ID")
    team_name: str = Field(..., description="Shooting team name")
    player_id: Optional[int] = Field(None, description="Shooter player ID")
    player_name: Optional[str] = Field(None, description="Shooter player name")
    x: float = Field(..., description="Shot origin X coordinate [0.0, 120.0]")
    y: float = Field(..., description="Shot origin Y coordinate [0.0, 80.0]")
    end_x: Optional[float] = Field(None, description="Shot destination X coordinate if available")
    end_y: Optional[float] = Field(None, description="Shot destination Y coordinate if available")
    end_z: Optional[float] = Field(None, description="Shot destination Z coordinate (goal height) if available")
    xg: float = Field(0.0, description="StatsBomb Expected Goals (xG) metric [0.0, 1.0]")
    outcome: str = Field("Unknown", description="Shot outcome (e.g., Goal, Saved, Blocked, Off T, Wayward, Post)")
    type: str = Field("Open Play", description="Shot context type (e.g., Open Play, Penalty, Free Kick, Corner)")
    body_part: Optional[str] = Field(None, description="Body part used (e.g., Right Foot, Left Foot, Head)")
    technique: Optional[str] = Field(None, description="Technique used (e.g., Normal, Volley, Half Volley, Lob)")
    is_goal: bool = Field(False, description="True if outcome is 'Goal'")
    is_penalty_shootout: bool = Field(False, description="True if period == 5 (shootout)")


class ShotMapSummary(BaseModel):
    """
    Summary metrics for a filtered set of shots.
    """
    total_shots: int = Field(0, description="Total shot count")
    goals: int = Field(0, description="Total goals scored from shots")
    total_xg: float = Field(0.0, description="Sum of expected goals (xG)")
    avg_xg: float = Field(0.0, description="Average xG per shot")
    on_target_count: int = Field(0, description="Shots on target (Goal + Saved)")
    blocked_count: int = Field(0, description="Blocked shots")
    off_target_count: int = Field(0, description="Off-target / Wayward / Post shots")


class ShotMapOut(BaseModel):
    """
    Complete response model for match shot map.
    """
    match_id: int = Field(..., description="StatsBomb Match ID")
    shots: List[ShotMarkerData] = Field(default_factory=list, description="List of shot event markers")
    summary: ShotMapSummary = Field(..., description="Aggregated shot metrics")
    teams: List[Dict[str, Any]] = Field(default_factory=list, description="Teams participating in the match")
    metadata: Dict[str, Any] = Field(default_factory=dict, description="Query context and coordinate metadata")


# ==============================================================================
# HEATMAP SCHEMAS
# ==============================================================================

class HeatmapCell(BaseModel):
    """
    2D spatial aggregation grid cell on the 120x80 pitch.
    """
    x_bin: int = Field(..., description="Column index (0 to grid_cols - 1)")
    y_bin: int = Field(..., description="Row index (0 to grid_rows - 1)")
    x_min: float = Field(..., description="Cell minimum X coordinate")
    x_max: float = Field(..., description="Cell maximum X coordinate")
    y_min: float = Field(..., description="Cell minimum Y coordinate")
    y_max: float = Field(..., description="Cell maximum Y coordinate")
    count: int = Field(0, description="Count of qualifying events located within cell")
    density: float = Field(0.0, description="Normalized relative frequency [0.0, 1.0] based on max cell count")


class HeatmapOut(BaseModel):
    """
    Complete response model for spatial event heatmaps.
    """
    match_id: int = Field(..., description="StatsBomb Match ID")
    team_id: Optional[int] = Field(None, description="Filtered team ID if specific")
    team_name: Optional[str] = Field(None, description="Filtered team name if specific")
    player_id: Optional[int] = Field(None, description="Filtered player ID if specific")
    player_name: Optional[str] = Field(None, description="Filtered player name if specific")
    category: str = Field("all", description="Event category (all, passes, carries, shots, defensive, pressures, recoveries, etc.)")
    period: Optional[int] = Field(None, description="Filtered period if specific (Period 5 excluded by default)")
    grid_cols: int = Field(12, description="Number of horizontal grid columns")
    grid_rows: int = Field(8, description="Number of vertical grid rows")
    cell_width: float = Field(10.0, description="Width of each grid cell in StatsBomb units")
    cell_height: float = Field(10.0, description="Height of each grid cell in StatsBomb units")
    total_events: int = Field(0, description="Total qualifying events binned")
    max_cell_count: int = Field(0, description="Maximum event count observed in any single cell")
    cells: List[HeatmapCell] = Field(default_factory=list, description="Array of grid cells")
    metadata: Dict[str, Any] = Field(default_factory=dict, description="Coordinate system and aggregation notes")


# ==============================================================================
# PASSING NETWORK SCHEMAS
# ==============================================================================

class PassingNetworkNode(BaseModel):
    """
    Player node positioned at average valid pass origin coordinates.
    """
    player_id: int = Field(..., description="Player ID")
    player_name: str = Field(..., description="Player display name")
    jersey_number: Optional[int] = Field(None, description="Jersey number")
    position_name: Optional[str] = Field(None, description="Lineup starting position name")
    avg_x: float = Field(..., description="Average pass start X coordinate [0.0, 120.0]")
    avg_y: float = Field(..., description="Average pass start Y coordinate [0.0, 80.0]")
    total_passes: int = Field(0, description="Total passes attempted by player")
    completed_passes: int = Field(0, description="Completed passes by player")
    pass_accuracy: float = Field(0.0, description="Pass completion percentage")
    is_starter: bool = Field(True, description="True if in Starting XI")


class PassingNetworkEdge(BaseModel):
    """
    Directed link between passer and recipient with pass volume and completion metrics.
    """
    passer_id: int = Field(..., description="Passer player ID")
    passer_name: str = Field(..., description="Passer player name")
    recipient_id: int = Field(..., description="Recipient player ID")
    recipient_name: str = Field(..., description="Recipient player name")
    pass_count: int = Field(0, description="Total passes attempted between this pair")
    completed_count: int = Field(0, description="Completed passes between this pair")
    completion_rate: float = Field(0.0, description="Pairwise completion percentage")


class PassingNetworkOut(BaseModel):
    """
    Complete response model for team passing network.
    """
    match_id: int = Field(..., description="StatsBomb Match ID")
    team_id: int = Field(..., description="Team ID")
    team_name: str = Field(..., description="Team Name")
    period: Optional[int] = Field(None, description="Filtered match period if specified")
    completed_only: bool = Field(True, description="Whether network edges reflect completed passes only")
    min_pass_threshold: int = Field(1, description="Minimum pass threshold applied for edge inclusion")
    total_network_passes: int = Field(0, description="Total pass interactions represented in network")
    nodes: List[PassingNetworkNode] = Field(default_factory=list, description="Player nodes")
    edges: List[PassingNetworkEdge] = Field(default_factory=list, description="Pairwise pass connections")
    metadata: Dict[str, Any] = Field(default_factory=dict, description="Passing network parameters and methodology")


# ==============================================================================
# FORMATIONS & STARTING POSITIONS SCHEMAS
# ==============================================================================

class FormationPlayerPosition(BaseModel):
    """
    Starting player mapped to pitch location.
    """
    player_id: int = Field(..., description="Player ID")
    player_name: str = Field(..., description="Player display name")
    jersey_number: Optional[int] = Field(None, description="Jersey number")
    position_id: Optional[int] = Field(None, description="StatsBomb position ID")
    position_name: Optional[str] = Field(None, description="StatsBomb position name")
    x: float = Field(..., description="Standardized pitch coordinate X [0.0, 120.0]")
    y: float = Field(..., description="Standardized pitch coordinate Y [0.0, 80.0]")
    is_starter: bool = Field(True, description="True for starting XI")


class SubstitutePlayerData(BaseModel):
    """
    Bench / substitute player data.
    """
    player_id: int = Field(..., description="Player ID")
    player_name: str = Field(..., description="Player display name")
    jersey_number: Optional[int] = Field(None, description="Jersey number")
    position_name: Optional[str] = Field(None, description="Position name if available")


class TeamFormationData(BaseModel):
    """
    Team formation structure, Starting XI pitch positions, and bench.
    """
    team_id: int = Field(..., description="Team ID")
    team_name: str = Field(..., description="Team name")
    formation: str = Field(..., description="Formation label (e.g. '4-3-3', '4-2-3-1', '5-3-2')")
    starters: List[FormationPlayerPosition] = Field(default_factory=list, description="Starting 11 players with pitch positions")
    substitutes: List[SubstitutePlayerData] = Field(default_factory=list, description="Substitute bench players")


class TacticalFormationsOut(BaseModel):
    """
    Response model containing tactical formations for both teams.
    """
    match_id: int = Field(..., description="StatsBomb Match ID")
    home_team: TeamFormationData = Field(..., description="Home team formation")
    away_team: TeamFormationData = Field(..., description="Away team formation")
    metadata: Dict[str, Any] = Field(default_factory=dict, description="Formation extraction metadata")


# ==============================================================================
# TACTICAL EVENT DISTRIBUTION SCHEMAS
# ==============================================================================

class TeamEventDistribution(BaseModel):
    """
    Event frequency distribution across tactical event categories.
    """
    team_id: int = Field(..., description="Team ID")
    team_name: str = Field(..., description="Team Name")
    passes: int = Field(0, description="Total passes")
    carries: int = Field(0, description="Total carries")
    shots: int = Field(0, description="Total shots")
    pressures: int = Field(0, description="Total pressures")
    tackles: int = Field(0, description="Total tackles (tackle events or duel tackles)")
    interceptions: int = Field(0, description="Total interceptions")
    clearances: int = Field(0, description="Total clearances")
    ball_recoveries: int = Field(0, description="Total ball recoveries")
    blocks: int = Field(0, description="Total blocks")
    fouls_committed: int = Field(0, description="Total fouls committed")
    aerial_duels: int = Field(0, description="Total aerial duels")


class EventDistributionOut(BaseModel):
    """
    Response model for tactical event distributions.
    """
    match_id: int = Field(..., description="StatsBomb Match ID")
    period: Optional[int] = Field(None, description="Filtered match period if specified")
    home_team: TeamEventDistribution = Field(..., description="Home team tactical event distribution")
    away_team: TeamEventDistribution = Field(..., description="Away team tactical event distribution")
    metadata: Dict[str, Any] = Field(default_factory=dict, description="Distribution counting rules and source data notes")
