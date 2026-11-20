import logging
from typing import Any, Dict, List, Optional, Tuple

from backend.app.schemas.player_analytics import (
    PlayerRole,
    RatingConfidence,
    PlayerRatingComponent,
    MetricContribution,
    PlayerRatingOut,
)
from backend.app.schemas.team_analytics import MetricStatus

logger = logging.getLogger("football_intelligence.player_rating_service")

# Map StatsBomb position ID (1..25) to PlayerRole
POSITION_ID_TO_ROLE: Dict[int, PlayerRole] = {
    1: PlayerRole.GOALKEEPER,
    2: PlayerRole.FULL_BACK,            # Right Back
    3: PlayerRole.CENTRE_BACK,          # Right Center Back
    4: PlayerRole.CENTRE_BACK,          # Center Back
    5: PlayerRole.CENTRE_BACK,          # Left Center Back
    6: PlayerRole.FULL_BACK,            # Left Back
    7: PlayerRole.FULL_BACK,            # Right Wing Back
    8: PlayerRole.FULL_BACK,            # Left Wing Back
    9: PlayerRole.DEFENSIVE_MIDFIELDER, # Right Defensive Midfield
    10: PlayerRole.DEFENSIVE_MIDFIELDER,# Center Defensive Midfield
    11: PlayerRole.DEFENSIVE_MIDFIELDER,# Left Defensive Midfield
    12: PlayerRole.WINGER,               # Right Midfield
    13: PlayerRole.CENTRAL_MIDFIELDER,   # Right Center Midfield
    14: PlayerRole.CENTRAL_MIDFIELDER,   # Center Midfield
    15: PlayerRole.CENTRAL_MIDFIELDER,   # Left Center Midfield
    16: PlayerRole.WINGER,               # Left Midfield
    17: PlayerRole.WINGER,               # Right Wing
    18: PlayerRole.ATTACKING_MIDFIELDER, # Right Attacking Midfield
    19: PlayerRole.ATTACKING_MIDFIELDER, # Center Attacking Midfield
    20: PlayerRole.ATTACKING_MIDFIELDER, # Left Attacking Midfield
    21: PlayerRole.WINGER,               # Left Wing
    22: PlayerRole.STRIKER,              # Right Center Forward
    23: PlayerRole.STRIKER,              # Center Forward
    24: PlayerRole.STRIKER,              # Left Center Forward
    25: PlayerRole.STRIKER,              # Secondary Striker
}

# Role-specific component weights
ROLE_WEIGHTS: Dict[PlayerRole, Dict[str, float]] = {
    PlayerRole.GOALKEEPER: {
        "goalkeeping": 0.50,
        "passing": 0.25,
        "defending": 0.15,
        "discipline": 0.10,
    },
    PlayerRole.CENTRE_BACK: {
        "defending": 0.45,
        "passing": 0.25,
        "progression": 0.15,
        "attacking": 0.05,
        "discipline": 0.10,
    },
    PlayerRole.FULL_BACK: {
        "defending": 0.30,
        "progression": 0.25,
        "passing": 0.25,
        "attacking": 0.10,
        "discipline": 0.10,
    },
    PlayerRole.DEFENSIVE_MIDFIELDER: {
        "defending": 0.35,
        "passing": 0.35,
        "progression": 0.15,
        "attacking": 0.05,
        "discipline": 0.10,
    },
    PlayerRole.CENTRAL_MIDFIELDER: {
        "passing": 0.40,
        "defending": 0.20,
        "progression": 0.20,
        "attacking": 0.10,
        "discipline": 0.10,
    },
    PlayerRole.ATTACKING_MIDFIELDER: {
        "attacking": 0.35,
        "passing": 0.35,
        "progression": 0.15,
        "defending": 0.05,
        "discipline": 0.10,
    },
    PlayerRole.WINGER: {
        "attacking": 0.40,
        "progression": 0.25,
        "passing": 0.20,
        "defending": 0.05,
        "discipline": 0.10,
    },
    PlayerRole.STRIKER: {
        "attacking": 0.55,
        "passing": 0.15,
        "progression": 0.15,
        "defending": 0.05,
        "discipline": 0.10,
    },
    PlayerRole.UNKNOWN: {
        "attacking": 0.25,
        "passing": 0.25,
        "defending": 0.25,
        "progression": 0.15,
        "discipline": 0.10,
    },
}

# Component metric mappings for availability auditing
COMPONENT_METRICS: Dict[str, List[str]] = {
    "attacking": ["goals", "assists", "xg", "shots_on_target", "key_passes", "shots_off_target"],
    "passing": ["total_passes", "completed_passes", "progressive_passes", "through_balls", "passes_into_final_third"],
    "defending": ["successful_tackles", "interceptions", "clearances", "ball_recoveries", "blocks", "pressures", "aerial_duels_won"],
    "progression": ["progressive_carries", "successful_carries", "switches", "passes_into_penalty_area"],
    "discipline": ["fouls_committed", "yellow_cards", "total_dismissals", "penalties_conceded"],
    "goalkeeping": ["saves", "goals_conceded", "penalties_saved", "claims", "punches", "keeper_sweeper_actions"],
}


class PlayerRatingService:
    """
    Deterministic, role-aware player performance rating engine (1.0 to 10.0 scale for active players).
    Never uses an LLM. Completely transparent mathematical weighting and metric contributions.
    """

    def classify_role(self, position_id: Optional[int]) -> PlayerRole:
        """Classify StatsBomb position ID into broad tactical role."""
        if position_id is None:
            return PlayerRole.UNKNOWN
        return POSITION_ID_TO_ROLE.get(position_id, PlayerRole.UNKNOWN)

    def calculate_rating(
        self,
        player_id: int,
        player_name: str,
        role: PlayerRole,
        minutes_played: int,
        raw_stats: Dict[str, Any],
        event_data_complete: bool = True,
        metric_statuses: Optional[Dict[str, MetricStatus]] = None,
    ) -> PlayerRatingOut:
        """
        Compute transparent player rating from deterministic metric inputs.
        Hardened to evaluate multi-factor confidence, distinguish genuine zero from unavailable data,
        and gracefully handle missing role-relevant vs role-irrelevant metrics.
        """
        # If player did not play (0 minutes), return NOT_PROVIDED state immediately
        if minutes_played == 0:
            return PlayerRatingOut(
                player_id=player_id,
                player_name=player_name,
                role=role,
                overall_rating=None,
                confidence=RatingConfidence.INSUFFICIENT,
                status=MetricStatus.NOT_PROVIDED,
                minutes_played=0,
                components=[],
                key_contributions=[],
                methodology="Rating requires match appearance. Unused substitutes receive NOT_PROVIDED status.",
                limitations="Player did not enter the match.",
            )

        weights = ROLE_WEIGHTS.get(role, ROLE_WEIGHTS[PlayerRole.UNKNOWN])
        contributions: List[MetricContribution] = []

        # Helper to audit metric presence
        def is_metric_provided(m_name: str) -> bool:
            if metric_statuses and m_name in metric_statuses:
                return metric_statuses[m_name] in (MetricStatus.AVAILABLE, MetricStatus.PARTIAL)
            return raw_stats.get(m_name) is not None

        def evaluate_component_status(comp_name: str) -> Tuple[MetricStatus, Optional[str]]:
            req_metrics = COMPONENT_METRICS.get(comp_name, [])
            provided_count = sum(1 for m in req_metrics if is_metric_provided(m))
            if provided_count == 0:
                return MetricStatus.NOT_PROVIDED, f"No {comp_name} metrics provided in source data."
            elif provided_count < len(req_metrics):
                return MetricStatus.PARTIAL, f"Partial {comp_name} metrics ({provided_count}/{len(req_metrics)} available)."
            return MetricStatus.AVAILABLE, None

        # ---------------------------------------------------------------------
        # 1. Attacking Score (base 6.0)
        # ---------------------------------------------------------------------
        att_status, att_notes = evaluate_component_status("attacking")
        att_score = 6.0

        if att_status != MetricStatus.NOT_PROVIDED:
            goals = raw_stats.get("goals")
            assists = raw_stats.get("assists")
            xg = raw_stats.get("xg")
            shots_on_target = raw_stats.get("shots_on_target")
            key_passes = raw_stats.get("key_passes")
            shots_off_target = raw_stats.get("shots_off_target")

            if goals is not None and goals > 0:
                d = round(goals * 1.5, 2)
                att_score += d
                contributions.append(MetricContribution(
                    metric_label="Goals Scored", value=float(goals), impact="POSITIVE", delta=d,
                    reason=f"+{d} for {goals} goal(s)"
                ))
            if assists is not None and assists > 0:
                d = round(assists * 1.0, 2)
                att_score += d
                contributions.append(MetricContribution(
                    metric_label="Assists Provided", value=float(assists), impact="POSITIVE", delta=d,
                    reason=f"+{d} for {assists} goal assist(s)"
                ))
            if xg is not None and xg >= 0.20:
                d = round(min(1.5, (xg / 0.3) * 0.8), 2)
                att_score += d
                contributions.append(MetricContribution(
                    metric_label="Expected Goals (xG)", value=round(xg, 2), impact="POSITIVE", delta=d,
                    reason=f"+{d} for {xg:.2f} cumulative xG threat"
                ))
            if shots_on_target is not None and shots_on_target > 0:
                att_score += round(shots_on_target * 0.3, 2)
            if key_passes is not None and key_passes > 0:
                d = round(min(1.2, key_passes * 0.4), 2)
                att_score += d
                contributions.append(MetricContribution(
                    metric_label="Key Passes", value=float(key_passes), impact="POSITIVE", delta=d,
                    reason=f"+{d} for creating {key_passes} shot chances"
                ))
            if shots_off_target is not None and shots_off_target >= 2:
                att_score -= round(min(0.6, shots_off_target * 0.2), 2)

            att_score = max(1.0, min(10.0, att_score))

        # ---------------------------------------------------------------------
        # 2. Passing Score (base 6.0)
        # ---------------------------------------------------------------------
        pass_status, pass_notes = evaluate_component_status("passing")
        pass_score = 6.0

        if pass_status != MetricStatus.NOT_PROVIDED:
            total_passes = raw_stats.get("total_passes")
            completed_passes = raw_stats.get("completed_passes")
            prog_passes = raw_stats.get("progressive_passes")
            through_balls = raw_stats.get("through_balls")
            final_third_passes = raw_stats.get("passes_into_final_third")

            if total_passes is not None and completed_passes is not None and total_passes >= 10:
                acc = (completed_passes / total_passes) * 100.0
                if acc >= 90.0:
                    pass_score += 1.5
                    contributions.append(MetricContribution(
                        metric_label="Pass Accuracy", value=round(acc, 1), impact="POSITIVE", delta=1.5,
                        reason=f"+1.5 for elite accuracy ({acc:.1f}%)"
                    ))
                elif acc >= 85.0:
                    pass_score += 0.8
                elif acc >= 75.0:
                    pass_score += 0.2
                elif acc < 65.0:
                    d = -1.2
                    pass_score += d
                    contributions.append(MetricContribution(
                        metric_label="Pass Accuracy", value=round(acc, 1), impact="NEGATIVE", delta=d,
                        reason=f"{d} for low completion rate ({acc:.1f}%)"
                    ))
            if completed_passes is not None and completed_passes >= 30:
                pass_score += round(min(1.0, (completed_passes - 20) * 0.03), 2)
            if prog_passes is not None and prog_passes > 0:
                pass_score += round(min(1.2, prog_passes * 0.3), 2)
            if through_balls is not None and through_balls > 0:
                pass_score += round(through_balls * 0.4, 2)
            if final_third_passes is not None and final_third_passes > 0:
                pass_score += round(min(1.0, final_third_passes * 0.2), 2)

            pass_score = max(1.0, min(10.0, pass_score))

        # ---------------------------------------------------------------------
        # 3. Defending Score (base 6.0)
        # ---------------------------------------------------------------------
        def_status, def_notes = evaluate_component_status("defending")
        def_score = 6.0

        if def_status != MetricStatus.NOT_PROVIDED:
            tackles_won = raw_stats.get("successful_tackles")
            interceptions = raw_stats.get("interceptions")
            clearances = raw_stats.get("clearances")
            ball_recoveries = raw_stats.get("ball_recoveries")
            blocks = raw_stats.get("blocks")
            pressures = raw_stats.get("pressures")
            aerial_won = raw_stats.get("aerial_duels_won")

            if tackles_won is not None and tackles_won > 0:
                d = round(min(1.8, tackles_won * 0.5), 2)
                def_score += d
                contributions.append(MetricContribution(
                    metric_label="Tackles Won", value=float(tackles_won), impact="POSITIVE", delta=d,
                    reason=f"+{d} for winning {tackles_won} tackles"
                ))
            if interceptions is not None and interceptions > 0:
                d = round(min(1.5, interceptions * 0.4), 2)
                def_score += d
                contributions.append(MetricContribution(
                    metric_label="Interceptions", value=float(interceptions), impact="POSITIVE", delta=d,
                    reason=f"+{d} for {interceptions} intercepted balls"
                ))
            if clearances is not None and clearances > 0:
                def_score += round(min(1.0, clearances * 0.25), 2)
            if ball_recoveries is not None and ball_recoveries > 0:
                def_score += round(min(1.2, ball_recoveries * 0.2), 2)
            if blocks is not None and blocks > 0:
                def_score += round(min(0.9, blocks * 0.3), 2)
            if pressures is not None and pressures >= 10:
                def_score += round(min(0.8, (pressures / 5) * 0.2), 2)
            if aerial_won is not None and aerial_won > 0:
                def_score += round(min(0.9, aerial_won * 0.3), 2)

            def_score = max(1.0, min(10.0, def_score))

        # ---------------------------------------------------------------------
        # 4. Progression Score (base 6.0)
        # ---------------------------------------------------------------------
        prog_status, prog_notes = evaluate_component_status("progression")
        prog_score = 6.0

        if prog_status != MetricStatus.NOT_PROVIDED:
            succ_carries = raw_stats.get("successful_carries")
            prog_carries = raw_stats.get("progressive_carries")
            switches = raw_stats.get("switches")
            box_passes = raw_stats.get("passes_into_penalty_area")

            if prog_carries is not None and prog_carries > 0:
                d = round(min(1.6, prog_carries * 0.4), 2)
                prog_score += d
                contributions.append(MetricContribution(
                    metric_label="Progressive Carries", value=float(prog_carries), impact="POSITIVE", delta=d,
                    reason=f"+{d} for {prog_carries} progressive ball carries"
                ))
            if succ_carries is not None and succ_carries >= 5:
                prog_score += round(min(0.8, succ_carries * 0.1), 2)
            if switches is not None and switches > 0:
                prog_score += round(min(0.6, switches * 0.3), 2)
            if box_passes is not None and box_passes > 0:
                prog_score += round(min(1.0, box_passes * 0.3), 2)

            prog_score = max(1.0, min(10.0, prog_score))

        # ---------------------------------------------------------------------
        # 5. Discipline Score (base 6.0)
        # ---------------------------------------------------------------------
        disc_status, disc_notes = evaluate_component_status("discipline")
        disc_score = 6.0

        if disc_status != MetricStatus.NOT_PROVIDED:
            fouls_committed = raw_stats.get("fouls_committed")
            yellow_cards = raw_stats.get("yellow_cards")
            red_cards = raw_stats.get("total_dismissals")
            penalties_conceded = raw_stats.get("penalties_conceded")

            if red_cards is not None and red_cards > 0:
                d = -3.5
                disc_score += d
                contributions.append(MetricContribution(
                    metric_label="Red Card Dismissal", value=float(red_cards), impact="NEGATIVE", delta=d,
                    reason=f"{d} penalty for match dismissal"
                ))
            elif yellow_cards is not None and yellow_cards > 0:
                d = -1.5
                disc_score += d
                contributions.append(MetricContribution(
                    metric_label="Yellow Card", value=float(yellow_cards), impact="NEGATIVE", delta=d,
                    reason=f"{d} penalty for booking"
                ))
            elif fouls_committed is not None and fouls_committed == 0 and minutes_played >= 45:
                disc_score += 1.0
                contributions.append(MetricContribution(
                    metric_label="Clean Match", value=0.0, impact="POSITIVE", delta=1.0,
                    reason="+1.0 for zero fouls committed"
                ))

            if penalties_conceded is not None and penalties_conceded > 0:
                d = -2.0
                disc_score += d
                contributions.append(MetricContribution(
                    metric_label="Penalty Conceded", value=float(penalties_conceded), impact="NEGATIVE", delta=d,
                    reason=f"{d} penalty for conceding spot-kick"
                ))
            if fouls_committed is not None and fouls_committed >= 3:
                disc_score -= round(min(1.0, (fouls_committed - 2) * 0.3), 2)

            disc_score = max(1.0, min(10.0, disc_score))

        # ---------------------------------------------------------------------
        # 6. Goalkeeping Score (base 6.0, for GKs only)
        # ---------------------------------------------------------------------
        gk_score = 6.0
        gk_status = MetricStatus.NOT_PROVIDED
        gk_notes = "Not evaluated for outfield player."

        if role == PlayerRole.GOALKEEPER:
            gk_status, gk_notes = evaluate_component_status("goalkeeping")
            if gk_status != MetricStatus.NOT_PROVIDED:
                saves = raw_stats.get("saves")
                goals_conceded = raw_stats.get("goals_conceded")
                penalties_saved = raw_stats.get("penalties_saved")
                claims = raw_stats.get("claims")
                punches = raw_stats.get("punches")
                total_aerial = (claims or 0) + (punches or 0) if (claims is not None or punches is not None) else None
                sweeper_acts = raw_stats.get("keeper_sweeper_actions")

                if saves is not None and saves > 0:
                    d = round(min(2.0, saves * 0.8), 2)
                    gk_score += d
                    contributions.append(MetricContribution(
                        metric_label="Saves Made", value=float(saves), impact="POSITIVE", delta=d,
                        reason=f"+{d} for {saves} save(s)"
                    ))
                if penalties_saved is not None and penalties_saved > 0:
                    d = 2.0
                    gk_score += d
                    contributions.append(MetricContribution(
                        metric_label="Penalty Saved", value=float(penalties_saved), impact="POSITIVE", delta=d,
                        reason="+2.0 for saving penalty kick"
                    ))
                if goals_conceded is not None and goals_conceded > 0:
                    d = round(-min(1.5, goals_conceded * 0.5), 2)
                    gk_score += d
                    contributions.append(MetricContribution(
                        metric_label="Goals Conceded", value=float(goals_conceded), impact="NEGATIVE", delta=d,
                        reason=f"{d} for {goals_conceded} goal(s) conceded"
                    ))
                if total_aerial is not None and total_aerial > 0:
                    gk_score += round(min(1.0, total_aerial * 0.4), 2)
                if sweeper_acts is not None and sweeper_acts > 0:
                    gk_score += round(min(0.8, sweeper_acts * 0.4), 2)

                gk_score = max(1.0, min(10.0, gk_score))

        # ---------------------------------------------------------------------
        # Assemble Components and Compute Weighted Overall Rating
        # ---------------------------------------------------------------------
        components_map = {
            "attacking": (att_score, att_status, att_notes),
            "passing": (pass_score, pass_status, pass_notes),
            "defending": (def_score, def_status, def_notes),
            "progression": (prog_score, prog_status, prog_notes),
            "discipline": (disc_score, disc_status, disc_notes),
            "goalkeeping": (gk_score, gk_status, gk_notes),
        }

        components: List[PlayerRatingComponent] = []
        available_weighted_sum = 0.0
        available_weights_total = 0.0
        primary_component_missing = False
        missing_comp_names: List[str] = []

        for comp_name, w in weights.items():
            c_score, c_status, c_notes = components_map.get(comp_name, (6.0, MetricStatus.AVAILABLE, None))

            if c_status != MetricStatus.NOT_PROVIDED:
                ws = round(c_score * w, 3)
                available_weighted_sum += ws
                available_weights_total += w
            else:
                ws = 0.0
                missing_comp_names.append(comp_name)
                # Primary component missing check (weight >= 0.30)
                if w >= 0.30:
                    primary_component_missing = True

            components.append(
                PlayerRatingComponent(
                    name=comp_name.capitalize(),
                    score=round(c_score, 1),
                    weight=round(w, 2),
                    weighted_score=round(ws, 2),
                    status=c_status,
                    notes=c_notes,
                )
            )

        # ---------------------------------------------------------------------
        # Multi-Factor Confidence & Status Evaluation
        # ---------------------------------------------------------------------
        # 1. Role-relevant metric availability fraction
        role_comp_availability = 0.0
        for comp_name, w in weights.items():
            _, c_status, _ = components_map[comp_name]
            if c_status == MetricStatus.AVAILABLE:
                role_comp_availability += w * 1.0
            elif c_status == MetricStatus.PARTIAL:
                role_comp_availability += w * 0.5
            else:
                role_comp_availability += 0.0

        # 2. Total active event evidence count
        action_metrics = [
            "total_passes", "successful_tackles", "interceptions", "clearances",
            "ball_recoveries", "blocks", "pressures", "successful_carries", "shots_on_target",
            "shots_off_target", "saves", "claims", "punches", "keeper_sweeper_actions"
        ]
        total_actions = sum(int(raw_stats.get(m) or 0) for m in action_metrics)

        # 3. Final Rating & Status Determination
        limitations: Optional[str] = None

        if primary_component_missing:
            overall_rating = None
            final_status = MetricStatus.INSUFFICIENT_DATA
            confidence = RatingConfidence.INSUFFICIENT
            limitations = f"Primary role component '{missing_comp_names[0].capitalize()}' is missing from source data."
        elif not event_data_complete:
            # Re-scale over available weights
            if available_weights_total > 0:
                overall_sum = available_weighted_sum / available_weights_total
                overall_rating = max(1.0, min(10.0, round(overall_sum, 1)))
            else:
                overall_rating = None
            # Event feed incomplete: HIGH confidence can NEVER be assigned
            confidence = RatingConfidence.PARTIAL
            final_status = MetricStatus.PARTIAL
            limitations = "Match event feed is incomplete or unverified. High confidence cannot be established."
        elif role_comp_availability < 0.60:
            if available_weights_total > 0:
                overall_sum = available_weighted_sum / available_weights_total
                overall_rating = max(1.0, min(10.0, round(overall_sum, 1)))
            else:
                overall_rating = None
            confidence = RatingConfidence.INSUFFICIENT
            final_status = MetricStatus.PARTIAL
            limitations = "Insufficient role-relevant metrics available to compute a reliable rating."
        elif role_comp_availability < 0.85:
            overall_sum = available_weighted_sum / available_weights_total
            overall_rating = max(1.0, min(10.0, round(overall_sum, 1)))
            confidence = RatingConfidence.MEDIUM if minutes_played >= 60 else RatingConfidence.PARTIAL
            final_status = MetricStatus.PARTIAL
            limitations = "Some role-relevant metrics are unavailable in source data."
        elif minutes_played >= 60:
            # Complete event data and role metrics available >= 85%
            overall_sum = available_weighted_sum / available_weights_total
            overall_rating = max(1.0, min(10.0, round(overall_sum, 1)))
            any_comp_impaired = any(
                components_map[c][1] in (MetricStatus.PARTIAL, MetricStatus.NOT_PROVIDED)
                for c in weights.keys()
            )
            if any_comp_impaired:
                confidence = RatingConfidence.MEDIUM
                final_status = MetricStatus.PARTIAL
                limitations = "Some role-relevant components have partial or missing data."
            else:
                confidence = RatingConfidence.HIGH
                final_status = MetricStatus.AVAILABLE
                min_actions = 3 if role == PlayerRole.GOALKEEPER else 8
                if total_actions < min_actions:
                    limitations = "Low match involvement detected despite complete event feed."
                else:
                    limitations = None
        elif minutes_played >= 30:
            overall_sum = available_weighted_sum / available_weights_total
            overall_rating = max(1.0, min(10.0, round(overall_sum, 1)))
            confidence = RatingConfidence.MEDIUM
            final_status = MetricStatus.AVAILABLE
            limitations = "Partial match appearance (30-59 mins)."
        elif minutes_played >= 15:
            overall_sum = available_weighted_sum / available_weights_total
            overall_rating = max(1.0, min(10.0, round(overall_sum, 1)))
            confidence = RatingConfidence.PARTIAL
            final_status = MetricStatus.PARTIAL
            limitations = "Brief playing time (15-29 mins). Small sample size caveat applies."
        else:
            overall_sum = available_weighted_sum / available_weights_total
            overall_rating = max(1.0, min(10.0, round(overall_sum, 1)))
            confidence = RatingConfidence.INSUFFICIENT
            final_status = MetricStatus.PARTIAL
            limitations = "Very brief appearance (<15 mins). Insufficient sample for reliable rating."

        methodology = (
            f"Deterministic role-weighted formula for {role.value}. "
            f"Components: {', '.join([f'{c.name} ({int(c.weight*100)}%)' for c in components])}. "
            "Evaluated on a 1.0 to 10.0 scale with baseline 6.0 for active players."
        )

        return PlayerRatingOut(
            player_id=player_id,
            player_name=player_name,
            role=role,
            overall_rating=overall_rating,
            confidence=confidence,
            status=final_status,
            minutes_played=minutes_played,
            components=components,
            key_contributions=contributions[:6],
            methodology=methodology,
            limitations=limitations,
        )


player_rating_service = PlayerRatingService()
