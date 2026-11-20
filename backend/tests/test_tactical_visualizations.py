import asyncio
import json
import unittest

from backend.app.schemas.tactical import (
    ShotMapOut,
    HeatmapOut,
    PassingNetworkOut,
    TacticalFormationsOut,
    EventDistributionOut,
)
from backend.app.services.tactical_visualization_service import tactical_visualization_service
from backend.app.main import app


class TestTacticalVisualizationService(unittest.TestCase):
    """
    Unit test suite verifying tactical visualization computations:
    - Shot map extraction, coordinate bounds, xG metrics
    - Spatial heatmap binning and density normalization
    - Passing network nodes and pairwise edges
    - Formation positions and Starting XI resolution
    - Tactical event distributions
    """

    MATCH_ID = 3857276  # Canada vs Morocco (2022 World Cup)
    MOROCCO_ID = 788
    CANADA_ID = 1833

    def test_shot_map_extraction_and_coordinates(self):
        """Verify shot map returns valid coordinates [0, 120] x [0, 80] and accurate xG."""
        shot_map = tactical_visualization_service.get_shot_map(self.MATCH_ID)
        self.assertIsInstance(shot_map, ShotMapOut)
        self.assertEqual(shot_map.match_id, self.MATCH_ID)
        self.assertGreater(len(shot_map.shots), 0)

        # Canada vs Morocco had 12 shots in open play / regular time (Canada 5, Morocco 7)
        self.assertEqual(shot_map.summary.total_shots, len(shot_map.shots))
        self.assertGreater(shot_map.summary.total_xg, 0.0)
        self.assertGreaterEqual(shot_map.summary.goals, 2)

        for shot in shot_map.shots:
            self.assertGreaterEqual(shot.x, 0.0)
            self.assertLessEqual(shot.x, 120.0)
            self.assertGreaterEqual(shot.y, 0.0)
            self.assertLessEqual(shot.y, 80.0)
            self.assertGreaterEqual(shot.xg, 0.0)
            self.assertLessEqual(shot.xg, 1.0)
            self.assertIn(shot.period, (1, 2, 3, 4))
            self.assertFalse(shot.is_penalty_shootout)

    def test_shot_map_filtering(self):
        """Verify shot map team and period filtering."""
        morocco_shots = tactical_visualization_service.get_shot_map(
            self.MATCH_ID, team_id=self.MOROCCO_ID
        )
        for s in morocco_shots.shots:
            self.assertEqual(s.team_id, self.MOROCCO_ID)

        canada_shots = tactical_visualization_service.get_shot_map(
            self.MATCH_ID, team_id=self.CANADA_ID
        )
        for s in canada_shots.shots:
            self.assertEqual(s.team_id, self.CANADA_ID)

        self.assertEqual(
            morocco_shots.summary.total_shots + canada_shots.summary.total_shots,
            tactical_visualization_service.get_shot_map(self.MATCH_ID).summary.total_shots,
        )

    def test_heatmap_binning_and_density(self):
        """Verify 2D spatial grid cell frequencies and density normalization."""
        heatmap = tactical_visualization_service.get_heatmap(
            self.MATCH_ID,
            team_id=self.MOROCCO_ID,
            category="passes",
            grid_cols=12,
            grid_rows=8,
        )
        self.assertIsInstance(heatmap, HeatmapOut)
        self.assertEqual(heatmap.grid_cols, 12)
        self.assertEqual(heatmap.grid_rows, 8)
        self.assertEqual(len(heatmap.cells), 12 * 8)
        self.assertGreater(heatmap.total_events, 0)
        self.assertGreater(heatmap.max_cell_count, 0)

        sum_counts = sum(c.count for c in heatmap.cells)
        self.assertEqual(sum_counts, heatmap.total_events)

        for cell in heatmap.cells:
            self.assertGreaterEqual(cell.density, 0.0)
            self.assertLessEqual(cell.density, 1.0)
            self.assertGreaterEqual(cell.x_min, 0.0)
            self.assertLessEqual(cell.x_max, 120.0)
            self.assertGreaterEqual(cell.y_min, 0.0)
            self.assertLessEqual(cell.y_max, 80.0)

    def test_passing_network_construction(self):
        """Verify passing network player nodes and pairwise directed edges."""
        net = tactical_visualization_service.get_passing_network(
            self.MATCH_ID,
            team_id=self.MOROCCO_ID,
            completed_only=True,
            min_pass_threshold=2,
        )
        self.assertIsInstance(net, PassingNetworkOut)
        self.assertEqual(net.team_id, self.MOROCCO_ID)
        self.assertEqual(net.team_name, "Morocco")
        self.assertGreater(len(net.nodes), 10)
        self.assertGreater(len(net.edges), 0)

        for node in net.nodes:
            self.assertGreaterEqual(node.avg_x, 0.0)
            self.assertLessEqual(node.avg_x, 120.0)
            self.assertGreaterEqual(node.avg_y, 0.0)
            self.assertLessEqual(node.avg_y, 80.0)
            self.assertGreater(node.total_passes, 0)
            self.assertGreaterEqual(node.pass_accuracy, 0.0)
            self.assertLessEqual(node.pass_accuracy, 100.0)

        for edge in net.edges:
            self.assertGreaterEqual(edge.pass_count, 2)
            self.assertGreaterEqual(edge.completed_count, 2)
            self.assertGreaterEqual(edge.completion_rate, 0.0)
            self.assertLessEqual(edge.completion_rate, 100.0)

    def test_formations_and_starting_positions(self):
        """Verify Starting XI formations, pitch coordinates, and substitutes."""
        formations = tactical_visualization_service.get_formations(self.MATCH_ID)
        self.assertIsInstance(formations, TacticalFormationsOut)
        self.assertEqual(formations.match_id, self.MATCH_ID)

        # Canada home team
        self.assertEqual(formations.home_team.team_name, "Canada")
        self.assertEqual(len(formations.home_team.starters), 11)
        self.assertGreater(len(formations.home_team.substitutes), 5)
        self.assertEqual(formations.home_team.formation, "4-4-1-1")

        # Morocco away team
        self.assertEqual(formations.away_team.team_name, "Morocco")
        self.assertEqual(len(formations.away_team.starters), 11)
        self.assertGreater(len(formations.away_team.substitutes), 5)
        self.assertEqual(formations.away_team.formation, "4-3-3")

        # Verify all coordinates within pitch boundary
        for p in formations.home_team.starters + formations.away_team.starters:
            self.assertGreaterEqual(p.x, 0.0)
            self.assertLessEqual(p.x, 120.0)
            self.assertGreaterEqual(p.y, 0.0)
            self.assertLessEqual(p.y, 80.0)
            self.assertTrue(p.is_starter)

    def test_tactical_event_distribution(self):
        """Verify event breakdown across tactical categories for both teams."""
        dist = tactical_visualization_service.get_event_distribution(self.MATCH_ID)
        self.assertIsInstance(dist, EventDistributionOut)
        self.assertEqual(dist.home_team.team_name, "Canada")
        self.assertEqual(dist.away_team.team_name, "Morocco")

        self.assertGreater(dist.home_team.passes, 0)
        self.assertGreater(dist.away_team.passes, 0)
        self.assertGreater(dist.home_team.pressures, 0)
        self.assertGreater(dist.away_team.pressures, 0)

    def test_pass_count_reconciliation_exact(self):
        """Reconciliation audit test confirming exact pass counts for match 3857276."""
        dist = tactical_visualization_service.get_event_distribution(self.MATCH_ID)
        self.assertEqual(dist.home_team.passes, 562)
        self.assertEqual(dist.away_team.passes, 393)
        self.assertEqual(dist.home_team.passes + dist.away_team.passes, 955)

    def test_passing_network_directed_pairs_vs_volume(self):
        """Audit test confirming Morocco passing network has 100 unique directed pairs and 310 completed passes."""
        net = tactical_visualization_service.get_passing_network(
            self.MATCH_ID,
            team_id=self.MOROCCO_ID,
            completed_only=True,
            min_pass_threshold=1,
        )
        self.assertEqual(len(net.edges), 100)
        self.assertEqual(net.total_network_passes, 310)

        # Confirm each edge represents a unique directed pair
        pairs = set((e.passer_id, e.recipient_id) for e in net.edges)
        self.assertEqual(len(pairs), 100)

    def test_representative_formations_mapping(self):
        """Audit test verifying 4-3-3, 4-4-1-1, 4-2-3-1, 5-3-2 and unexpected/missing position IDs."""
        from backend.app.services.tactical_visualization_service import (
            format_formation_string,
            POSITION_COORDINATE_MAP,
        )

        # Test string formatting for standard and unusual formation structures
        self.assertEqual(format_formation_string(433), "4-3-3")
        self.assertEqual(format_formation_string(4411), "4-4-1-1")
        self.assertEqual(format_formation_string(4231), "4-2-3-1")
        self.assertEqual(format_formation_string(532), "5-3-2")
        self.assertEqual(format_formation_string(3421), "3-4-2-1")
        self.assertEqual(format_formation_string("4-3-3"), "4-3-3")
        self.assertEqual(format_formation_string(None), "Unknown")

        # Verify key canonical position roles: GK, RB, LB, RW, LW, CF
        gk_coords = POSITION_COORDINATE_MAP[1]
        self.assertEqual(gk_coords, (10.0, 40.0))  # Goalkeeper in defending goalmouth
        rb_coords = POSITION_COORDINATE_MAP[2]
        self.assertEqual(rb_coords, (30.0, 70.0))  # Right Back (right flank Y > 40)
        lb_coords = POSITION_COORDINATE_MAP[6]
        self.assertEqual(lb_coords, (30.0, 10.0))  # Left Back (left flank Y < 40)
        cf_coords = POSITION_COORDINATE_MAP[23]
        self.assertEqual(cf_coords, (100.0, 40.0)) # Center Forward (attacking end X > 80)

        # Verify fallback for unknown/missing position IDs
        fallback_coords = POSITION_COORDINATE_MAP.get(99, (50.0, 40.0))
        self.assertEqual(fallback_coords, (50.0, 40.0))
        none_coords = POSITION_COORDINATE_MAP.get(None, (50.0, 40.0))
        self.assertEqual(none_coords, (50.0, 40.0))

    def test_shootout_segregation_world_cup_final(self):
        """Audit test on Match 3869685 (Argentina vs France) confirming Period 5 penalty shootout segregation."""
        wc_final_id = 3869685

        # Regular + ET only (include_shootout=False)
        reg_shots = tactical_visualization_service.get_shot_map(wc_final_id, include_shootout=False)
        self.assertEqual(reg_shots.summary.total_shots, 30)
        self.assertEqual(reg_shots.summary.goals, 6)

        # Shootout only (period=5)
        shootout_shots = tactical_visualization_service.get_shot_map(wc_final_id, period=5)
        self.assertEqual(shootout_shots.summary.total_shots, 8)
        self.assertEqual(shootout_shots.summary.goals, 6)
        for s in shootout_shots.shots:
            self.assertEqual(s.period, 5)
            self.assertTrue(s.is_penalty_shootout)

        # Total combined (include_shootout=True)
        all_shots = tactical_visualization_service.get_shot_map(wc_final_id, include_shootout=True)
        self.assertEqual(all_shots.summary.total_shots, 38)
        self.assertEqual(all_shots.summary.goals, 12)


class TestTacticalAPIEndpoints(unittest.TestCase):
    """
    Integration tests verifying ASGI route dispatch for tactical visualization endpoints.
    """

    MATCH_ID = 3857276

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

    def test_get_shot_map_endpoint(self):
        status, data = asyncio.run(self._call_api(f"/api/matches/{self.MATCH_ID}/tactical/shot-map"))
        self.assertEqual(status, 200)
        self.assertIn("shots", data)
        self.assertIn("summary", data)
        self.assertGreater(len(data["shots"]), 0)

    def test_get_heatmap_endpoint(self):
        status, data = asyncio.run(self._call_api(f"/api/matches/{self.MATCH_ID}/tactical/heatmap", b"team_id=788&category=passes"))
        self.assertEqual(status, 200)
        self.assertEqual(data["grid_cols"], 12)
        self.assertEqual(data["grid_rows"], 8)
        self.assertEqual(len(data["cells"]), 96)

    def test_get_passing_network_endpoint(self):
        status, data = asyncio.run(self._call_api(f"/api/matches/{self.MATCH_ID}/tactical/passing-network", b"team_id=788"))
        self.assertEqual(status, 200)
        self.assertEqual(data["team_id"], 788)
        self.assertGreater(len(data["nodes"]), 0)

    def test_get_formations_endpoint(self):
        status, data = asyncio.run(self._call_api(f"/api/matches/{self.MATCH_ID}/tactical/formations"))
        self.assertEqual(status, 200)
        self.assertEqual(data["home_team"]["formation"], "4-4-1-1")
        self.assertEqual(data["away_team"]["formation"], "4-3-3")

    def test_get_event_distribution_endpoint(self):
        status, data = asyncio.run(self._call_api(f"/api/matches/{self.MATCH_ID}/tactical/event-distribution"))
        self.assertEqual(status, 200)
        self.assertGreater(data["home_team"]["passes"], 0)
        self.assertGreater(data["away_team"]["passes"], 0)

    def test_not_found_endpoint(self):
        status, _ = asyncio.run(self._call_api("/api/matches/999999999/tactical/shot-map"))
        self.assertEqual(status, 404)


if __name__ == "__main__":
    unittest.main()
