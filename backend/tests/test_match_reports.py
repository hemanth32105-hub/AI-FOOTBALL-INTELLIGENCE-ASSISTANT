import os
import sys
from pathlib import Path
import unittest
from datetime import datetime

# Ensure project root is in sys.path
PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from backend.app.schemas.match_report import (
    GenerateReportRequest,
    MatchReportOut,
    MatchReportSummary,
    ReportMatchFacts,
    ReportStatRow,
)
from backend.app.services.report_generation_service import (
    ReportGenerationService,
    report_generation_service,
)
from backend.app.services.player_analytics_service import player_analytics_service
from backend.app.services.match_statistics_service import match_statistics_service
from backend.app.services.team_analytics_service import team_analytics_service
from backend.app.services.tactical_visualization_service import tactical_visualization_service


class TestMatchReports(unittest.TestCase):
    MATCH_CANADA_MOROCCO = 3857276
    MATCH_ARGENTINA_FRANCE = 3869685

    # =========================================================================
    # 1. Canada vs Morocco Report Assembly Tests
    # =========================================================================
    def test_01_assemble_report_canada_morocco(self):
        report = report_generation_service.assemble_report_data(
            match_id=self.MATCH_CANADA_MOROCCO,
            options=GenerateReportRequest(
                include_ai_commentary=True,
                include_player_details=True,
                include_tactical_visualizations=True,
            ),
        )

        self.assertIsInstance(report, MatchReportOut)
        self.assertEqual(report.match_id, self.MATCH_CANADA_MOROCCO)

        # 1. Match Facts & Result
        facts = report.facts
        self.assertEqual(facts.home_team_name, "Canada")
        self.assertEqual(facts.away_team_name, "Morocco")
        self.assertEqual(facts.home_score, 1)
        self.assertEqual(facts.away_score, 2)
        self.assertEqual(facts.competition_name, "FIFA World Cup")
        self.assertEqual(facts.season_name, "2022")
        self.assertEqual(facts.duration_minutes, 90)
        self.assertFalse(facts.has_extra_time)
        self.assertFalse(facts.has_shootout)
        self.assertIn("StatsBomb Services Ltd", facts.statsbomb_attribution)

        # 2. Executive Summary
        summary = report.executive_summary
        self.assertEqual(summary.match_winner, "Morocco")
        self.assertIn("Morocco", summary.outcome_headline)
        self.assertGreater(len(summary.key_events_summary), 0)
        self.assertIn("possession", summary.data_coverage_status)
        self.assertEqual(summary.data_coverage_status["possession"], "NOT_PROVIDED")

        # 3. Match Statistics & Missing Possession Preservation
        stat_dict = {row.metric: row for row in report.match_statistics}
        self.assertIn("Goals", stat_dict)
        self.assertEqual(stat_dict["Goals"].home_value, 1)
        self.assertEqual(stat_dict["Goals"].away_value, 2)

        # Strict data availability: Possession % must NOT be coerced to 0
        self.assertIn("Possession %", stat_dict)
        poss_row = stat_dict["Possession %"]
        self.assertEqual(poss_row.status, "NOT_PROVIDED")
        self.assertEqual(poss_row.home_value, "N/A")
        self.assertEqual(poss_row.away_value, "N/A")

        # 4. Team Performance & Formations
        hp = report.home_performance
        ap = report.away_performance
        self.assertEqual(hp.team_name, "Canada")
        self.assertEqual(ap.team_name, "Morocco")
        self.assertIn(hp.formation, ["4-4-2", "4-4-1-1", "3-4-3"])
        self.assertEqual(ap.formation, "4-3-3")
        self.assertEqual(hp.goals, 1)
        self.assertEqual(ap.goals, 2)

        # 5. Tactical Analysis & Formations
        tactics = report.tactical_analysis
        self.assertEqual(tactics.away_formation, "4-3-3")
        self.assertTrue(len(tactics.shot_map_summary) > 0)
        self.assertTrue(len(tactics.passing_network_summary) > 0)

        # 6. Top Performers
        self.assertGreater(len(report.top_performers), 0)
        player_names = [p.player_name for p in report.top_performers]
        # Morocco key performers
        self.assertTrue(
            any("Amrabat" in name or "Hakimi" in name or "Ziyech" in name for name in player_names)
        )
        for p in report.top_performers:
            self.assertGreaterEqual(p.overall_rating, 1.0)
            self.assertLessEqual(p.overall_rating, 10.0)
            self.assertIn(p.confidence, ["HIGH", "MEDIUM", "PARTIAL", "INSUFFICIENT"])

        # 7. Canonical Timeline Clocks ($4'$, $23'$, $45+1'$)
        clocks = [evt.clock_display for evt in report.timeline_events]
        self.assertIn("4'", clocks)
        self.assertIn("23'", clocks)
        # Verify stoppage time formatting
        has_stoppage_clock = any("+" in c for c in clocks)
        self.assertTrue(has_stoppage_clock)

        # 8. AI Commentary
        ai = report.ai_commentary
        self.assertTrue(ai.is_available)
        self.assertIn("StatsBomb", ai.disclaimer)
        self.assertIn("Morocco", ai.team_strengths)

    # =========================================================================
    # 2. Argentina vs France Extra Time & Shootout Report Assembly Tests
    # =========================================================================
    def test_02_assemble_report_argentina_france(self):
        report = report_generation_service.assemble_report_data(
            match_id=self.MATCH_ARGENTINA_FRANCE,
        )

        facts = report.facts
        self.assertEqual(facts.home_team_name, "Argentina")
        self.assertEqual(facts.away_team_name, "France")
        self.assertEqual(facts.home_score, 3)
        self.assertEqual(facts.away_score, 3)
        self.assertTrue(facts.has_extra_time)
        self.assertTrue(facts.has_shootout)
        self.assertGreaterEqual(facts.duration_minutes, 120)

        # Verify Penalty Shootout indicator
        self.assertIn("Penalties", report.executive_summary.outcome_headline)

        # Verify Top Performers include Messi or Mbappé or Di María
        player_names = [p.player_name for p in report.top_performers]
        self.assertTrue(
            any("Messi" in name or "Mbappé" in name or "Di María" in name for name in player_names)
        )

        # Verify Canonical Timeline includes Extra Time or Shootout
        period_names = {evt.period_name for evt in report.timeline_events}
        self.assertTrue(
            "Extra Time" in period_names
            or any(evt.period in [3, 4, 5] for evt in report.timeline_events)
        )

    # =========================================================================
    # 3. ReportLab PDF Generation Tests
    # =========================================================================
    def test_03_generate_pdf_binary(self):
        report = report_generation_service.assemble_report_data(
            match_id=self.MATCH_CANADA_MOROCCO
        )
        pdf_bytes = report_generation_service.generate_pdf_binary(report)

        self.assertIsInstance(pdf_bytes, bytes)
        self.assertGreater(len(pdf_bytes), 10000)
        # Check standard PDF file header
        self.assertTrue(pdf_bytes.startswith(b"%PDF-1.4"))

    def test_04_generate_pdf_binary_extra_time(self):
        report = report_generation_service.assemble_report_data(
            match_id=self.MATCH_ARGENTINA_FRANCE
        )
        pdf_bytes = report_generation_service.generate_pdf_binary(report)

        self.assertIsInstance(pdf_bytes, bytes)
        self.assertGreater(len(pdf_bytes), 10000)
        self.assertTrue(pdf_bytes.startswith(b"%PDF-1.4"))

    # =========================================================================
    # 4. Save, Retrieve and List Report Lifecycle
    # =========================================================================
    def test_05_report_persistence_and_retrieval(self):
        report = report_generation_service.assemble_report_data(
            match_id=self.MATCH_CANADA_MOROCCO
        )
        pdf_bytes = report_generation_service.generate_pdf_binary(report)

        # Save to disk
        saved = report_generation_service._save_report(
            match_id=self.MATCH_CANADA_MOROCCO,
            report=report,
            pdf_bytes=pdf_bytes,
        )
        self.assertEqual(saved.report_id, report.report_id)

        # Retrieve JSON
        retrieved = report_generation_service.get_report(
            match_id=self.MATCH_CANADA_MOROCCO,
            report_id=report.report_id,
        )
        self.assertIsNotNone(retrieved)
        self.assertEqual(retrieved.match_id, self.MATCH_CANADA_MOROCCO)
        self.assertEqual(retrieved.facts.home_score, 1)
        self.assertEqual(retrieved.facts.away_score, 2)

        # Retrieve PDF
        retrieved_pdf = report_generation_service.get_report_pdf(
            match_id=self.MATCH_CANADA_MOROCCO,
            report_id=report.report_id,
        )
        self.assertIsNotNone(retrieved_pdf)
        self.assertTrue(retrieved_pdf.startswith(b"%PDF-1.4"))

        # List reports
        summaries = report_generation_service.list_reports(self.MATCH_CANADA_MOROCCO)
        self.assertGreater(len(summaries), 0)
        found = any(s.report_id == report.report_id for s in summaries)
        self.assertTrue(found)

    # =========================================================================
    # 5. Invalid Match ID Handling
    # =========================================================================
    def test_06_invalid_match_id(self):
        with self.assertRaises(ValueError):
            report_generation_service.assemble_report_data(match_id=99999999)

        missing_report = report_generation_service.get_report(
            match_id=99999999, report_id="nonexistent-id"
        )
        self.assertIsNone(missing_report)

        missing_pdf = report_generation_service.get_report_pdf(
            match_id=99999999, report_id="nonexistent-id"
        )
        self.assertIsNone(missing_pdf)

    # =========================================================================
    # 6. Fixture Data Isolation (Zero Cross-Match Leakage)
    # =========================================================================
    def test_07_strict_fixture_isolation(self):
        rep_cm = report_generation_service.assemble_report_data(
            match_id=self.MATCH_CANADA_MOROCCO
        )
        rep_af = report_generation_service.assemble_report_data(
            match_id=self.MATCH_ARGENTINA_FRANCE
        )

        cm_json = rep_cm.model_dump_json()
        af_json = rep_af.model_dump_json()

        # Canada vs Morocco must not contain Argentina or France players/teams
        self.assertNotIn("Argentina", cm_json)
        self.assertNotIn("Lionel Andrés Messi", cm_json)
        self.assertNotIn("Kylian Mbappé Lottin", cm_json)

        # Argentina vs France must not contain Canada or Morocco players/teams
        self.assertNotIn("Canada", af_json)
        self.assertNotIn("Hakim Ziyech", af_json)
        self.assertNotIn("Youssef En-Nesyri", af_json)

    # =========================================================================
    # 7. Exact Phase 6 Player Rating Consistency Tests
    # =========================================================================
    def test_08_player_rating_exact_consistency_phase6(self):
        # 1. Argentina vs France: Lionel Messi (player 5503)
        af_report = report_generation_service.assemble_report_data(self.MATCH_ARGENTINA_FRANCE)
        messi_top = next((p for p in af_report.top_performers if p.player_id == 5503), None)
        self.assertIsNotNone(messi_top, "Lionel Messi must be included in top performers for 3869685")
        
        messi_phase6 = player_analytics_service.get_player_analytics(self.MATCH_ARGENTINA_FRANCE, 5503)
        self.assertEqual(messi_top.overall_rating, round(messi_phase6.rating.overall_rating, 2))
        self.assertEqual(messi_top.overall_rating, 9.50)
        self.assertEqual(messi_top.confidence, "HIGH")
        self.assertEqual(messi_top.confidence, messi_phase6.rating.confidence.value)
        self.assertEqual(messi_top.minutes_played, 120)
        self.assertEqual(messi_top.minutes_played, messi_phase6.participation.minutes_played)

        # 2. Canada vs Morocco: Sofyan Amrabat (player 5234)
        cm_report = report_generation_service.assemble_report_data(self.MATCH_CANADA_MOROCCO)
        amrabat_top = next((p for p in cm_report.top_performers if p.player_id == 5234), None)
        self.assertIsNotNone(amrabat_top, "Sofyan Amrabat must be included in top performers for 3857276")

        amrabat_phase6 = player_analytics_service.get_player_analytics(self.MATCH_CANADA_MOROCCO, 5234)
        self.assertEqual(amrabat_top.overall_rating, round(amrabat_phase6.rating.overall_rating, 2))
        self.assertEqual(amrabat_top.overall_rating, 9.00)
        self.assertEqual(amrabat_top.confidence, "HIGH")
        self.assertEqual(amrabat_top.minutes_played, 90)

        # 3. Verify ALL top performers in both matches strictly match Phase 6
        for rep, m_id in [(cm_report, self.MATCH_CANADA_MOROCCO), (af_report, self.MATCH_ARGENTINA_FRANCE)]:
            for p in rep.top_performers:
                p_p6 = player_analytics_service.get_player_analytics(m_id, p.player_id)
                self.assertEqual(p.overall_rating, round(p_p6.rating.overall_rating, 2))
                self.assertEqual(p.confidence, p_p6.rating.confidence.value)
                self.assertEqual(p.minutes_played, p_p6.participation.minutes_played)

    # =========================================================================
    # 8. Security: Path Traversal & Cross-Match Isolation
    # =========================================================================
    def test_09_security_path_traversal_and_match_isolation(self):
        # 1. Path traversal attempts
        self.assertIsNone(report_generation_service.get_report(self.MATCH_CANADA_MOROCCO, "../3869685/some_report"))
        self.assertIsNone(report_generation_service.get_report(self.MATCH_CANADA_MOROCCO, "..\\3869685\\some_report"))
        self.assertIsNone(report_generation_service.get_report_pdf(self.MATCH_CANADA_MOROCCO, "../some_file"))
        self.assertIsNone(report_generation_service.get_report_pdf(self.MATCH_CANADA_MOROCCO, "..\\some_file"))

        # 2. Cross-match isolation: create report for Argentina, try to fetch via Canada match ID
        af_saved = report_generation_service.generate_and_save_report(
            self.MATCH_ARGENTINA_FRANCE, GenerateReportRequest(force_regenerate=True)
        )
        cross_fetch = report_generation_service.get_report(self.MATCH_CANADA_MOROCCO, af_saved.report_id)
        self.assertIsNone(cross_fetch, "Report generated for match A must NOT be accessible via match B")

    # =========================================================================
    # 9. Cached Report Reuse and Forced Regeneration
    # =========================================================================
    def test_10_cached_report_reuse_and_force_regenerate(self):
        # Generate and save report
        r1 = report_generation_service.generate_and_save_report(
            self.MATCH_CANADA_MOROCCO, GenerateReportRequest(force_regenerate=True)
        )
        self.assertIsNotNone(r1)

        # Subsequent call without force_regenerate should reuse cached report
        r2 = report_generation_service.generate_and_save_report(
            self.MATCH_CANADA_MOROCCO, GenerateReportRequest(force_regenerate=False)
        )
        self.assertEqual(r1.report_id, r2.report_id)

        # Force regenerate should produce new distinct report ID
        r3 = report_generation_service.generate_and_save_report(
            self.MATCH_CANADA_MOROCCO, GenerateReportRequest(force_regenerate=True)
        )
        self.assertNotEqual(r1.report_id, r3.report_id)

    # =========================================================================
    # 10. Authoritative Domain Service Reconciliation: Canada vs Morocco (3857276)
    # =========================================================================
    def test_11_authoritative_domain_service_reconciliation_canada_morocco(self):
        m_id = self.MATCH_CANADA_MOROCCO
        m_stats = match_statistics_service.calculate_statistics(m_id)
        t_stats = team_analytics_service.get_team_analytics(m_id)
        formations = tactical_visualization_service.get_formations(m_id)
        report = report_generation_service.assemble_report_data(m_id)

        # Canada (Home)
        hp = report.home_performance
        self.assertEqual(hp.formation, "4-4-1-1")
        self.assertEqual(hp.formation, m_stats.home_team.formation)
        self.assertEqual(hp.formation, formations.home_team.formation)
        self.assertEqual(hp.total_shots, 5)
        self.assertEqual(hp.total_shots, m_stats.home_team.shots)
        self.assertEqual(hp.shots_on_target, 0)
        self.assertEqual(hp.shots_on_target, m_stats.home_team.shots_on_target)
        self.assertEqual(hp.passes_attempted, 562)
        self.assertEqual(hp.passes_attempted, m_stats.home_team.passes)
        self.assertEqual(hp.passes_completed, 480)
        self.assertEqual(hp.passes_completed, m_stats.home_team.passes_completed)
        self.assertEqual(hp.pass_accuracy_pct, 85.4)
        self.assertEqual(hp.pass_accuracy_pct, m_stats.home_team.pass_completion_rate)
        self.assertEqual(hp.field_tilt_pct, 63.5)
        self.assertEqual(hp.field_tilt_pct, round(t_stats.home_team.territorial.field_tilt_pct.value, 1))
        self.assertEqual(hp.ppda, 15.57)
        self.assertEqual(hp.ppda, round(t_stats.home_team.advanced.ppda.value, 2))

        # Morocco (Away)
        ap = report.away_performance
        self.assertEqual(ap.formation, "4-3-3")
        self.assertEqual(ap.formation, m_stats.away_team.formation)
        self.assertEqual(ap.formation, formations.away_team.formation)
        self.assertEqual(ap.total_shots, 7)
        self.assertEqual(ap.total_shots, m_stats.away_team.shots)
        self.assertEqual(ap.shots_on_target, 2)
        self.assertEqual(ap.shots_on_target, m_stats.away_team.shots_on_target)
        self.assertEqual(ap.passes_attempted, 393)
        self.assertEqual(ap.passes_attempted, m_stats.away_team.passes)
        self.assertEqual(ap.passes_completed, 310)
        self.assertEqual(ap.passes_completed, m_stats.away_team.passes_completed)
        self.assertEqual(ap.pass_accuracy_pct, 78.9)
        self.assertEqual(ap.pass_accuracy_pct, m_stats.away_team.pass_completion_rate)
        self.assertEqual(ap.field_tilt_pct, 36.5)
        self.assertEqual(ap.field_tilt_pct, round(t_stats.away_team.territorial.field_tilt_pct.value, 1))
        self.assertEqual(ap.ppda, 18.50)
        self.assertEqual(ap.ppda, round(t_stats.away_team.advanced.ppda.value, 2))

    # =========================================================================
    # 11. Authoritative Domain Service Reconciliation: Argentina vs France (3869685)
    # =========================================================================
    def test_12_authoritative_domain_service_reconciliation_argentina_france(self):
        m_id = self.MATCH_ARGENTINA_FRANCE
        m_stats = match_statistics_service.calculate_statistics(m_id)
        t_stats = team_analytics_service.get_team_analytics(m_id)
        formations = tactical_visualization_service.get_formations(m_id)
        report = report_generation_service.assemble_report_data(m_id)

        # Argentina (Home)
        hp = report.home_performance
        self.assertEqual(hp.formation, "4-3-3")
        self.assertEqual(hp.formation, m_stats.home_team.formation)
        self.assertEqual(hp.formation, formations.home_team.formation)
        self.assertEqual(hp.total_shots, 20)
        self.assertEqual(hp.total_shots, m_stats.home_team.shots)
        self.assertEqual(hp.shots_on_target, 10)
        self.assertEqual(hp.shots_on_target, m_stats.home_team.shots_on_target)
        self.assertEqual(round(hp.xg, 2), 2.76)
        self.assertEqual(round(hp.xg, 2), round(m_stats.home_team.xg, 2))
        self.assertEqual(hp.passes_attempted, 693)
        self.assertEqual(hp.passes_attempted, m_stats.home_team.passes)
        self.assertEqual(hp.passes_completed, 560)
        self.assertEqual(hp.passes_completed, m_stats.home_team.passes_completed)
        self.assertEqual(hp.pass_accuracy_pct, 80.8)
        self.assertEqual(hp.pass_accuracy_pct, m_stats.home_team.pass_completion_rate)
        self.assertEqual(hp.field_tilt_pct, 65.8)
        self.assertEqual(hp.field_tilt_pct, round(t_stats.home_team.territorial.field_tilt_pct.value, 1))
        self.assertEqual(hp.ppda, 11.35)
        self.assertEqual(hp.ppda, round(t_stats.home_team.advanced.ppda.value, 2))

        # France (Away)
        ap = report.away_performance
        self.assertEqual(ap.formation, "4-2-3-1")
        self.assertEqual(ap.formation, m_stats.away_team.formation)
        self.assertEqual(ap.formation, formations.away_team.formation)
        self.assertEqual(ap.total_shots, 10)
        self.assertEqual(ap.total_shots, m_stats.away_team.shots)
        self.assertEqual(ap.shots_on_target, 5)
        self.assertEqual(ap.shots_on_target, m_stats.away_team.shots_on_target)
        self.assertEqual(round(ap.xg, 2), 2.27)
        self.assertEqual(round(ap.xg, 2), round(m_stats.away_team.xg, 2))
        self.assertEqual(ap.passes_attempted, 570)
        self.assertEqual(ap.passes_attempted, m_stats.away_team.passes)
        self.assertEqual(ap.passes_completed, 434)
        self.assertEqual(ap.passes_completed, m_stats.away_team.passes_completed)
        self.assertEqual(ap.pass_accuracy_pct, 76.1)
        self.assertEqual(ap.pass_accuracy_pct, m_stats.away_team.pass_completion_rate)
        self.assertEqual(ap.field_tilt_pct, 34.2)
        self.assertEqual(ap.field_tilt_pct, round(t_stats.away_team.territorial.field_tilt_pct.value, 1))
        self.assertEqual(ap.ppda, 13.36)
        self.assertEqual(ap.ppda, round(t_stats.away_team.advanced.ppda.value, 2))

    # =========================================================================
    # 12. Cache Version Invalidation
    # =========================================================================
    def test_13_cache_version_invalidation(self):
        # 1. Create a simulated report with an outdated version "2.0"
        rep_outdated = report_generation_service.assemble_report_data(self.MATCH_CANADA_MOROCCO)
        rep_outdated.version = "2.0"
        saved = report_generation_service._save_report(
            self.MATCH_CANADA_MOROCCO, rep_outdated, b"%PDF-1.4 dummy"
        )
        self.assertEqual(saved.version, "2.0")

        # 2. Calling generate_and_save_report with force_regenerate=False must NOT reuse "2.0"
        # It must detect version mismatch with REPORT_ENGINE_VERSION ("2.1") and regenerate
        fresh = report_generation_service.generate_and_save_report(
            self.MATCH_CANADA_MOROCCO, GenerateReportRequest(force_regenerate=False)
        )
        self.assertEqual(fresh.version, report_generation_service.REPORT_ENGINE_VERSION)
        self.assertNotEqual(fresh.report_id, saved.report_id)


if __name__ == "__main__":
    unittest.main()
