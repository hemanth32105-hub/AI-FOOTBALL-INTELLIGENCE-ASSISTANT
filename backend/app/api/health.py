import sys
from fastapi import APIRouter, HTTPException, status
from backend.app.core.config import settings
from backend.app.schemas.health import HealthResponse

router = APIRouter()


@router.get(
    "/health",
    response_model=HealthResponse,
    status_code=status.HTTP_200_OK,
    summary="API Health Check",
    description="Returns JSON confirming the FastAPI backend is online, responsive, and reports runtime environment info.",
)
async def get_health() -> HealthResponse:
    try:
        return HealthResponse(
            status="healthy",
            app=settings.app_title,
            version=settings.app_version,
            environment=settings.environment,
            system={
                "python_version": sys.version.split()[0],
                "platform": sys.platform,
                "api_prefix": settings.api_prefix,
            },
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Health check encountered an internal failure: {str(exc)}",
        ) from exc
