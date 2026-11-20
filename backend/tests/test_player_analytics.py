import asyncio
import json
import unittest

from backend.app.schemas.player_analytics import (
    AppearanceStatus,
    PlayerRole,
    RatingConfidence,
    MatchPlayerListOut,
    PlayerAnalyticsOut,
    PlayerRatingOut,
    PlayerComparisonOut,
)
from backend.app.schemas.team_analytics import MetricStatus
from backend.app.services.player_analytics_service import player_analytics_service
from backend.app.services.player_rating_service import player_rating_service
from backend.app.main import app


class TestPlayerAnalyticsService(unittest.TestCase):
    """
    Unit test suite verifying player analytics extraction, metric calculations,
    per-90 stats, role-aware ratings, and comparative analysis.
    """

    MATCH_ID_WORLD_CUP = 3857276  # Canada vs Morocco (Regulation 90 min)
    MATCH_ID_FINAL = 3869685       # Argentina vs France (120 min ET + Shootout)
    ZIYECH_ID = 5237
    HAKIMI_ID = 5245
    BOUNOU_ID = 6785

    def test_roster_extraction_and_appearance_status(self):
        """Verify dynamic squad roster extraction and participation classification."""
        roster = player_analytics_service.get_match_players(self.MATCH_ID_WORLD_CUP)
        self.assertIsInstance(roster, MatchPlayerListOut)
        self.assertEqual(roster.match_id, self.MATCH_ID_WORLD_CUP)

        # Canada home, Morocco away
        self.assertEqual(roster.home_team_name, "Canada")
        self.assertEqual(roster.away_team_name, "Morocco")
        self.assertGreater(len(roster.home_players), 20)
        self.assertGreater(len(roster.away_players), 20)

        # Starters count per team must be 11
        home_starters = [p for p in roster.home_players if p.is_starter]
        away_starters = [p for p in roster.away_players if p.is_starter]
        self.assertEqual(len(home_starters), 11)
        self.assertEqual(len(away_starters), 11)

        # Unused substitutes check
        unused_subs = [p for p in roster.home_players if p.appearance_status == AppearanceStatus.UNUSED_SUBSTITUTE]
        self.assertGreater(len(unused_subs), 0)
        for u in unused_subs:
            self.assertEqual(u.minutes_played, 0)
            self.assertFalse(u.is_starter)

    def test_playing_time_calculations(self):
        """Verify accurate calculation of minutes played from lineup stints."""
        roster = player_analytics_service.get_match_players(self.MATCH_ID_WORLD_CUP)
        all_players = roster.home_players + roster.away_players

        # Full 90 min starters (e.g., Bounou)
        bounou = next(p for p in all_players if p.player_id == self.BOUNOU_ID)
        self.assertEqual(bounou.minutes_played, 90)
        self.assertEqual(bounou.appearance_status, AppearanceStatus.STARTER)

        # Subbed off starter (e.g., Ziyech subbed off at 75')
        ziyech = next(p for p in all_players if p.player_id == self.ZIYECH_ID)
        self.assertEqual(ziyech.minutes_played, 76)
        self.assertEqual(ziyech.appearance_status, AppearanceStatus.STARTER)
        self.assertEqual(ziyech.sub_out_minute, 75)

        # Substitute who came on (e.g., Selim Amallah on at 64')
        amallah = next((p for p in all_players if "Amallah" in p.player_name), None)
        self.assertIsNotNone(amallah)
        self.assertEqual(amallah.appearance_status, AppearanceStatus.SUBSTITUTE_USED)
        self.assertGreater(amallah.minutes_played, 20)
        self.assertLess(amallah.minutes_played, 35)

    def test_extra_time_playing_time(self):
        """Verify playing time in 120-minute match (Argentina vs France 3869685)."""
        roster = player_analytics_service.get_match_players(self.MATCH_ID_FINAL)
        self.assertTrue(roster.metadata["has_extra_time"])
        self.assertEqual(roster.metadata["nominal_full_time_minutes"], 120)

        # Lionel Messi played full 120 minutes
        messi = next((p for p in roster.home_players if "Messi" in p.player_name), None)
        self.assertIsNotNone(messi)
        self.assertEqual(messi.minutes_played, 120)

    def test_player_analytics_attacking_metrics(self):
        """Verify attacking telemetry for goalscorer (Hakim Ziyech)."""
        p_stats = player_analytics_service.get_player_analytics(self.MATCH_ID_WORLD_CUP, self.ZIYECH_ID)
        self.assertIsInstance(p_stats, PlayerAnalyticsOut)
        self.assertEqual(p_stats.participation.player_name, "Hakim Ziyech")

        # Ziyech scored 1 goal from open play against Canada
        self.assertEqual(p_stats.attacking.goals.value, 1.0)
        self.assertEqual(p_stats.attacking.open_play_goals.value, 1.0)
        self.assertEqual(p_stats.attacking.penalty_goals.value, 0.0)
        self.assertGreater(p_stats.attacking.total_shots.value, 0.0)
        self.assertGreater(p_stats.attacking.xg.value, 0.0)
        self.assertGreaterEqual(p_stats.attacking.key_passes.value, 0.0)

    def test_player_analytics_passing_and_defending_metrics(self):
        """Verify passing and defending telemetry for Achraf Hakimi Mouh."""
        p_stats = player_analytics_service.get_player_analytics(self.MATCH_ID_WORLD_CUP, self.HAKIMI_ID)

        # Passing metrics
        self.assertGreater(p_stats.passing.total_passes.value, 40.0)
        self.assertGreater(p_stats.passing.completed_passes.value, 30.0)
        self.assertGreater(p_stats.passing.pass_completion_rate.value, 75.0)
        self.assertGreater(p_stats.passing.progressive_passes.value, 0.0)
        self.assertGreater(p_stats.passing.passes_received.value, 20.0)

        # Defending metrics
        self.assertGreater(p_stats.defensive.tackles.value, 0.0)
        self.assertGreater(p_stats.defensive.ball_recoveries.value, 0.0)
        self.assertGreater(p_stats.defensive.pressures.value, 0.0)

        # Hakimi provided an official assist and key pass in this match
        self.assertEqual(p_stats.attacking.assists.value, 1.0)
        self.assertGreater(p_stats.attacking.key_passes.value, 0.0)

    def test_goalkeeper_analytics(self):
        """Verify goalkeeper-specific metrics for Yassine Bounou."""
        p_stats = player_analytics_service.get_player_analytics(self.MATCH_ID_WORLD_CUP, self.BOUNOU_ID)
        self.assertIsNotNone(p_stats.goalkeeping)
        self.assertEqual(p_stats.participation.role, PlayerRole.GOALKEEPER)

        gk = p_stats.goalkeeping
        self.assertEqual(gk.saves.value, 0.0)  # Canada had 0 shots on target
        self.assertEqual(gk.goals_conceded.value, 1.0)  # Aguerd own goal at 39:50
        self.assertEqual(gk.punches.value, 1.0)
        self.assertEqual(gk.keeper_sweeper_actions.value, 1.0)
        self.assertEqual(gk.save_percentage.status, MetricStatus.INSUFFICIENT_DATA)
        self.assertIsNotNone(gk.distribution_passes.value)
        self.assertGreater(gk.distribution_passes.value, 0.0)
        self.assertIsNotNone(gk.distribution_accuracy.value)

    def test_goalkeeper_world_cup_final_reconciliation(self):
        """Verify goalkeeper saves and goals conceded reconciliation in Argentina vs France."""
        # Martinez (ARG): 6909, Lloris (FRA): 3099
        martinez = player_analytics_service.get_player_analytics(self.MATCH_ID_FINAL, 6909).goalkeeping
        lloris = player_analytics_service.get_player_analytics(self.MATCH_ID_FINAL, 3099).goalkeeping

        self.assertIsNotNone(martinez)
        self.assertIsNotNone(lloris)

        # Martinez: 2 saves, 3 goals conceded (2 penalty, 1 open play) -> 5 shots on target faced
        self.assertEqual(martinez.saves.value, 2.0)
        self.assertEqual(martinez.goals_conceded.value, 3.0)
        self.assertEqual(martinez.shots_faced_on_target.value, 5.0)
        self.assertEqual(martinez.save_percentage.value, 40.0)

        # Lloris: 7 saves, 3 goals conceded (1 penalty, 2 open play) -> 10 shots on target faced
        self.assertEqual(lloris.saves.value, 7.0)
        self.assertEqual(lloris.goals_conceded.value, 3.0)
        self.assertEqual(lloris.shots_faced_on_target.value, 10.0)
        self.assertEqual(lloris.save_percentage.value, 70.0)

    def test_per_90_statistics_scaling(self):
        """Verify per-90 statistics calculation and reliability threshold."""
        p_stats = player_analytics_service.get_player_analytics(self.MATCH_ID_WORLD_CUP, self.ZIYECH_ID)
        self.assertIsNotNone(p_stats.per_90)
        p90 = p_stats.per_90
        self.assertTrue(p90.is_statistically_reliable)
        self.assertEqual(p90.minutes_basis, 76)

        # 1 goal in 76 minutes: (1 / 76) * 90 = 1.18 goals/90
        expected_goals_p90 = round((1.0 / 76.0) * 90.0, 2)
        self.assertEqual(p90.goals_per_90.value, expected_goals_p90)

    def test_player_performance_rating_deterministic(self):
        """Verify deterministic role-based rating calculation."""
        p_stats = player_analytics_service.get_player_analytics(self.MATCH_ID_WORLD_CUP, self.ZIYECH_ID)
        rating = p_stats.rating
        self.assertIsInstance(rating, PlayerRatingOut)
        self.assertEqual(rating.role, PlayerRole.WINGER)
        self.assertIsNotNone(rating.overall_rating)
        self.assertGreaterEqual(rating.overall_rating, 6.0)
        self.assertLessEqual(rating.overall_rating, 10.0)
        self.assertEqual(rating.confidence, RatingConfidence.HIGH)
        self.assertGreater(len(rating.components), 3)

    def test_unused_substitute_rating_not_provided(self):
        """Verify unused substitute receives NOT_PROVIDED status for rating rather than 0.0."""
        roster = player_analytics_service.get_match_players(self.MATCH_ID_WORLD_CUP)
        unused = next(p for p in roster.home_players if p.appearance_status == AppearanceStatus.UNUSED_SUBSTITUTE)

        p_stats = player_analytics_service.get_player_analytics(self.MATCH_ID_WORLD_CUP, unused.player_id)
        self.assertIsNone(p_stats.rating.overall_rating)
        self.assertEqual(p_stats.rating.status, MetricStatus.NOT_PROVIDED)
        self.assertEqual(p_stats.rating.confidence, RatingConfidence.INSUFFICIENT)

    def test_shootout_exclusion_from_normal_metrics(self):
        """Verify penalty shootout kicks in Argentina vs France are excluded from regular match goals/shots."""
        # Kylian Mbappé scored 3 goals in normal+ET, and 1 penalty in shootout
        roster = player_analytics_service.get_match_players(self.MATCH_ID_FINAL)
        mbappe = next(p for p in roster.away_players if "Mbapp" in p.player_name)
        mbappe_stats = player_analytics_service.get_player_analytics(self.MATCH_ID_FINAL, mbappe.player_id)

        # Normal goals should be 3 (not 4)
        self.assertEqual(mbappe_stats.attacking.goals.value, 3.0)
        self.assertTrue(mbappe_stats.metadata["shootout_excluded"])

    def test_head_to_head_comparison(self):
        """Verify comparative analysis between two players from the same match."""
        cmp_out = player_analytics_service.compare_players(
            self.MATCH_ID_WORLD_CUP,
            self.ZIYECH_ID,
            self.HAKIMI_ID,
        )
        self.assertIsInstance(cmp_out, PlayerComparisonOut)
        self.assertEqual(cmp_out.player_1.participation.player_id, self.ZIYECH_ID)
        self.assertEqual(cmp_out.player_2.participation.player_id, self.HAKIMI_ID)
        self.assertTrue(cmp_out.is_compatible_roles)
        self.assertGreater(len(cmp_out.radar_metrics), 5)


class TestPlayerAPIEndpoints(unittest.TestCase):
    """
    Integration tests verifying ASGI route dispatch for player analytics endpoints.
    """

    MATCH_ID = 3857276
    ZIYECH_ID = 5237
    HAKIMI_ID = 5245

    async def _call_api(self, path: str, query_string: bytes = b""):
        scope = {
            "type": "http",
            "method": "GET",
            "path": path,
            "headers": [],
            "query_string": query_string,
        }
        body = []
        status_code = None

        async def receive():
            return {"type": "http.request", "body": b"", "more_body": False}

        async def send(msg):
            nonlocal status_code
            if msg["type"] == "http.response.start":
                status_code = msg["status"]
            elif msg["type"] == "http.response.body":
                body.append(msg.get("body", b""))

        await app(scope, receive, send)
        raw_body = b"".join(body).decode()
        return status_code, json.loads(raw_body) if raw_body else {}

    def test_get_match_players_endpoint(self):
        status, data = asyncio.run(self._call_api(f"/api/matches/{self.MATCH_ID}/players"))
        self.assertEqual(status, 200)
        self.assertIn("home_players", data)
        self.assertIn("away_players", data)
        self.assertGreater(len(data["home_players"]), 11)

    def test_get_player_analytics_endpoint(self):
        status, data = asyncio.run(self._call_api(f"/api/matches/{self.MATCH_ID}/players/{self.ZIYECH_ID}/analytics"))
        self.assertEqual(status, 200)
        self.assertEqual(data["participation"]["player_id"], self.ZIYECH_ID)
        self.assertIn("attacking", data)
        self.assertIn("passing", data)
        self.assertIn("defensive", data)
        self.assertIn("rating", data)

    def test_get_player_rating_endpoint(self):
        status, data = asyncio.run(self._call_api(f"/api/matches/{self.MATCH_ID}/players/{self.ZIYECH_ID}/rating"))
        self.assertEqual(status, 200)
        self.assertIn("overall_rating", data)
        self.assertIn("components", data)

    def test_compare_players_endpoint(self):
        qs = f"player_id_1={self.ZIYECH_ID}&player_id_2={self.HAKIMI_ID}".encode()
        status, data = asyncio.run(self._call_api(f"/api/matches/{self.MATCH_ID}/players/compare", qs))
        self.assertEqual(status, 200)
        self.assertEqual(data["player_1"]["participation"]["player_id"], self.ZIYECH_ID)
        self.assertEqual(data["player_2"]["participation"]["player_id"], self.HAKIMI_ID)
        self.assertIn("radar_metrics", data)

    def test_player_not_found(self):
        status, _ = asyncio.run(self._call_api(f"/api/matches/{self.MATCH_ID}/players/99999999/analytics"))
        self.assertEqual(status, 404)


if __name__ == "__main__":
    unittest.main()
