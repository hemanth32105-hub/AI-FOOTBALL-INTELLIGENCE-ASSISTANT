import logging
from typing import Dict, Any, List, Optional
from datetime import datetime

from backend.app.schemas.ai import EvidenceItem
from backend.app.ai_engine.intent_detector import DetectedIntent

from backend.app.services.match_service import match_service
from backend.app.services.match_statistics_service import match_statistics_service
from backend.app.services.team_analytics_service import team_analytics_service
from backend.app.services.tactical_visualization_service import tactical_visualization_service
from backend.app.services.player_analytics_service import player_analytics_service
from backend.app.services.minute_analysis_service import minute_analysis_service

logger = logging.getLogger(__name__)


class EvidenceOrchestrator:
    def __init__(self):
        pass

    def get_match_evidence(
        self, match_id: int, detected_intent: Optional[DetectedIntent] = None
    ) -> Dict[str, Any]:
        """
        Orchestrate structured match evidence directly from Phase 1-7 analytical services.
        Strictly isolated to match_id.
        """
        evidence_items: List[EvidenceItem] = []
        context_parts: List[str] = []

        home_team = "Home Team"
        away_team = "Away Team"

        # 1. Basic Match Facts
        try:
            match_data = match_service.get_match_by_id(match_id)
            if not match_data:
                raise ValueError(f"Match {match_id} not found")

            home_team = match_data.home_team.team_name
            away_team = match_data.away_team.team_name
            home_score = match_data.home_score
            away_score = match_data.away_score
            comp_name = match_data.competition_name
            match_date = match_data.match_date

            context_parts.append(
                f"### MATCH CONTEXT: {home_team} {home_score} - {away_score} {away_team}\n"
                f"- Competition: {comp_name} ({match_date})\n"
                f"- Match ID: {match_id}"
            )

            evidence_items.append(
                EvidenceItem(
                    category="match_facts",
                    metric="Score",
                    value=f"{home_team} {home_score} - {away_score} {away_team}",
                    context="Final Result",
                )
            )
        except Exception as e:
            logger.error(f"Error fetching match facts for {match_id}: {e}")
            return {
                "evidence_items": [],
                "markdown_context": f"Match {match_id} could not be loaded.",
                "home_team": home_team,
                "away_team": away_team,
            }

        # 2. Match Statistics (Possession %, Shots, Passes, Fouls)
        try:
            stats = match_statistics_service.calculate_statistics(match_id)
            if stats:
                h_stats = stats.home_team
                a_stats = stats.away_team

                h_poss = f"{h_stats.possession_pct:.1f}%" if h_stats.possession_pct is not None else "N/A"
                a_poss = f"{a_stats.possession_pct:.1f}%" if a_stats.possession_pct is not None else "N/A"
                h_acc = f"{h_stats.pass_completion_rate:.1f}%" if h_stats.pass_completion_rate is not None else "N/A"
                a_acc = f"{a_stats.pass_completion_rate:.1f}%" if a_stats.pass_completion_rate is not None else "N/A"

                context_parts.append(
                    f"### TEAM STATISTICS\n"
                    f"- Possession: {home_team} {h_poss} | {away_team} {a_poss}\n"
                    f"- Shots: {home_team} {h_stats.shots} ({h_stats.shots_on_target} on target) | {away_team} {a_stats.shots} ({a_stats.shots_on_target} on target)\n"
                    f"- Completed Passes: {home_team} {h_stats.passes_completed}/{h_stats.passes} ({h_acc}) | {away_team} {a_stats.passes_completed}/{a_stats.passes} ({a_acc})\n"
                    f"- Fouls Committed: {home_team} {h_stats.fouls_committed} | {away_team} {a_stats.fouls_committed}"
                )

                evidence_items.append(
                    EvidenceItem(
                        category="team_stats",
                        metric="Possession",
                        value=f"{h_poss} vs {a_poss}",
                        context=f"{home_team} vs {away_team}",
                    )
                )
                evidence_items.append(
                    EvidenceItem(
                        category="team_stats",
                        metric="Total Shots",
                        value=f"{h_stats.shots} vs {a_stats.shots}",
                        context=f"{home_team} vs {away_team}",
                    )
                )
                evidence_items.append(
                    EvidenceItem(
                        category="team_stats",
                        metric="Shots on Target",
                        value=f"{h_stats.shots_on_target} vs {a_stats.shots_on_target}",
                        context=f"{home_team} vs {away_team}",
                    )
                )
        except Exception as e:
            logger.warning(f"Could not load match stats for {match_id}: {e}")

        # 3. Team Analytics (Territory Dominance, Field Tilt, Pressing PPDA)
        try:
            team_analytics = team_analytics_service.get_team_analytics(match_id)
            if team_analytics:
                h_tilt_val = team_analytics.home_team.territorial.field_tilt_pct.value
                a_tilt_val = team_analytics.away_team.territorial.field_tilt_pct.value
                h_ppda_val = team_analytics.home_team.advanced.ppda.value
                a_ppda_val = team_analytics.away_team.advanced.ppda.value

                h_tilt_str = f"{h_tilt_val:.1f}%" if h_tilt_val is not None else "N/A"
                a_tilt_str = f"{a_tilt_val:.1f}%" if a_tilt_val is not None else "N/A"
                h_ppda_str = f"{h_ppda_val:.2f}" if h_ppda_val is not None else "N/A"
                a_ppda_str = f"{a_ppda_val:.2f}" if a_ppda_val is not None else "N/A"

                context_parts.append(
                    f"### TACTICAL TERRITORY & PRESSING INTENSITY\n"
                    f"- Field Tilt (Final-Third Pass Share): {home_team} {h_tilt_str} vs {away_team} {a_tilt_str}\n"
                    f"- PPDA (Pressing Intensity - passes allowed per defensive action): {home_team} {h_ppda_str} vs {away_team} {a_ppda_str}"
                )

                if h_tilt_val is not None:
                    evidence_items.append(
                        EvidenceItem(
                            category="tactical",
                            metric="Field Tilt",
                            value=f"{h_tilt_str} vs {a_tilt_str}",
                            context=f"{home_team} vs {away_team}",
                        )
                    )
                if h_ppda_val is not None:
                    evidence_items.append(
                        EvidenceItem(
                            category="tactical",
                            metric="PPDA",
                            value=f"{h_ppda_str} vs {a_ppda_str}",
                            context=f"{home_team} vs {away_team}",
                        )
                    )
        except Exception as e:
            logger.warning(f"Could not load team analytics for {match_id}: {e}")

        # 4. Tactical Formations
        try:
            formation_data = tactical_visualization_service.get_formations(match_id)
            if formation_data:
                h_form = formation_data.home_team.formation or "Unknown"
                a_form = formation_data.away_team.formation or "Unknown"
                context_parts.append(
                    f"### FORMATIONS & SHAPE\n"
                    f"- {home_team}: Formation {h_form}\n"
                    f"- {away_team}: Formation {a_form}"
                )
                evidence_items.append(
                    EvidenceItem(
                        category="tactical",
                        metric="Formations",
                        value=f"{home_team} ({h_form}) vs {away_team} ({a_form})",
                        context="Starting Formations",
                    )
                )
        except Exception as e:
            logger.warning(f"Could not load tactical formations for {match_id}: {e}")

        # 5. Key Player Ratings & Highlights
        try:
            lineup_data = player_analytics_service.get_match_players(match_id)
            if lineup_data:
                all_players = lineup_data.home_players + lineup_data.away_players

                # Check if specific players were requested
                requested_ids = []
                if detected_intent and detected_intent.players_mentioned:
                    for req_name in detected_intent.players_mentioned:
                        for p in all_players:
                            if req_name.lower() in p.player_name.lower():
                                requested_ids.append(p.player_id)

                # If no specific players requested, pick top 2 starters from each team
                if not requested_ids:
                    home_starters = [p.player_id for p in lineup_data.home_players if p.is_starter][:2]
                    away_starters = [p.player_id for p in lineup_data.away_players if p.is_starter][:2]
                    target_player_ids = home_starters + away_starters
                else:
                    target_player_ids = list(set(requested_ids))[:4]

                player_lines = ["### KEY PLAYER PERFORMANCE & DETERMINISTIC RATINGS"]
                for pid in target_player_ids:
                    try:
                        p_detail = player_analytics_service.get_player_analytics(match_id, pid)
                        p_name = p_detail.participation.player_name
                        p_team = p_detail.participation.team_name
                        role_val = p_detail.participation.role.value if hasattr(p_detail.participation.role, "value") else str(p_detail.participation.role)
                        r_val = f"{p_detail.rating.overall_rating:.2f}"
                        conf = p_detail.rating.confidence.value if hasattr(p_detail.rating.confidence, "value") else str(p_detail.rating.confidence)
                        mins = p_detail.participation.minutes_played or 0
                        goals = int(p_detail.attacking.goals.value or 0)
                        shots = int(p_detail.attacking.total_shots.value or 0)
                        passes = int(p_detail.passing.completed_passes.value or 0)
                        tackles = int(p_detail.defensive.tackles.value or 0)

                        player_lines.append(
                            f"- {p_name} ({p_team}, {role_val}): Rating {r_val} [{conf}], "
                            f"{mins}' played. Stats: {goals} goals, {shots} shots, {passes} passes completed, {tackles} tackles."
                        )
                        evidence_items.append(
                            EvidenceItem(
                                category="player_stats",
                                metric=f"{p_name} Rating",
                                value=f"{r_val} [{conf}]",
                                context=f"{p_team} - {mins} mins",
                            )
                        )
                    except Exception as err:
                        logger.warning(f"Error loading analytics for player {pid}: {err}")

                if len(player_lines) > 1:
                    context_parts.extend(player_lines)
        except Exception as e:
            logger.warning(f"Could not load player analytics for {match_id}: {e}")

        # 6. Minute Chronology & Key Events (Canonical Clock Labels)
        try:
            chronology_resp = minute_analysis_service.get_chronology(
                match_id=match_id, important_only=True, page=1, page_size=10
            )
            if chronology_resp and chronology_resp.events:
                chronology_lines = ["### CHRONOLOGICAL EVENTS (CANONICAL CLOCK)"]
                for ev in chronology_resp.events:
                    clock = ev.clock.display_time
                    team = ev.team_name or "Unknown Team"
                    ev_type = ev.event_type
                    desc = ev.description or f"{team} {ev_type}"
                    chronology_lines.append(f"- [{clock}] {team}: {ev_type} - {desc}")
                    evidence_items.append(
                        EvidenceItem(
                            category="minute_events",
                            metric=f"Event at {clock}",
                            value=f"{team} - {ev_type}",
                            context=desc,
                        )
                    )
                context_parts.extend(chronology_lines)

            # Period momentum summaries
            period_resp = minute_analysis_service.get_period_summary(match_id=match_id)
            if period_resp and period_resp.periods:
                period_lines = ["### PERIOD ACTIVITY BREAKDOWN"]
                for p_item in period_resp.periods:
                    period_lines.append(
                        f"- {p_item.period_name}: Events={home_team} {p_item.home_events} vs {away_team} {p_item.away_events}, "
                        f"Goals={p_item.home_goals}-{p_item.away_goals}, "
                        f"Shots={p_item.home_shots}-{p_item.away_shots}"
                    )
                context_parts.extend(period_lines)
        except Exception as e:
            logger.warning(f"Could not load minute analysis for {match_id}: {e}")

        markdown_context = "\n\n".join(context_parts)
        return {
            "evidence_items": evidence_items,
            "markdown_context": markdown_context,
            "home_team": home_team,
            "away_team": away_team,
        }


evidence_orchestrator = EvidenceOrchestrator()
