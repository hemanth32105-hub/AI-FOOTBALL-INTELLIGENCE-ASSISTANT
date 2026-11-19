import logging
from typing import Any, Dict, List, Optional, Union
import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

from backend.app.core.config import settings

logger = logging.getLogger("football_intelligence.statsbomb_client")


class StatsBombError(Exception):
    """Base exception for StatsBomb Open Data client failures."""
    pass


class StatsBombResourceNotFoundError(StatsBombError):
    """Raised when an open data resource is 404 not found on the repository."""
    pass


class StatsBombConnectionError(StatsBombError):
    """Raised on connection timeout, network failure, or rate limiting."""
    pass


class StatsBombClient:
    """
    HTTP client for retrieving official StatsBomb Open Data raw JSON files.
    Respects upstream repository structure and handles timeouts and 404s cleanly.
    """

    def __init__(
        self,
        base_url: Optional[str] = None,
        timeout: Optional[int] = None,
    ):
        self.base_url = (base_url or settings.statsbomb_base_url).rstrip("/")
        self.timeout = timeout or settings.statsbomb_timeout_seconds

        # Configure session with retry policy for transient network drops
        self.session = requests.Session()
        retries = Retry(
            total=3,
            backoff_factor=0.5,
            status_forcelist=[500, 502, 503, 504],
            raise_on_status=False,
        )
        adapter = HTTPAdapter(max_retries=retries)
        self.session.mount("https://", adapter)
        self.session.mount("http://", adapter)
        self.session.headers.update({
            "User-Agent": "e-RegragAI-V2/2.0 (Football Intelligence Platform; OpenData Client)",
            "Accept": "application/json",
        })

    def _get_json(self, relative_path: str) -> Union[List[Any], Dict[str, Any]]:
        """Perform HTTP GET for a raw JSON file from the StatsBomb Open Data repository."""
        url = f"{self.base_url}/{relative_path.lstrip('/')}"
        logger.info(f"Fetching from StatsBomb upstream: {url}")

        try:
            response = self.session.get(url, timeout=self.timeout)
        except requests.exceptions.Timeout as exc:
            logger.error(f"Timeout fetching {url}: {exc}")
            raise StatsBombConnectionError(f"Request timed out fetching {url}") from exc
        except requests.exceptions.RequestException as exc:
            logger.error(f"Network error fetching {url}: {exc}")
            raise StatsBombConnectionError(f"Network error connecting to StatsBomb: {str(exc)}") from exc

        if response.status_code == 404:
            logger.warning(f"StatsBomb resource not found (404): {url}")
            raise StatsBombResourceNotFoundError(f"Resource not found at {url}")

        if response.status_code != 200:
            logger.error(f"StatsBomb returned HTTP {response.status_code}: {response.text[:200]}")
            raise StatsBombConnectionError(f"HTTP error {response.status_code} fetching {url}")

        try:
            return response.json()
        except ValueError as exc:
            logger.error(f"Failed to decode JSON from {url}: {exc}")
            raise StatsBombError(f"Invalid JSON returned from {url}") from exc

    def fetch_competitions(self) -> List[Dict[str, Any]]:
        """Fetch competitions.json list."""
        data = self._get_json("competitions.json")
        if not isinstance(data, list):
            raise StatsBombError("Expected list for competitions.json")
        return data

    def fetch_matches(self, competition_id: int, season_id: int) -> List[Dict[str, Any]]:
        """Fetch matches for a given competition and season: matches/{competition_id}/{season_id}.json."""
        data = self._get_json(f"matches/{competition_id}/{season_id}.json")
        if not isinstance(data, list):
            raise StatsBombError(f"Expected list for matches/{competition_id}/{season_id}.json")
        return data

    def fetch_events(self, match_id: int) -> List[Dict[str, Any]]:
        """Fetch granular match events: events/{match_id}.json."""
        data = self._get_json(f"events/{match_id}.json")
        if not isinstance(data, list):
            raise StatsBombError(f"Expected list for events/{match_id}.json")
        return data

    def fetch_lineups(self, match_id: int) -> List[Dict[str, Any]]:
        """Fetch team lineups: lineups/{match_id}.json."""
        data = self._get_json(f"lineups/{match_id}.json")
        if not isinstance(data, list):
            raise StatsBombError(f"Expected list for lineups/{match_id}.json")
        return data

    def fetch_three_sixty(self, match_id: int) -> List[Dict[str, Any]]:
        """Fetch optional 360 data frames: three-sixty/{match_id}.json."""
        data = self._get_json(f"three-sixty/{match_id}.json")
        if not isinstance(data, list):
            raise StatsBombError(f"Expected list for three-sixty/{match_id}.json")
        return data


# Global singleton client instance
statsbomb_client = StatsBombClient()
