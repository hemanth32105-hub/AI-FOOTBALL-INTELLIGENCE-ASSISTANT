import logging
import re
from typing import Dict, Any, List, Optional
from datetime import datetime

from backend.app.schemas.ai import EvidenceItem
from backend.app.ai_engine.intent_detector import DetectedIntent, normalize_text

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

                # If formation recommendation requested, provide verified starting XI and roles
                intent_name = detected_intent.intent if detected_intent else None
                if intent_name == "FORMATION_RECOMMENDATION":
                    h_starters = [
                        f"{p.player_name} ({p.position_name})"
                        for p in formation_data.home_team.starters
                        if p.player_name and p.position_name
                    ]
                    a_starters = [
                        f"{p.player_name} ({p.position_name})"
                        for p in formation_data.away_team.starters
                        if p.player_name and p.position_name
                    ]

                    if h_starters:
                        evidence_items.append(
                            EvidenceItem(
                                category="formation",
                                metric=f"{home_team} Verified Starting XI",
                                value=", ".join(h_starters),
                                context=f"{home_team} Starting Lineup ({h_form})",
                            )
                        )
                    if a_starters:
                        evidence_items.append(
                            EvidenceItem(
                                category="formation",
                                metric=f"{away_team} Verified Starting XI",
                                value=", ".join(a_starters),
                                context=f"{away_team} Starting Lineup ({a_form})",
                            )
                        )

                    if h_starters or a_starters:
                        context_parts.append(
                            f"### VERIFIED STARTING XI & POSITIONS\n"
                            f"- {home_team} ({h_form}): {', '.join(h_starters)}\n"
                            f"- {away_team} ({a_form}): {', '.join(a_starters)}"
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
                        req_norm = normalize_text(req_name)
                        req_parts = [rp for rp in req_norm.split() if len(rp) >= 4 and rp not in ["lionel", "kylian"]]
                        for p in all_players:
                            p_norm = normalize_text(p.player_name)
                            matched = False
                            if req_norm in p_norm:
                                matched = True
                            else:
                                for rp in req_parts:
                                    if re.search(rf"\b{re.escape(rp)}\b", p_norm):
                                        matched = True
                                        break
                            if matched and p.player_id not in requested_ids:
                                requested_ids.append(p.player_id)

                # Prioritize player selection based on query intent
                intent_name = detected_intent.intent if detected_intent else None
                is_player_query = intent_name in ["PLAYER_ANALYSIS", "PLAYER_COMPARISON", "DATA_AVAILABILITY"]

                if not requested_ids:
                    p_limit = 3 if is_player_query else 2
                    home_starters = [p.player_id for p in lineup_data.home_players if p.is_starter][:p_limit]
                    away_starters = [p.player_id for p in lineup_data.away_players if p.is_starter][:p_limit]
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
                        xg = float(p_detail.attacking.xg.value or 0.0)
                        shots = int(p_detail.attacking.total_shots.value or 0)
                        sot = int(p_detail.attacking.shots_on_target.value or 0)
                        passes_comp = int(p_detail.passing.completed_passes.value or 0)
                        passes_tot = int(p_detail.passing.total_passes.value or 0)
                        key_passes = int(p_detail.passing.key_passes.value or 0)
                        prog_passes = int(p_detail.passing.progressive_passes.value or 0)
                        carries = int(p_detail.attacking.successful_carries.value or 0)
                        tackles = int(p_detail.defensive.tackles.value or 0)
                        pressures = int(p_detail.defensive.pressures.value or 0)

                        player_lines.append(
                            f"- {p_name} ({p_team}, {role_val}): Rating {r_val} [{conf}], {mins}' played. "
                            f"Stats: {goals} goals (xG {xg:.2f}), {shots} shots ({sot} on target), "
                            f"{passes_comp}/{passes_tot} passes completed, {key_passes} key passes, "
                            f"{prog_passes} progressive passes, {carries} successful carries, "
                            f"{tackles} tackles, {pressures} pressures."
                        )
                        evidence_items.append(
                            EvidenceItem(
                                category="player_stats",
                                metric=f"{p_name} Rating",
                                value=f"{r_val} [{conf}]",
                                context=f"{p_team} - {mins} mins",
                            )
                        )
                        evidence_items.append(
                            EvidenceItem(
                                category="player_stats",
                                metric=f"{p_name} Goals",
                                value=f"{goals} (xG {xg:.2f})",
                                context=p_team,
                            )
                        )
                        evidence_items.append(
                            EvidenceItem(
                                category="player_stats",
                                metric=f"{p_name} Shots",
                                value=f"{shots} ({sot} on target)",
                                context=p_team,
                            )
                        )
                        evidence_items.append(
                            EvidenceItem(
                                category="player_stats",
                                metric=f"{p_name} Passes",
                                value=f"{passes_comp}/{passes_tot} completed ({key_passes} key, {prog_passes} prog)",
                                context=p_team,
                            )
                        )
                        evidence_items.append(
                            EvidenceItem(
                                category="player_stats",
                                metric=f"{p_name} Actions",
                                value=f"{carries} carries, {tackles} tackles, {pressures} pressures",
                                context=p_team,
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
            all_chronology_events = []
            page = 1
            while True:
                chronology_resp = minute_analysis_service.get_chronology(
                    match_id=match_id, important_only=True, page=page, page_size=100
                )
                if not chronology_resp or not chronology_resp.events:
                    break
                all_chronology_events.extend(chronology_resp.events)
                if page >= getattr(chronology_resp, "total_pages", 1):
                    break
                page += 1

            if all_chronology_events:
                chronology_lines = ["### CHRONOLOGICAL EVENTS (CANONICAL CLOCK)"]
                for ev in all_chronology_events:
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

        # Intent-driven evidence prioritization (stable sort preserves all items for frontend drawer)
        intent_name = detected_intent.intent if detected_intent else None
        prioritized_items = self._prioritize_evidence_items(evidence_items, intent_name)

        markdown_context = "\n\n".join(context_parts)
        return {
            "evidence_items": prioritized_items,
            "markdown_context": markdown_context,
            "home_team": home_team,
            "away_team": away_team,
        }

    def _prioritize_evidence_items(
        self, items: List[EvidenceItem], intent_name: Optional[str]
    ) -> List[EvidenceItem]:
        """
        Prioritize evidence items so that the most relevant analytical category appears first.
        Does not drop or modify any evidence items, preserving complete data for the frontend drawer.
        """
        if not intent_name:
            return items

        priority_map = {
            "FORMATION_RECOMMENDATION": ["formation", "tactical", "player_stats", "team_stats", "match_facts", "minute_events"],
            "TACTICAL_ANALYSIS": ["tactical", "team_stats", "match_facts", "player_stats", "minute_events"],
            "DATA_AVAILABILITY": ["player_stats", "team_stats", "tactical", "match_facts", "minute_events"],
            "PLAYER_ANALYSIS": ["player_stats", "match_facts", "team_stats", "tactical", "minute_events"],
            "PLAYER_COMPARISON": ["player_stats", "team_stats", "tactical", "match_facts", "minute_events"],
            "MINUTE_ANALYSIS": ["minute_events", "match_facts", "team_stats", "tactical", "player_stats"],
            "COACHING_RECOMMENDATION": ["tactical", "player_stats", "team_stats", "match_facts", "minute_events"],
            "TEAM_ANALYSIS": ["team_stats", "tactical", "match_facts", "minute_events", "player_stats"],
            "GENERAL_MATCH_ANALYSIS": ["match_facts", "team_stats", "tactical", "player_stats", "minute_events"],
        }
        order = priority_map.get(intent_name)
        if not order:
            return items

        return sorted(
            items,
            key=lambda it: order.index(it.category) if it.category in order else len(order),
        )


evidence_orchestrator = EvidenceOrchestrator()
