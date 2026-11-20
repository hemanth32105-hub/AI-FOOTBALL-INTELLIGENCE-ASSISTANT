import logging
from typing import Optional
from fastapi import APIRouter, HTTPException, Query, status

from backend.app.schemas.minute_analysis import (
    MinuteChronologyResponse,
    MinuteAnalysisSummaryOut,
    PeriodAnalysisOut,
)
from backend.app.services.minute_analysis_service import minute_analysis_service
from backend.app.services.statsbomb_client import (
    StatsBombResourceNotFoundError,
    StatsBombConnectionError,
    StatsBombError,
)

logger = logging.getLogger("football_intelligence.api.minute_analysis")

router = APIRouter(prefix="/matches/{match_id}/minute-analysis", tags=["Minute-by-Minute Analysis"])


@router.get(
    "",
    response_model=MinuteChronologyResponse,
    status_code=status.HTTP_200_OK,
    summary="Get Match Minute-by-Minute Chronology",
    description="Returns chronological events with normalized match clock, human-readable descriptions, and filters.",
)
async def get_minute_chronology(
    match_id: int,
    period: Optional[int] = Query(None, description="Filter by period (1, 2, 3, 4, 5)"),
    team_id: Optional[int] = Query(None, description="Filter by team ID"),
    player_id: Optional[int] = Query(None, description="Filter by player ID"),
    event_type: Optional[str] = Query(None, description="Filter by event type name"),
    minute_from: Optional[int] = Query(None, description="Filter starting minute (inclusive)"),
    minute_to: Optional[int] = Query(None, description="Filter ending minute (inclusive)"),
    important_only: bool = Query(False, description="Filter only key turning points"),
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(50, ge=1, le=200, description="Page size"),
) -> MinuteChronologyResponse:
    try:
        return minute_analysis_service.get_chronology(
            match_id=match_id,
            period=period,
            team_id=team_id,
            player_id=player_id,
            event_type=event_type,
            minute_from=minute_from,
            minute_to=minute_to,
            important_only=important_only,
            page=page,
            page_size=page_size,
        )
    except StatsBombResourceNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Events for match ID {match_id} were not found in available open data: {str(exc)}",
        )
    except StatsBombConnectionError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"StatsBomb data connection failed: {str(exc)}",
        )
    except StatsBombError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Data engine error retrieving chronology: {str(exc)}",
        )
    except Exception as exc:
        logger.exception("Unexpected error in get_minute_chronology for match %s: %s", match_id, exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An internal error occurred while generating minute chronology.",
        )


@router.get(
    "/summary",
    response_model=MinuteAnalysisSummaryOut,
    status_code=status.HTTP_200_OK,
    summary="Get Match Minute-by-Minute Summary & Momentum",
    description="Returns chronological minute slices with attacking activity, net momentum, and key turning points.",
)
async def get_minute_summary(match_id: int) -> MinuteAnalysisSummaryOut:
    try:
        return minute_analysis_service.get_minute_summary(match_id=match_id)
    except StatsBombResourceNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Match data for match ID {match_id} was not found: {str(exc)}",
        )
    except StatsBombConnectionError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"StatsBomb data connection failed: {str(exc)}",
        )
    except StatsBombError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Data engine error retrieving minute summary: {str(exc)}",
        )
    except Exception as exc:
        logger.exception("Unexpected error in get_minute_summary for match %s: %s", match_id, exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An internal error occurred while generating minute summary.",
        )


@router.get(
    "/periods",
    response_model=PeriodAnalysisOut,
    status_code=status.HTTP_200_OK,
    summary="Get Match Period Analysis",
    description="Returns segmented performance and statistical summary across regulation, extra time, and shootout periods.",
)
async def get_period_analysis(match_id: int) -> PeriodAnalysisOut:
    try:
        return minute_analysis_service.get_period_summary(match_id=match_id)
    except StatsBombResourceNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Match data for match ID {match_id} was not found: {str(exc)}",
        )
    except StatsBombConnectionError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"StatsBomb data connection failed: {str(exc)}",
        )
    except StatsBombError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Data engine error retrieving period analysis: {str(exc)}",
        )
    except Exception as exc:
        logger.exception("Unexpected error in get_period_analysis for match %s: %s", match_id, exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An internal error occurred while generating period analysis.",
        )
