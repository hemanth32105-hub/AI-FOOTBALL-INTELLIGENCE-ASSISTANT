from fastapi import APIRouter
from backend.app.api.health import router as health_router
from backend.app.api.v1.competitions import router as competitions_router
from backend.app.api.v1.matches import router as matches_router
from backend.app.api.v1.tactical import router as tactical_router
from backend.app.api.v1.players import router as players_router
from backend.app.api.v1.minute_analysis import router as minute_analysis_router
from backend.app.api.v1.ai import router as ai_router
from backend.app.api.v1.reports import router as reports_router

api_router = APIRouter()

# Include health check
api_router.include_router(health_router, tags=["Health"])

# Include Phase 2 Football Data Engine routes
api_router.include_router(competitions_router)
api_router.include_router(matches_router)

# Include Phase 5 Tactical Visualizations routes
api_router.include_router(tactical_router)

# Include Phase 6 Player Analytics routes
api_router.include_router(players_router)

# Include Phase 7 Minute-by-Minute Analysis routes
api_router.include_router(minute_analysis_router)

# Include Phase 8 AI Football Intelligence routes
api_router.include_router(ai_router)

# Include Phase 9 Match Reports routes
api_router.include_router(reports_router)
