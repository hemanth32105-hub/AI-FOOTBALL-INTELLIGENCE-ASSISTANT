import logging
from typing import List
from fastapi import APIRouter, HTTPException, Query, status

from backend.app.schemas.competitions import CompetitionOut, SeasonOut
from backend.app.schemas.matches import MatchOut
from backend.app.services.match_service import match_service
from backend.app.services.statsbomb_client import (
    StatsBombResourceNotFoundError,
    StatsBombConnectionError,
)

logger = logging.getLogger("football_intelligence.api.competitions")

router = APIRouter(prefix="/competitions", tags=["Competitions"])


@router.get(
    "",
    response_model=List[CompetitionOut],
    status_code=status.HTTP_200_OK,
    summary="List Competitions",
    description="Returns all football competitions available in StatsBomb Open Data with their available seasons.",
)
async def list_competitions(
    refresh: bool = Query(False, description="Bypass cache and refresh from upstream"),
) -> List[CompetitionOut]:
    try:
        return match_service.get_competitions(refresh=refresh)
    except StatsBombConnectionError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"StatsBomb Open Data source is temporarily unreachable: {str(exc)}",
        ) from exc
    except Exception as exc:
        logger.error(f"Error fetching competitions: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve competitions from data engine.",
        ) from exc


@router.get(
    "/{competition_id}/seasons",
    response_model=List[SeasonOut],
    status_code=status.HTTP_200_OK,
    summary="List Seasons for Competition",
    description="Returns all seasons associated with a given competition ID.",
)
async def list_competition_seasons(
    competition_id: int,
    refresh: bool = Query(False, description="Bypass cache and refresh from upstream"),
) -> List[SeasonOut]:
    try:
        return match_service.get_seasons(competition_id, refresh=refresh)
    except StatsBombResourceNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Competition ID {competition_id} was not found in available open data.",
        ) from exc
    except StatsBombConnectionError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"StatsBomb Open Data source is temporarily unreachable: {str(exc)}",
        ) from exc
    except Exception as exc:
        logger.error(f"Error fetching seasons for competition {competition_id}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve seasons from data engine.",
        ) from exc


@router.get(
    "/{competition_id}/seasons/{season_id}/matches",
    response_model=List[MatchOut],
    status_code=status.HTTP_200_OK,
    summary="List Competition Matches",
    description="Returns all matches for the given competition ID and season ID.",
)
async def list_competition_matches(
    competition_id: int,
    season_id: int,
    refresh: bool = Query(False, description="Bypass cache and refresh from upstream"),
) -> List[MatchOut]:
    try:
        return match_service.get_matches(competition_id, season_id, refresh=refresh)
    except StatsBombResourceNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No matches found for competition ID {competition_id} and season ID {season_id}.",
        ) from exc
    except StatsBombConnectionError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"StatsBomb Open Data source is temporarily unreachable: {str(exc)}",
        ) from exc
    except Exception as exc:
        logger.error(f"Error fetching matches for {competition_id}/{season_id}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve matches from data engine.",
        ) from exc
