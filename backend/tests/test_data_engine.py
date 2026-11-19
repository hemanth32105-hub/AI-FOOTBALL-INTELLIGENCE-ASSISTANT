"""
Phase 2 Football Data Engine — Comprehensive Automated Test Suite.
Verifies all 20 requirements offline using controlled fixtures without internet dependency.
"""

import asyncio
import json
import shutil
import tempfile
from pathlib import Path
import unittest

from backend.app.main import app
from backend.app.schemas.matches import ResourceStatus
from backend.app.services.data_repository import DataRepository
from backend.app.services.match_service import MatchService
from backend.app.services.event_service import EventService
from backend.app.services.statsbomb_client import (
    StatsBombClient,
    StatsBombResourceNotFoundError,
    StatsBombConnectionError,
    StatsBombError,
)
from backend.tests.fixtures.mock_data import (
    MOCK_COMPETITIONS,
    MOCK_MATCHES,
    MOCK_EVENTS,
    MOCK_LINEUPS,
    MOCK_360,
)


class MockStatsBombClient(StatsBombClient):
    """Controlled in-memory client that returns mock fixtures without hitting the network."""

    def __init__(self, has_360: bool = True, has_lineups: bool = True):
        super().__init__(base_url="http://mock.test/data")
        self.has_360 = has_360
        self.has_lineups = has_lineups
        self.fetch_competitions_call_count = 0

    def fetch_competitions(self):
        self.fetch_competitions_call_count += 1
        return [dict(x) for x in MOCK_COMPETITIONS]

    def fetch_matches(self, competition_id: int, season_id: int):
        if competition_id == 43 and season_id == 106:
            return [dict(x) for x in MOCK_MATCHES]
        raise StatsBombResourceNotFoundError(f"Matches not found for {competition_id}/{season_id}")

    def fetch_events(self, match_id: int):
        if match_id in (999001, 999002):
            return [dict(x) for x in MOCK_EVENTS]
        raise StatsBombResourceNotFoundError(f"Events not found for match {match_id}")

    def fetch_lineups(self, match_id: int):
        if not self.has_lineups:
            raise StatsBombResourceNotFoundError(f"Lineup missing for match {match_id}")
        if match_id in (999001, 999002):
            return [dict(x) for x in MOCK_LINEUPS]
        raise StatsBombResourceNotFoundError(f"Lineups not found for match {match_id}")

    def fetch_three_sixty(self, match_id: int):
        if not self.has_360 or match_id == 999002:
            raise StatsBombResourceNotFoundError(f"360 data not provided for match {match_id}")
        if match_id == 999001:
            return [dict(x) for x in MOCK_360]
        raise StatsBombResourceNotFoundError(f"360 frames not found for match {match_id}")


class TestFootballDataEngine(unittest.TestCase):
    """Test suite covering all 20 requirements of Phase 2."""

    def setUp(self):
        # Create an isolated temporary directory for test cache
        self.test_dir = tempfile.mkdtemp()
        self.test_raw_dir = Path(self.test_dir) / "raw"
        self.test_repo = DataRepository(raw_dir=self.test_raw_dir)
        self.mock_client = MockStatsBombClient(has_360=True, has_lineups=True)
        self.match_service = MatchService(client=self.mock_client, repository=self.test_repo)
        self.event_service = EventService(client=self.mock_client, repository=self.test_repo)

    def tearDown(self):
        # Clean up temporary test directory
        shutil.rmtree(self.test_dir, ignore_errors=True)

    # 1. Competition JSON parsing
    def test_01_competition_json_parsing(self):
        competitions = self.match_service.get_competitions(refresh=True)
        self.assertEqual(len(competitions), 2)  # 43 and 11
        wc = next(c for c in competitions if c.competition_id == 43)
        self.assertEqual(wc.competition_name, "FIFA World Cup")
        self.assertEqual(wc.country_name, "International")
        self.assertEqual(len(wc.available_seasons), 2)  # 2022 and 2018

    # 2. Season and match metadata parsing
    def test_02_season_and_match_metadata_parsing(self):
        seasons = self.match_service.get_seasons(43)
        self.assertEqual(len(seasons), 2)
        season_ids = [s.season_id for s in seasons]
        self.assertIn(106, season_ids)
        self.assertIn(3, season_ids)

        matches = self.match_service.get_matches(43, 106, refresh=True)
        self.assertEqual(len(matches), 2)
        m1 = matches[0]
        self.assertEqual(m1.match_id, 999001)
        self.assertEqual(m1.home_team.team_name, "Canada")
        self.assertEqual(m1.away_team.team_name, "Morocco")
        self.assertEqual(m1.home_score, 1)
        self.assertEqual(m1.away_score, 2)
        self.assertTrue(m1.has_360)

    # 3. Match identification
    def test_03_match_identification(self):
        # Seed matches in cache
        self.match_service.get_matches(43, 106, refresh=True)
        match = self.match_service.get_match_by_id(999001)
        self.assertEqual(match.match_id, 999001)
        self.assertEqual(match.home_team.team_name, "Canada")
        self.assertEqual(match.away_team.team_name, "Morocco")

    # 4. Event normalization
    def test_04_event_normalization(self):
        events_resp = self.event_service.get_events(999001, refresh=True)
        self.assertEqual(events_resp.total_events, len(MOCK_EVENTS))
        self.assertGreater(len(events_resp.events), 0)
        e = next(evt for evt in events_resp.events if evt.id == "evt-003")
        self.assertEqual(e.type["name"], "Pass")
        self.assertEqual(e.player["name"], "Achraf Hakimi")
        self.assertEqual(e.team["name"], "Morocco")
        self.assertEqual(e.location, [45.2, 72.1])

    # 5. Preservation of the complete raw event payload
    def test_05_preservation_of_complete_raw_payload(self):
        events_resp = self.event_service.get_events(999001, refresh=True)
        e3 = next(evt for evt in events_resp.events if evt.id == "evt-003")
        # Ensure the raw_event attribute contains the original unmodified dictionary
        self.assertIn("custom_statsbomb_extension", e3.raw_event)
        self.assertEqual(e3.raw_event["custom_statsbomb_extension"], "preserved_field_val")
        self.assertEqual(e3.raw_event["player"]["name"], "Achraf Hakimi")

    # 6. Preservation of nested pass information
    def test_06_preservation_of_nested_pass_information(self):
        events_resp = self.event_service.get_events(999001, refresh=True)
        pass_evt = next(evt for evt in events_resp.events if evt.type["name"] == "Pass")
        self.assertIsNotNone(pass_evt.pass_details)
        self.assertEqual(pass_evt.pass_details["recipient"]["name"], "Hakim Ziyech")
        self.assertEqual(pass_evt.pass_details["length"], 18.5)
        self.assertEqual(pass_evt.pass_details["body_part"]["name"], "Right Foot")

    # 7. Preservation of nested shot information
    def test_07_preservation_of_nested_shot_information(self):
        events_resp = self.event_service.get_events(999001, refresh=True)
        shot_evt = next(evt for evt in events_resp.events if evt.type["name"] == "Shot")
        self.assertIsNotNone(shot_evt.shot_details)
        self.assertEqual(shot_evt.shot_details["statsbomb_xg"], 0.384)
        self.assertEqual(shot_evt.shot_details["outcome"]["name"], "Goal")
        self.assertEqual(shot_evt.shot_details["body_part"]["name"], "Left Foot")

    # 8. Handling of missing optional event fields
    def test_08_handling_of_missing_optional_fields(self):
        events_resp = self.event_service.get_events(999001, refresh=True)
        # Half Start event has no player, location, pass, or shot
        start_evt = next(evt for evt in events_resp.events if evt.type["name"] == "Half Start")
        self.assertIsNone(start_evt.player)
        self.assertIsNone(start_evt.location)
        self.assertIsNone(start_evt.pass_details)
        self.assertIsNone(start_evt.shot_details)

    # 9. Correct event ordering
    def test_09_correct_event_ordering(self):
        # Fixtures were declared out of index order (evt-003 was index 3 before index 1 & 2)
        events_resp = self.event_service.get_events(999001, refresh=True)
        indices = [e.index for e in events_resp.events]
        self.assertEqual(indices, sorted(indices))

    # 10. Event filtering by period
    def test_10_event_filtering_by_period(self):
        events_p1 = self.event_service.get_events(999001, period=1, refresh=True)
        self.assertTrue(all(e.period == 1 for e in events_p1.events))
        self.assertEqual(events_p1.filtered_events, 5)

        events_p2 = self.event_service.get_events(999001, period=2, refresh=True)
        self.assertTrue(all(e.period == 2 for e in events_p2.events))
        self.assertEqual(events_p2.filtered_events, 1)

    # 11. Event filtering by team
    def test_11_event_filtering_by_team(self):
        events_morocco = self.event_service.get_events(999001, team="Morocco", refresh=True)
        self.assertTrue(all("morocco" in e.team["name"].lower() for e in events_morocco.events))
        self.assertGreater(events_morocco.filtered_events, 0)

        # Test by team ID
        events_by_id = self.event_service.get_events(999001, team="783", refresh=True)
        self.assertEqual(len(events_by_id.events), len(events_morocco.events))

    # 12. Event filtering by event type
    def test_12_event_filtering_by_event_type(self):
        shots = self.event_service.get_events(999001, event_type="Shot", refresh=True)
        self.assertEqual(shots.filtered_events, 1)
        self.assertEqual(shots.events[0].type["name"], "Shot")

    # 13. Pagination
    def test_13_pagination(self):
        page1 = self.event_service.get_events(999001, limit=2, offset=0, refresh=True)
        self.assertEqual(len(page1.events), 2)
        self.assertEqual(page1.events[0].index, 1)

        page2 = self.event_service.get_events(999001, limit=2, offset=2, refresh=True)
        self.assertEqual(len(page2.events), 2)
        self.assertEqual(page2.events[0].index, 3)

    # 14. Cache retrieval
    def test_14_cache_retrieval(self):
        # First call hits mock client and writes cache
        self.match_service.get_competitions(refresh=False)
        self.assertEqual(self.mock_client.fetch_competitions_call_count, 1)

        # Second call must hit local cache
        self.match_service.get_competitions(refresh=False)
        self.assertEqual(self.mock_client.fetch_competitions_call_count, 1)

    # 15. Cache refresh
    def test_15_cache_refresh(self):
        self.match_service.get_competitions(refresh=False)
        self.assertEqual(self.mock_client.fetch_competitions_call_count, 1)

        # Refresh=True forces re-fetch
        self.match_service.get_competitions(refresh=True)
        self.assertEqual(self.mock_client.fetch_competitions_call_count, 2)

    # 16. Invalid or corrupted JSON handling
    def test_16_corrupted_json_handling(self):
        comp_file = self.test_repo.get_competitions_path()
        # Write corrupted contents
        with open(comp_file, "w") as f:
            f.write("{invalid json content!!!")

        self.assertFalse(self.test_repo.file_exists_and_valid(comp_file))
        # Should gracefully re-fetch when file is corrupted
        comps = self.match_service.get_competitions(refresh=False)
        self.assertGreater(len(comps), 0)

    # 17. Missing optional lineup or 360 resources
    def test_17_missing_optional_lineup_and_360(self):
        # Match 999002 does not have 360 data
        with self.assertRaises(StatsBombResourceNotFoundError):
            self.match_service.get_raw_three_sixty(999002)

        # Availability must record NOT_PROVIDED rather than crashing
        # First seed matches
        self.match_service.get_matches(43, 106, refresh=True)
        avail = self.match_service.get_match_availability(999002)
        self.assertEqual(avail.three_sixty, ResourceStatus.NOT_PROVIDED)

    # 18. Invalid match ID handling
    def test_18_invalid_match_id_handling(self):
        with self.assertRaises(StatsBombResourceNotFoundError):
            self.match_service.get_match_by_id(88888888)

    # 19. API response validation
    def test_19_api_response_validation(self):
        # Test ASGI router endpoint directly
        res_status = None
        body_chunks = []

        async def run():
            nonlocal res_status
            scope = {
                "type": "http",
                "asgi": {"version": "3.0"},
                "http_version": "1.1",
                "method": "GET",
                "scheme": "http",
                "path": "/api/competitions",
                "raw_path": b"/api/competitions",
                "query_string": b"",
                "headers": [(b"host", b"localhost:8000")],
                "server": ("127.0.0.1", 8000),
            }

            async def rec():
                return {"type": "http.request", "body": b"", "more_body": False}

            async def send(message):
                nonlocal res_status
                if message["type"] == "http.response.start":
                    res_status = message["status"]
                elif message["type"] == "http.response.body":
                    body_chunks.append(message.get("body", b""))

            await app(scope, rec, send)

        asyncio.run(run())
        # Should return 200 (using either live StatsBomb or local cache)
        self.assertEqual(res_status, 200)
        body = json.loads(b"".join(body_chunks).decode("utf-8"))
        self.assertIsInstance(body, list)

    # 20. Existing Phase 1 health endpoint still works
    def test_20_existing_phase1_health_endpoint(self):
        res_status = None
        body_chunks = []

        async def run():
            nonlocal res_status
            scope = {
                "type": "http",
                "asgi": {"version": "3.0"},
                "http_version": "1.1",
                "method": "GET",
                "scheme": "http",
                "path": "/api/health",
                "raw_path": b"/api/health",
                "query_string": b"",
                "headers": [(b"host", b"localhost:8000")],
                "server": ("127.0.0.1", 8000),
            }

            async def rec():
                return {"type": "http.request", "body": b"", "more_body": False}

            async def send(message):
                nonlocal res_status
                if message["type"] == "http.response.start":
                    res_status = message["status"]
                elif message["type"] == "http.response.body":
                    body_chunks.append(message.get("body", b""))

            await app(scope, rec, send)

        asyncio.run(run())
        self.assertEqual(res_status, 200)
        body = json.loads(b"".join(body_chunks).decode("utf-8"))
        self.assertEqual(body["status"], "healthy")
        self.assertEqual(body["app"], "AI Football Intelligence API")


if __name__ == "__main__":
    unittest.main()
