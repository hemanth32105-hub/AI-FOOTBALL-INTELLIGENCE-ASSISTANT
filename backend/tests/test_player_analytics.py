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

    # -------------------------------------------------------------------------
    # TARGETED HARDENING AUDIT TESTS (CONFIDENCE & MISSING METRIC SEMANTICS)
    # -------------------------------------------------------------------------

    def test_player_90_mins_complete_event_data(self):
        """1. A player with 90 minutes and complete event data achieves HIGH confidence."""
        raw_stats = {
            "goals": 0, "assists": 0, "xg": 0.05, "shots_on_target": 0, "shots_off_target": 1,
            "key_passes": 1, "total_passes": 50, "completed_passes": 45, "progressive_passes": 3,
            "through_balls": 0, "passes_into_final_third": 2, "successful_tackles": 3,
            "interceptions": 2, "clearances": 4, "ball_recoveries": 6, "blocks": 1, "pressures": 15,
            "aerial_duels_won": 2, "successful_carries": 8, "progressive_carries": 3, "switches": 1,
            "passes_into_penalty_area": 0, "fouls_committed": 1, "yellow_cards": 0, "total_dismissals": 0,
            "penalties_conceded": 0,
        }
        rating = player_rating_service.calculate_rating(
            player_id=101,
            player_name="Test Defender",
            role=PlayerRole.CENTRE_BACK,
            minutes_played=90,
            raw_stats=raw_stats,
            event_data_complete=True,
        )
        self.assertEqual(rating.confidence, RatingConfidence.HIGH)
        self.assertEqual(rating.status, MetricStatus.AVAILABLE)
        self.assertIsNotNone(rating.overall_rating)
        self.assertGreaterEqual(rating.overall_rating, 6.0)
        self.assertIsNone(rating.limitations)

    def test_player_90_mins_incomplete_event_data(self):
        """2. A player with 90 minutes and incomplete event data is capped at PARTIAL confidence."""
        raw_stats = {
            "goals": 0, "assists": 0, "xg": 0.0, "shots_on_target": 0, "shots_off_target": 0,
            "key_passes": 0, "total_passes": 20, "completed_passes": 18, "progressive_passes": 1,
            "through_balls": 0, "passes_into_final_third": 1, "successful_tackles": 1,
            "interceptions": 1, "clearances": 2, "ball_recoveries": 3, "blocks": 0, "pressures": 5,
            "aerial_duels_won": 1, "successful_carries": 2, "progressive_carries": 1, "switches": 0,
            "passes_into_penalty_area": 0, "fouls_committed": 0, "yellow_cards": 0, "total_dismissals": 0,
            "penalties_conceded": 0,
        }
        rating = player_rating_service.calculate_rating(
            player_id=102,
            player_name="Test Midfielder",
            role=PlayerRole.CENTRAL_MIDFIELDER,
            minutes_played=90,
            raw_stats=raw_stats,
            event_data_complete=False,
        )
        self.assertEqual(rating.confidence, RatingConfidence.PARTIAL)
        self.assertEqual(rating.status, MetricStatus.PARTIAL)
        self.assertIn("incomplete", rating.limitations.lower())

    def test_player_with_genuinely_zero_tackles(self):
        """3. A player with genuinely zero tackles retains AVAILABLE status and 0.0 value."""
        raw_stats = {
            "goals": 0, "assists": 0, "xg": 0.0, "shots_on_target": 0, "shots_off_target": 0,
            "key_passes": 0, "total_passes": 30, "completed_passes": 25, "progressive_passes": 2,
            "through_balls": 0, "passes_into_final_third": 0, "successful_tackles": 0,
            "interceptions": 2, "clearances": 3, "ball_recoveries": 4, "blocks": 1, "pressures": 8,
            "aerial_duels_won": 1, "successful_carries": 4, "progressive_carries": 1, "switches": 0,
            "passes_into_penalty_area": 0, "fouls_committed": 0, "yellow_cards": 0, "total_dismissals": 0,
            "penalties_conceded": 0,
        }
        rating = player_rating_service.calculate_rating(
            player_id=103,
            player_name="Zero Tackles Player",
            role=PlayerRole.FULL_BACK,
            minutes_played=90,
            raw_stats=raw_stats,
            event_data_complete=True,
        )
        def_comp = next(c for c in rating.components if c.name == "Defending")
        self.assertEqual(def_comp.status, MetricStatus.AVAILABLE)
        self.assertEqual(rating.confidence, RatingConfidence.HIGH)

    def test_player_with_unavailable_tackle_metric(self):
        """4. A player whose tackle metric is unavailable (None) causes PARTIAL component status."""
        raw_stats = {
            "goals": 0, "assists": 0, "xg": 0.0, "shots_on_target": 0, "shots_off_target": 0,
            "key_passes": 0, "total_passes": 30, "completed_passes": 25, "progressive_passes": 2,
            "through_balls": 0, "passes_into_final_third": 0, "successful_tackles": None,  # UNAVAILABLE
            "interceptions": 2, "clearances": 3, "ball_recoveries": 4, "blocks": 1, "pressures": 8,
            "aerial_duels_won": 1, "successful_carries": 4, "progressive_carries": 1, "switches": 0,
            "passes_into_penalty_area": 0, "fouls_committed": 0, "yellow_cards": 0, "total_dismissals": 0,
            "penalties_conceded": 0,
        }
        rating = player_rating_service.calculate_rating(
            player_id=104,
            player_name="Missing Tackle Player",
            role=PlayerRole.CENTRE_BACK,
            minutes_played=90,
            raw_stats=raw_stats,
            event_data_complete=True,
        )
        def_comp = next(c for c in rating.components if c.name == "Defending")
        self.assertEqual(def_comp.status, MetricStatus.PARTIAL)
        self.assertIn("Partial defending", def_comp.notes)

    def test_player_with_unavailable_role_irrelevant_metrics(self):
        """5. A player with unavailable role-irrelevant metrics (e.g. GK stats for a Striker) is not penalized."""
        raw_stats = {
            "goals": 1, "assists": 0, "xg": 0.35, "shots_on_target": 2, "shots_off_target": 1,
            "key_passes": 1, "total_passes": 20, "completed_passes": 16, "progressive_passes": 1,
            "through_balls": 0, "passes_into_final_third": 1, "successful_tackles": 0,
            "interceptions": 0, "clearances": 0, "ball_recoveries": 2, "blocks": 0, "pressures": 6,
            "aerial_duels_won": 1, "successful_carries": 5, "progressive_carries": 2, "switches": 0,
            "passes_into_penalty_area": 1, "fouls_committed": 1, "yellow_cards": 0, "total_dismissals": 0,
            "penalties_conceded": 0,
            # Goalkeeping metrics completely unavailable (None)
            "saves": None, "goals_conceded": None, "penalties_saved": None,
            "claims": None, "punches": None, "keeper_sweeper_actions": None,
        }
        rating = player_rating_service.calculate_rating(
            player_id=105,
            player_name="Test Striker",
            role=PlayerRole.STRIKER,
            minutes_played=90,
            raw_stats=raw_stats,
            event_data_complete=True,
        )
        # Striker should still achieve HIGH confidence and AVAILABLE status
        self.assertEqual(rating.confidence, RatingConfidence.HIGH)
        self.assertEqual(rating.status, MetricStatus.AVAILABLE)
        self.assertGreater(rating.overall_rating, 6.5)

    def test_player_with_partial_metric_availability(self):
        """6. A player with partial metric availability across role components has PARTIAL status."""
        raw_stats = {
            "goals": None, "assists": None, "xg": None, "shots_on_target": None, "shots_off_target": None,
            "key_passes": None,  # Attacking completely missing (minor component for CB, weight 0.05)
            "total_passes": 40, "completed_passes": 35, "progressive_passes": 2,
            "through_balls": 0, "passes_into_final_third": 1, "successful_tackles": 2,
            "interceptions": 2, "clearances": 5, "ball_recoveries": 4, "blocks": 1, "pressures": 10,
            "aerial_duels_won": 2, "successful_carries": 3, "progressive_carries": 1, "switches": 1,
            "passes_into_penalty_area": 0, "fouls_committed": 0, "yellow_cards": 0, "total_dismissals": 0,
            "penalties_conceded": 0,
        }
        rating = player_rating_service.calculate_rating(
            player_id=106,
            player_name="Partial CB",
            role=PlayerRole.CENTRE_BACK,
            minutes_played=90,
            raw_stats=raw_stats,
            event_data_complete=True,
        )
        self.assertEqual(rating.status, MetricStatus.PARTIAL)
        self.assertIsNotNone(rating.overall_rating)
        att_comp = next(c for c in rating.components if c.name == "Attacking")
        self.assertEqual(att_comp.status, MetricStatus.NOT_PROVIDED)

    def test_unused_substitute_remains_not_provided(self):
        """7. An unused substitute remains NOT_PROVIDED with no rating and INSUFFICIENT confidence."""
        rating = player_rating_service.calculate_rating(
            player_id=107,
            player_name="Unused Sub",
            role=PlayerRole.STRIKER,
            minutes_played=0,
            raw_stats={},
            event_data_complete=True,
        )
        self.assertIsNone(rating.overall_rating)
        self.assertEqual(rating.status, MetricStatus.NOT_PROVIDED)
        self.assertEqual(rating.confidence, RatingConfidence.INSUFFICIENT)

    def test_radar_comparison_unavailable_values_handled(self):
        """8. Correct handling of unavailable values vs actual zero values in radar comparisons."""
        # In CAN vs MAR (3857276): Bounou faced 0 shots on target -> save_percentage is INSUFFICIENT_DATA (None)
        # Borjan faced 2 shots on target and saved 0 -> save_percentage is 0.0 (AVAILABLE)
        comp = player_analytics_service.compare_players(self.MATCH_ID_WORLD_CUP, self.BOUNOU_ID, 15958)
        self.assertIn("radar_metrics", comp.__dict__)
        save_pct_metric = next(m for m in comp.radar_metrics if m["metric"] == "Save %")
        # Player 1 (Bounou): raw value should be None, status INSUFFICIENT_DATA
        self.assertIsNone(save_pct_metric["player_1_raw"])
        self.assertEqual(save_pct_metric["player_1_status"], MetricStatus.INSUFFICIENT_DATA.value)
        # Player 2 (Borjan): raw value should be 0.0, status AVAILABLE (genuine zero)
        self.assertEqual(save_pct_metric["player_2_raw"], 0.0)
        self.assertEqual(save_pct_metric["player_2_status"], MetricStatus.AVAILABLE.value)

    def test_rating_determinism(self):
        """9. Deterministic rating calculation yields bitwise identical outputs across runs."""
        p_stats1 = player_analytics_service.get_player_analytics(self.MATCH_ID_WORLD_CUP, self.ZIYECH_ID)
        p_stats2 = player_analytics_service.get_player_analytics(self.MATCH_ID_WORLD_CUP, self.ZIYECH_ID)
        self.assertEqual(p_stats1.rating.overall_rating, p_stats2.rating.overall_rating)
        self.assertEqual(len(p_stats1.rating.components), len(p_stats2.rating.components))
        for c1, c2 in zip(p_stats1.rating.components, p_stats2.rating.components):
            self.assertEqual(c1.score, c2.score)
            self.assertEqual(c1.weighted_score, c2.weighted_score)

    def test_regression_goalkeeper_and_outfield_calculations(self):
        """10. Regression test verifying goalkeeper and outfield player calculations on live World Cup fixtures."""
        # Outfield: Hakim Ziyech in Match 3857276
        ziyech = player_analytics_service.get_player_analytics(self.MATCH_ID_WORLD_CUP, self.ZIYECH_ID)
        self.assertEqual(ziyech.attacking.goals.value, 1.0)
        self.assertEqual(ziyech.attacking.shots_on_target.value, 1.0)
        self.assertAlmostEqual(ziyech.attacking.xg.value, 0.047, places=2)
        self.assertEqual(ziyech.rating.confidence, RatingConfidence.HIGH)
        self.assertEqual(ziyech.rating.status, MetricStatus.AVAILABLE)

        # Goalkeeper: Hugo Lloris in World Cup Final 3869685
        lloris = player_analytics_service.get_player_analytics(self.MATCH_ID_FINAL, 3099).goalkeeping
        self.assertEqual(lloris.saves.value, 7.0)
        self.assertEqual(lloris.goals_conceded.value, 3.0)
        self.assertEqual(lloris.shots_faced_on_target.value, 10.0)
        self.assertEqual(lloris.save_percentage.value, 70.0)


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
