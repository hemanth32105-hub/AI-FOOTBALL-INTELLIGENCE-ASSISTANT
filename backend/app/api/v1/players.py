import logging
from typing import Optional
from fastapi import APIRouter, HTTPException, Query, status

from backend.app.schemas.player_analytics import (
    MatchPlayerListOut,
    PlayerAnalyticsOut,
    PlayerRatingOut,
    PlayerComparisonOut,
)
from backend.app.services.player_analytics_service import player_analytics_service
from backend.app.services.statsbomb_client import (
    StatsBombResourceNotFoundError,
    StatsBombConnectionError,
)

logger = logging.getLogger("football_intelligence.api.players")

router = APIRouter(prefix="/matches/{match_id}/players", tags=["Player Analytics"])


@router.get(
    "",
    response_model=MatchPlayerListOut,
    status_code=status.HTTP_200_OK,
    summary="Get Match Players Roster",
    description="Returns all players from both squads with participation status, minutes played, and role classifications.",
)
async def get_match_players(match_id: int) -> MatchPlayerListOut:
    try:
        return player_analytics_service.get_match_players(match_id)
    except StatsBombResourceNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Lineups or match ID {match_id} were not found in available open data.",
        ) from exc
    except StatsBombConnectionError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"StatsBomb Open Data source is temporarily unreachable: {str(exc)}",
        ) from exc
    except Exception as exc:
        logger.error(f"Error fetching players for match {match_id}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve match player roster.",
        ) from exc


@router.get(
    "/compare",
    response_model=PlayerComparisonOut,
    status_code=status.HTTP_200_OK,
    summary="Compare Two Players Head-to-Head",
    description="Returns side-by-side comparative metrics, per-90 statistics, and radar dimensions for two players in the active match.",
)
async def compare_players(
    match_id: int,
    player_id_1: int = Query(..., description="First player ID"),
    player_id_2: int = Query(..., description="Second player ID"),
) -> PlayerComparisonOut:
    try:
        return player_analytics_service.compare_players(
            match_id=match_id,
            player_id_1=player_id_1,
            player_id_2=player_id_2,
        )
    except StatsBombResourceNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except StatsBombConnectionError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"StatsBomb Open Data source is temporarily unreachable: {str(exc)}",
        ) from exc
    except Exception as exc:
        logger.error(f"Error comparing players {player_id_1} and {player_id_2} for match {match_id}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to compare players.",
        ) from exc


@router.get(
    "/{player_id}/analytics",
    response_model=PlayerAnalyticsOut,
    status_code=status.HTTP_200_OK,
    summary="Get Player Analytics Profile",
    description="Returns detailed attacking, passing, defending, discipline, goalkeeper, per-90, and rating metrics for a single player.",
)
async def get_player_analytics(
    match_id: int,
    player_id: int,
) -> PlayerAnalyticsOut:
    try:
        return player_analytics_service.get_player_analytics(match_id=match_id, player_id=player_id)
    except StatsBombResourceNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except StatsBombConnectionError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"StatsBomb Open Data source is temporarily unreachable: {str(exc)}",
        ) from exc
    except Exception as exc:
        logger.error(f"Error computing player analytics for match {match_id}, player {player_id}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to generate player analytics profile.",
        ) from exc


@router.get(
    "/{player_id}/rating",
    response_model=PlayerRatingOut,
    status_code=status.HTTP_200_OK,
    summary="Get Player Performance Rating",
    description="Returns deterministic 0.0 to 10.0 player rating with component breakdown, weighting, and metric contributions.",
)
async def get_player_rating(
    match_id: int,
    player_id: int,
) -> PlayerRatingOut:
    try:
        return player_analytics_service.get_player_rating(match_id=match_id, player_id=player_id)
    except StatsBombResourceNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except StatsBombConnectionError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"StatsBomb Open Data source is temporarily unreachable: {str(exc)}",
        ) from exc
    except Exception as exc:
        logger.error(f"Error computing player rating for match {match_id}, player {player_id}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to compute player rating.",
        ) from exc
