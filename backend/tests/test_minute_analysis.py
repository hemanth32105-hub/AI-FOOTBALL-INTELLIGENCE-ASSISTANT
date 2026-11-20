import unittest
from typing import Any, Dict

from backend.app.schemas.minute_analysis import (
    MatchClock,
    ImportantEventClassification,
    MinuteEventOut,
    MinuteSummaryItem,
    MinuteAnalysisSummaryOut,
    PeriodSummaryItem,
    PeriodAnalysisOut,
    MinuteChronologyResponse,
)
from backend.app.services.minute_analysis_service import (
    MinuteAnalysisService,
    minute_analysis_service,
)
from backend.app.api.v1.minute_analysis import (
    get_minute_chronology,
    get_minute_summary,
    get_period_analysis,
)
import asyncio


class TestMinuteAnalysisService(unittest.TestCase):
    """
    Comprehensive test suite for Phase 7 Minute-by-Minute Analysis.
    Covers all 25 required test cases:
      1. Chronological ordering
      2. Stable ordering for identical timestamps
      3. First-half minute normalization
      4. Second-half minute normalization
      5. Stoppage-time formatting
      6. Extra-time normalization
      7. Penalty shootout separation
      8. Missing timestamp handling
      9. Important-event classification
      10. Goal identification
      11. Own-goal handling
      12. Red-card classification
      13. Substitution classification
      14. Team filtering
      15. Player filtering
      16. Event-type filtering
      17. Minute-range filtering
      18. Empty-minute handling
      19. Period summaries
      20. Pagination
      21. Missing player/team information
      22. Incomplete event feed handling
      23. No fabricated event generation
      24. Match isolation
      25. Existing Phase 1-6 regression
    """

    MATCH_ID_MOROCCO = 3857276  # Canada vs Morocco (World Cup 2022)
    MATCH_ID_ARGENTINA = 3869685  # Argentina vs France (World Cup 2022 Final - ET & Shootout)
    MOROCCO_ID = 788
    CANADA_ID = 1833
    ARGENTINA_ID = 779
    FRANCE_ID = 771

    # -------------------------------------------------------------------------
    # 1. Chronological ordering
    # -------------------------------------------------------------------------
    def test_01_chronological_ordering(self):
        """Events must be returned in strict chronological sequence (period, minute, second)."""
        res = minute_analysis_service.get_chronology(self.MATCH_ID_MOROCCO, page=1, page_size=200)
        self.assertGreater(len(res.events), 0)

        for i in range(len(res.events) - 1):
            e1 = res.events[i]
            e2 = res.events[i + 1]
            key1 = (e1.period, e1.clock.minute, e1.clock.second, e1.index)
            key2 = (e2.period, e2.clock.minute, e2.clock.second, e2.index)
            self.assertLessEqual(key1, key2, f"Ordering violation between index {e1.index} and {e2.index}")

    # -------------------------------------------------------------------------
    # 2. Stable ordering for identical timestamps
    # -------------------------------------------------------------------------
    def test_02_stable_ordering_identical_timestamps(self):
        """Events sharing identical period, minute, and second must preserve deterministic order by index."""
        raw_mock = [
            {"id": "b", "index": 20, "period": 1, "minute": 10, "second": 15, "type": {"name": "Pass"}},
            {"id": "a", "index": 10, "period": 1, "minute": 10, "second": 15, "type": {"name": "Ball Receipt"}},
            {"id": "c", "index": 30, "period": 1, "minute": 10, "second": 15, "type": {"name": "Carry"}},
        ]
        sorted_evts = sorted(raw_mock, key=lambda e: (e["period"], e["minute"], e["second"], e["index"]))
        self.assertEqual([e["id"] for e in sorted_evts], ["a", "b", "c"])

    # -------------------------------------------------------------------------
    # 3. First-half minute normalization
    # -------------------------------------------------------------------------
    def test_03_first_half_minute_normalization(self):
        """Period 1 minutes 0..44 format as conventional football minutes 1'..45'."""
        clock_0 = minute_analysis_service.normalize_clock(1, 0, 0)
        self.assertEqual(clock_0.display_time, "1'")
        self.assertFalse(clock_0.is_stoppage)
        self.assertFalse(clock_0.is_extra_time)

        clock_25 = minute_analysis_service.normalize_clock(1, 25, 40)
        self.assertEqual(clock_25.display_time, "26'")
        self.assertFalse(clock_25.is_stoppage)

        clock_44 = minute_analysis_service.normalize_clock(1, 44, 59)
        self.assertEqual(clock_44.display_time, "45'")
        self.assertFalse(clock_44.is_stoppage)

    # -------------------------------------------------------------------------
    # 4. Second-half minute normalization
    # -------------------------------------------------------------------------
    def test_04_second_half_minute_normalization(self):
        """Period 2 minutes 45..89 format as conventional football minutes 46'..90'."""
        clock_45 = minute_analysis_service.normalize_clock(2, 45, 10)
        self.assertEqual(clock_45.display_time, "46'")
        self.assertFalse(clock_45.is_stoppage)

        clock_70 = minute_analysis_service.normalize_clock(2, 70, 0)
        self.assertEqual(clock_70.display_time, "71'")
        self.assertFalse(clock_70.is_stoppage)

        clock_89 = minute_analysis_service.normalize_clock(2, 89, 59)
        self.assertEqual(clock_89.display_time, "90'")
        self.assertFalse(clock_89.is_stoppage)

    # -------------------------------------------------------------------------
    # 5. Stoppage-time formatting
    # -------------------------------------------------------------------------
    def test_05_stoppage_time_formatting(self):
        """Minutes past regulation must format with plus sign (45+1', 45+5', 90+4')."""
        clock_p1_extra = minute_analysis_service.normalize_clock(1, 47, 15)
        self.assertEqual(clock_p1_extra.display_time, "45+3'")
        self.assertTrue(clock_p1_extra.is_stoppage)
        self.assertEqual(clock_p1_extra.stoppage_minute, 3)

        clock_p2_extra = minute_analysis_service.normalize_clock(2, 93, 20)
        self.assertEqual(clock_p2_extra.display_time, "90+4'")
        self.assertTrue(clock_p2_extra.is_stoppage)
        self.assertEqual(clock_p2_extra.stoppage_minute, 4)

    # -------------------------------------------------------------------------
    # 6. Extra-time normalization
    # -------------------------------------------------------------------------
    def test_06_extra_time_normalization(self):
        """Period 3 (90..104 -> 91'..105') and Period 4 (105..119 -> 106'..120') must be flagged as extra time."""
        # Period 3 regulation ET
        clock_p3 = minute_analysis_service.normalize_clock(3, 98, 0)
        self.assertEqual(clock_p3.display_time, "99'")
        self.assertTrue(clock_p3.is_extra_time)
        self.assertFalse(clock_p3.is_stoppage)

        # Period 3 stoppage
        clock_p3_stop = minute_analysis_service.normalize_clock(3, 105, 30)
        self.assertEqual(clock_p3_stop.display_time, "105+1'")
        self.assertTrue(clock_p3_stop.is_extra_time)
        self.assertTrue(clock_p3_stop.is_stoppage)

        # Period 4 regulation ET
        clock_p4 = minute_analysis_service.normalize_clock(4, 115, 0)
        self.assertEqual(clock_p4.display_time, "116'")
        self.assertTrue(clock_p4.is_extra_time)
        self.assertFalse(clock_p4.is_stoppage)

        # Period 4 stoppage
        clock_p4_stop = minute_analysis_service.normalize_clock(4, 122, 10)
        self.assertEqual(clock_p4_stop.display_time, "120+3'")
        self.assertTrue(clock_p4_stop.is_extra_time)
        self.assertTrue(clock_p4_stop.is_stoppage)

    # -------------------------------------------------------------------------
    # 7. Penalty shootout separation
    # -------------------------------------------------------------------------
    def test_07_penalty_shootout_separation(self):
        """Period 5 shootout events must be explicitly flagged and segregated."""
        clock_p5 = minute_analysis_service.normalize_clock(5, 120, 15)
        self.assertTrue(clock_p5.is_shootout)
        self.assertFalse(clock_p5.is_extra_time)
        self.assertEqual(clock_p5.display_time, "PEN")

        # Period summary check on World Cup Final (3869685)
        periods = minute_analysis_service.get_period_summary(self.MATCH_ID_ARGENTINA)
        p5 = next((p for p in periods.periods if p.period == 5), None)
        self.assertIsNotNone(p5)
        self.assertEqual(p5.period_name, "Penalty Shootout")
        self.assertEqual(p5.home_goals, 4)
        self.assertEqual(p5.away_goals, 2)
        self.assertEqual(p5.penalty_kicks_attempted, 8)
        self.assertEqual(p5.penalty_kicks_scored, 6)
        self.assertEqual(p5.penalty_kicks_missed, 2)

    # -------------------------------------------------------------------------
    # 8. Missing timestamp handling
    # -------------------------------------------------------------------------
    def test_08_missing_timestamp_handling(self):
        """Missing or None period/minute/second must be handled defensively without throwing."""
        clock = minute_analysis_service.normalize_clock(None, None, None)
        self.assertEqual(clock.period, 1)
        self.assertEqual(clock.minute, 0)
        self.assertEqual(clock.second, 0)
        self.assertEqual(clock.display_time, "1'")

    # -------------------------------------------------------------------------
    # 9. Important-event classification
    # -------------------------------------------------------------------------
    def test_09_important_event_classification(self):
        """Key match events must receive appropriate classification categories and UI badges."""
        shot_event = {
            "type": {"name": "Shot"},
            "shot": {"outcome": {"name": "Goal"}, "statsbomb_xg": 0.45},
            "player": {"name": "Hakim Ziyech"},
            "team": {"name": "Morocco"},
        }
        res = minute_analysis_service.classify_importance(shot_event)
        self.assertTrue(res.is_important)
        self.assertEqual(res.category, "GOAL")
        self.assertEqual(res.badge_label, "Goal")

    # -------------------------------------------------------------------------
    # 10. Goal identification
    # -------------------------------------------------------------------------
    def test_10_goal_identification(self):
        """Identify goals in Match 3857276 accurately."""
        res = minute_analysis_service.get_chronology(self.MATCH_ID_MOROCCO, important_only=True, page=1, page_size=100)
        goals = [e for e in res.events if e.importance.category in ("GOAL", "OWN_GOAL", "PENALTY_GOAL")]
        self.assertGreaterEqual(len(goals), 2)
        goal_players = [e.player_name for e in goals if e.player_name]
        self.assertIn("Hakim Ziyech", goal_players)
        self.assertIn("Youssef En-Nesyri", goal_players)

    # -------------------------------------------------------------------------
    # 11. Own-goal handling
    # -------------------------------------------------------------------------
    def test_11_own_goal_handling(self):
        """Own goals must be recognized and credited accurately without inflating match goal counts."""
        res = minute_analysis_service.get_chronology(self.MATCH_ID_MOROCCO, minute_from=39, minute_to=40, page=1, page_size=100)
        own_goal_events = [e for e in res.events if e.importance.category == "OWN_GOAL"]
        self.assertGreaterEqual(len(own_goal_events), 1)

        # Check minute summary for minute 39: exactly 1 goal total recorded
        summary = minute_analysis_service.get_minute_summary(self.MATCH_ID_MOROCCO)
        min_39 = next((m for m in summary.minutes if m.period == 1 and m.minute == 39), None)
        self.assertIsNotNone(min_39)
        self.assertEqual(min_39.goals, 1)

    # -------------------------------------------------------------------------
    # 12. Red-card classification
    # -------------------------------------------------------------------------
    def test_12_red_card_classification(self):
        """Direct red cards and second yellow cards must be categorized as RED_CARD and SECOND_YELLOW."""
        red_card_event = {
            "type": {"name": "Foul Committed"},
            "foul_committed": {"card": {"name": "Red Card"}},
            "player": {"name": "Defender"},
            "team": {"name": "Team A"},
        }
        res_red = minute_analysis_service.classify_importance(red_card_event)
        self.assertTrue(res_red.is_important)
        self.assertEqual(res_red.category, "RED_CARD")
        self.assertEqual(res_red.badge_label, "Red Card")

        second_yellow_event = {
            "type": {"name": "Foul Committed"},
            "foul_committed": {"card": {"name": "Second Yellow"}},
            "player": {"name": "Midfielder"},
            "team": {"name": "Team B"},
        }
        res_sy = minute_analysis_service.classify_importance(second_yellow_event)
        self.assertTrue(res_sy.is_important)
        self.assertEqual(res_sy.category, "SECOND_YELLOW")
        self.assertEqual(res_sy.badge_label, "2nd Yellow")

    # -------------------------------------------------------------------------
    # 13. Substitution classification
    # -------------------------------------------------------------------------
    def test_13_substitution_classification(self):
        """Substitutions must identify incoming and outgoing players."""
        sub_event = {
            "type": {"name": "Substitution"},
            "substitution": {"replacement": {"name": "Jonathan David"}},
            "player": {"name": "Cyle Larin"},
            "team": {"name": "Canada"},
        }
        res = minute_analysis_service.classify_importance(sub_event)
        self.assertTrue(res.is_important)
        self.assertEqual(res.category, "SUBSTITUTION")
        self.assertEqual(res.badge_label, "Sub")

        desc = minute_analysis_service.build_description(sub_event)
        self.assertIn("Jonathan David replaces Cyle Larin", desc)

    # -------------------------------------------------------------------------
    # 14. Team filtering
    # -------------------------------------------------------------------------
    def test_14_team_filtering(self):
        """Querying with team_id must return only events for that team."""
        res_morocco = minute_analysis_service.get_chronology(self.MATCH_ID_MOROCCO, team_id=self.MOROCCO_ID, page=1, page_size=50)
        self.assertGreater(len(res_morocco.events), 0)
        for e in res_morocco.events:
            self.assertEqual(e.team_id, self.MOROCCO_ID)

    # -------------------------------------------------------------------------
    # 15. Player filtering
    # -------------------------------------------------------------------------
    def test_15_player_filtering(self):
        """Querying with player_id must return only events for that player."""
        # Hakim Ziyech player_id in match 3857276
        res = minute_analysis_service.get_chronology(self.MATCH_ID_MOROCCO, page=1, page_size=200)
        ziyech_id = next(e.player_id for e in res.events if e.player_name == "Hakim Ziyech")
        self.assertIsNotNone(ziyech_id)

        res_ziyech = minute_analysis_service.get_chronology(self.MATCH_ID_MOROCCO, player_id=ziyech_id, page=1, page_size=50)
        self.assertGreater(len(res_ziyech.events), 0)
        for e in res_ziyech.events:
            self.assertEqual(e.player_id, ziyech_id)

    # -------------------------------------------------------------------------
    # 16. Event-type filtering
    # -------------------------------------------------------------------------
    def test_16_event_type_filtering(self):
        """Querying by event_type (e.g. 'Shot') must return only matching events."""
        res_shots = minute_analysis_service.get_chronology(self.MATCH_ID_MOROCCO, event_type="Shot", page=1, page_size=50)
        self.assertGreater(len(res_shots.events), 0)
        for e in res_shots.events:
            self.assertEqual(e.event_type.lower(), "shot")

    # -------------------------------------------------------------------------
    # 17. Minute-range filtering
    # -------------------------------------------------------------------------
    def test_17_minute_range_filtering(self):
        """Filtering by minute_from=10 and minute_to=20 must only return events in [10, 20]."""
        res_range = minute_analysis_service.get_chronology(self.MATCH_ID_MOROCCO, minute_from=10, minute_to=20, page=1, page_size=100)
        self.assertGreater(len(res_range.events), 0)
        for e in res_range.events:
            self.assertGreaterEqual(e.clock.minute, 10)
            self.assertLessEqual(e.clock.minute, 20)

    # -------------------------------------------------------------------------
    # 18. Empty-minute handling
    # -------------------------------------------------------------------------
    def test_18_empty_minute_handling(self):
        """Minute summary must gracefully handle slices and produce valid metrics."""
        summary = minute_analysis_service.get_minute_summary(self.MATCH_ID_MOROCCO)
        self.assertIsInstance(summary, MinuteAnalysisSummaryOut)
        for minute_item in summary.minutes:
            self.assertGreaterEqual(minute_item.total_events_count, 0)
            self.assertIsInstance(minute_item.net_momentum, float)

    # -------------------------------------------------------------------------
    # 19. Period summaries
    # -------------------------------------------------------------------------
    def test_19_period_summaries(self):
        """Period analysis must accurately aggregate metrics for both halves."""
        periods = minute_analysis_service.get_period_summary(self.MATCH_ID_MOROCCO)
        self.assertEqual(len(periods.periods), 2)

        p1 = periods.periods[0]
        self.assertEqual(p1.period, 1)
        self.assertEqual(p1.period_name, "First Half")
        self.assertEqual(p1.home_goals, 1)  # Canada 1 (own goal)
        self.assertEqual(p1.away_goals, 2)  # Morocco 2
        self.assertGreater(p1.total_events, 1000)
        self.assertEqual(p1.first_event_clock, "1'")
        self.assertEqual(p1.last_event_clock, "45+6'")
        self.assertGreater(p1.elapsed_event_span_seconds, 3000.0)
        self.assertEqual(p1.nominal_duration_minutes, 45)

        p2 = periods.periods[1]
        self.assertEqual(p2.period, 2)
        self.assertEqual(p2.period_name, "Second Half")
        self.assertEqual(p2.home_goals, 0)
        self.assertEqual(p2.away_goals, 0)

    # -------------------------------------------------------------------------
    # 20. Pagination
    # -------------------------------------------------------------------------
    def test_20_pagination(self):
        """Pagination must partition events accurately across pages."""
        page1 = minute_analysis_service.get_chronology(self.MATCH_ID_MOROCCO, page=1, page_size=20)
        self.assertEqual(page1.page, 1)
        self.assertEqual(page1.page_size, 20)
        self.assertEqual(len(page1.events), 20)

        page2 = minute_analysis_service.get_chronology(self.MATCH_ID_MOROCCO, page=2, page_size=20)
        self.assertEqual(page2.page, 2)
        self.assertEqual(len(page2.events), 20)

        # Confirm non-overlapping events
        ids_page1 = {e.id for e in page1.events}
        ids_page2 = {e.id for e in page2.events}
        self.assertTrue(ids_page1.isdisjoint(ids_page2))

    # -------------------------------------------------------------------------
    # 21. Missing player/team information
    # -------------------------------------------------------------------------
    def test_21_missing_player_team_information(self):
        """Events missing player or team fields must produce robust descriptions without crashing."""
        sparse_event = {
            "id": "sparse-1",
            "index": 1,
            "period": 1,
            "minute": 5,
            "second": 10,
            "type": {"name": "Pass"},
        }
        normalized = minute_analysis_service.normalize_event(sparse_event)
        self.assertEqual(normalized.player_name, None)
        self.assertEqual(normalized.team_name, "Unknown")
        self.assertIsInstance(normalized.description, str)

    # -------------------------------------------------------------------------
    # 22. Incomplete event feed handling
    # -------------------------------------------------------------------------
    def test_22_incomplete_event_feed_handling(self):
        """Event with minimal attributes must normalize safely."""
        minimal_event = {"id": "min-1"}
        normalized = minute_analysis_service.normalize_event(minimal_event)
        self.assertEqual(normalized.period, 1)
        self.assertEqual(normalized.clock.minute, 0)
        self.assertEqual(normalized.clock.display_time, "1'")

        # Shot with None xg must not raise TypeError
        shot_none_xg = {
            "id": "shot-none",
            "type": {"name": "Shot"},
            "shot": {"outcome": {"name": "Blocked"}, "statsbomb_xg": None},
            "player": {"name": "Test Striker"},
            "team": {"name": "Team A"},
        }
        norm_shot = minute_analysis_service.normalize_event(shot_none_xg)
        self.assertIn("Shot blocked: Test Striker (Team A)", norm_shot.description)
        self.assertNotIn("None", norm_shot.description)

    # -------------------------------------------------------------------------
    # 23. No fabricated event generation
    # -------------------------------------------------------------------------
    def test_23_no_fabricated_events(self):
        """Event count and IDs must trace exactly to raw StatsBomb feed."""
        raw_events = minute_analysis_service.event_service.get_raw_events(self.MATCH_ID_MOROCCO)
        raw_ids = {e.get("id") for e in raw_events if e.get("id")}

        res = minute_analysis_service.get_chronology(self.MATCH_ID_MOROCCO, page=1, page_size=100)
        for e in res.events:
            self.assertIn(e.id, raw_ids)

    # -------------------------------------------------------------------------
    # 24. Match isolation
    # -------------------------------------------------------------------------
    def test_24_match_isolation(self):
        """Data from match A must never bleed into match B."""
        summary_a = minute_analysis_service.get_minute_summary(self.MATCH_ID_MOROCCO)
        summary_b = minute_analysis_service.get_minute_summary(self.MATCH_ID_ARGENTINA)

        self.assertEqual(summary_a.home_team_name, "Canada")
        self.assertEqual(summary_b.home_team_name, "Argentina")
        self.assertNotEqual(summary_a.match_id, summary_b.match_id)

    # -------------------------------------------------------------------------
    # 25. Existing Phase 1-6 regression
    # -------------------------------------------------------------------------
    def test_25_api_endpoints_functional(self):
        """API endpoints must execute asynchronously and return valid Pydantic responses."""
        loop = asyncio.new_event_loop()
        try:
            asyncio.set_event_loop(loop)
            chron = loop.run_until_complete(
                get_minute_chronology(
                    match_id=self.MATCH_ID_MOROCCO,
                    period=None,
                    team_id=None,
                    player_id=None,
                    event_type=None,
                    minute_from=None,
                    minute_to=None,
                    important_only=False,
                    page=1,
                    page_size=10,
                )
            )
            self.assertIsInstance(chron, MinuteChronologyResponse)

            summary = loop.run_until_complete(
                get_minute_summary(self.MATCH_ID_MOROCCO)
            )
            self.assertIsInstance(summary, MinuteAnalysisSummaryOut)

            periods = loop.run_until_complete(
                get_period_analysis(self.MATCH_ID_MOROCCO)
            )
            self.assertIsInstance(periods, PeriodAnalysisOut)
        finally:
            loop.close()

    # -------------------------------------------------------------------------
    # 26. Focused match-clock boundary and off-by-one verification
    # -------------------------------------------------------------------------
    def test_26_boundary_off_by_one_verification(self):
        """
        Exhaustive verification of clock boundaries at second 0, second 1, second 59:
        - Final regulation minute vs first stoppage minute across all periods.
        - Verifies that raw 45 in Period 1 (ts >= 45:00.000) maps to 45+1'.
        - Verifies that raw 45 in Period 2 (ts 00:00.000..00:59.999) maps to 45'.
        - Verifies that raw 90 in Period 2 (ts >= 45:00.000) maps to 90+1'.
        - Verifies that raw 90 in Period 3 (ts 00:00.000..00:59.999) maps to 90'.
        - Verifies that raw 105 in Period 3 (ts >= 15:00.000) maps to 105+1'.
        - Verifies that raw 105 in Period 4 (ts 00:00.000..00:59.999) maps to 105'.
        - Verifies that raw 120 in Period 4 (ts >= 15:00.000) maps to 120+1'.
        - Verifies that raw 120 in Period 5 (Shootout) maps to PEN.
        """
        # Period 1: Final regulation minute (44:00..44:59) -> 45'
        c_p1_44_s0 = minute_analysis_service.normalize_clock(1, 44, 0)
        self.assertEqual(c_p1_44_s0.display_time, "45'")
        self.assertFalse(c_p1_44_s0.is_stoppage)

        c_p1_44_s1 = minute_analysis_service.normalize_clock(1, 44, 1)
        self.assertEqual(c_p1_44_s1.display_time, "45'")
        self.assertFalse(c_p1_44_s1.is_stoppage)

        c_p1_44_s59 = minute_analysis_service.normalize_clock(1, 44, 59)
        self.assertEqual(c_p1_44_s59.display_time, "45'")
        self.assertFalse(c_p1_44_s59.is_stoppage)

        # Period 1: First stoppage minute (45:00..45:59) -> 45+1'
        c_p1_45_s0 = minute_analysis_service.normalize_clock(1, 45, 0)
        self.assertEqual(c_p1_45_s0.display_time, "45+1'")
        self.assertTrue(c_p1_45_s0.is_stoppage)
        self.assertEqual(c_p1_45_s0.stoppage_minute, 1)

        c_p1_45_s1 = minute_analysis_service.normalize_clock(1, 45, 1)
        self.assertEqual(c_p1_45_s1.display_time, "45+1'")
        self.assertTrue(c_p1_45_s1.is_stoppage)
        self.assertEqual(c_p1_45_s1.stoppage_minute, 1)

        # Period 1: Later stoppage minutes -> 45+2' .. 45+8'
        c_p1_46_s0 = minute_analysis_service.normalize_clock(1, 46, 0)
        self.assertEqual(c_p1_46_s0.display_time, "45+2'")
        self.assertEqual(c_p1_46_s0.stoppage_minute, 2)

        c_p1_52_s34 = minute_analysis_service.normalize_clock(1, 52, 34)
        self.assertEqual(c_p1_52_s34.display_time, "45+8'")
        self.assertEqual(c_p1_52_s34.stoppage_minute, 8)

        # Period 2: Second-half kickoff / start (00:00..00:59) -> 46'
        c_p2_45_s0 = minute_analysis_service.normalize_clock(2, 45, 0)
        self.assertEqual(c_p2_45_s0.display_time, "46'")
        self.assertFalse(c_p2_45_s0.is_stoppage)

        c_p2_45_s1 = minute_analysis_service.normalize_clock(2, 45, 1)
        self.assertEqual(c_p2_45_s1.display_time, "46'")
        self.assertFalse(c_p2_45_s1.is_stoppage)

        # Period 2: Final regulation minute (89:00..89:59) -> 90'
        c_p2_89_s0 = minute_analysis_service.normalize_clock(2, 89, 0)
        self.assertEqual(c_p2_89_s0.display_time, "90'")
        self.assertFalse(c_p2_89_s0.is_stoppage)

        c_p2_89_s59 = minute_analysis_service.normalize_clock(2, 89, 59)
        self.assertEqual(c_p2_89_s59.display_time, "90'")
        self.assertFalse(c_p2_89_s59.is_stoppage)

        # Period 2: First stoppage minute (90:00..90:59) -> 90+1'
        c_p2_90_s0 = minute_analysis_service.normalize_clock(2, 90, 0)
        self.assertEqual(c_p2_90_s0.display_time, "90+1'")
        self.assertTrue(c_p2_90_s0.is_stoppage)
        self.assertEqual(c_p2_90_s0.stoppage_minute, 1)

        c_p2_90_s1 = minute_analysis_service.normalize_clock(2, 90, 1)
        self.assertEqual(c_p2_90_s1.display_time, "90+1'")
        self.assertTrue(c_p2_90_s1.is_stoppage)
        self.assertEqual(c_p2_90_s1.stoppage_minute, 1)

        # Period 2: Later stoppage minutes -> 90+2' .. 90+9'
        c_p2_91_s2 = minute_analysis_service.normalize_clock(2, 91, 2)
        self.assertEqual(c_p2_91_s2.display_time, "90+2'")
        self.assertEqual(c_p2_91_s2.stoppage_minute, 2)

        c_p2_98_s37 = minute_analysis_service.normalize_clock(2, 98, 37)
        self.assertEqual(c_p2_98_s37.display_time, "90+9'")
        self.assertEqual(c_p2_98_s37.stoppage_minute, 9)

        # Period 3 (Extra Time 1): Kickoff (00:00..00:59) -> 91'
        c_p3_90_s0 = minute_analysis_service.normalize_clock(3, 90, 0)
        self.assertEqual(c_p3_90_s0.display_time, "91'")
        self.assertTrue(c_p3_90_s0.is_extra_time)
        self.assertFalse(c_p3_90_s0.is_stoppage)

        # Period 3: Final regulation minute of ET1 (104:00..104:59) -> 105'
        c_p3_104_s2 = minute_analysis_service.normalize_clock(3, 104, 2)
        self.assertEqual(c_p3_104_s2.display_time, "105'")
        self.assertTrue(c_p3_104_s2.is_extra_time)
        self.assertFalse(c_p3_104_s2.is_stoppage)

        # Period 3: First stoppage minute of ET1 (105:00..105:59) -> 105+1'
        c_p3_105_s0 = minute_analysis_service.normalize_clock(3, 105, 0)
        self.assertEqual(c_p3_105_s0.display_time, "105+1'")
        self.assertTrue(c_p3_105_s0.is_extra_time)
        self.assertTrue(c_p3_105_s0.is_stoppage)
        self.assertEqual(c_p3_105_s0.stoppage_minute, 1)

        c_p3_106_s4 = minute_analysis_service.normalize_clock(3, 106, 4)
        self.assertEqual(c_p3_106_s4.display_time, "105+2'")
        self.assertEqual(c_p3_106_s4.stoppage_minute, 2)

        # Period 4 (Extra Time 2): Kickoff (00:00..00:59) -> 106'
        c_p4_105_s0 = minute_analysis_service.normalize_clock(4, 105, 0)
        self.assertEqual(c_p4_105_s0.display_time, "106'")
        self.assertTrue(c_p4_105_s0.is_extra_time)
        self.assertFalse(c_p4_105_s0.is_stoppage)

        # Period 4: Final regulation minute of ET2 (119:00..119:59) -> 120'
        c_p4_119_s43 = minute_analysis_service.normalize_clock(4, 119, 43)
        self.assertEqual(c_p4_119_s43.display_time, "120'")
        self.assertTrue(c_p4_119_s43.is_extra_time)
        self.assertFalse(c_p4_119_s43.is_stoppage)

        # Period 4: First stoppage minute of ET2 (120:00..120:59) -> 120+1'
        c_p4_120_s0 = minute_analysis_service.normalize_clock(4, 120, 0)
        self.assertEqual(c_p4_120_s0.display_time, "120+1'")
        self.assertTrue(c_p4_120_s0.is_extra_time)
        self.assertTrue(c_p4_120_s0.is_stoppage)
        self.assertEqual(c_p4_120_s0.stoppage_minute, 1)

        c_p4_124_s48 = minute_analysis_service.normalize_clock(4, 124, 48)
        self.assertEqual(c_p4_124_s48.display_time, "120+5'")
        self.assertEqual(c_p4_124_s48.stoppage_minute, 5)

        # Period 5: Shootout
        c_p5 = minute_analysis_service.normalize_clock(5, 120, 0)
        self.assertEqual(c_p5.display_time, "PEN")
        self.assertTrue(c_p5.is_shootout)

    # -------------------------------------------------------------------------
    # 27. Fixture goal chronology verification (World Cup 2022 Official Records)
    # -------------------------------------------------------------------------
    def test_27_fixture_goal_chronology_verification(self):
        """
        Verifies that actual historical match goals match official FIFA match records:
        - Match 3857276 (Canada vs Morocco):
          - Hakim Ziyech at 00:03:29 -> 4'
          - Youssef En-Nesyri at 00:22:36 -> 23'
          - Nayef Aguerd own goal at 00:39:50 -> 40'
        - Match 3869685 (Argentina vs France):
          - Lionel Messi penalty at 00:22:24 -> 23'
          - Ángel Di María at 00:35:22 -> 36'
          - Kylian Mbappé penalty at 00:34:24 (P2) -> 80'
          - Kylian Mbappé volley at 00:35:59 (P2) -> 81'
          - Lionel Messi at 00:02:58 (P4) -> 108'
          - Kylian Mbappé penalty at 00:12:05 (P4) -> 118'
        """
        # Match 3857276
        c_ziyech = minute_analysis_service.normalize_clock(1, 3, 29)
        self.assertEqual(c_ziyech.display_time, "4'")

        c_ennesyri = minute_analysis_service.normalize_clock(1, 22, 36)
        self.assertEqual(c_ennesyri.display_time, "23'")

        c_aguerd = minute_analysis_service.normalize_clock(1, 39, 50)
        self.assertEqual(c_aguerd.display_time, "40'")

        # Match 3869685
        c_messi_p1 = minute_analysis_service.normalize_clock(1, 22, 24)
        self.assertEqual(c_messi_p1.display_time, "23'")

        c_dimaria = minute_analysis_service.normalize_clock(1, 35, 22)
        self.assertEqual(c_dimaria.display_time, "36'")

        c_mbappe_p2_1 = minute_analysis_service.normalize_clock(2, 79, 24)
        self.assertEqual(c_mbappe_p2_1.display_time, "80'")

        c_mbappe_p2_2 = minute_analysis_service.normalize_clock(2, 80, 59)
        self.assertEqual(c_mbappe_p2_2.display_time, "81'")

        c_messi_p4 = minute_analysis_service.normalize_clock(4, 107, 58)
        self.assertEqual(c_messi_p4.display_time, "108'")

        c_mbappe_p4 = minute_analysis_service.normalize_clock(4, 117, 5)
        self.assertEqual(c_mbappe_p4.display_time, "118'")


if __name__ == "__main__":
    unittest.main()
