"""
Phase 10 — Final System-Wide Integration, Verification & Domain Harmonization Test Suite.
Validates cross-service consistency across all modules:
  - Match Centre & Statistics
  - Team Analytics (Attacking, Passing, Defending, Territorial, Advanced)
  - Tactical Visualizations (Formations, Spatial Coordinates)
  - Player Analytics (Rosters, Deterministic Ratings, Confidence)
  - Minute-by-Minute Analysis (Canonical Clocks, Shootout Segregation)
  - AI Evidence Orchestration & Coaching RAG
  - Professional Match Reports (JSON, PDF Generation, Cache Invalidation)
  - Security, Match Boundary Isolation & Path Traversal Prevention
"""

import unittest
from fastapi.testclient import TestClient

from backend.app.main import app
from backend.app.services.match_statistics_service import match_statistics_service
from backend.app.services.team_analytics_service import team_analytics_service
from backend.app.services.tactical_visualization_service import tactical_visualization_service
from backend.app.services.player_analytics_service import player_analytics_service
from backend.app.services.minute_analysis_service import minute_analysis_service
from backend.app.services.report_generation_service import report_generation_service
from backend.app.ai_engine.evidence_orchestrator import evidence_orchestrator
from backend.app.ai_engine.coaching_rag import coaching_rag_service
from backend.app.ai_engine.conversation_service import conversation_service


class TestSystemWideFinalIntegration(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)
        cls.mid_canada = 3857276
        cls.mid_argentina = 3869685

    # =========================================================================
    # 1. CANADA VS MOROCCO (3857276) DOMAIN HARMONIZATION
    # =========================================================================
    def test_01_canada_morocco_cross_service_harmonization(self):
        mid = self.mid_canada
        stats = match_statistics_service.calculate_statistics(mid)
        team = team_analytics_service.get_team_analytics(mid)
        tact = tactical_visualization_service.get_formations(mid)
        min_sum = minute_analysis_service.get_period_summary(mid)
        rep = report_generation_service.assemble_report_data(mid)

        # 1. Scoreline & Match Identity
        self.assertEqual(stats.home_team.score, 1)
        self.assertEqual(stats.away_team.score, 2)
        self.assertEqual(rep.facts.home_score, 1)
        self.assertEqual(rep.facts.away_score, 2)
        self.assertEqual(stats.home_team.team_name, "Canada")
        self.assertEqual(stats.away_team.team_name, "Morocco")

        # 2. Shots & On Target
        self.assertEqual(stats.home_team.shots, 5)
        self.assertEqual(stats.away_team.shots, 7)
        self.assertEqual(team.home_team.attacking.total_shots.value, 5.0)
        self.assertEqual(team.away_team.attacking.total_shots.value, 7.0)
        self.assertEqual(rep.home_performance.total_shots, 5)
        self.assertEqual(rep.away_performance.total_shots, 7)
        self.assertEqual(stats.home_team.shots_on_target, 0)
        self.assertEqual(stats.away_team.shots_on_target, 2)
        self.assertEqual(rep.home_performance.shots_on_target, 0)
        self.assertEqual(rep.away_performance.shots_on_target, 2)

        # 3. Expected Goals (xG)
        self.assertAlmostEqual(stats.home_team.xg, 1.10, places=2)
        self.assertAlmostEqual(stats.away_team.xg, 0.43, places=2)
        self.assertAlmostEqual(rep.home_performance.xg, 1.10, places=2)
        self.assertAlmostEqual(rep.away_performance.xg, 0.43, places=2)

        # 4. Passes & Accuracy
        self.assertEqual(stats.home_team.passes, 562)
        self.assertEqual(stats.away_team.passes, 393)
        self.assertEqual(stats.home_team.passes_completed, 480)
        self.assertEqual(stats.away_team.passes_completed, 310)
        self.assertAlmostEqual(stats.home_team.pass_completion_rate, 85.4, places=1)
        self.assertAlmostEqual(stats.away_team.pass_completion_rate, 78.9, places=1)
        self.assertEqual(rep.home_performance.passes_attempted, 562)
        self.assertEqual(rep.away_performance.passes_attempted, 393)
        self.assertEqual(rep.home_performance.passes_completed, 480)
        self.assertEqual(rep.away_performance.passes_completed, 310)

        # 5. PPDA & Field Tilt %
        self.assertAlmostEqual(team.home_team.advanced.ppda.value, 15.57, places=2)
        self.assertAlmostEqual(team.away_team.advanced.ppda.value, 18.50, places=2)
        self.assertAlmostEqual(rep.home_performance.ppda, 15.57, places=2)
        self.assertAlmostEqual(rep.away_performance.ppda, 18.50, places=2)
        self.assertAlmostEqual(team.home_team.territorial.field_tilt_pct.value, 63.5, places=1)
        self.assertAlmostEqual(team.away_team.territorial.field_tilt_pct.value, 36.5, places=1)
        self.assertAlmostEqual(rep.home_performance.field_tilt_pct, 63.5, places=1)
        self.assertAlmostEqual(rep.away_performance.field_tilt_pct, 36.5, places=1)

        # 6. Formations
        self.assertEqual(stats.home_team.formation, "4-4-1-1")
        self.assertEqual(stats.away_team.formation, "4-3-3")
        self.assertEqual(tact.home_team.formation, "4-4-1-1")
        self.assertEqual(tact.away_team.formation, "4-3-3")
        self.assertEqual(rep.tactical_analysis.home_formation, "4-4-1-1")
        self.assertEqual(rep.tactical_analysis.away_formation, "4-3-3")

        # 7. Data Honesty: Possession is unrecorded
        self.assertIsNone(stats.home_team.possession_pct)
        self.assertIsNone(stats.away_team.possession_pct)

        # 8. Sofyan Amrabat Rating (Player ID 5234)
        amrabat = player_analytics_service.get_player_analytics(mid, 5234)
        self.assertEqual(amrabat.participation.player_name, "Sofyan Amrabat")
        self.assertEqual(amrabat.rating.overall_rating, 9.00)
        self.assertEqual(amrabat.rating.confidence.value, "HIGH")
        self.assertEqual(amrabat.participation.minutes_played, 90)

    # =========================================================================
    # 2. ARGENTINA VS FRANCE (3869685) DOMAIN HARMONIZATION
    # =========================================================================
    def test_02_argentina_france_cross_service_harmonization(self):
        mid = self.mid_argentina
        stats = match_statistics_service.calculate_statistics(mid)
        team = team_analytics_service.get_team_analytics(mid)
        tact = tactical_visualization_service.get_formations(mid)
        rep = report_generation_service.assemble_report_data(mid)

        # 1. Regulation + ET Scoreline (3-3) & Shootout (4-2)
        self.assertEqual(stats.home_team.score, 3)
        self.assertEqual(stats.away_team.score, 3)
        self.assertEqual(rep.facts.home_score, 3)
        self.assertEqual(rep.facts.away_score, 3)
        self.assertTrue(rep.facts.has_extra_time)
        self.assertTrue(rep.facts.has_shootout)
        self.assertEqual(rep.facts.duration_minutes, 120)

        # 2. Shots & Expected Goals
        self.assertEqual(stats.home_team.shots, 20)
        self.assertEqual(stats.away_team.shots, 10)
        self.assertEqual(stats.home_team.shots_on_target, 10)
        self.assertEqual(stats.away_team.shots_on_target, 5)
        self.assertEqual(rep.home_performance.total_shots, 20)
        self.assertEqual(rep.away_performance.total_shots, 10)
        self.assertEqual(rep.home_performance.shots_on_target, 10)
        self.assertEqual(rep.away_performance.shots_on_target, 5)
        self.assertAlmostEqual(stats.home_team.xg, 2.76, places=2)
        self.assertAlmostEqual(stats.away_team.xg, 2.27, places=2)
        self.assertAlmostEqual(rep.home_performance.xg, 2.76, places=2)
        self.assertAlmostEqual(rep.away_performance.xg, 2.27, places=2)

        # 3. Passes & Completion Rate
        self.assertEqual(stats.home_team.passes, 693)
        self.assertEqual(stats.away_team.passes, 570)
        self.assertEqual(stats.home_team.passes_completed, 560)
        self.assertEqual(stats.away_team.passes_completed, 434)
        self.assertAlmostEqual(stats.home_team.pass_completion_rate, 80.8, places=1)
        self.assertAlmostEqual(stats.away_team.pass_completion_rate, 76.1, places=1)
        self.assertEqual(rep.home_performance.passes_attempted, 693)
        self.assertEqual(rep.away_performance.passes_attempted, 570)
        self.assertEqual(rep.home_performance.passes_completed, 560)
        self.assertEqual(rep.away_performance.passes_completed, 434)

        # 4. PPDA & Field Tilt %
        self.assertAlmostEqual(team.home_team.advanced.ppda.value, 11.35, places=2)
        self.assertAlmostEqual(team.away_team.advanced.ppda.value, 13.36, places=2)
        self.assertAlmostEqual(rep.home_performance.ppda, 11.35, places=2)
        self.assertAlmostEqual(rep.away_performance.ppda, 13.36, places=2)
        self.assertAlmostEqual(team.home_team.territorial.field_tilt_pct.value, 65.8, places=1)
        self.assertAlmostEqual(team.away_team.territorial.field_tilt_pct.value, 34.2, places=1)
        self.assertAlmostEqual(rep.home_performance.field_tilt_pct, 65.8, places=1)
        self.assertAlmostEqual(rep.away_performance.field_tilt_pct, 34.2, places=1)

        # 5. Formations
        self.assertEqual(stats.home_team.formation, "4-3-3")
        self.assertEqual(stats.away_team.formation, "4-2-3-1")
        self.assertEqual(tact.home_team.formation, "4-3-3")
        self.assertEqual(tact.away_team.formation, "4-2-3-1")
        self.assertEqual(rep.tactical_analysis.home_formation, "4-3-3")
        self.assertEqual(rep.tactical_analysis.away_formation, "4-2-3-1")

        # 6. Lionel Messi Rating (Player ID 5503)
        messi = player_analytics_service.get_player_analytics(mid, 5503)
        self.assertEqual(messi.participation.player_name, "Lionel Andrés Messi Cuccittini")
        self.assertEqual(messi.rating.overall_rating, 9.50)
        self.assertEqual(messi.rating.confidence.value, "HIGH")
        self.assertEqual(messi.participation.minutes_played, 120)

    # =========================================================================
    # 3. AI EVIDENCE ORCHESTRATION & COACHING RAG GROUNDING
    # =========================================================================
    def test_03_ai_evidence_and_rag_grounding(self):
        mid = self.mid_canada
        evidence = evidence_orchestrator.get_match_evidence(mid)

        self.assertIsNotNone(evidence)
        self.assertEqual(evidence["home_team"], "Canada")
        self.assertEqual(evidence["away_team"], "Morocco")
        self.assertIn("markdown_context", evidence)
        self.assertGreater(len(evidence["evidence_items"]), 0)

        # RAG Knowledge query
        results = coaching_rag_service.search("first attacker and passing technique in youth training", top_k=2)
        self.assertGreater(len(results), 0)
        first_cit = results[0]
        self.assertEqual(first_cit.document_name, "gfcc-part-2.pdf")
        self.assertIsNotNone(first_cit.page_number)
        self.assertGreater(first_cit.similarity_score, 0.05)

    # =========================================================================
    # 4. SECURITY, BOUNDARIES & CROSS-MATCH ISOLATION
    # =========================================================================
    def test_04_security_isolation_and_path_traversal(self):
        mid = self.mid_canada
        other_mid = self.mid_argentina

        # Path traversal patterns must return 404 or None
        self.assertIsNone(report_generation_service.get_report(mid, "../3869685/report"))
        self.assertIsNone(report_generation_service.get_report(mid, "..\\..\\etc\\passwd"))
        self.assertIsNone(report_generation_service.get_report_pdf(mid, "../secret"))

        # Cross-match report retrieval must be blocked
        rep_arg = report_generation_service.generate_and_save_report(other_mid)
        self.assertIsNotNone(rep_arg)

        # Attempting to query Argentina report using Canada match endpoint must return None
        cross_result = report_generation_service.get_report(mid, rep_arg.report_id)
        self.assertIsNone(cross_result)

    # =========================================================================
    # 5. FASTAPI TESTCLIENT ENDPOINTS INTEGRATION
    # =========================================================================
    def test_05_all_fastapi_endpoints_integration(self):
        # Health check
        res_h = self.client.get("/api/health")
        self.assertEqual(res_h.status_code, 200)
        self.assertEqual(res_h.json()["status"], "healthy")

        # Competitions
        res_c = self.client.get("/api/competitions")
        self.assertEqual(res_c.status_code, 200)
        self.assertGreater(len(res_c.json()), 0)

        # Match Details
        res_m = self.client.get(f"/api/matches/{self.mid_canada}")
        self.assertEqual(res_m.status_code, 200)
        self.assertEqual(res_m.json()["match_id"], self.mid_canada)

        # Match Statistics
        res_s = self.client.get(f"/api/matches/{self.mid_canada}/statistics")
        self.assertEqual(res_s.status_code, 200)
        self.assertEqual(res_s.json()["home_team"]["team_name"], "Canada")

        # Team Analytics
        res_ta = self.client.get(f"/api/matches/{self.mid_canada}/team-analytics")
        self.assertEqual(res_ta.status_code, 200)
        self.assertEqual(res_ta.json()["home_team"]["team_id"], 1833)

        # Tactical Formations
        res_tf = self.client.get(f"/api/matches/{self.mid_canada}/tactical/formations")
        self.assertEqual(res_tf.status_code, 200)
        self.assertEqual(res_tf.json()["home_team"]["formation"], "4-4-1-1")

        # Player Roster
        res_pr = self.client.get(f"/api/matches/{self.mid_canada}/players")
        self.assertEqual(res_pr.status_code, 200)
        self.assertGreater(len(res_pr.json()["home_players"]), 0)

        # Minute Analysis
        res_ma = self.client.get(f"/api/matches/{self.mid_canada}/minute-analysis/summary")
        self.assertEqual(res_ma.status_code, 200)
        self.assertIn("minutes", res_ma.json())

        # Match Reports
        res_mr = self.client.get(f"/api/matches/{self.mid_canada}/reports")
        self.assertEqual(res_mr.status_code, 200)
        self.assertIsInstance(res_mr.json(), list)


if __name__ == "__main__":
    unittest.main()
