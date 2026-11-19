import logging
from typing import Any, Dict, List, Optional

from backend.app.schemas.matches import TeamMatchStats, MatchStatisticsOut, MatchOut
from backend.app.services.match_service import match_service, MatchService
from backend.app.services.event_service import event_service, EventService
from backend.app.services.statsbomb_client import (
    StatsBombResourceNotFoundError,
    StatsBombConnectionError,
    StatsBombError,
)

logger = logging.getLogger("football_intelligence.match_statistics_service")


def format_formation(formation_raw: Any) -> Optional[str]:
    """Convert integer or string formation (e.g. 433, 4231) to hyphenated string ('4-3-3', '4-2-3-1')."""
    if formation_raw is None:
        return None
    s = str(formation_raw).strip()
    if not s.isdigit():
        return s
    if len(s) >= 3:
        return "-".join(list(s))
    return s


class MatchStatisticsService:
    """
    Computes verified match-level statistics directly from official StatsBomb event data.
    Ensures strict football data rules:
    - Correct own-goal team attribution ('Own Goal For' credited to beneficiary team).
    - Shots on target based on official StatsBomb outcomes (Goal, Saved, Saved to Post).
    - Pass completion derived from explicit pass outcome status (null outcome = completed).
    - xG accumulated strictly from verified 'statsbomb_xg' fields, never fabricated.
    - Distinguishes real zeros from unavailable metrics.
    - Possession marked explicitly unavailable (avoiding misleading pass-count heuristics).
    - Separates regular/extra time (periods 1-4) from penalty shootouts (period 5).
    """

    def __init__(
        self,
        match_svc: Optional[MatchService] = None,
        event_svc: Optional[EventService] = None,
    ):
        self.match_service = match_svc or match_service
        self.event_service = event_svc or event_service

    def calculate_statistics(self, match_id: int, refresh: bool = False) -> MatchStatisticsOut:
        """
        Calculates and returns match statistics for both teams in the given match.
        Raises StatsBombResourceNotFoundError if events or match metadata are not available.
        """
        match: MatchOut = self.match_service.get_match_by_id(match_id, refresh=refresh)
        raw_events: List[Dict[str, Any]] = self.event_service.get_raw_events(match_id, refresh=refresh)

        home_id = match.home_team.team_id
        home_name = match.home_team.team_name
        away_id = match.away_team.team_id
        away_name = match.away_team.team_name

        # Counters for regular + extra time (periods 1 - 4)
        stats_map: Dict[int, Dict[str, Any]] = {
            home_id: {
                "shots": 0,
                "shots_on_target": 0,
                "xg_total": 0.0,
                "has_xg": False,
                "passes": 0,
                "passes_completed": 0,
                "yellow_cards": 0,
                "red_cards": 0,
                "substitutions": 0,
                "fouls_committed": 0,
                "corners": 0,
                "formation": None,
                "calculated_goals": 0,
            },
            away_id: {
                "shots": 0,
                "shots_on_target": 0,
                "xg_total": 0.0,
                "has_xg": False,
                "passes": 0,
                "passes_completed": 0,
                "yellow_cards": 0,
                "red_cards": 0,
                "substitutions": 0,
                "fouls_committed": 0,
                "corners": 0,
                "formation": None,
                "calculated_goals": 0,
            },
        }

        # Shootout counters for period 5
        shootout_pens: Dict[int, int] = {home_id: 0, away_id: 0}
        has_shootout = False
        overall_has_xg = False

        for e in raw_events:
            period = e.get("period", 1)
            t_obj = e.get("team")
            if not t_obj or not isinstance(t_obj, dict):
                continue

            t_id = t_obj.get("id")
            # If team ID not directly home or away, attempt match by name
            if t_id not in stats_map:
                t_name = t_obj.get("name")
                if t_name == home_name:
                    t_id = home_id
                elif t_name == away_name:
                    t_id = away_id
                else:
                    continue

            type_obj = e.get("type", {})
            type_name = type_obj.get("name", "") if isinstance(type_obj, dict) else str(type_obj)

            # Starting XI Formation
            if type_name == "Starting XI":
                tactics = e.get("tactics", {})
                if isinstance(tactics, dict):
                    raw_fmt = tactics.get("formation")
                    if raw_fmt and not stats_map[t_id]["formation"]:
                        stats_map[t_id]["formation"] = format_formation(raw_fmt)

            # Penalty Shootout (Period 5)
            if period == 5:
                has_shootout = True
                if type_name == "Shot":
                    outcome = e.get("shot", {}).get("outcome", {}).get("name")
                    if outcome == "Goal":
                        shootout_pens[t_id] += 1
                continue

            # Regular and Extra Time (Periods 1 - 4)
            if period <= 4:
                if type_name == "Shot":
                    stats_map[t_id]["shots"] += 1
                    shot_details = e.get("shot") or {}
                    outcome = shot_details.get("outcome", {}).get("name")
                    if outcome == "Goal":
                        stats_map[t_id]["calculated_goals"] += 1
                    # StatsBomb official shots on target: Goal, Saved, Saved to Post
                    if outcome in ("Goal", "Saved", "Saved to Post"):
                        stats_map[t_id]["shots_on_target"] += 1

                    xg_val = shot_details.get("statsbomb_xg")
                    if xg_val is not None:
                        try:
                            stats_map[t_id]["xg_total"] += float(xg_val)
                            stats_map[t_id]["has_xg"] = True
                            overall_has_xg = True
                        except (ValueError, TypeError):
                            pass

                elif type_name == "Own Goal For":
                    # Beneficiary team receives the goal credit
                    stats_map[t_id]["calculated_goals"] += 1

                elif type_name == "Pass":
                    stats_map[t_id]["passes"] += 1
                    pass_details = e.get("pass") or {}
                    # In StatsBomb, a successful pass has outcome = None
                    pass_outcome = pass_details.get("outcome")
                    if pass_outcome is None:
                        stats_map[t_id]["passes_completed"] += 1

                    # Corner kick check
                    pass_type = pass_details.get("type", {}).get("name") if isinstance(pass_details.get("type"), dict) else None
                    if pass_type == "Corner":
                        stats_map[t_id]["corners"] += 1

                elif type_name == "Foul Committed":
                    stats_map[t_id]["fouls_committed"] += 1
                    foul_details = e.get("foul_committed") or {}
                    card_obj = foul_details.get("card")
                    if card_obj and isinstance(card_obj, dict):
                        card_name = card_obj.get("name")
                        if card_name == "Yellow Card":
                            stats_map[t_id]["yellow_cards"] += 1
                        elif card_name in ("Red Card", "Second Yellow"):
                            stats_map[t_id]["red_cards"] += 1

                elif type_name == "Bad Behaviour":
                    bb_details = e.get("bad_behaviour") or {}
                    card_obj = bb_details.get("card")
                    if card_obj and isinstance(card_obj, dict):
                        card_name = card_obj.get("name")
                        if card_name == "Yellow Card":
                            stats_map[t_id]["yellow_cards"] += 1
                        elif card_name in ("Red Card", "Second Yellow"):
                            stats_map[t_id]["red_cards"] += 1

                elif type_name == "Substitution":
                    stats_map[t_id]["substitutions"] += 1

        # Determine official final scores: prefer metadata if present, else calculated
        home_score = match.home_score if match.home_score is not None else stats_map[home_id]["calculated_goals"]
        away_score = match.away_score if match.away_score is not None else stats_map[away_id]["calculated_goals"]

        # Pass completion percentages
        home_p = stats_map[home_id]["passes"]
        home_pc = stats_map[home_id]["passes_completed"]
        home_pct = round((home_pc / home_p) * 100, 1) if home_p > 0 else None

        away_p = stats_map[away_id]["passes"]
        away_pc = stats_map[away_id]["passes_completed"]
        away_pct = round((away_pc / away_p) * 100, 1) if away_p > 0 else None

        # xG formatting
        home_xg = round(stats_map[home_id]["xg_total"], 2) if stats_map[home_id]["has_xg"] else None
        away_xg = round(stats_map[away_id]["xg_total"], 2) if stats_map[away_id]["has_xg"] else None

        home_stats = TeamMatchStats(
            team_id=home_id,
            team_name=home_name,
            score=home_score,
            shots=stats_map[home_id]["shots"],
            shots_on_target=stats_map[home_id]["shots_on_target"],
            xg=home_xg,
            passes=home_p,
            passes_completed=home_pc,
            pass_completion_rate=home_pct,
            yellow_cards=stats_map[home_id]["yellow_cards"],
            red_cards=stats_map[home_id]["red_cards"],
            substitutions=stats_map[home_id]["substitutions"],
            fouls_committed=stats_map[home_id]["fouls_committed"],
            corners=stats_map[home_id]["corners"],
            formation=stats_map[home_id]["formation"],
            possession_pct=None,  # Explicitly unavailable
        )

        away_stats = TeamMatchStats(
            team_id=away_id,
            team_name=away_name,
            score=away_score,
            shots=stats_map[away_id]["shots"],
            shots_on_target=stats_map[away_id]["shots_on_target"],
            xg=away_xg,
            passes=away_p,
            passes_completed=away_pc,
            pass_completion_rate=away_pct,
            yellow_cards=stats_map[away_id]["yellow_cards"],
            red_cards=stats_map[away_id]["red_cards"],
            substitutions=stats_map[away_id]["substitutions"],
            fouls_committed=stats_map[away_id]["fouls_committed"],
            corners=stats_map[away_id]["corners"],
            formation=stats_map[away_id]["formation"],
            possession_pct=None,  # Explicitly unavailable
        )

        notes_parts = []
        if has_shootout:
            notes_parts.append(f"Penalty Shootout: {home_name} {shootout_pens[home_id]} - {shootout_pens[away_id]} {away_name}")
        notes_parts.append("Possession unavailable: pass-count heuristics avoided per architectural specification.")
        notes = " | ".join(notes_parts)

        return MatchStatisticsOut(
            match_id=match_id,
            home_team=home_stats,
            away_team=away_stats,
            has_xg=overall_has_xg,
            possession_available=False,
            notes=notes,
        )


# Global singleton instance
match_statistics_service = MatchStatisticsService()
