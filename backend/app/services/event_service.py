import logging
from typing import Any, Dict, List, Optional

from backend.app.core.config import settings
from backend.app.schemas.events import EventOut, EventListResponse
from backend.app.services.data_repository import DataRepository, data_repository
from backend.app.services.statsbomb_client import (
    StatsBombClient,
    statsbomb_client,
    StatsBombResourceNotFoundError,
    StatsBombConnectionError,
    StatsBombError,
)

logger = logging.getLogger("football_intelligence.event_service")


class EventService:
    """
    Coordinates retrieval, caching, normalization, timeline sorting, and filtering
    for StatsBomb match events. Guarantees 100% preservation of original event payloads.
    """

    def __init__(
        self,
        client: Optional[StatsBombClient] = None,
        repository: Optional[DataRepository] = None,
    ):
        self.client = client or statsbomb_client
        self.repo = repository or data_repository

    def get_raw_events(self, match_id: int, refresh: bool = False) -> List[Dict[str, Any]]:
        """Retrieve raw events JSON list, utilizing cache unless refresh=True."""
        events_path = self.repo.get_events_path(match_id)

        if not refresh and settings.cache_enabled and self.repo.file_exists_and_valid(events_path):
            cached = self.repo.load_json(events_path)
            if cached is not None and isinstance(cached, list):
                return cached

        data = self.client.fetch_events(match_id)
        self.repo.save_json_atomic(events_path, data)
        return data

    def normalize_event(self, raw_e: Dict[str, Any]) -> EventOut:
        """
        Normalize a raw StatsBomb event dictionary into EventOut.
        Maps key tactical structures while retaining raw_e verbatim in raw_event.
        """
        return EventOut(
            id=raw_e["id"],
            index=raw_e["index"],
            period=raw_e.get("period", 1),
            timestamp=raw_e.get("timestamp", "00:00:00.000"),
            minute=raw_e.get("minute", 0),
            second=raw_e.get("second", 0),
            type=raw_e.get("type", {"id": 0, "name": "Unknown"}),
            team=raw_e.get("team", {"id": 0, "name": "Unknown"}),
            possession=raw_e.get("possession"),
            possession_team=raw_e.get("possession_team"),
            play_pattern=raw_e.get("play_pattern"),
            player=raw_e.get("player"),
            position=raw_e.get("position"),
            location=raw_e.get("location"),
            duration=raw_e.get("duration"),
            under_pressure=raw_e.get("under_pressure"),
            off_camera=raw_e.get("off_camera"),
            out=raw_e.get("out"),
            related_events=raw_e.get("related_events"),
            # Specific domain nested structures
            pass_details=raw_e.get("pass"),
            shot_details=raw_e.get("shot"),
            carry_details=raw_e.get("carry"),
            dribble_details=raw_e.get("dribble"),
            duel_details=raw_e.get("duel"),
            interception_details=raw_e.get("interception"),
            ball_recovery_details=raw_e.get("ball_recovery"),
            clearance_details=raw_e.get("clearance"),
            foul_committed_details=raw_e.get("foul_committed"),
            foul_won_details=raw_e.get("foul_won"),
            substitution_details=raw_e.get("substitution"),
            tactics_details=raw_e.get("tactics"),
            goalkeeper_details=raw_e.get("goalkeeper"),
            # Complete raw unmodified dictionary preserved intact
            raw_event=raw_e,
        )

    def get_events(
        self,
        match_id: int,
        period: Optional[int] = None,
        team: Optional[str] = None,
        event_type: Optional[str] = None,
        limit: int = 100,
        offset: int = 0,
        refresh: bool = False,
    ) -> EventListResponse:
        """
        Fetch, normalize, filter, and paginate match events.
        Guarantees correct chronological sequence.
        """
        raw_events = self.get_raw_events(match_id, refresh=refresh)
        total_events = len(raw_events)

        # Normalize and sort chronologically by (period, index)
        normalized = [self.normalize_event(e) for e in raw_events]
        normalized.sort(key=lambda x: (x.period, x.index))

        # Filter: period
        if period is not None:
            normalized = [e for e in normalized if e.period == period]

        # Filter: team (by name case-insensitively or team_id)
        if team:
            team_str = str(team).strip().lower()
            normalized = [
                e
                for e in normalized
                if team_str == str(e.team.get("id"))
                or team_str in str(e.team.get("name", "")).lower()
            ]

        # Filter: event_type (by type name case-insensitively or type_id)
        if event_type:
            type_str = str(event_type).strip().lower()
            normalized = [
                e
                for e in normalized
                if type_str == str(e.type.get("id"))
                or type_str in str(e.type.get("name", "")).lower()
            ]

        filtered_count = len(normalized)

        # Paginate
        paginated_events = normalized[offset : offset + limit]

        return EventListResponse(
            match_id=match_id,
            total_events=total_events,
            filtered_events=filtered_count,
            limit=limit,
            offset=offset,
            events=paginated_events,
        )


# Global singleton event service
event_service = EventService()
