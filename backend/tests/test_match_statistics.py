import asyncio
import json
import unittest
from unittest.mock import MagicMock

from backend.app.schemas.matches import MatchOut, TeamInfo, TeamMatchStats, MatchStatisticsOut
from backend.app.services.match_statistics_service import MatchStatisticsService, format_formation
from backend.app.services.statsbomb_client import StatsBombResourceNotFoundError
from backend.app.main import app


class TestMatchStatisticsService(unittest.TestCase):
    """
    Automated test suite verifying match statistics calculations,
    including own goals, shots, shots on target, passes, cards, missing xG,
    real zeros, and error conditions.
    """

    def setUp(self):
        self.mock_match = MatchOut(
            match_id=99999,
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

    def test_format_formation(self):
        self.assertEqual(format_formation(433), "4-3-3")
        self.assertEqual(format_formation(4411), "4-4-1-1")
        self.assertEqual(format_formation(4231), "4-2-3-1")
        self.assertEqual(format_formation(352), "3-5-2")
        self.assertEqual(format_formation("4-3-3"), "4-3-3")
        self.assertIsNone(format_formation(None))

    def test_calculate_statistics_with_goals_and_own_goals(self):
        """Verify normal goals, own goals, shots, and shots on target attribution."""
        events = [
            # Formations
            {"type": {"name": "Starting XI"}, "team": {"id": 10}, "tactics": {"formation": 433}},
            {"type": {"name": "Starting XI"}, "team": {"id": 20}, "tactics": {"formation": 442}},
            # Shot 1: Goal for Alpha (period 1)
            {
                "period": 1,
                "type": {"name": "Shot"},
                "team": {"id": 10},
                "shot": {"outcome": {"name": "Goal"}, "statsbomb_xg": 0.35},
            },
            # Shot 2: Saved for Alpha (on target)
            {
                "period": 1,
                "type": {"name": "Shot"},
                "team": {"id": 10},
                "shot": {"outcome": {"name": "Saved"}, "statsbomb_xg": 0.15},
            },
            # Shot 3: Off target for Alpha
            {
                "period": 1,
                "type": {"name": "Shot"},
                "team": {"id": 10},
                "shot": {"outcome": {"name": "Off T"}, "statsbomb_xg": 0.05},
            },
            # Own Goal: Scored against Beta, so Alpha gets Own Goal For!
            {
                "period": 1,
                "type": {"name": "Own Goal For"},
                "team": {"id": 10},
            },
            # Shot 4: Goal for Beta (period 2)
            {
                "period": 2,
                "type": {"name": "Shot"},
                "team": {"id": 20},
                "shot": {"outcome": {"name": "Goal"}, "statsbomb_xg": 0.40},
            },
            # Passes for Alpha (2 total, 1 completed)
            {
                "period": 1,
                "type": {"name": "Pass"},
                "team": {"id": 10},
                "pass": {"outcome": None},  # Completed
            },
            {
                "period": 1,
                "type": {"name": "Pass"},
                "team": {"id": 10},
                "pass": {"outcome": {"name": "Incomplete"}},
            },
            # Corner for Beta
            {
                "period": 2,
                "type": {"name": "Pass"},
                "team": {"id": 20},
                "pass": {"outcome": None, "type": {"name": "Corner"}},
            },
            # Disciplinary: Yellow for Beta, Red for Alpha
            {
                "period": 2,
                "type": {"name": "Foul Committed"},
                "team": {"id": 20},
                "foul_committed": {"card": {"name": "Yellow Card"}},
            },
            {
                "period": 2,
                "type": {"name": "Bad Behaviour"},
                "team": {"id": 10},
                "bad_behaviour": {"card": {"name": "Red Card"}},
            },
            # Substitution
            {
                "period": 2,
                "type": {"name": "Substitution"},
                "team": {"id": 10},
            },
        ]

        mock_match_svc = MagicMock()
        mock_match_svc.get_match_by_id.return_value = self.mock_match

        mock_event_svc = MagicMock()
        mock_event_svc.get_raw_events.return_value = events

        svc = MatchStatisticsService(mock_match_svc, mock_event_svc)
        stats = svc.calculate_statistics(99999)

        # Team Alpha stats
        self.assertEqual(stats.home_team.team_name, "Team Alpha")
        self.assertEqual(stats.home_team.score, 2)
        self.assertEqual(stats.home_team.shots, 3)
        self.assertEqual(stats.home_team.shots_on_target, 2)  # Goal + Saved
        self.assertEqual(stats.home_team.xg, 0.55)  # 0.35 + 0.15 + 0.05
        self.assertEqual(stats.home_team.passes, 2)
        self.assertEqual(stats.home_team.passes_completed, 1)
        self.assertEqual(stats.home_team.pass_completion_rate, 50.0)
        self.assertEqual(stats.home_team.red_cards, 1)
        self.assertEqual(stats.home_team.yellow_cards, 0)
        self.assertEqual(stats.home_team.substitutions, 1)
        self.assertEqual(stats.home_team.formation, "4-3-3")
        self.assertIsNone(stats.home_team.possession_pct)

        # Team Beta stats
        self.assertEqual(stats.away_team.team_name, "Team Beta")
        self.assertEqual(stats.away_team.score, 1)
        self.assertEqual(stats.away_team.shots, 1)
        self.assertEqual(stats.away_team.shots_on_target, 1)
        self.assertEqual(stats.away_team.xg, 0.40)
        self.assertEqual(stats.away_team.corners, 1)
        self.assertEqual(stats.away_team.yellow_cards, 1)
        self.assertEqual(stats.away_team.red_cards, 0)
        self.assertEqual(stats.away_team.formation, "4-4-2")

        # Global attributes
        self.assertTrue(stats.has_xg)
        self.assertFalse(stats.possession_available)

    def test_missing_xg_fields(self):
        """When shots have no statsbomb_xg, xg is None and has_xg is False."""
        events = [
            {
                "period": 1,
                "type": {"name": "Shot"},
                "team": {"id": 10},
                "shot": {"outcome": {"name": "Goal"}},  # No statsbomb_xg
            }
        ]
        mock_match_svc = MagicMock()
        mock_match_svc.get_match_by_id.return_value = self.mock_match
        mock_event_svc = MagicMock()
        mock_event_svc.get_raw_events.return_value = events

        svc = MatchStatisticsService(mock_match_svc, mock_event_svc)
        stats = svc.calculate_statistics(99999)

        self.assertFalse(stats.has_xg)
        self.assertIsNone(stats.home_team.xg)
        self.assertIsNone(stats.away_team.xg)
        self.assertEqual(stats.home_team.shots, 1)

    def test_missing_events_raises_not_found(self):
        """When event service raises 404, it propagates appropriately."""
        mock_match_svc = MagicMock()
        mock_match_svc.get_match_by_id.return_value = self.mock_match
        mock_event_svc = MagicMock()
        mock_event_svc.get_raw_events.side_effect = StatsBombResourceNotFoundError("Events not found")

        svc = MatchStatisticsService(mock_match_svc, mock_event_svc)
        with self.assertRaises(StatsBombResourceNotFoundError):
            svc.calculate_statistics(99999)

    def test_real_zeros_preserved(self):
        """When events exist but a team has 0 shots, 0 cards, 0 fouls, it stays 0, not None."""
        events = [
            {"type": {"name": "Pass"}, "team": {"id": 10}, "pass": {"outcome": None}},
        ]
        mock_match_svc = MagicMock()
        mock_match_svc.get_match_by_id.return_value = self.mock_match
        mock_event_svc = MagicMock()
        mock_event_svc.get_raw_events.return_value = events

        svc = MatchStatisticsService(mock_match_svc, mock_event_svc)
        stats = svc.calculate_statistics(99999)

        # Team Beta has real zeros for countable events
        self.assertEqual(stats.away_team.shots, 0)
        self.assertEqual(stats.away_team.shots_on_target, 0)
        self.assertEqual(stats.away_team.passes, 0)
        self.assertEqual(stats.away_team.yellow_cards, 0)
        self.assertEqual(stats.away_team.red_cards, 0)
        # But rate metrics with 0 denominator should be None
        self.assertIsNone(stats.away_team.pass_completion_rate)

    def test_shootout_period_isolation(self):
        """Period 5 shootout shots must not inflate regulation shots or xG."""
        events = [
            # Period 1 shot
            {
                "period": 1,
                "type": {"name": "Shot"},
                "team": {"id": 10},
                "shot": {"outcome": {"name": "Goal"}, "statsbomb_xg": 0.5},
            },
            # Period 5 shootout shot
            {
                "period": 5,
                "type": {"name": "Shot"},
                "team": {"id": 10},
                "shot": {"outcome": {"name": "Goal"}, "statsbomb_xg": 0.75},
            },
            {
                "period": 5,
                "type": {"name": "Shot"},
                "team": {"id": 20},
                "shot": {"outcome": {"name": "Goal"}, "statsbomb_xg": 0.75},
            },
        ]
        mock_match_svc = MagicMock()
        mock_match_svc.get_match_by_id.return_value = self.mock_match
        mock_event_svc = MagicMock()
        mock_event_svc.get_raw_events.return_value = events

        svc = MatchStatisticsService(mock_match_svc, mock_event_svc)
        stats = svc.calculate_statistics(99999)

        # Home team regulation shots should be 1, not 2
        self.assertEqual(stats.home_team.shots, 1)
        self.assertEqual(stats.home_team.xg, 0.5)
        # Away team regulation shots should be 0, not 1
        self.assertEqual(stats.away_team.shots, 0)
        # Notes should mention penalty shootout
        self.assertIn("Penalty Shootout", stats.notes)


class TestMatchStatisticsApi(unittest.TestCase):
    """Integration test for the FastAPI /api/matches/{id}/statistics endpoint."""

    def test_get_statistics_endpoint_with_cached_match(self):
        async def run_asgi():
            scope = {
                "type": "http",
                "method": "GET",
                "path": "/api/matches/3857276/statistics",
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
        self.assertIn("home_team", data)
        self.assertIn("away_team", data)
        self.assertEqual(data["home_team"]["team_name"], "Canada")
        self.assertEqual(data["away_team"]["team_name"], "Morocco")
        self.assertEqual(data["home_team"]["score"], 1)
        self.assertEqual(data["away_team"]["score"], 2)
        self.assertTrue(data["has_xg"])
        self.assertFalse(data["possession_available"])


if __name__ == "__main__":
    unittest.main()
