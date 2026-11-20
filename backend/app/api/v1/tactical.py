import logging
from typing import Optional
from fastapi import APIRouter, HTTPException, Query, status

from backend.app.schemas.tactical import (
    ShotMapOut,
    HeatmapOut,
    PassingNetworkOut,
    TacticalFormationsOut,
    EventDistributionOut,
)
from backend.app.services.tactical_visualization_service import tactical_visualization_service
from backend.app.services.statsbomb_client import (
    StatsBombResourceNotFoundError,
    StatsBombConnectionError,
)

logger = logging.getLogger("football_intelligence.api.tactical")

router = APIRouter(prefix="/matches/{match_id}/tactical", tags=["Tactical Visualizations"])


@router.get(
    "/shot-map",
    response_model=ShotMapOut,
    status_code=status.HTTP_200_OK,
    summary="Get Match Shot Map",
    description="Returns all shot events plotted on [0, 120] x [0, 80] pitch with xG, outcome, and filter options.",
)
async def get_shot_map(
    match_id: int,
    team_id: Optional[int] = Query(None, description="Filter shots by team ID"),
    player_id: Optional[int] = Query(None, description="Filter shots by player ID"),
    period: Optional[int] = Query(None, description="Filter shots by period (1, 2, 3, 4, 5)"),
    outcome: Optional[str] = Query(None, description="Filter by shot outcome (Goal, Saved, Blocked, etc.)"),
    include_shootout: bool = Query(False, description="Include Period 5 penalty shootout kicks"),
) -> ShotMapOut:
    try:
        return tactical_visualization_service.get_shot_map(
            match_id=match_id,
            team_id=team_id,
            player_id=player_id,
            period=period,
            outcome=outcome,
            include_shootout=include_shootout,
        )
    except StatsBombResourceNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Events for match ID {match_id} were not found in available open data.",
        ) from exc
    except StatsBombConnectionError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"StatsBomb Open Data source is temporarily unreachable: {str(exc)}",
        ) from exc
    except Exception as exc:
        logger.error(f"Error generating shot map for match {match_id}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to generate shot map.",
        ) from exc


@router.get(
    "/heatmap",
    response_model=HeatmapOut,
    status_code=status.HTTP_200_OK,
    summary="Get Spatial Event Heatmap",
    description="Returns deterministic 2D spatial grid cell frequencies on the 120x80 pitch for team or player.",
)
async def get_heatmap(
    match_id: int,
    team_id: Optional[int] = Query(None, description="Filter by team ID"),
    player_id: Optional[int] = Query(None, description="Filter by player ID"),
    category: str = Query("all", description="Event category: all, passes, carries, shots, defensive, pressures, recoveries, interceptions, tackles"),
    period: Optional[int] = Query(None, description="Filter by match period"),
    grid_cols: int = Query(12, description="Horizontal grid resolution (default 12)"),
    grid_rows: int = Query(8, description="Vertical grid resolution (default 8)"),
) -> HeatmapOut:
    try:
        return tactical_visualization_service.get_heatmap(
            match_id=match_id,
            team_id=team_id,
            player_id=player_id,
            category=category,
            period=period,
            grid_cols=grid_cols,
            grid_rows=grid_rows,
        )
    except StatsBombResourceNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Events for match ID {match_id} were not found in available open data.",
        ) from exc
    except StatsBombConnectionError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"StatsBomb Open Data source is temporarily unreachable: {str(exc)}",
        ) from exc
    except Exception as exc:
        logger.error(f"Error computing heatmap for match {match_id}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to compute heatmap.",
        ) from exc


@router.get(
    "/passing-network",
    response_model=PassingNetworkOut,
    status_code=status.HTTP_200_OK,
    summary="Get Team Passing Network",
    description="Returns player nodes placed at average pass origin locations and directed passing volume edges.",
)
async def get_passing_network(
    match_id: int,
    team_id: int = Query(..., description="Target team ID (required)"),
    period: Optional[int] = Query(None, description="Filter by match period"),
    completed_only: bool = Query(True, description="Filter edges to completed passes only"),
    min_pass_threshold: int = Query(1, description="Minimum pass count threshold for edges"),
) -> PassingNetworkOut:
    try:
        return tactical_visualization_service.get_passing_network(
            match_id=match_id,
            team_id=team_id,
            period=period,
            completed_only=completed_only,
            min_pass_threshold=min_pass_threshold,
        )
    except StatsBombResourceNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Events for match ID {match_id} were not found in available open data.",
        ) from exc
    except StatsBombConnectionError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"StatsBomb Open Data source is temporarily unreachable: {str(exc)}",
        ) from exc
    except Exception as exc:
        logger.error(f"Error constructing passing network for match {match_id}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to generate passing network.",
        ) from exc


@router.get(
    "/formations",
    response_model=TacticalFormationsOut,
    status_code=status.HTTP_200_OK,
    summary="Get Tactical Formations and Starting Positions",
    description="Returns starting XI pitch placements and substitute benches for both teams.",
)
async def get_formations(match_id: int) -> TacticalFormationsOut:
    try:
        return tactical_visualization_service.get_formations(match_id=match_id)
    except StatsBombResourceNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Lineup or event data for match ID {match_id} was not found.",
        ) from exc
    except StatsBombConnectionError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"StatsBomb Open Data source is temporarily unreachable: {str(exc)}",
        ) from exc
    except Exception as exc:
        logger.error(f"Error extracting formations for match {match_id}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to extract team formations.",
        ) from exc


@router.get(
    "/event-distribution",
    response_model=EventDistributionOut,
    status_code=status.HTTP_200_OK,
    summary="Get Tactical Event Distribution",
    description="Returns event counts across tactical categories (passes, carries, shots, tackles, etc.) for both teams.",
)
async def get_event_distribution(
    match_id: int,
    period: Optional[int] = Query(None, description="Filter by match period"),
) -> EventDistributionOut:
    try:
        return tactical_visualization_service.get_event_distribution(match_id=match_id, period=period)
    except StatsBombResourceNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Events for match ID {match_id} were not found in available open data.",
        ) from exc
    except StatsBombConnectionError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"StatsBomb Open Data source is temporarily unreachable: {str(exc)}",
        ) from exc
    except Exception as exc:
        logger.error(f"Error computing event distribution for match {match_id}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to compute tactical event distribution.",
        ) from exc
