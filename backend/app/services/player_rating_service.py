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


class PlayerRatingService:
    """
    Deterministic, role-aware player performance rating engine (0.0 to 10.0 scale).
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
    ) -> PlayerRatingOut:
        """
        Compute transparent player rating from deterministic metric inputs.
        """
        # Confidence classification
        if minutes_played >= 60:
            confidence = RatingConfidence.HIGH
        elif minutes_played >= 30:
            confidence = RatingConfidence.MEDIUM
        elif minutes_played >= 15:
            confidence = RatingConfidence.PARTIAL
        else:
            confidence = RatingConfidence.INSUFFICIENT

        # If player did not play, return NOT_PROVIDED state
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

        # ---------------------------------------------------------------------
        # 1. Attacking Score (base 6.0)
        # ---------------------------------------------------------------------
        att_score = 6.0
        goals = raw_stats.get("goals", 0)
        assists = raw_stats.get("assists", 0)
        xg = raw_stats.get("xg", 0.0)
        shots_on_target = raw_stats.get("shots_on_target", 0)
        key_passes = raw_stats.get("key_passes", 0)
        shots_off_target = raw_stats.get("shots_off_target", 0)

        if goals > 0:
            d = round(goals * 1.5, 2)
            att_score += d
            contributions.append(MetricContribution(
                metric_label="Goals Scored", value=float(goals), impact="POSITIVE", delta=d,
                reason=f"+{d} for {goals} goal(s)"
            ))
        if assists > 0:
            d = round(assists * 1.0, 2)
            att_score += d
            contributions.append(MetricContribution(
                metric_label="Assists Provided", value=float(assists), impact="POSITIVE", delta=d,
                reason=f"+{d} for {assists} goal assist(s)"
            ))
        if xg >= 0.20:
            d = round(min(1.5, (xg / 0.3) * 0.8), 2)
            att_score += d
            contributions.append(MetricContribution(
                metric_label="Expected Goals (xG)", value=round(xg, 2), impact="POSITIVE", delta=d,
                reason=f"+{d} for {xg:.2f} cumulative xG threat"
            ))
        if shots_on_target > 0:
            att_score += round(shots_on_target * 0.3, 2)
        if key_passes > 0:
            d = round(min(1.2, key_passes * 0.4), 2)
            att_score += d
            contributions.append(MetricContribution(
                metric_label="Key Passes", value=float(key_passes), impact="POSITIVE", delta=d,
                reason=f"+{d} for creating {key_passes} shot chances"
            ))
        if shots_off_target >= 2:
            att_score -= round(min(0.6, shots_off_target * 0.2), 2)

        att_score = max(1.0, min(10.0, att_score))

        # ---------------------------------------------------------------------
        # 2. Passing Score (base 6.0)
        # ---------------------------------------------------------------------
        pass_score = 6.0
        total_passes = raw_stats.get("total_passes", 0)
        completed_passes = raw_stats.get("completed_passes", 0)
        prog_passes = raw_stats.get("progressive_passes", 0)
        through_balls = raw_stats.get("through_balls", 0)
        final_third_passes = raw_stats.get("passes_into_final_third", 0)

        if total_passes >= 10:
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
        if completed_passes >= 30:
            pass_score += round(min(1.0, (completed_passes - 20) * 0.03), 2)
        if prog_passes > 0:
            pass_score += round(min(1.2, prog_passes * 0.3), 2)
        if through_balls > 0:
            pass_score += round(through_balls * 0.4, 2)
        if final_third_passes > 0:
            pass_score += round(min(1.0, final_third_passes * 0.2), 2)

        pass_score = max(1.0, min(10.0, pass_score))

        # ---------------------------------------------------------------------
        # 3. Defending Score (base 6.0)
        # ---------------------------------------------------------------------
        def_score = 6.0
        tackles_won = raw_stats.get("successful_tackles", 0)
        interceptions = raw_stats.get("interceptions", 0)
        clearances = raw_stats.get("clearances", 0)
        ball_recoveries = raw_stats.get("ball_recoveries", 0)
        blocks = raw_stats.get("blocks", 0)
        pressures = raw_stats.get("pressures", 0)
        aerial_won = raw_stats.get("aerial_duels_won", 0)

        if tackles_won > 0:
            d = round(min(1.8, tackles_won * 0.5), 2)
            def_score += d
            contributions.append(MetricContribution(
                metric_label="Tackles Won", value=float(tackles_won), impact="POSITIVE", delta=d,
                reason=f"+{d} for winning {tackles_won} tackles"
            ))
        if interceptions > 0:
            d = round(min(1.5, interceptions * 0.4), 2)
            def_score += d
            contributions.append(MetricContribution(
                metric_label="Interceptions", value=float(interceptions), impact="POSITIVE", delta=d,
                reason=f"+{d} for {interceptions} intercepted balls"
            ))
        if clearances > 0:
            def_score += round(min(1.0, clearances * 0.25), 2)
        if ball_recoveries > 0:
            def_score += round(min(1.2, ball_recoveries * 0.2), 2)
        if blocks > 0:
            def_score += round(min(0.9, blocks * 0.3), 2)
        if pressures >= 10:
            def_score += round(min(0.8, (pressures / 5) * 0.2), 2)
        if aerial_won > 0:
            def_score += round(min(0.9, aerial_won * 0.3), 2)

        def_score = max(1.0, min(10.0, def_score))

        # ---------------------------------------------------------------------
        # 4. Progression Score (base 6.0)
        # ---------------------------------------------------------------------
        prog_score = 6.0
        succ_carries = raw_stats.get("successful_carries", 0)
        prog_carries = raw_stats.get("progressive_carries", 0)
        switches = raw_stats.get("switches", 0)
        box_passes = raw_stats.get("passes_into_penalty_area", 0)

        if prog_carries > 0:
            d = round(min(1.6, prog_carries * 0.4), 2)
            prog_score += d
            contributions.append(MetricContribution(
                metric_label="Progressive Carries", value=float(prog_carries), impact="POSITIVE", delta=d,
                reason=f"+{d} for {prog_carries} progressive ball carries"
            ))
        if succ_carries >= 5:
            prog_score += round(min(0.8, succ_carries * 0.1), 2)
        if switches > 0:
            prog_score += round(min(0.6, switches * 0.3), 2)
        if box_passes > 0:
            prog_score += round(min(1.0, box_passes * 0.3), 2)

        prog_score = max(1.0, min(10.0, prog_score))

        # ---------------------------------------------------------------------
        # 5. Discipline Score (base 6.0)
        # ---------------------------------------------------------------------
        disc_score = 6.0
        fouls_committed = raw_stats.get("fouls_committed", 0)
        yellow_cards = raw_stats.get("yellow_cards", 0)
        red_cards = raw_stats.get("total_dismissals", 0)
        penalties_conceded = raw_stats.get("penalties_conceded", 0)

        if red_cards > 0:
            d = -3.5
            disc_score += d
            contributions.append(MetricContribution(
                metric_label="Red Card Dismissal", value=float(red_cards), impact="NEGATIVE", delta=d,
                reason=f"{d} penalty for match dismissal"
            ))
        elif yellow_cards > 0:
            d = -1.5
            disc_score += d
            contributions.append(MetricContribution(
                metric_label="Yellow Card", value=float(yellow_cards), impact="NEGATIVE", delta=d,
                reason=f"{d} penalty for booking"
            ))
        elif fouls_committed == 0 and minutes_played >= 45:
            disc_score += 1.0
            contributions.append(MetricContribution(
                metric_label="Clean Match", value=0.0, impact="POSITIVE", delta=1.0,
                reason="+1.0 for zero fouls committed"
            ))

        if penalties_conceded > 0:
            d = -2.0
            disc_score += d
            contributions.append(MetricContribution(
                metric_label="Penalty Conceded", value=float(penalties_conceded), impact="NEGATIVE", delta=d,
                reason=f"{d} penalty for conceding spot-kick"
            ))
        if fouls_committed >= 3:
            disc_score -= round(min(1.0, (fouls_committed - 2) * 0.3), 2)

        disc_score = max(1.0, min(10.0, disc_score))

        # ---------------------------------------------------------------------
        # 6. Goalkeeping Score (base 6.0, for GKs only)
        # ---------------------------------------------------------------------
        gk_score = 6.0
        if role == PlayerRole.GOALKEEPER:
            saves = raw_stats.get("saves", 0)
            goals_conceded = raw_stats.get("goals_conceded", 0)
            penalties_saved = raw_stats.get("penalties_saved", 0)
            claims = raw_stats.get("claims", 0) + raw_stats.get("punches", 0)
            sweeper_acts = raw_stats.get("keeper_sweeper_actions", 0)

            if saves > 0:
                d = round(min(2.0, saves * 0.8), 2)
                gk_score += d
                contributions.append(MetricContribution(
                    metric_label="Saves Made", value=float(saves), impact="POSITIVE", delta=d,
                    reason=f"+{d} for {saves} save(s)"
                ))
            if penalties_saved > 0:
                d = 2.0
                gk_score += d
                contributions.append(MetricContribution(
                    metric_label="Penalty Saved", value=float(penalties_saved), impact="POSITIVE", delta=d,
                    reason="+2.0 for saving penalty kick"
                ))
            if goals_conceded > 0:
                d = round(-min(1.5, goals_conceded * 0.5), 2)
                gk_score += d
                contributions.append(MetricContribution(
                    metric_label="Goals Conceded", value=float(goals_conceded), impact="NEGATIVE", delta=d,
                    reason=f"{d} for {goals_conceded} goal(s) conceded"
                ))
            if claims > 0:
                gk_score += round(min(1.0, claims * 0.4), 2)
            if sweeper_acts > 0:
                gk_score += round(min(0.8, sweeper_acts * 0.4), 2)

            gk_score = max(1.0, min(10.0, gk_score))

        # ---------------------------------------------------------------------
        # Assemble Components and Compute Weighted Overall Rating
        # ---------------------------------------------------------------------
        components: List[PlayerRatingComponent] = []
        overall_sum = 0.0

        for comp_name, w in weights.items():
            if comp_name == "attacking":
                s = att_score
            elif comp_name == "passing":
                s = pass_score
            elif comp_name == "defending":
                s = def_score
            elif comp_name == "progression":
                s = prog_score
            elif comp_name == "discipline":
                s = disc_score
            elif comp_name == "goalkeeping":
                s = gk_score
            else:
                s = 6.0

            ws = round(s * w, 3)
            overall_sum += ws
            components.append(
                PlayerRatingComponent(
                    name=comp_name.capitalize(),
                    score=round(s, 1),
                    weight=round(w, 2),
                    weighted_score=round(ws, 2),
                )
            )

        final_rating = max(1.0, min(10.0, round(overall_sum, 1)))

        # Status classification
        if confidence == RatingConfidence.INSUFFICIENT:
            status = MetricStatus.PARTIAL
            limitations = "Limited playing time (<15 mins). Rating has low statistical confidence."
        elif confidence == RatingConfidence.PARTIAL:
            status = MetricStatus.PARTIAL
            limitations = "Partial playing time (15-29 mins). Small sample size caveat applies."
        else:
            status = MetricStatus.AVAILABLE
            limitations = None

        methodology = (
            f"Deterministic role-weighted formula for {role.value}. "
            f"Components: {', '.join([f'{c.name} ({int(c.weight*100)}%)' for c in components])}. "
            "Evaluated on a 0.0 to 10.0 scale with baseline 6.0."
        )

        return PlayerRatingOut(
            player_id=player_id,
            player_name=player_name,
            role=role,
            overall_rating=final_rating,
            confidence=confidence,
            status=status,
            minutes_played=minutes_played,
            components=components,
            key_contributions=contributions[:6],
            methodology=methodology,
            limitations=limitations,
        )


player_rating_service = PlayerRatingService()
