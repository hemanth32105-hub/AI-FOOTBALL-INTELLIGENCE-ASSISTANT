import os
from pathlib import Path
from typing import List
from pydantic import BaseModel


class Settings(BaseModel):
    app_title: str = "AI Football Intelligence API"
    app_version: str = "2.0.0"
    environment: str = os.getenv("ENVIRONMENT", "development")
    debug: bool = os.getenv("DEBUG", "True").lower() in ("true", "1")
    api_prefix: str = "/api"
    allowed_origins: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]

    # StatsBomb Open Data configuration
    statsbomb_base_url: str = os.getenv(
        "STATSBOMB_BASE_URL",
        "https://raw.githubusercontent.com/statsbomb/open-data/master/data",
    )
    statsbomb_timeout_seconds: int = int(os.getenv("STATSBOMB_TIMEOUT_SECONDS", "15"))
    cache_enabled: bool = os.getenv("CACHE_ENABLED", "True").lower() in ("true", "1")

    # Local data directory paths
    base_dir: Path = Path(__file__).resolve().parent.parent.parent
    data_dir: Path = base_dir / "data"
    data_raw_dir: Path = base_dir / "data" / "raw"
    data_processed_dir: Path = base_dir / "data" / "processed"


settings = Settings()
