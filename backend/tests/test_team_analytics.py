import asyncio
import json
import unittest
from unittest.mock import MagicMock

from backend.app.schemas.matches import MatchOut, TeamInfo
from backend.app.schemas.team_analytics import TeamAnalyticsOut, MetricStatus
from backend.app.services.team_analytics_service import TeamAnalyticsService
from backend.app.services.statsbomb_client import StatsBombResourceNotFoundError
from backend.app.main import app


class TestTeamAnalyticsService(unittest.TestCase):
    """
    Unit test suite verifying all mathematical calculations in TeamAnalyticsService:
    attacking, passing, defending, discipline, territorial, advanced metrics,
    zero-denominator handling, and Period 5 segregation.
    """

    def setUp(self):
        self.mock_match = MatchOut(
            match_id=88888,
            match_date="2022-12-01",
            competition_id=43,
            competition_name="FIFA World Cup",
            season_id=106,
            season_name="2022",
            home_team=TeamInfo(team_id=10, team_name="Team Alpha"),
            away_team=TeamInfo(team_id=20, team_name="Team Beta"),
            home_score=2,
            away_score=1,
            has_360=False,
        )

    def test_attacking_analytics_calculations(self):
        """Test attacking metrics calculation with shots, xG, conversion, and accuracy."""
        events = [
            # Shot 1: Goal for Alpha (open play)
            {
                "period": 1,
                "type": {"name": "Shot"},
                "team": {"id": 10},
                "shot": {"outcome": {"name": "Goal"}, "type": {"name": "Open Play"}, "statsbomb_xg": 0.40},
            },
            # Shot 2: Penalty Goal for Alpha
            {
                "period": 1,
                "type": {"name": "Shot"},
                "team": {"id": 10},
                "shot": {"outcome": {"name": "Goal"}, "type": {"name": "Penalty"}, "statsbomb_xg": 0.76},
            },
            # Shot 3: Saved for Alpha (on target)
            {
                "period": 1,
                "type": {"name": "Shot"},
                "team": {"id": 10},
                "shot": {"outcome": {"name": "Saved"}, "type": {"name": "Open Play"}, "statsbomb_xg": 0.20},
            },
            # Shot 4: Off target for Alpha
            {
                "period": 2,
                "type": {"name": "Shot"},
                "team": {"id": 10},
                "shot": {"outcome": {"name": "Off T"}, "type": {"name": "Open Play"}, "statsbomb_xg": 0.10},
            },
            # Shot 5: Blocked for Alpha
            {
                "period": 2,
                "type": {"name": "Shot"},
                "team": {"id": 10},
                "shot": {"outcome": {"name": "Blocked"}, "type": {"name": "Open Play"}, "statsbomb_xg": 0.05},
            },
            # Own goal for Alpha (conceded by Beta)
            {
                "period": 2,
                "type": {"name": "Own Goal For"},
                "team": {"id": 10},
            },
        ]
        mock_match_svc = MagicMock()
        mock_match_svc.get_match_by_id.return_value = self.mock_match
        mock_event_svc = MagicMock()
        mock_event_svc.get_raw_events.return_value = events

        svc = TeamAnalyticsService(mock_match_svc, mock_event_svc)
        result = svc.calculate_team_analytics(88888)

        alpha = result.home_team.attacking
        self.assertEqual(alpha.goals.value, 3)  # 2 shots + 1 own goal
        self.assertEqual(alpha.open_play_goals.value, 1)
        self.assertEqual(alpha.penalty_goals.value, 1)
        self.assertEqual(alpha.own_goals_received.value, 1)
        self.assertEqual(alpha.total_shots.value, 5)
        # On target: 2 goals + 1 saved = 3
        self.assertEqual(alpha.shots_on_target.value, 3)
        self.assertEqual(alpha.shots_off_target.value, 1)
        self.assertEqual(alpha.blocked_shots.value, 1)
        # Accuracy: 3 / 5 = 60.0%
        self.assertEqual(alpha.shot_accuracy_rate.value, 60.0)
        # Conversion: 2 (non-OG) / 5 = 40.0%
        self.assertEqual(alpha.shot_conversion_rate.value, 40.0)
        # xG: 0.40 + 0.76 + 0.20 + 0.10 + 0.05 = 1.51
        self.assertAlmostEqual(alpha.xg.value, 1.51, places=2)
        # xG per shot: 1.51 / 5 = 0.302 -> 0.30
        self.assertAlmostEqual(alpha.xg_per_shot.value, 0.30, places=2)

    def test_passing_analytics_directions_and_distances(self):
        """Test pass completion, distances, directions, crosses, through balls, and progressive passes."""
        events = [
            # Short forward completed pass
            {
                "period": 1,
                "type": {"name": "Pass"},
                "team": {"id": 10},
                "location": [20.0, 40.0],
                "pass": {
                    "end_location": [30.0, 40.0],
                    "length": 10.0,
                },
            },
            # Medium backward incomplete pass
            {
                "period": 1,
                "type": {"name": "Pass"},
                "team": {"id": 10},
                "location": [60.0, 40.0],
                "pass": {
                    "end_location": [40.0, 40.0],
                    "length": 20.0,
                    "outcome": {"name": "Incomplete"},
                },
            },
            # Long lateral cross completed
            {
                "period": 1,
                "type": {"name": "Pass"},
                "team": {"id": 10},
                "location": [85.0, 75.0],
                "pass": {
                    "end_location": [88.0, 40.0],  # delta_x = 3.0 (< 5, lateral)
                    "length": 35.0,
                    "cross": True,
                },
            },
            # Through ball & key pass completed
            {
                "period": 1,
                "type": {"name": "Pass"},
                "team": {"id": 10},
                "location": [70.0, 40.0],
                "pass": {
                    "end_location": [95.0, 40.0],
                    "length": 25.0,
                    "through_ball": True,
                    "shot_assist": True,
                },
            },
            # Progressive pass into penalty box
            {
                "period": 1,
                "type": {"name": "Pass"},
                "team": {"id": 10},
                "location": [80.0, 40.0],
                "pass": {
                    "end_location": [105.0, 38.0],
                    "length": 25.0,
                },
            },
        ]
        mock_match_svc = MagicMock()
        mock_match_svc.get_match_by_id.return_value = self.mock_match
        mock_event_svc = MagicMock()
        mock_event_svc.get_raw_events.return_value = events

        svc = TeamAnalyticsService(mock_match_svc, mock_event_svc)
        result = svc.calculate_team_analytics(88888)

        alpha = result.home_team.passing
        self.assertEqual(alpha.total_passes.value, 5)
        self.assertEqual(alpha.completed_passes.value, 4)
        self.assertEqual(alpha.incomplete_passes.value, 1)
        self.assertEqual(alpha.pass_completion_rate.value, 80.0)
        self.assertEqual(alpha.short_passes.value, 1)
        self.assertEqual(alpha.medium_passes.value, 3)
        self.assertEqual(alpha.long_passes.value, 1)
        self.assertEqual(alpha.forward_passes.value, 3)
        self.assertEqual(alpha.backward_passes.value, 1)
        self.assertEqual(alpha.lateral_passes.value, 1)
        self.assertEqual(alpha.crosses.value, 1)
        self.assertEqual(alpha.through_balls.value, 1)
        self.assertEqual(alpha.key_passes.value, 1)
        self.assertGreaterEqual(alpha.progressive_passes.value, 1)

    def test_defensive_and_discipline_analytics(self):
        """Test defensive actions (tackles, interceptions, recoveries, duels) and discipline cards."""
        events = [
            # Tackle won by Alpha
            {
                "period": 1,
                "type": {"name": "Duel"},
                "team": {"id": 10},
                "duel": {"type": {"name": "Tackle"}, "outcome": {"name": "Won"}},
            },
            # Interception won by Alpha
            {
                "period": 1,
                "type": {"name": "Interception"},
                "team": {"id": 10},
                "interception": {"outcome": {"name": "Won"}},
            },
            # Ball recovery
            {
                "period": 1,
                "type": {"name": "Ball Recovery"},
                "team": {"id": 10},
            },
            # Clearance
            {
                "period": 1,
                "type": {"name": "Clearance"},
                "team": {"id": 10},
            },
            # Pressure and counterpressure
            {
                "period": 1,
                "type": {"name": "Pressure"},
                "team": {"id": 10},
                "counterpress": True,
            },
            # Aerial duel won
            {
                "period": 1,
                "type": {"name": "Duel"},
                "team": {"id": 10},
                "duel": {},
                "aerial_won": True,
            },
            # Foul committed + Yellow Card
            {
                "period": 2,
                "type": {"name": "Foul Committed"},
                "team": {"id": 10},
                "foul_committed": {"card": {"name": "Yellow Card"}},
            },
            # Foul won with Penalty won by Alpha
            {
                "period": 2,
                "type": {"name": "Foul Won"},
                "team": {"id": 10},
                "foul_won": {"penalty": True},
            },
            # Offside
            {
                "period": 2,
                "type": {"name": "Offside"},
                "team": {"id": 10},
            },
        ]
        mock_match_svc = MagicMock()
        mock_match_svc.get_match_by_id.return_value = self.mock_match
        mock_event_svc = MagicMock()
        mock_event_svc.get_raw_events.return_value = events

        svc = TeamAnalyticsService(mock_match_svc, mock_event_svc)
        result = svc.calculate_team_analytics(88888)

        def_sec = result.home_team.defending
        self.assertEqual(def_sec.tackles_attempted.value, 1)
        self.assertEqual(def_sec.tackles_won.value, 1)
        self.assertEqual(def_sec.interceptions.value, 1)
        self.assertEqual(def_sec.ball_recoveries.value, 1)
        self.assertEqual(def_sec.clearances.value, 1)
        self.assertEqual(def_sec.pressures.value, 1)
        self.assertEqual(def_sec.counterpressures.value, 1)
        self.assertEqual(def_sec.aerial_duels_won.value, 1)

        disc_sec = result.home_team.discipline
        self.assertEqual(disc_sec.fouls_committed.value, 1)
        self.assertEqual(disc_sec.yellow_cards.value, 1)
        self.assertEqual(disc_sec.penalties_won.value, 1)
        self.assertEqual(disc_sec.offsides.value, 1)

    def test_ppda_and_field_tilt(self):
        """Test calculation of PPDA and Field Tilt."""
        events = [
            # Team Alpha pass in opponent third (location[0] >= 80)
            {
                "period": 1,
                "type": {"name": "Pass"},
                "team": {"id": 10},
                "location": [82.0, 40.0],
                "pass": {"end_location": [95.0, 40.0]},
            },
            # Team Alpha pass in opponent third
            {
                "period": 1,
                "type": {"name": "Pass"},
                "team": {"id": 10},
                "location": [85.0, 40.0],
                "pass": {"end_location": [90.0, 40.0]},
            },
            # Team Beta pass in opponent third (location[0] >= 80)
            {
                "period": 1,
                "type": {"name": "Pass"},
                "team": {"id": 20},
                "location": [81.0, 40.0],
                "pass": {"end_location": [85.0, 40.0]},
            },
            # PPDA Test:
            # Beta pass in their defensive 60% (location[0] <= 72.0)
            {
                "period": 1,
                "type": {"name": "Pass"},
                "team": {"id": 20},
                "location": [30.0, 40.0],
                "pass": {"end_location": [50.0, 40.0]},
            },
            {
                "period": 1,
                "type": {"name": "Pass"},
                "team": {"id": 20},
                "location": [45.0, 40.0],
                "pass": {"end_location": [60.0, 40.0]},
            },
            # Alpha defensive action in their attacking 60% (location[0] >= 48.0)
            {
                "period": 1,
                "type": {"name": "Duel"},
                "team": {"id": 10},
                "location": [65.0, 40.0],
                "duel": {"type": {"name": "Tackle"}},
            },
        ]
        mock_match_svc = MagicMock()
        mock_match_svc.get_match_by_id.return_value = self.mock_match
        mock_event_svc = MagicMock()
        mock_event_svc.get_raw_events.return_value = events

        svc = TeamAnalyticsService(mock_match_svc, mock_event_svc)
        result = svc.calculate_team_analytics(88888)

        # Field Tilt: Alpha has 2 final-third passes, Beta has 1. Total = 3.
        # Alpha tilt = 2 / 3 * 100 = 66.7%
        # Beta tilt = 1 / 3 * 100 = 33.3%
        self.assertAlmostEqual(result.home_team.territorial.field_tilt_pct.value, 66.7, places=1)
        self.assertAlmostEqual(result.away_team.territorial.field_tilt_pct.value, 33.3, places=1)

        # PPDA:
        # Beta made 2 passes in defensive 60% (x <= 72)
        # Alpha made 1 tackle in high zone (x >= 48)
        # Alpha PPDA = 2 / 1 = 2.0
        self.assertEqual(result.home_team.advanced.ppda.value, 2.0)

    def test_zero_denominator_safe_handling(self):
        """Test zero shots, zero passes, zero defensive actions do not crash with ZeroDivisionError."""
        events = [
            # Only starting XI events, 0 shots, 0 passes
            {"type": {"name": "Starting XI"}, "team": {"id": 10}},
            {"type": {"name": "Starting XI"}, "team": {"id": 20}},
        ]
        mock_match_svc = MagicMock()
        mock_match_svc.get_match_by_id.return_value = self.mock_match
        mock_event_svc = MagicMock()
        mock_event_svc.get_raw_events.return_value = events

        svc = TeamAnalyticsService(mock_match_svc, mock_event_svc)
        result = svc.calculate_team_analytics(88888)

        self.assertEqual(result.home_team.attacking.total_shots.value, 0)
        self.assertIsNone(result.home_team.attacking.shot_conversion_rate.value)
        self.assertEqual(result.home_team.attacking.shot_conversion_rate.status, MetricStatus.INSUFFICIENT_DATA)
        self.assertIsNone(result.home_team.territorial.field_tilt_pct.value)
        self.assertEqual(result.home_team.territorial.field_tilt_pct.status, MetricStatus.INSUFFICIENT_DATA)
        self.assertIsNone(result.home_team.advanced.ppda.value)

    def test_missing_xg_handled_as_not_available(self):
        """Ensure absence of statsbomb_xg marks metric status as NOT_AVAILABLE/NOT_PROVIDED."""
        events = [
            {
                "period": 1,
                "type": {"name": "Shot"},
                "team": {"id": 10},
                "shot": {"outcome": {"name": "Goal"}, "type": {"name": "Open Play"}},  # No statsbomb_xg
            }
        ]
        mock_match_svc = MagicMock()
        mock_match_svc.get_match_by_id.return_value = self.mock_match
        mock_event_svc = MagicMock()
        mock_event_svc.get_raw_events.return_value = events

        svc = TeamAnalyticsService(mock_match_svc, mock_event_svc)
        result = svc.calculate_team_analytics(88888)

        self.assertNotEqual(result.data_coverage.xg_coverage_status, MetricStatus.AVAILABLE)
        self.assertIsNone(result.home_team.attacking.xg.value)
        self.assertEqual(result.home_team.attacking.xg.status, MetricStatus.NOT_PROVIDED)

    def test_period_5_shootout_exclusion(self):
        """Verify period 5 penalty shootout shots are not counted in regulation statistics."""
        events = [
            # Period 1 regulation shot
            {
                "period": 1,
                "type": {"name": "Shot"},
                "team": {"id": 10},
                "shot": {"outcome": {"name": "Goal"}, "statsbomb_xg": 0.50},
            },
            # Period 5 shootout shot
            {
                "period": 5,
                "type": {"name": "Shot"},
                "team": {"id": 10},
                "shot": {"outcome": {"name": "Goal"}, "statsbomb_xg": 0.76},
            },
        ]
        mock_match_svc = MagicMock()
        mock_match_svc.get_match_by_id.return_value = self.mock_match
        mock_event_svc = MagicMock()
        mock_event_svc.get_raw_events.return_value = events

        svc = TeamAnalyticsService(mock_match_svc, mock_event_svc)
        result = svc.calculate_team_analytics(88888)

        # Home team regulation shots must be 1, not 2
        self.assertEqual(result.home_team.attacking.total_shots.value, 1)
        self.assertEqual(result.home_team.attacking.xg.value, 0.50)
        self.assertTrue(any("Shootout" in note for note in result.notes))


class TestTeamAnalyticsApi(unittest.TestCase):
    """Integration tests for the FastAPI /api/matches/{id}/team-analytics endpoint."""

    def test_get_team_analytics_endpoint_with_cached_match(self):
        """Test live cached match 3857276 (Canada vs Morocco)."""
        async def run_asgi():
            scope = {
                "type": "http",
                "method": "GET",
                "path": "/api/matches/3857276/team-analytics",
                "headers": [],
                "query_string": b"",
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
            return status_code, json.loads(b"".join(body).decode())

        status_code, data = asyncio.run(run_asgi())
        self.assertEqual(status_code, 200)
        self.assertEqual(data["match_id"], 3857276)
        self.assertEqual(data["home_team"]["team_name"], "Canada")
        self.assertEqual(data["away_team"]["team_name"], "Morocco")
        self.assertIn("attacking", data["home_team"])
        self.assertIn("passing", data["home_team"])
        self.assertIn("defending", data["home_team"])
        self.assertIn("discipline", data["home_team"])
        self.assertIn("territorial", data["home_team"])
        self.assertIn("advanced", data["home_team"])
        self.assertIn("comparison", data)
        self.assertIn("data_coverage", data)
        self.assertEqual(data["data_coverage"]["xg_coverage_status"], "AVAILABLE")
        self.assertGreater(data["data_coverage"]["total_events"], 1000)

    def test_get_team_analytics_not_found(self):
        """Verify non-existent match ID returns 404."""
        async def run_asgi():
            scope = {
                "type": "http",
                "method": "GET",
                "path": "/api/matches/999999999/team-analytics",
                "headers": [],
                "query_string": b"",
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
            return status_code, json.loads(b"".join(body).decode())

        status_code, data = asyncio.run(run_asgi())
        self.assertEqual(status_code, 404)


if __name__ == "__main__":
    unittest.main()
