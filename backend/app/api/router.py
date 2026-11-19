from fastapi import APIRouter
from backend.app.api.health import router as health_router

api_router = APIRouter()

# Include health check
api_router.include_router(health_router, tags=["Health"])
