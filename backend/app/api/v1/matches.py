import logging
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, HTTPException, Query, status

from backend.app.schemas.matches import MatchOut, MatchAvailabilityOut, MatchStatisticsOut
from backend.app.schemas.team_analytics import TeamAnalyticsOut
from backend.app.schemas.events import EventListResponse
from backend.app.schemas.lineups import TeamLineupOut
from backend.app.services.match_service import match_service
from backend.app.services.event_service import event_service
from backend.app.services.match_statistics_service import match_statistics_service
from backend.app.services.team_analytics_service import team_analytics_service
from backend.app.services.statsbomb_client import (
    StatsBombResourceNotFoundError,
    StatsBombConnectionError,
)

logger = logging.getLogger("football_intelligence.api.matches")

router = APIRouter(prefix="/matches", tags=["Matches"])


@router.get(
    "/{match_id}",
    response_model=MatchOut,
    status_code=status.HTTP_200_OK,
    summary="Get Match Details",
    description="Returns high-level match metadata, score, teams, stadium, and referee information.",
)
async def get_match_details(
    match_id: int,
    refresh: bool = Query(False, description="Bypass cache and refresh from upstream"),
) -> MatchOut:
    try:
        return match_service.get_match_by_id(match_id, refresh=refresh)
    except StatsBombResourceNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Match ID {match_id} was not found in available open data.",
        ) from exc
    except StatsBombConnectionError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"StatsBomb Open Data source is temporarily unreachable: {str(exc)}",
        ) from exc
    except Exception as exc:
        logger.error(f"Error fetching match {match_id}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve match details.",
        ) from exc


@router.get(
    "/{match_id}/statistics",
    response_model=MatchStatisticsOut,
    status_code=status.HTTP_200_OK,
    summary="Get Match Statistics",
    description="Returns verified match-level statistics (shots, shots on target, xG, pass completion, cards, corners, fouls) derived from event data.",
)
async def get_match_statistics(
    match_id: int,
    refresh: bool = Query(False, description="Bypass cache and refresh from upstream"),
) -> MatchStatisticsOut:
    try:
        return match_statistics_service.calculate_statistics(match_id, refresh=refresh)
    except StatsBombResourceNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Events or match ID {match_id} were not found in available open data.",
        ) from exc
    except StatsBombConnectionError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"StatsBomb Open Data source is temporarily unreachable: {str(exc)}",
        ) from exc
    except Exception as exc:
        logger.error(f"Error calculating statistics for match {match_id}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to calculate match statistics.",
        ) from exc


@router.get(
    "/{match_id}/events",
    response_model=EventListResponse,
    status_code=status.HTTP_200_OK,
    summary="Get Match Events",
    description="Returns normalized match events with chronological ordering, pagination, and complete original raw data preserved.",
)
async def get_match_events(
    match_id: int,
    period: Optional[int] = Query(None, ge=1, le=5, description="Filter by match period (1=1st half, 2=2nd half, 3/4=ET, 5=Pens)"),
    team: Optional[str] = Query(None, description="Filter by acting team name or team ID"),
    event_type: Optional[str] = Query(None, description="Filter by event type name (e.g. 'Pass', 'Shot') or type ID"),
    limit: int = Query(100, ge=1, le=1000, description="Page limit (max 1000)"),
    offset: int = Query(0, ge=0, description="Pagination offset"),
    refresh: bool = Query(False, description="Bypass cache and refresh from upstream"),
) -> EventListResponse:
    try:
        return event_service.get_events(
            match_id=match_id,
            period=period,
            team=team,
            event_type=event_type,
            limit=limit,
            offset=offset,
            refresh=refresh,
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
        logger.error(f"Error fetching events for match {match_id}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve match events.",
        ) from exc


@router.get(
    "/{match_id}/lineups",
    response_model=List[TeamLineupOut],
    status_code=status.HTTP_200_OK,
    summary="Get Match Lineups",
    description="Returns team squads, player numbers, positions, and disciplinary cards.",
)
async def get_match_lineups(
    match_id: int,
    refresh: bool = Query(False, description="Bypass cache and refresh from upstream"),
) -> List[TeamLineupOut]:
    try:
        return match_service.get_lineups(match_id, refresh=refresh)
    except StatsBombResourceNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Lineups for match ID {match_id} were not found in available open data.",
        ) from exc
    except StatsBombConnectionError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"StatsBomb Open Data source is temporarily unreachable: {str(exc)}",
        ) from exc
    except Exception as exc:
        logger.error(f"Error fetching lineups for match {match_id}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve match lineups.",
        ) from exc


@router.get(
    "/{match_id}/360",
    response_model=List[Dict[str, Any]],
    status_code=status.HTTP_200_OK,
    summary="Get Match 360 Data",
    description="Returns 360 freeze frame data if provided for this match. Returns 404 if not provided upstream.",
)
async def get_match_three_sixty(
    match_id: int,
    refresh: bool = Query(False, description="Bypass cache and refresh from upstream"),
) -> List[Dict[str, Any]]:
    try:
        return match_service.get_raw_three_sixty(match_id, refresh=refresh)
    except StatsBombResourceNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"360 freeze frame data is not provided for match ID {match_id}.",
        ) from exc
    except StatsBombConnectionError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"StatsBomb Open Data source is temporarily unreachable: {str(exc)}",
        ) from exc
    except Exception as exc:
        logger.error(f"Error fetching 360 for match {match_id}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve 360 data.",
        ) from exc


@router.get(
    "/{match_id}/availability",
    response_model=MatchAvailabilityOut,
    status_code=status.HTTP_200_OK,
    summary="Get Match Data Availability Summary",
    description="Provides audit status (AVAILABLE, NOT_DOWNLOADED, NOT_PROVIDED, FAILED) across metadata, events, lineups, and 360 frames.",
)
async def get_match_availability(match_id: int) -> MatchAvailabilityOut:
    try:
        return match_service.get_match_availability(match_id)
    except Exception as exc:
        logger.error(f"Error checking availability for match {match_id}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to assess match data availability.",
        ) from exc


@router.get(
    "/{match_id}/team-analytics",
    response_model=TeamAnalyticsOut,
    status_code=status.HTTP_200_OK,
    summary="Get Match Team Analytics",
    description="Returns comprehensive team-level attacking, passing, defensive, discipline, territorial, and advanced metrics (PPDA, field tilt) for both teams.",
)
async def get_match_team_analytics(
    match_id: int,
    refresh: bool = Query(False, description="Bypass cache and refresh from upstream"),
) -> TeamAnalyticsOut:
    try:
        return team_analytics_service.calculate_team_analytics(match_id, refresh=refresh)
    except StatsBombResourceNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Events or match ID {match_id} were not found in available open data.",
        ) from exc
    except StatsBombConnectionError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"StatsBomb Open Data source is temporarily unreachable: {str(exc)}",
        ) from exc
    except Exception as exc:
        logger.error(f"Error calculating team analytics for match {match_id}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to calculate team analytics.",
        ) from exc
