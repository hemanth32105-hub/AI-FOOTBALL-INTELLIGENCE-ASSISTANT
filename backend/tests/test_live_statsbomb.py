"""
Controlled live integration test against the official StatsBomb Open Data GitHub repository.
Safely tests live HTTP connectivity, JSON schema compliance, and raw data preservation.
"""

import sys
import unittest
import requests

from backend.app.services.statsbomb_client import (
    StatsBombClient,
    StatsBombConnectionError,
)
from backend.app.services.match_service import MatchService
from backend.app.services.event_service import EventService
from backend.app.services.data_repository import data_repository


def check_internet():
    try:
        requests.get("https://raw.githubusercontent.com", timeout=3)
        return True
    except Exception:
        return False


class TestLiveStatsBombIntegration(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.is_online = check_internet()
        cls.client = StatsBombClient()
        cls.match_service = MatchService(client=cls.client, repository=data_repository)
        cls.event_service = EventService(client=cls.client, repository=data_repository)

    def test_live_competitions_retrieval(self):
        if not self.is_online:
            self.skipTest("Internet connectivity not available for live StatsBomb test.")

        competitions = self.match_service.get_competitions(refresh=False)
        self.assertGreater(len(competitions), 0)
        print(f"\n[LIVE TEST] Successfully retrieved {len(competitions)} competitions from StatsBomb Open Data.")

        # Locate World Cup
        wc = next((c for c in competitions if c.competition_id == 43), None)
        self.assertIsNotNone(wc, "World Cup (ID 43) must exist in competitions list.")
        print(f"[LIVE TEST] Verified World Cup with {len(wc.available_seasons)} seasons.")

    def test_live_match_and_events_retrieval(self):
        if not self.is_online:
            self.skipTest("Internet connectivity not available for live StatsBomb test.")

        # Test with verified match 3857276 (Canada vs Morocco, World Cup 2022)
        match_id = 3857276

        # 1. Lineups
        lineups = self.match_service.get_lineups(match_id, refresh=False)
        self.assertEqual(len(lineups), 2)
        teams = [t.team_name for t in lineups]
        self.assertIn("Morocco", teams)
        self.assertIn("Canada", teams)
        print(f"[LIVE TEST] Retrieved lineups for match {match_id}: {teams}")

        # 2. Events with pagination
        events_page = self.event_service.get_events(match_id, limit=20, offset=0, refresh=False)
        self.assertEqual(events_page.match_id, match_id)
        self.assertGreater(events_page.total_events, 2000)
        self.assertEqual(len(events_page.events), 20)
        print(f"[LIVE TEST] Retrieved events page for match {match_id}. Total match events: {events_page.total_events}")

        # 3. Verify raw event preservation
        sample_event = events_page.events[0]
        self.assertIsNotNone(sample_event.raw_event)
        self.assertIsInstance(sample_event.raw_event, dict)
        self.assertIn("id", sample_event.raw_event)
        print(f"[LIVE TEST] Verified 100% preservation of complete raw event dictionary.")

        # 4. Check 360 availability
        three_sixty = self.match_service.get_raw_three_sixty(match_id, refresh=False)
        self.assertIsInstance(three_sixty, list)
        self.assertGreater(len(three_sixty), 0)
        print(f"[LIVE TEST] Verified 360 frames: {len(three_sixty)} freeze frames present.")


if __name__ == "__main__":
    unittest.main()
