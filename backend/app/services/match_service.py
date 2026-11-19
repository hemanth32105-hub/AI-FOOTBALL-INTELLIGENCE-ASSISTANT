from datetime import datetime, timezone
import logging
from typing import Any, Dict, List, Optional

from backend.app.core.config import settings
from backend.app.schemas.competitions import CompetitionOut, SeasonOut
from backend.app.schemas.matches import MatchOut, MatchAvailabilityOut, ResourceStatus, TeamInfo
from backend.app.schemas.lineups import TeamLineupOut, PlayerLineupOut
from backend.app.services.data_repository import DataRepository, data_repository
from backend.app.services.statsbomb_client import (
    StatsBombClient,
    statsbomb_client,
    StatsBombResourceNotFoundError,
    StatsBombConnectionError,
    StatsBombError,
)

logger = logging.getLogger("football_intelligence.match_service")


class MatchService:
    """
    Coordinates retrieval, caching, normalization, and availability verification
    for StatsBomb competitions, seasons, matches, and lineups.
    """

    def __init__(
        self,
        client: Optional[StatsBombClient] = None,
        repository: Optional[DataRepository] = None,
    ):
        self.client = client or statsbomb_client
        self.repo = repository or data_repository

    # -------------------------------------------------------------------------
    # Competitions & Seasons
    # -------------------------------------------------------------------------

    def get_raw_competitions(self, refresh: bool = False) -> List[Dict[str, Any]]:
        """Retrieve raw competitions list, utilizing cache unless refresh=True."""
        comp_path = self.repo.get_competitions_path()

        if not refresh and settings.cache_enabled and self.repo.file_exists_and_valid(comp_path):
            cached = self.repo.load_json(comp_path)
            if cached is not None and isinstance(cached, list):
                return cached

        # Fetch from remote source
        data = self.client.fetch_competitions()
        self.repo.save_json_atomic(comp_path, data)
        return data

    def get_competitions(self, refresh: bool = False) -> List[CompetitionOut]:
        """Group raw competition entries by competition_id, aggregating available seasons."""
        raw_list = self.get_raw_competitions(refresh=refresh)
        comps_map: Dict[int, CompetitionOut] = {}

        for entry in raw_list:
            cid = entry["competition_id"]
            season = SeasonOut(
                season_id=entry["season_id"],
                season_name=entry["season_name"],
                competition_id=cid,
                competition_name=entry["competition_name"],
                match_updated=entry.get("match_updated"),
                match_updated_360=entry.get("match_updated_360"),
                match_available_360=entry.get("match_available_360"),
                match_available=entry.get("match_available"),
            )

            if cid not in comps_map:
                comps_map[cid] = CompetitionOut(
                    competition_id=cid,
                    competition_name=entry["competition_name"],
                    country_name=entry.get("country_name"),
                    competition_gender=entry.get("competition_gender"),
                    competition_youth=entry.get("competition_youth"),
                    competition_international=entry.get("competition_international"),
                    available_seasons=[season],
                )
            else:
                comps_map[cid].available_seasons.append(season)

        return list(comps_map.values())

    def get_seasons(self, competition_id: int, refresh: bool = False) -> List[SeasonOut]:
        """Return available seasons for a specific competition ID."""
        competitions = self.get_competitions(refresh=refresh)
        for comp in competitions:
            if comp.competition_id == competition_id:
                return comp.available_seasons
        raise StatsBombResourceNotFoundError(f"Competition with ID {competition_id} not found.")

    # -------------------------------------------------------------------------
    # Matches
    # -------------------------------------------------------------------------

    def get_raw_matches(
        self, competition_id: int, season_id: int, refresh: bool = False
    ) -> List[Dict[str, Any]]:
        """Retrieve raw matches for a competition and season, utilizing cache."""
        match_path = self.repo.get_matches_path(competition_id, season_id)

        if not refresh and settings.cache_enabled and self.repo.file_exists_and_valid(match_path):
            cached = self.repo.load_json(match_path)
            if cached is not None and isinstance(cached, list):
                return cached

        data = self.client.fetch_matches(competition_id, season_id)
        self.repo.save_json_atomic(match_path, data)
        return data

    def normalize_match(self, raw_match: Dict[str, Any]) -> MatchOut:
        """Transform raw StatsBomb match dictionary into normalized MatchOut schema."""
        home_raw = raw_match.get("home_team", {})
        away_raw = raw_match.get("away_team", {})
        comp_raw = raw_match.get("competition", {})
        season_raw = raw_match.get("season", {})

        home_team = TeamInfo(
            team_id=home_raw.get("home_team_id") or home_raw.get("team_id") or 0,
            team_name=home_raw.get("home_team_name") or home_raw.get("team_name") or "Home Team",
            team_gender=home_raw.get("home_team_gender") or home_raw.get("team_gender"),
            team_group=home_raw.get("home_team_group") or home_raw.get("team_group"),
            country=home_raw.get("country"),
            managers=home_raw.get("managers"),
        )

        away_team = TeamInfo(
            team_id=away_raw.get("away_team_id") or away_raw.get("team_id") or 0,
            team_name=away_raw.get("away_team_name") or away_raw.get("team_name") or "Away Team",
            team_gender=away_raw.get("away_team_gender") or away_raw.get("team_gender"),
            team_group=away_raw.get("away_team_group") or away_raw.get("team_group"),
            country=away_raw.get("country"),
            managers=away_raw.get("managers"),
        )

        has_360 = (
            raw_match.get("match_status_360") is not None
            or raw_match.get("last_updated_360") is not None
        )

        return MatchOut(
            match_id=raw_match["match_id"],
            match_date=raw_match.get("match_date", "1970-01-01"),
            kick_off=raw_match.get("kick_off"),
            competition_id=comp_raw.get("competition_id", 0),
            competition_name=comp_raw.get("competition_name", "Unknown Competition"),
            season_id=season_raw.get("season_id", 0),
            season_name=season_raw.get("season_name", "Unknown Season"),
            home_team=home_team,
            away_team=away_team,
            home_score=raw_match.get("home_score"),
            away_score=raw_match.get("away_score"),
            match_status=raw_match.get("match_status"),
            match_week=raw_match.get("match_week"),
            competition_stage=raw_match.get("competition_stage"),
            stadium=raw_match.get("stadium"),
            referee=raw_match.get("referee"),
            has_360=has_360,
            metadata=raw_match.get("metadata", {}),
        )

    def get_matches(
        self, competition_id: int, season_id: int, refresh: bool = False
    ) -> List[MatchOut]:
        """Return list of normalized MatchOut objects for competition + season."""
        raw_matches = self.get_raw_matches(competition_id, season_id, refresh=refresh)
        return [self.normalize_match(m) for m in raw_matches]

    def get_match_by_id(self, match_id: int, refresh: bool = False) -> MatchOut:
        """
        Locate metadata for a single match ID. Checks cached match season files first;
        if not yet cached, scans active competition seasons to locate and cache the match.
        """
        # 1. Search existing cached match files in raw/matches/
        matches_dir = self.repo.raw_dir / "matches"
        cached_files_exist = False
        if matches_dir.is_dir():
            for f in matches_dir.glob("*.json"):
                if f.name.endswith(".tmp"):
                    continue
                cached_files_exist = True
                matches_list = self.repo.load_json(f)
                if isinstance(matches_list, list):
                    for m in matches_list:
                        if m.get("match_id") == match_id:
                            return self.normalize_match(m)

        # 2. If cached match files exist and refresh is not forced, do not flood network with 80 requests
        if cached_files_exist and not refresh:
            raise StatsBombResourceNotFoundError(
                f"Match ID {match_id} was not found in cached match lists. "
                "Use ?refresh=true or select a match from /api/competitions/{id}/seasons/{id}/matches."
            )

        # 3. If cold start or refresh=True, discover from active competitions
        competitions = self.get_competitions(refresh=refresh)
        for comp in competitions:
            for season in comp.available_seasons:
                try:
                    matches = self.get_matches(comp.competition_id, season.season_id, refresh=False)
                    for m in matches:
                        if m.match_id == match_id:
                            return m
                except Exception:
                    continue

        raise StatsBombResourceNotFoundError(f"Match with ID {match_id} was not found in available open data.")

    # -------------------------------------------------------------------------
    # Lineups
    # -------------------------------------------------------------------------

    def get_raw_lineups(self, match_id: int, refresh: bool = False) -> List[Dict[str, Any]]:
        """Retrieve raw lineups for a match ID, utilizing cache."""
        lineup_path = self.repo.get_lineups_path(match_id)

        if not refresh and settings.cache_enabled and self.repo.file_exists_and_valid(lineup_path):
            cached = self.repo.load_json(lineup_path)
            if cached is not None and isinstance(cached, list):
                return cached

        data = self.client.fetch_lineups(match_id)
        self.repo.save_json_atomic(lineup_path, data)
        return data

    def get_lineups(self, match_id: int, refresh: bool = False) -> List[TeamLineupOut]:
        """Return normalized team lineups for a match."""
        raw_lineups = self.get_raw_lineups(match_id, refresh=refresh)
        result: List[TeamLineupOut] = []

        for team_data in raw_lineups:
            players_out: List[PlayerLineupOut] = []
            for p in team_data.get("lineup", []):
                players_out.append(
                    PlayerLineupOut(
                        player_id=p["player_id"],
                        player_name=p["player_name"],
                        player_nickname=p.get("player_nickname"),
                        jersey_number=p.get("jersey_number", 0),
                        country=p.get("country"),
                        positions=p.get("positions", []),
                        cards=p.get("cards", []),
                    )
                )

            result.append(
                TeamLineupOut(
                    team_id=team_data["team_id"],
                    team_name=team_data["team_name"],
                    lineup=players_out,
                )
            )

        return result

    # -------------------------------------------------------------------------
    # 360 Frames
    # -------------------------------------------------------------------------

    def get_raw_three_sixty(self, match_id: int, refresh: bool = False) -> List[Dict[str, Any]]:
        """
        Retrieve 360 data frames. If unavailable at upstream source (HTTP 404),
        safely records unavailability status and raises StatsBombResourceNotFoundError.
        """
        path = self.repo.get_three_sixty_path(match_id)
        status_path = self.repo.get_status_path(match_id)

        if not refresh and settings.cache_enabled:
            # Check if previously confirmed NOT_PROVIDED
            status_data = self.repo.load_json(status_path)
            if isinstance(status_data, dict) and status_data.get("three_sixty") == ResourceStatus.NOT_PROVIDED.value:
                raise StatsBombResourceNotFoundError(f"360 data is confirmed not provided for match {match_id}")

            if self.repo.file_exists_and_valid(path):
                cached = self.repo.load_json(path)
                if cached is not None and isinstance(cached, list):
                    return cached

        try:
            data = self.client.fetch_three_sixty(match_id)
            self.repo.save_json_atomic(path, data)
            return data
        except StatsBombResourceNotFoundError:
            # Record that this match does not feature 360 frames
            status_info = self.repo.load_json(status_path) or {}
            if isinstance(status_info, dict):
                status_info["three_sixty"] = ResourceStatus.NOT_PROVIDED.value
                self.repo.save_json_atomic(status_path, status_info)
            raise StatsBombResourceNotFoundError(f"360 data is not provided upstream for match {match_id}")

    # -------------------------------------------------------------------------
    # Availability Summary
    # -------------------------------------------------------------------------

    def get_match_availability(self, match_id: int) -> MatchAvailabilityOut:
        """Inspect and report the exact availability of all 4 resources for a match."""
        events_path = self.repo.get_events_path(match_id)
        lineups_path = self.repo.get_lineups_path(match_id)
        three_sixty_path = self.repo.get_three_sixty_path(match_id)
        status_path = self.repo.get_status_path(match_id)

        # 1. Metadata check
        try:
            match_meta = self.get_match_by_id(match_id, refresh=False)
            metadata_status = ResourceStatus.AVAILABLE
            has_360_flag = match_meta.has_360
        except StatsBombResourceNotFoundError:
            metadata_status = ResourceStatus.NOT_PROVIDED
            has_360_flag = False
        except Exception:
            metadata_status = ResourceStatus.FAILED
            has_360_flag = False

        # 2. Events check
        if self.repo.file_exists_and_valid(events_path):
            events_status = ResourceStatus.AVAILABLE
        else:
            events_status = ResourceStatus.NOT_DOWNLOADED

        # 3. Lineups check
        if self.repo.file_exists_and_valid(lineups_path):
            lineups_status = ResourceStatus.AVAILABLE
        else:
            lineups_status = ResourceStatus.NOT_DOWNLOADED

        # 4. 360 Check
        status_data = self.repo.load_json(status_path)
        if self.repo.file_exists_and_valid(three_sixty_path):
            three_sixty_status = ResourceStatus.AVAILABLE
        elif isinstance(status_data, dict) and status_data.get("three_sixty") == ResourceStatus.NOT_PROVIDED.value:
            three_sixty_status = ResourceStatus.NOT_PROVIDED
        elif not has_360_flag and metadata_status == ResourceStatus.AVAILABLE:
            three_sixty_status = ResourceStatus.NOT_PROVIDED
        else:
            three_sixty_status = ResourceStatus.NOT_DOWNLOADED

        return MatchAvailabilityOut(
            match_id=match_id,
            metadata=metadata_status,
            events=events_status,
            lineups=lineups_status,
            three_sixty=three_sixty_status,
            retrieved_at=datetime.now(timezone.utc).isoformat(),
            notes="Data availability determined from local verified cache and upstream metadata.",
        )


# Global singleton match service
match_service = MatchService()
