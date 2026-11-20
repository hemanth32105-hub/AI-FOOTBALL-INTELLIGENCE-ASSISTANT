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


if __name__ == "__main__":
    unittest.main()
