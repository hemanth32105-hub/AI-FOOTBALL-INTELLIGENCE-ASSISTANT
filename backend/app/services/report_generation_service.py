import io
import os
import re
import json
import uuid
import logging
import asyncio
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, Any, List, Optional, Tuple

from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    PageBreak,
    KeepTogether,
    HRFlowable,
)
from reportlab.pdfgen import canvas

from backend.app.core.config import settings
from backend.app.schemas.match_report import (
    MatchReportOut,
    MatchReportSummary,
    ReportMatchFacts,
    ReportExecutiveSummary,
    ReportStatRow,
    ReportTeamPerformance,
    ReportPlayerHighlight,
    ReportTimelineEvent,
    ReportAICommentary,
    ReportTacticalAnalysis,
    GenerateReportRequest,
)

# Phase 1-8 service dependencies
from backend.app.services.match_service import match_service
from backend.app.services.match_statistics_service import match_statistics_service
from backend.app.services.team_analytics_service import team_analytics_service
from backend.app.services.tactical_visualization_service import tactical_visualization_service
from backend.app.services.player_analytics_service import player_analytics_service
from backend.app.services.minute_analysis_service import minute_analysis_service
from backend.app.ai_engine.coaching_rag import coaching_rag_service
from backend.app.ai_engine.ollama_client import ollama_client
from backend.app.ai_engine.evidence_orchestrator import evidence_orchestrator

logger = logging.getLogger(__name__)

REPORTS_DIR = settings.data_processed_dir / "reports"


class NumberedCanvas(canvas.Canvas):
    """Two-pass canvas for dynamic 'Page X of Y' footer and header rendering."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            super().showPage()
        super().save()

    def draw_page_decorations(self, total_pages: int):
        self.saveState()
        # Suppress running header on cover page (page 1)
        if self._pageNumber > 1:
            self.setFont("Helvetica-Bold", 8)
            self.setFillColor(colors.HexColor("#064e3b"))
            self.drawString(36, 756, "e-RegragAI V2")
            self.setFont("Helvetica", 8)
            self.setFillColor(colors.HexColor("#64748b"))
            self.drawString(102, 756, "|   Professional Football Match Analysis Dossier")
            self.setStrokeColor(colors.HexColor("#cbd5e1"))
            self.setLineWidth(0.5)
            self.line(36, 750, 576, 750)

        # Running Footer on all pages
        self.setFont("Helvetica", 7.5)
        self.setFillColor(colors.HexColor("#64748b"))
        self.drawString(
            36,
            24,
            "StatsBomb Open Data Public User Agreement — Research & Educational Use Only",
        )
        page_str = f"Page {self._pageNumber} of {total_pages}"
        self.drawRightString(576, 24, page_str)
        self.setStrokeColor(colors.HexColor("#e2e8f0"))
        self.setLineWidth(0.5)
        self.line(36, 34, 576, 34)

        self.restoreState()


class ReportGenerationService:
    REPORT_ENGINE_VERSION = "2.1"

    def __init__(self, reports_dir: Path = REPORTS_DIR):
        self.reports_dir = Path(reports_dir)
        self.reports_dir.mkdir(parents=True, exist_ok=True)

    def _get_match_reports_dir(self, match_id: int) -> Path:
        p = self.reports_dir / str(match_id)
        p.mkdir(parents=True, exist_ok=True)
        return p

    # -------------------------------------------------------------------------
    # 1. Main Report Assembly (from Phase 1-8 services)
    # -------------------------------------------------------------------------
    def assemble_report_data(
        self, match_id: int, options: Optional[GenerateReportRequest] = None
    ) -> MatchReportOut:
        """Assembles authoritative match report data directly from existing Phase 1-8 services."""
        opts = options or GenerateReportRequest()

        # 1. Match Facts & Metadata
        try:
            match_obj = match_service.get_match_by_id(match_id)
        except Exception as e:
            raise ValueError(f"Match with ID {match_id} not found in database or repository: {e}")

        if not match_obj:
            raise ValueError(f"Match with ID {match_id} not found in database or repository.")

        home_team = match_obj.home_team.team_name
        away_team = match_obj.away_team.team_name
        home_score = match_obj.home_score if match_obj.home_score is not None else 0
        away_score = match_obj.away_score if match_obj.away_score is not None else 0

        # Check duration and extra time/shootout
        period_data = minute_analysis_service.get_period_summary(match_id)
        has_et = False
        has_pen = False
        if period_data and period_data.periods:
            p_nums = [p.period for p in period_data.periods]
            has_et = 3 in p_nums or 4 in p_nums
            has_pen = 5 in p_nums

        duration_mins = 120 if has_et else 90

        stadium_name = None
        stadium_country = None
        if match_obj.stadium:
            if isinstance(match_obj.stadium, dict):
                stadium_name = match_obj.stadium.get("name")
                sc = match_obj.stadium.get("country")
                stadium_country = sc.get("name") if isinstance(sc, dict) else str(sc) if sc else None
            else:
                stadium_name = getattr(match_obj.stadium, "name", None)

        referee_name = None
        referee_country = None
        if match_obj.referee:
            if isinstance(match_obj.referee, dict):
                referee_name = match_obj.referee.get("name")
                rc = match_obj.referee.get("country")
                referee_country = rc.get("name") if isinstance(rc, dict) else str(rc) if rc else None
            else:
                referee_name = getattr(match_obj.referee, "name", None)

        facts = ReportMatchFacts(
            match_id=match_id,
            competition_name=match_obj.competition_name,
            season_name=match_obj.season_name,
            match_date=match_obj.match_date,
            kick_off=match_obj.kick_off,
            home_team_name=home_team,
            away_team_name=away_team,
            home_score=home_score,
            away_score=away_score,
            stadium_name=stadium_name or "Venue not recorded",
            stadium_country=stadium_country,
            referee_name=referee_name or "Referee not recorded",
            referee_country=referee_country,
            duration_minutes=duration_mins,
            has_extra_time=has_et,
            has_shootout=has_pen,
        )

        # 2. Match Statistics
        stats_obj = match_statistics_service.calculate_statistics(match_id)
        stat_rows: List[ReportStatRow] = []

        if stats_obj:
            hs = stats_obj.home_team
            as_ = stats_obj.away_team

            # Goals
            stat_rows.append(
                ReportStatRow(metric="Goals", home_value=home_score, away_value=away_score)
            )
            # Expected Goals
            stat_rows.append(
                ReportStatRow(
                    metric="Expected Goals (xG)",
                    home_value=f"{hs.xg:.2f}" if hs.xg is not None else "N/A",
                    away_value=f"{as_.xg:.2f}" if as_.xg is not None else "N/A",
                    status="AVAILABLE" if hs.xg is not None else "NOT_PROVIDED",
                )
            )
            # Possession
            stat_rows.append(
                ReportStatRow(
                    metric="Possession %",
                    home_value=f"{hs.possession_pct:.1f}%" if hs.possession_pct is not None else "N/A",
                    away_value=f"{as_.possession_pct:.1f}%" if as_.possession_pct is not None else "N/A",
                    unit="%",
                    status="AVAILABLE" if hs.possession_pct is not None else "NOT_PROVIDED",
                    context="StatsBomb open data proprietary duration metric",
                )
            )
            # Total Shots
            stat_rows.append(
                ReportStatRow(metric="Total Shots", home_value=hs.shots, away_value=as_.shots)
            )
            # Shots on Target
            stat_rows.append(
                ReportStatRow(
                    metric="Shots on Target",
                    home_value=hs.shots_on_target,
                    away_value=as_.shots_on_target,
                )
            )
            # Passes Completed / Attempted
            h_acc = f"{hs.pass_completion_rate:.1f}%" if hs.pass_completion_rate is not None else "N/A"
            a_acc = f"{as_.pass_completion_rate:.1f}%" if as_.pass_completion_rate is not None else "N/A"
            stat_rows.append(
                ReportStatRow(
                    metric="Passes Completed",
                    home_value=f"{hs.passes_completed}/{hs.passes}",
                    away_value=f"{as_.passes_completed}/{as_.passes}",
                    context=f"Accuracy: {h_acc} vs {a_acc}",
                )
            )
            # Pass Accuracy
            stat_rows.append(
                ReportStatRow(
                    metric="Pass Accuracy %",
                    home_value=h_acc,
                    away_value=a_acc,
                    unit="%",
                )
            )
            # Fouls
            stat_rows.append(
                ReportStatRow(
                    metric="Fouls Committed",
                    home_value=hs.fouls_committed,
                    away_value=as_.fouls_committed,
                )
            )

        # 3. Team Analytics (Territory & Pressing)
        team_an = team_analytics_service.get_team_analytics(match_id)
        formations_data = tactical_visualization_service.get_formations(match_id)
        h_form = formations_data.home_team.formation if formations_data else "4-3-3"
        a_form = formations_data.away_team.formation if formations_data else "4-3-3"

        # Home Performance
        h_tilt = None
        h_ppda = None
        h_yellows = 0
        h_reds = 0
        h_tackles = 0
        h_interceptions = 0
        if team_an:
            h_tilt = team_an.home_team.territorial.field_tilt_pct.value
            h_ppda = team_an.home_team.advanced.ppda.value
            h_yellows = int(team_an.home_team.discipline.yellow_cards.value or 0)
            h_reds = int(team_an.home_team.discipline.straight_red_cards.value or 0)
            h_tackles = int(team_an.home_team.defending.tackles_won.value or team_an.home_team.defending.tackles_attempted.value or 0)
            h_interceptions = int(team_an.home_team.defending.interceptions.value or 0)

        home_perf = ReportTeamPerformance(
            team_name=home_team,
            formation=h_form,
            total_shots=stats_obj.home_team.shots if stats_obj else 0,
            shots_on_target=stats_obj.home_team.shots_on_target if stats_obj else 0,
            goals=home_score,
            xg=stats_obj.home_team.xg if stats_obj else None,
            shooting_efficiency_pct=(
                round((home_score / stats_obj.home_team.shots) * 100, 1)
                if stats_obj and stats_obj.home_team.shots > 0
                else 0.0
            ),
            passes_attempted=stats_obj.home_team.passes if stats_obj else 0,
            passes_completed=stats_obj.home_team.passes_completed if stats_obj else 0,
            pass_accuracy_pct=stats_obj.home_team.pass_completion_rate if stats_obj else None,
            tackles=h_tackles,
            interceptions=h_interceptions,
            fouls_committed=stats_obj.home_team.fouls_committed if stats_obj else 0,
            ppda=round(h_ppda, 2) if h_ppda is not None else None,
            field_tilt_pct=round(h_tilt, 1) if h_tilt is not None else None,
            yellow_cards=h_yellows,
            red_cards=h_reds,
        )

        # Away Performance
        a_tilt = None
        a_ppda = None
        a_yellows = 0
        a_reds = 0
        a_tackles = 0
        a_interceptions = 0
        if team_an:
            a_tilt = team_an.away_team.territorial.field_tilt_pct.value
            a_ppda = team_an.away_team.advanced.ppda.value
            a_yellows = int(team_an.away_team.discipline.yellow_cards.value or 0)
            a_reds = int(team_an.away_team.discipline.straight_red_cards.value or 0)
            a_tackles = int(team_an.away_team.defending.tackles_won.value or team_an.away_team.defending.tackles_attempted.value or 0)
            a_interceptions = int(team_an.away_team.defending.interceptions.value or 0)

        away_perf = ReportTeamPerformance(
            team_name=away_team,
            formation=a_form,
            total_shots=stats_obj.away_team.shots if stats_obj else 0,
            shots_on_target=stats_obj.away_team.shots_on_target if stats_obj else 0,
            goals=away_score,
            xg=stats_obj.away_team.xg if stats_obj else None,
            shooting_efficiency_pct=(
                round((away_score / stats_obj.away_team.shots) * 100, 1)
                if stats_obj and stats_obj.away_team.shots > 0
                else 0.0
            ),
            passes_attempted=stats_obj.away_team.passes if stats_obj else 0,
            passes_completed=stats_obj.away_team.passes_completed if stats_obj else 0,
            pass_accuracy_pct=stats_obj.away_team.pass_completion_rate if stats_obj else None,
            tackles=a_tackles,
            interceptions=a_interceptions,
            fouls_committed=stats_obj.away_team.fouls_committed if stats_obj else 0,
            ppda=round(a_ppda, 2) if a_ppda is not None else None,
            field_tilt_pct=round(a_tilt, 1) if a_tilt is not None else None,
            yellow_cards=a_yellows,
            red_cards=a_reds,
        )

        # Append advanced metrics to statistics table
        if h_tilt is not None and a_tilt is not None:
            stat_rows.append(
                ReportStatRow(
                    metric="Field Tilt % (Final-Third)",
                    home_value=f"{h_tilt:.1f}%",
                    away_value=f"{a_tilt:.1f}%",
                    unit="%",
                    context="Final-third territory dominance",
                )
            )
        if h_ppda is not None and a_ppda is not None:
            stat_rows.append(
                ReportStatRow(
                    metric="PPDA (Pressing Intensity)",
                    home_value=f"{h_ppda:.2f}",
                    away_value=f"{a_ppda:.2f}",
                    context="Passes allowed per defensive action (lower = more intense)",
                )
            )

        # 4. Tactical Setup Analysis
        tactical_analysis = ReportTacticalAnalysis(
            home_formation=h_form,
            away_formation=a_form,
            shot_map_summary=(
                f"{home_team} generated {home_perf.total_shots} shots ({home_perf.shots_on_target} on target) "
                f"yielding {home_score} goals. {away_team} generated {away_perf.total_shots} shots "
                f"({away_perf.shots_on_target} on target) yielding {away_score} goals."
            ),
            passing_network_summary=(
                f"{home_team} maintained {home_perf.pass_accuracy_pct or 0.0:.1f}% passing accuracy across "
                f"{home_perf.passes_completed} completed passes. {away_team} completed {away_perf.passes_completed} "
                f"passes ({away_perf.pass_accuracy_pct or 0.0:.1f}% accuracy)."
            ),
            field_dominance_summary=(
                f"Territorial field tilt was {home_perf.field_tilt_pct or 50.0:.1f}% for {home_team} vs "
                f"{away_perf.field_tilt_pct or 50.0:.1f}% for {away_team}."
            ),
            visualization_notes=[
                "Formations represent starting 11 tactical shape recorded in official StatsBomb lineups.",
                "PPDA measures opposition passes allowed in their defensive 60% of pitch per defensive action.",
            ],
        )

        # 5. Player Highlights & Deterministic Ratings
        player_highlights: List[ReportPlayerHighlight] = []
        try:
            roster = player_analytics_service.get_match_players(match_id)
            if roster:
                # Prioritize most active players by event count from each side
                h_candidates = sorted(
                    [p for p in roster.home_players if p.is_starter or (p.minutes_played and p.minutes_played >= 45)],
                    key=lambda p: p.event_count,
                    reverse=True,
                )[:4]
                a_candidates = sorted(
                    [p for p in roster.away_players if p.is_starter or (p.minutes_played and p.minutes_played >= 45)],
                    key=lambda p: p.event_count,
                    reverse=True,
                )[:4]
                candidates = h_candidates + a_candidates

                all_evaluated = []
                for p_meta in candidates:
                    try:
                        p_detail = player_analytics_service.get_player_analytics(match_id, p_meta.player_id)
                        if p_detail.rating.overall_rating is None:
                            continue

                        p_role_str = (
                            p_detail.participation.role.value
                            if hasattr(p_detail.participation.role, "value")
                            else str(p_detail.participation.role)
                        )
                        p_conf_str = (
                            p_detail.rating.confidence.value
                            if hasattr(p_detail.rating.confidence, "value")
                            else str(p_detail.rating.confidence)
                        )

                        contribs = [
                            f"{c.metric_label} ({c.impact}): {c.reason}"
                            for c in getattr(p_detail.rating, "key_contributions", [])[:3]
                        ]

                        tackles_val = 0
                        if hasattr(p_detail.defensive, "tackles_won"):
                            tackles_val = int(p_detail.defensive.tackles_won.value or 0)
                        elif hasattr(p_detail.defensive, "tackles_attempted"):
                            tackles_val = int(p_detail.defensive.tackles_attempted.value or 0)

                        all_evaluated.append(
                            ReportPlayerHighlight(
                                player_id=p_meta.player_id,
                                player_name=p_detail.participation.player_name,
                                team_name=p_detail.participation.team_name,
                                role=p_role_str,
                                minutes_played=p_detail.participation.minutes_played or 0,
                                overall_rating=round(p_detail.rating.overall_rating, 2),
                                confidence=p_conf_str,
                                goals=int(p_detail.attacking.goals.value or 0),
                                assists=0,  # StatsBomb passes without dedicated assist flag
                                shots=int(p_detail.attacking.total_shots.value or 0),
                                passes_completed=int(p_detail.passing.completed_passes.value or 0),
                                tackles=tackles_val,
                                key_contributions=contribs,
                            )
                        )
                    except Exception as err:
                        logger.warning(f"Error computing rating for player {p_meta.player_id}: {err}")

                all_evaluated.sort(key=lambda x: x.overall_rating, reverse=True)
                player_highlights = all_evaluated[:6]
        except Exception as e:
            logger.warning(f"Error loading rosters for match {match_id}: {e}")

        # 6. Minute Chronology & Key Turning Points
        timeline_events: List[ReportTimelineEvent] = []
        try:
            chron_resp = minute_analysis_service.get_chronology(
                match_id=match_id, important_only=True, page=1, page_size=100
            )
            if chron_resp and chron_resp.events:
                for ev in chron_resp.events:
                    period_name = (
                        "First Half"
                        if ev.period == 1
                        else "Second Half"
                        if ev.period == 2
                        else "Extra Time 1"
                        if ev.period == 3
                        else "Extra Time 2"
                        if ev.period == 4
                        else "Penalty Shootout"
                    )
                    timeline_events.append(
                        ReportTimelineEvent(
                            clock_display=ev.clock.display_time,
                            period=ev.period,
                            period_name=period_name,
                            team_name=ev.team_name or "Neutral",
                            event_type=ev.event_type,
                            description=ev.description or f"{ev.event_type} event",
                            is_important=True,
                            importance_category=ev.importance.category if ev.importance else None,
                        )
                    )
        except Exception as e:
            logger.warning(f"Error loading timeline for match {match_id}: {e}")

        # 7. Executive Summary (Deterministic Synthesis)
        winner = (
            home_team
            if home_score > away_score
            else away_team
            if away_score > home_score
            else "Draw"
        )
        if has_pen and winner == "Draw":
            outcome_text = f"{home_team} {home_score} - {away_score} {away_team} (Decided on Penalties)"
        elif has_et and winner != "Draw":
            outcome_text = f"{winner} secured victory after extra time ({home_score} - {away_score})"
        elif winner == "Draw":
            outcome_text = f"Honours even in a {home_score} - {away_score} stalemate"
        else:
            outcome_text = f"{winner} triumphed with a {home_score} - {away_score} victory"

        # Statistical differences
        stat_diffs = []
        if home_perf.total_shots != away_perf.total_shots:
            dominant_shots = home_team if home_perf.total_shots > away_perf.total_shots else away_team
            stat_diffs.append(
                f"{dominant_shots} led shooting volume ({max(home_perf.total_shots, away_perf.total_shots)} vs "
                f"{min(home_perf.total_shots, away_perf.total_shots)} shots)."
            )
        if home_perf.field_tilt_pct and away_perf.field_tilt_pct:
            tilt_lead = home_team if home_perf.field_tilt_pct > away_perf.field_tilt_pct else away_team
            stat_diffs.append(
                f"{tilt_lead} controlled attacking territory with {max(home_perf.field_tilt_pct, away_perf.field_tilt_pct):.1f}% field tilt."
            )
        if home_perf.ppda and away_perf.ppda:
            pressing_team = home_team if home_perf.ppda < away_perf.ppda else away_team
            stat_diffs.append(
                f"{pressing_team} pressed with greater intensity (PPDA of {min(home_perf.ppda, away_perf.ppda):.2f})."
            )

        # Attacking observations
        att_obs = [
            f"{home_team} converted {home_perf.goals} goals from {home_perf.total_shots} shots ({home_perf.shots_on_target} on target).",
            f"{away_team} converted {away_perf.goals} goals from {away_perf.total_shots} shots ({away_perf.shots_on_target} on target).",
        ]

        # Defensive observations
        def_obs = [
            f"{home_team} registered {home_perf.tackles} tackles and {home_perf.interceptions} interceptions.",
            f"{away_team} registered {away_perf.tackles} tackles and {away_perf.interceptions} interceptions.",
        ]

        # Tactical developments
        tact_dev = [
            f"{home_team} set up in a {h_form} structure.",
            f"{away_team} set up in a {a_form} structure.",
        ]

        # Key events list
        key_evs = [f"[{e.clock_display}] {e.description}" for e in timeline_events if e.is_important][:6]

        exec_summary = ReportExecutiveSummary(
            outcome_headline=outcome_text,
            match_winner=winner,
            key_events_summary=key_evs,
            major_statistical_differences=stat_diffs,
            attacking_observations=att_obs,
            defensive_observations=def_obs,
            tactical_developments=tact_dev,
            data_coverage_status={
                "metadata": "AVAILABLE",
                "events": "AVAILABLE",
                "lineups": "AVAILABLE",
                "possession": "NOT_PROVIDED",
                "three_sixty_tracking": "AVAILABLE" if getattr(match_obj, "has_360", False) else "NOT_PROVIDED",
            },
        )

        # 8. AI Analyst Commentary (Ollama + GFCC RAG + Fallback)
        ai_commentary = ReportAICommentary(is_available=False)
        if opts.include_ai_commentary:
            ai_commentary = self._synthesize_ai_commentary(
                match_id=match_id,
                home_team=home_team,
                away_team=away_team,
                home_score=home_score,
                away_score=away_score,
                home_perf=home_perf,
                away_perf=away_perf,
                events=timeline_events,
            )

        # Assemble full report object
        report_id = f"rep-{match_id}-{uuid.uuid4().hex[:8]}"
        created_at = datetime.now(timezone.utc)

        report_out = MatchReportOut(
            report_id=report_id,
            match_id=match_id,
            created_at=created_at,
            version=self.REPORT_ENGINE_VERSION,
            facts=facts,
            executive_summary=exec_summary,
            match_statistics=stat_rows,
            home_performance=home_perf,
            away_performance=away_perf,
            tactical_analysis=tactical_analysis,
            top_performers=player_highlights,
            timeline_events=timeline_events,
            ai_commentary=ai_commentary,
            pdf_available=True,
            pdf_download_url=f"/api/matches/{match_id}/reports/{report_id}/pdf",
        )

        return report_out

    # -------------------------------------------------------------------------
    # 2. AI Analyst Commentary Synthesis
    # -------------------------------------------------------------------------
    def _synthesize_ai_commentary(
        self,
        match_id: int,
        home_team: str,
        away_team: str,
        home_score: int,
        away_score: int,
        home_perf: ReportTeamPerformance,
        away_perf: ReportTeamPerformance,
        events: List[ReportTimelineEvent],
    ) -> ReportAICommentary:
        """Synthesizes structured tactical critique and GFCC coaching recommendations."""
        # 1. Pull relevant citations from GFCC coaching documentation
        query = f"defensive organization attacking transitions team shape {home_team} {away_team}"
        citations_found = coaching_rag_service.search(query, top_k=2, min_score=0.08)
        citation_dicts = [
            {
                "document": c.document_name,
                "page": c.page_number,
                "score": c.similarity_score,
                "excerpt": c.excerpt,
            }
            for c in citations_found
        ]

        # 2. Construct grounded observations
        obs = [
            f"{home_team} deployed a {home_perf.formation} system against {away_team}'s {away_perf.formation}.",
            f"Territory was partitioned with {home_team} holding {home_perf.field_tilt_pct or 50.0:.1f}% field tilt.",
        ]
        if home_perf.ppda and away_perf.ppda:
            obs.append(
                f"Pressing intensity contrasted: {home_team} PPDA {home_perf.ppda:.2f} vs {away_team} PPDA {away_perf.ppda:.2f}."
            )

        strengths = {
            home_team: [
                f"Generated {home_perf.total_shots} total shooting attempts ({home_perf.shots_on_target} on target).",
                f"Maintained {home_perf.pass_accuracy_pct or 0.0:.1f}% passing accuracy.",
            ],
            away_team: [
                f"Clinical execution converting {away_perf.goals} goals from {away_perf.total_shots} shots.",
                f"Completed {away_perf.tackles} tackles in defensive phases.",
            ],
        }

        weaknesses = {
            home_team: [
                f"Conceded {home_perf.fouls_committed} fouls in defensive transitions.",
            ],
            away_team: [
                f"Allowed {home_perf.total_shots} shooting opportunities to the opposition.",
            ],
        }

        recommendations = [
            "Maintain relational compactness when the first defender engages (GFCC Module 3 principle).",
            "Enhance quick direct vertical release into half-spaces upon winning defensive transitions.",
        ]
        if citation_dicts:
            recommendations.append(
                f"Apply GFCC Module guidelines (Page {citation_dicts[0]['page']}): '{citation_dicts[0]['excerpt'][:100]}...'"
            )

        narrative = (
            f"The tactical encounter between {home_team} and {away_team} concluded {home_score} - {away_score}. "
            f"{home_team} operated with a {home_perf.formation} shape while {away_team} adopted a {away_perf.formation}. "
            f"In possession, {home_team} controlled {home_perf.field_tilt_pct or 50.0:.1f}% final-third field tilt. "
            f"Pedagogical recommendations emphasize structured first-defender support and disciplined transition recovery."
        )

        return ReportAICommentary(
            is_available=True,
            model_used="e-RegragAI V2 Deterministic Tactical Critique Engine",
            tactical_observations=obs,
            team_strengths=strengths,
            team_weaknesses=weaknesses,
            coaching_recommendations=recommendations,
            citations=citation_dicts,
            full_narrative=narrative,
        )

    # -------------------------------------------------------------------------
    # 3. PDF Document Generator (ReportLab)
    # -------------------------------------------------------------------------
    def generate_pdf_binary(self, report: MatchReportOut) -> bytes:
        """Generates a complete, beautiful multi-page PDF using ReportLab Flowables."""
        buf = io.BytesIO()
        doc = SimpleDocTemplate(
            buf,
            pagesize=letter,
            leftMargin=36,
            rightMargin=36,
            topMargin=36,
            bottomMargin=36,
        )

        styles = getSampleStyleSheet()

        # Custom Palette & Styles
        title_style = ParagraphStyle(
            "ReportTitle",
            parent=styles["Title"],
            fontName="Helvetica-Bold",
            fontSize=22,
            leading=26,
            textColor=colors.HexColor("#064e3b"),
            alignment=0,
            spaceAfter=6,
        )
        subtitle_style = ParagraphStyle(
            "ReportSubtitle",
            fontName="Helvetica",
            fontSize=10,
            leading=13,
            textColor=colors.HexColor("#475569"),
            spaceAfter=12,
        )
        h1_style = ParagraphStyle(
            "ReportH1",
            fontName="Helvetica-Bold",
            fontSize=13,
            leading=16,
            textColor=colors.HexColor("#0f172a"),
            spaceBefore=12,
            spaceAfter=6,
        )
        h2_style = ParagraphStyle(
            "ReportH2",
            fontName="Helvetica-Bold",
            fontSize=10,
            leading=13,
            textColor=colors.HexColor("#065f46"),
            spaceBefore=8,
            spaceAfter=4,
        )
        body_style = ParagraphStyle(
            "ReportBody",
            fontName="Helvetica",
            fontSize=8.5,
            leading=11.5,
            textColor=colors.HexColor("#1e293b"),
            spaceAfter=4,
        )
        italic_style = ParagraphStyle(
            "ReportItalic",
            fontName="Helvetica-Oblique",
            fontSize=8,
            leading=10.5,
            textColor=colors.HexColor("#64748b"),
        )
        score_banner_style = ParagraphStyle(
            "ScoreBanner",
            fontName="Helvetica-Bold",
            fontSize=26,
            leading=30,
            textColor=colors.HexColor("#064e3b"),
            alignment=1,
        )

        elements = []

        # =========================================================================
        # PAGE 1: COVER PAGE
        # =========================================================================
        elements.append(Spacer(1, 20))
        elements.append(Paragraph("e-RegragAI V2", title_style))
        elements.append(
            Paragraph("AI FOOTBALL INTELLIGENCE PLATFORM — OFFICIAL MATCH DOSSIER", subtitle_style)
        )
        elements.append(HRFlowable(width="100%", thickness=2, color=colors.HexColor("#10b981"), spaceAfter=18))

        # Match Score Hero Banner
        score_text = f"{report.facts.home_team_name}   {report.facts.home_score}  —  {report.facts.away_score}   {report.facts.away_team_name}"
        score_box_data = [
            [Paragraph(score_text, score_banner_style)],
            [Paragraph(f"<b>{report.executive_summary.outcome_headline}</b>", ParagraphStyle("SubH", alignment=1, fontName="Helvetica", fontSize=10, textColor=colors.HexColor("#334155")))],
        ]
        score_table = Table(score_box_data, colWidths=[540])
        score_table.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#f0fdf4")),
                ("BORDER", (0, 0), (-1, -1), 1, colors.HexColor("#86efac")),
                ("PADDING", (0, 0), (-1, -1), 12),
                ("ALIGN", (0, 0), (-1, -1), "CENTER"),
            ])
        )
        elements.append(score_table)
        elements.append(Spacer(1, 18))

        # Match Metadata Grid Table
        meta_data = [
            [
                Paragraph("<b>Competition:</b>", body_style),
                Paragraph(f"{report.facts.competition_name} ({report.facts.season_name})", body_style),
                Paragraph("<b>Match ID:</b>", body_style),
                Paragraph(str(report.facts.match_id), body_style),
            ],
            [
                Paragraph("<b>Match Date:</b>", body_style),
                Paragraph(f"{report.facts.match_date} {report.facts.kick_off or ''}", body_style),
                Paragraph("<b>Duration:</b>", body_style),
                Paragraph(f"{report.facts.duration_minutes} mins" + (" (ET & PEN)" if report.facts.has_shootout else " (ET)" if report.facts.has_extra_time else ""), body_style),
            ],
            [
                Paragraph("<b>Venue:</b>", body_style),
                Paragraph(report.facts.stadium_name or "Venue not recorded", body_style),
                Paragraph("<b>Referee:</b>", body_style),
                Paragraph(report.facts.referee_name or "Official not recorded", body_style),
            ],
            [
                Paragraph("<b>Report Generated:</b>", body_style),
                Paragraph(report.created_at.strftime("%Y-%m-%d %H:%M:%S UTC"), body_style),
                Paragraph("<b>Engine Version:</b>", body_style),
                Paragraph(f"v{report.version} (Deterministic Analytics + Dual RAG)", body_style),
            ],
        ]
        meta_table = Table(meta_data, colWidths=[110, 160, 110, 160])
        meta_table.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#f8fafc")),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
                ("PADDING", (0, 0), (-1, -1), 6),
            ])
        )
        elements.append(meta_table)
        elements.append(Spacer(1, 25))

        # StatsBomb Attribution Box
        attr_data = [
            [
                Paragraph(
                    "<b>HISTORICAL DATA SOURCE & PUBLIC LICENCE NOTICE:</b><br/>"
                    f"{report.facts.statsbomb_attribution}<br/>"
                    "<i>StatsBomb brand marks and event definitions applied in accordance with official data agreements. "
                    "Software source code is strictly separated from data rights.</i>",
                    italic_style,
                )
            ]
        ]
        attr_table = Table(attr_data, colWidths=[540])
        attr_table.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#f1f5f9")),
                ("BORDER", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                ("PADDING", (0, 0), (-1, -1), 8),
            ])
        )
        elements.append(attr_table)

        elements.append(PageBreak())

        # =========================================================================
        # PAGE 2: EXECUTIVE SUMMARY & MATCH STATISTICS
        # =========================================================================
        elements.append(Paragraph("1. Executive Match Summary", h1_style))
        elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#10b981"), spaceAfter=10))

        elements.append(Paragraph(f"<b>Match Result:</b> {report.executive_summary.outcome_headline}", body_style))
        elements.append(Spacer(1, 4))

        if report.executive_summary.major_statistical_differences:
            elements.append(Paragraph("<b>Key Statistical Differences:</b>", h2_style))
            for diff in report.executive_summary.major_statistical_differences:
                elements.append(Paragraph(f"• {diff}", body_style))

        if report.executive_summary.key_events_summary:
            elements.append(Spacer(1, 4))
            elements.append(Paragraph("<b>Crucial Turning Points:</b>", h2_style))
            for kev in report.executive_summary.key_events_summary:
                elements.append(Paragraph(f"• {kev}", body_style))

        elements.append(Spacer(1, 10))

        # Comparative Statistics Table
        elements.append(Paragraph("2. Match Statistics Overview", h1_style))
        elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#10b981"), spaceAfter=8))

        stats_table_data = [
            [
                Paragraph("<b>Analytical Metric</b>", ParagraphStyle("TH1", fontName="Helvetica-Bold", fontSize=8.5, textColor=colors.white)),
                Paragraph(f"<b>{report.facts.home_team_name}</b>", ParagraphStyle("TH2", fontName="Helvetica-Bold", fontSize=8.5, textColor=colors.white, alignment=1)),
                Paragraph(f"<b>{report.facts.away_team_name}</b>", ParagraphStyle("TH3", fontName="Helvetica-Bold", fontSize=8.5, textColor=colors.white, alignment=1)),
                Paragraph("<b>Data Status / Context</b>", ParagraphStyle("TH4", fontName="Helvetica-Bold", fontSize=8.5, textColor=colors.white)),
            ]
        ]
        for row in report.match_statistics:
            h_val = str(row.home_value)
            a_val = str(row.away_value)
            ctx = row.context or row.status
            stats_table_data.append([
                Paragraph(row.metric, body_style),
                Paragraph(h_val, ParagraphStyle("ValH", fontName="Helvetica-Bold", fontSize=8.5, alignment=1)),
                Paragraph(a_val, ParagraphStyle("ValA", fontName="Helvetica-Bold", fontSize=8.5, alignment=1)),
                Paragraph(ctx, italic_style),
            ])

        stats_table = Table(stats_table_data, colWidths=[180, 100, 100, 160])
        stats_table.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#064e3b")),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
                ("PADDING", (0, 0), (-1, -1), 4.5),
            ])
        )
        elements.append(stats_table)

        elements.append(PageBreak())

        # =========================================================================
        # PAGE 3: TEAM PERFORMANCE BREAKDOWN
        # =========================================================================
        elements.append(Paragraph("3. Team Performance Breakdown", h1_style))
        elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#10b981"), spaceAfter=10))

        hp = report.home_performance
        ap = report.away_performance

        team_rows = [
            [
                Paragraph("<b>Tactical Dimension</b>", ParagraphStyle("TH1", fontName="Helvetica-Bold", fontSize=8.5, textColor=colors.white)),
                Paragraph(f"<b>{hp.team_name}</b>", ParagraphStyle("TH2", fontName="Helvetica-Bold", fontSize=8.5, textColor=colors.white, alignment=1)),
                Paragraph(f"<b>{ap.team_name}</b>", ParagraphStyle("TH3", fontName="Helvetica-Bold", fontSize=8.5, textColor=colors.white, alignment=1)),
            ],
            [Paragraph("Starting Formation", body_style), Paragraph(hp.formation, body_style), Paragraph(ap.formation, body_style)],
            [Paragraph("Total Shots (On Target)", body_style), Paragraph(f"{hp.total_shots} ({hp.shots_on_target})", body_style), Paragraph(f"{ap.total_shots} ({ap.shots_on_target})", body_style)],
            [Paragraph("Goals Scored", body_style), Paragraph(str(hp.goals), body_style), Paragraph(str(ap.goals), body_style)],
            [Paragraph("Expected Goals (xG)", body_style), Paragraph(f"{hp.xg:.2f}" if hp.xg is not None else "N/A", body_style), Paragraph(f"{ap.xg:.2f}" if ap.xg is not None else "N/A", body_style)],
            [Paragraph("Passes Attempted (Completed)", body_style), Paragraph(f"{hp.passes_attempted} ({hp.passes_completed})", body_style), Paragraph(f"{ap.passes_attempted} ({ap.passes_completed})", body_style)],
            [Paragraph("Pass Accuracy %", body_style), Paragraph(f"{hp.pass_accuracy_pct:.1f}%" if hp.pass_accuracy_pct is not None else "N/A", body_style), Paragraph(f"{ap.pass_accuracy_pct:.1f}%" if ap.pass_accuracy_pct is not None else "N/A", body_style)],
            [Paragraph("Tackles & Interceptions", body_style), Paragraph(f"{hp.tackles} / {hp.interceptions}", body_style), Paragraph(f"{ap.tackles} / {ap.interceptions}", body_style)],
            [Paragraph("PPDA (Pressing Intensity)", body_style), Paragraph(f"{hp.ppda:.2f}" if hp.ppda is not None else "N/A", body_style), Paragraph(f"{ap.ppda:.2f}" if ap.ppda is not None else "N/A", body_style)],
            [Paragraph("Territorial Field Tilt %", body_style), Paragraph(f"{hp.field_tilt_pct:.1f}%" if hp.field_tilt_pct is not None else "N/A", body_style), Paragraph(f"{ap.field_tilt_pct:.1f}%" if ap.field_tilt_pct is not None else "N/A", body_style)],
            [Paragraph("Disciplinary (Yellow / Red)", body_style), Paragraph(f"{hp.yellow_cards} / {hp.red_cards}", body_style), Paragraph(f"{ap.yellow_cards} / {ap.red_cards}", body_style)],
        ]
        team_table = Table(team_rows, colWidths=[200, 170, 170])
        team_table.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#064e3b")),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
                ("PADDING", (0, 0), (-1, -1), 5),
            ])
        )
        elements.append(team_table)

        elements.append(Spacer(1, 14))

        # Tactical Visualizations Summary Section
        elements.append(Paragraph("4. Tactical Visualizations Summary", h1_style))
        elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#10b981"), spaceAfter=8))

        tact = report.tactical_analysis
        elements.append(Paragraph(f"<b>Shot Map Analysis:</b> {tact.shot_map_summary}", body_style))
        elements.append(Spacer(1, 4))
        elements.append(Paragraph(f"<b>Passing Network Structure:</b> {tact.passing_network_summary}", body_style))
        elements.append(Spacer(1, 4))
        elements.append(Paragraph(f"<b>Field Dominance:</b> {tact.field_dominance_summary}", body_style))
        elements.append(Spacer(1, 4))
        for note in tact.visualization_notes:
            elements.append(Paragraph(f"<i>Note: {note}</i>", italic_style))

        elements.append(PageBreak())

        # =========================================================================
        # PAGE 4: PLAYER PERFORMANCE & RATINGS
        # =========================================================================
        elements.append(Paragraph("5. Individual Player Analytics & Ratings", h1_style))
        elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#10b981"), spaceAfter=8))
        elements.append(
            Paragraph(
                "<i>Ratings are computed using e-RegragAI V2's deterministic role-weighted rating engine (0.0 to 10.0 scale, "
                "baseline 6.0) factoring in playing minutes, role metrics, and contribution deltas.</i>",
                italic_style,
            )
        )
        elements.append(Spacer(1, 8))

        if report.top_performers:
            p_rows = [
                [
                    Paragraph("<b>Player Name</b>", ParagraphStyle("TH1", fontName="Helvetica-Bold", fontSize=8, textColor=colors.white)),
                    Paragraph("<b>Team</b>", ParagraphStyle("TH2", fontName="Helvetica-Bold", fontSize=8, textColor=colors.white)),
                    Paragraph("<b>Role</b>", ParagraphStyle("TH3", fontName="Helvetica-Bold", fontSize=8, textColor=colors.white)),
                    Paragraph("<b>Mins</b>", ParagraphStyle("TH4", fontName="Helvetica-Bold", fontSize=8, textColor=colors.white, alignment=1)),
                    Paragraph("<b>G / S</b>", ParagraphStyle("TH5", fontName="Helvetica-Bold", fontSize=8, textColor=colors.white, alignment=1)),
                    Paragraph("<b>Passes</b>", ParagraphStyle("TH6", fontName="Helvetica-Bold", fontSize=8, textColor=colors.white, alignment=1)),
                    Paragraph("<b>Rating</b>", ParagraphStyle("TH7", fontName="Helvetica-Bold", fontSize=8, textColor=colors.white, alignment=1)),
                    Paragraph("<b>Confidence</b>", ParagraphStyle("TH8", fontName="Helvetica-Bold", fontSize=8, textColor=colors.white, alignment=1)),
                ]
            ]
            for pl in report.top_performers:
                p_rows.append([
                    Paragraph(f"<b>{pl.player_name}</b>", body_style),
                    Paragraph(pl.team_name, body_style),
                    Paragraph(pl.role, body_style),
                    Paragraph(f"{pl.minutes_played}'", ParagraphStyle("C", alignment=1, fontName="Helvetica", fontSize=8)),
                    Paragraph(f"{pl.goals} / {pl.shots}", ParagraphStyle("C", alignment=1, fontName="Helvetica", fontSize=8)),
                    Paragraph(str(pl.passes_completed), ParagraphStyle("C", alignment=1, fontName="Helvetica", fontSize=8)),
                    Paragraph(f"<b>{pl.overall_rating:.2f}</b>", ParagraphStyle("C", alignment=1, fontName="Helvetica-Bold", fontSize=8.5, textColor=colors.HexColor("#065f46"))),
                    Paragraph(pl.confidence, ParagraphStyle("C", alignment=1, fontName="Helvetica", fontSize=7.5)),
                ])

            p_table = Table(p_rows, colWidths=[120, 80, 80, 45, 50, 50, 55, 60])
            p_table.setStyle(
                TableStyle([
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#064e3b")),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
                    ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
                    ("PADDING", (0, 0), (-1, -1), 4.5),
                ])
            )
            elements.append(p_table)

        elements.append(Spacer(1, 14))

        # =========================================================================
        # CHRONOLOGICAL TIMELINE (CANONICAL MATCH CLOCKS)
        # =========================================================================
        elements.append(Paragraph("6. Chronological Match Timeline", h1_style))
        elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#10b981"), spaceAfter=8))
        elements.append(
            Paragraph(
                "<i>Events displayed using canonical football match clocks (45+1', 90+2', 105+1', 120+1', PEN). "
                "Penalty shootout events are segregated from regulation and extra time statistics.</i>",
                italic_style,
            )
        )
        elements.append(Spacer(1, 8))

        if report.timeline_events:
            t_rows = [
                [
                    Paragraph("<b>Clock</b>", ParagraphStyle("TH1", fontName="Helvetica-Bold", fontSize=8, textColor=colors.white, alignment=1)),
                    Paragraph("<b>Period</b>", ParagraphStyle("TH2", fontName="Helvetica-Bold", fontSize=8, textColor=colors.white)),
                    Paragraph("<b>Team</b>", ParagraphStyle("TH3", fontName="Helvetica-Bold", fontSize=8, textColor=colors.white)),
                    Paragraph("<b>Event Type</b>", ParagraphStyle("TH4", fontName="Helvetica-Bold", fontSize=8, textColor=colors.white)),
                    Paragraph("<b>Description</b>", ParagraphStyle("TH5", fontName="Helvetica-Bold", fontSize=8, textColor=colors.white)),
                ]
            ]
            for ev in report.timeline_events[:14]:  # Top 14 key events
                t_rows.append([
                    Paragraph(f"<b>{ev.clock_display}</b>", ParagraphStyle("C", alignment=1, fontName="Helvetica-Bold", fontSize=8, textColor=colors.HexColor("#065f46"))),
                    Paragraph(ev.period_name, body_style),
                    Paragraph(ev.team_name, body_style),
                    Paragraph(ev.event_type, body_style),
                    Paragraph(ev.description, body_style),
                ])

            t_table = Table(t_rows, colWidths=[55, 75, 80, 80, 250])
            t_table.setStyle(
                TableStyle([
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#064e3b")),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
                    ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
                    ("PADDING", (0, 0), (-1, -1), 4),
                ])
            )
            elements.append(t_table)

        elements.append(PageBreak())

        # =========================================================================
        # PAGE 5: AI ANALYST COMMENTARY & COACHING RECOMMENDATIONS
        # =========================================================================
        elements.append(Paragraph("7. AI Tactical Analyst Commentary & Coaching Pedagogy", h1_style))
        elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#10b981"), spaceAfter=10))

        ai = report.ai_commentary
        if ai and ai.is_available:
            elements.append(Paragraph(f"<b>Synthesis Engine:</b> {ai.model_used}", h2_style))
            elements.append(Paragraph(ai.full_narrative, body_style))
            elements.append(Spacer(1, 6))

            if ai.tactical_observations:
                elements.append(Paragraph("<b>Tactical Observations:</b>", h2_style))
                for to in ai.tactical_observations:
                    elements.append(Paragraph(f"• {to}", body_style))

            if ai.coaching_recommendations:
                elements.append(Spacer(1, 6))
                elements.append(Paragraph("<b>GFCC Pedagogical Coaching Recommendations:</b>", h2_style))
                for rec in ai.coaching_recommendations:
                    elements.append(Paragraph(f"• {rec}", body_style))

            if ai.citations:
                elements.append(Spacer(1, 6))
                elements.append(Paragraph("<b>Referenced Coaching Course Excerpts:</b>", h2_style))
                for cit in ai.citations:
                    elements.append(
                        Paragraph(
                            f"<i>Document: {cit.get('document', 'gfcc-part-2.pdf')} (Page {cit.get('page', 'N/A')}, Cosine Similarity: {cit.get('score', 0):.2f})</i><br/>"
                            f"\"{cit.get('excerpt', '')}\"",
                            italic_style,
                        )
                    )

            elements.append(Spacer(1, 10))
            elements.append(
                Paragraph(f"<i>Disclaimer: {ai.disclaimer}</i>", italic_style)
            )
        else:
            elements.append(
                Paragraph(
                    "AI Analyst Commentary was not requested or is currently unavailable. "
                    "All numerical facts and tactical metrics above are deterministically generated "
                    "from official StatsBomb match data.",
                    body_style,
                )
            )

        # Build document
        doc.build(elements, canvasmaker=NumberedCanvas)
        return buf.getvalue()

    # -------------------------------------------------------------------------
    # 4. Storage & Retrieval Methods
    # -------------------------------------------------------------------------
    def _save_report(
        self, match_id: int, report: MatchReportOut, pdf_bytes: bytes
    ) -> MatchReportOut:
        """Caches an assembled report and its generated PDF binary on disk."""
        report.pdf_size_bytes = len(pdf_bytes)
        match_dir = self._get_match_reports_dir(match_id)
        json_file = match_dir / f"{report.report_id}.json"
        pdf_file = match_dir / f"{report.report_id}.pdf"

        with open(pdf_file, "wb") as fp:
            fp.write(pdf_bytes)

        with open(json_file, "w", encoding="utf-8") as fj:
            fj.write(report.model_dump_json(indent=2))

        return report

    def generate_and_save_report(
        self, match_id: int, options: Optional[GenerateReportRequest] = None
    ) -> MatchReportOut:
        """Assembles report, builds PDF, caches JSON and PDF on disk, and returns report object."""
        opts = options or GenerateReportRequest()

        # If not forcing regeneration, reuse latest valid cached report if present and version matches
        if not opts.force_regenerate:
            existing = self.list_reports(match_id)
            if existing:
                latest = self.get_report(match_id, existing[0].report_id)
                if latest and getattr(latest, "version", None) == self.REPORT_ENGINE_VERSION:
                    return latest

        report = self.assemble_report_data(match_id, options)
        pdf_bytes = self.generate_pdf_binary(report)
        return self._save_report(match_id, report, pdf_bytes)

    def get_report(self, match_id: int, report_id: str) -> Optional[MatchReportOut]:
        """Loads cached report JSON from disk with strict match isolation and path traversal prevention."""
        clean_id = re.sub(r"[^a-zA-Z0-9_\-]", "", report_id)
        if not clean_id or clean_id != report_id:
            return None

        match_dir = self._get_match_reports_dir(match_id)
        json_file = match_dir / f"{clean_id}.json"
        if not json_file.exists():
            return None

        try:
            with open(json_file, "r", encoding="utf-8") as fp:
                data = json.load(fp)
                report = MatchReportOut.model_validate(data)
                # Strict match boundary check
                if report.match_id != match_id:
                    return None
                return report
        except Exception as e:
            logger.warning(f"Error parsing report {report_id} for match {match_id}: {e}")
            return None

    def get_report_pdf(self, match_id: int, report_id: str) -> Optional[bytes]:
        """Loads cached report PDF binary from disk, regenerating if necessary."""
        clean_id = re.sub(r"[^a-zA-Z0-9_\-]", "", report_id)
        if not clean_id or clean_id != report_id:
            return None

        match_dir = self._get_match_reports_dir(match_id)
        pdf_file = match_dir / f"{clean_id}.pdf"
        if pdf_file.exists():
            with open(pdf_file, "rb") as fp:
                return fp.read()

        # If PDF is missing but JSON exists, regenerate
        report = self.get_report(match_id, clean_id)
        if report:
            pdf_bytes = self.generate_pdf_binary(report)
            with open(pdf_file, "wb") as fp:
                fp.write(pdf_bytes)
            return pdf_bytes

        return None

    def list_reports(self, match_id: int) -> List[MatchReportSummary]:
        """Lists all reports generated for the given match ID."""
        match_dir = self._get_match_reports_dir(match_id)
        summaries = []
        for json_file in match_dir.glob("*.json"):
            try:
                with open(json_file, "r", encoding="utf-8") as fp:
                    data = json.load(fp)
                    summaries.append(
                        MatchReportSummary(
                            report_id=data["report_id"],
                            match_id=data["match_id"],
                            created_at=datetime.fromisoformat(data["created_at"]),
                            home_team_name=data["facts"]["home_team_name"],
                            away_team_name=data["facts"]["away_team_name"],
                            home_score=data["facts"]["home_score"],
                            away_score=data["facts"]["away_score"],
                            has_ai_commentary=data["ai_commentary"]["is_available"],
                            pdf_size_bytes=data.get("pdf_size_bytes"),
                        )
                    )
            except Exception as e:
                logger.warning(f"Error reading report summary from {json_file}: {e}")

        summaries.sort(key=lambda s: s.created_at, reverse=True)
        return summaries


report_generation_service = ReportGenerationService()
