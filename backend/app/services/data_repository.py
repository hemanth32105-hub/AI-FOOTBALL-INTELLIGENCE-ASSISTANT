import json
import logging
import os
from pathlib import Path
from typing import Any, Dict, List, Optional, Union

from backend.app.core.config import settings

logger = logging.getLogger("football_intelligence.data_repository")


class DataRepository:
    """
    Manages atomic persistence and retrieval of raw StatsBomb Open Data JSON files
    under backend/data/raw/. Guarantees complete preservation of source JSON payloads.
    """

    def __init__(self, raw_dir: Optional[Path] = None):
        self.raw_dir = Path(raw_dir or settings.data_raw_dir)
        self._ensure_directories()

    def _ensure_directories(self) -> None:
        """Create necessary raw storage subdirectories if they do not exist."""
        subdirs = ["matches", "events", "lineups", "three-sixty", "status"]
        self.raw_dir.mkdir(parents=True, exist_ok=True)
        for s in subdirs:
            (self.raw_dir / s).mkdir(parents=True, exist_ok=True)

    def get_competitions_path(self) -> Path:
        return self.raw_dir / "competitions.json"

    def get_matches_path(self, competition_id: int, season_id: int) -> Path:
        return self.raw_dir / "matches" / f"{competition_id}_{season_id}.json"

    def get_events_path(self, match_id: int) -> Path:
        return self.raw_dir / "events" / f"{match_id}.json"

    def get_lineups_path(self, match_id: int) -> Path:
        return self.raw_dir / "lineups" / f"{match_id}.json"

    def get_three_sixty_path(self, match_id: int) -> Path:
        return self.raw_dir / "three-sixty" / f"{match_id}.json"

    def get_status_path(self, match_id: int) -> Path:
        return self.raw_dir / "status" / f"{match_id}_status.json"

    def file_exists_and_valid(self, path: Path) -> bool:
        """Check if file exists, is non-empty, and parses as valid JSON."""
        if not path.is_file():
            return False
        if path.stat().st_size == 0:
            return False
        try:
            with open(path, "r", encoding="utf-8") as f:
                json.load(f)
            return True
        except (json.JSONDecodeError, OSError) as exc:
            logger.warning(f"Corrupted cache file detected at {path}: {exc}")
            return False

    def load_json(self, path: Path) -> Optional[Union[List[Any], Dict[str, Any]]]:
        """Read and parse a JSON file safely. Returns None if missing or invalid."""
        if not path.is_file():
            return None
        try:
            with open(path, "r", encoding="utf-8") as f:
                return json.load(f)
        except (json.JSONDecodeError, OSError) as exc:
            logger.error(f"Failed to read JSON from {path}: {exc}")
            return None

    def save_json_atomic(self, path: Path, data: Union[List[Any], Dict[str, Any]]) -> bool:
        """
        Atomically write data as JSON using a temporary sibling file and os.replace.
        Preserves complete data without truncation or field loss.
        """
        path.parent.mkdir(parents=True, exist_ok=True)
        temp_path = path.parent / f"{path.name}.tmp.{os.getpid()}"

        try:
            with open(temp_path, "w", encoding="utf-8") as f:
                json.dump(data, f, ensure_ascii=False, indent=2)
                f.flush()
                os.fsync(f.fileno())

            # Atomic replacement
            os.replace(temp_path, path)
            logger.info(f"Safely cached raw data to {path}")
            return True
        except Exception as exc:
            logger.error(f"Failed atomic write to {path}: {exc}", exc_info=True)
            if temp_path.exists():
                try:
                    temp_path.unlink()
                except OSError:
                    pass
            return False


# Global singleton repository instance
data_repository = DataRepository()
