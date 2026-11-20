import logging
import math
from typing import Any, Dict, List, Optional, Set, Tuple

from backend.app.schemas.player_analytics import (
    AppearanceStatus,
    PlayerRole,
    PlayerParticipation,
    MatchPlayerListOut,
    PlayerAttackingStats,
    PlayerPassingStats,
    PlayerDefensiveStats,
    PlayerDisciplineStats,
    PlayerGoalkeeperStats,
    PlayerPer90Stats,
    PlayerRatingOut,
    PlayerAnalyticsOut,
    PlayerComparisonOut,
)
from backend.app.schemas.team_analytics import AnalyticsMetric, MetricStatus
from backend.app.services.match_service import match_service, MatchService
from backend.app.services.event_service import event_service, EventService
from backend.app.services.player_rating_service import player_rating_service, PlayerRatingService
from backend.app.services.statsbomb_client import StatsBombResourceNotFoundError

logger = logging.getLogger("football_intelligence.player_analytics_service")


def build_metric(
    metric: str,
    label: str,
    value: Optional[float],
    unit: Optional[str] = None,
    numerator: Optional[float] = None,
    denominator: Optional[float] = None,
    methodology: str = "",
    source_fields: Optional[List[str]] = None,
    status: MetricStatus = MetricStatus.AVAILABLE,
    notes: Optional[str] = None,
) -> AnalyticsMetric:
    """Helper to construct standardized transparent AnalyticsMetric."""
    return AnalyticsMetric(
        metric=metric,
        label=label,
        value=value,
        unit=unit,
        status=status,
        numerator=numerator,
        denominator=denominator,
        methodology=methodology,
        source_fields=source_fields or [],
        notes=notes,
    )


class PlayerAnalyticsService:
    """
    Dedicated analytical service for individual player performance extraction,
    per-90 metrics, role ratings, and comparative analysis.
    """

    def __init__(
        self,
        match_svc: Optional[MatchService] = None,
        event_svc: Optional[EventService] = None,
        rating_svc: Optional[PlayerRatingService] = None,
    ):
        self.match_service = match_svc or match_service
        self.event_service = event_svc or event_service
        self.rating_service = rating_svc or player_rating_service

    # =========================================================================
    # 1. MATCH PLAYER ROSTER & PARTICIPATION EXTRACTION
    # =========================================================================

    def get_match_players(self, match_id: int) -> MatchPlayerListOut:
        """
        Extract complete player rosters with starter/substitute status, playing time,
        and primary role classification for both teams.
        """
        match_obj = self.match_service.get_match_by_id(match_id)
        raw_lineups = self.match_service.get_raw_lineups(match_id)
        events = self.event_service.get_raw_events(match_id)

        # Check if match went to extra time (Period 3 or 4 present)
        max_period = max([e.get("period", 1) for e in events], default=2)
        nominal_full_time_min = 120 if max_period >= 3 else 90

        # Build event count per player
        player_event_counts: Dict[int, int] = {}
        for e in events:
            p_id = e.get("player", {}).get("id")
            if p_id:
                player_event_counts[p_id] = player_event_counts.get(p_id, 0) + 1

        home_id = match_obj.home_team.team_id
        away_id = match_obj.away_team.team_id

        home_players: List[PlayerParticipation] = []
        away_players: List[PlayerParticipation] = []

        for team_lineup in raw_lineups:
            t_id = team_lineup.get("team_id")
            t_name = team_lineup.get("team_name", "Unknown Team")
            is_home = (t_id == home_id)

            for p in team_lineup.get("lineup", []):
                p_id = p.get("player_id")
                if not p_id:
                    continue

                p_name = p.get("player_name", "Unknown Player")
                p_nick = p.get("player_nickname")
                jersey = p.get("jersey_number")
                positions = p.get("positions", [])

                if not positions:
                    # Unused substitute
                    entry = PlayerParticipation(
                        player_id=p_id,
                        player_name=p_name,
                        player_nickname=p_nick,
                        team_id=t_id,
                        team_name=t_name,
                        jersey_number=jersey,
                        position_id=None,
                        position_name="Substitute (Unused)",
                        role=PlayerRole.UNKNOWN,
                        is_starter=False,
                        appearance_status=AppearanceStatus.UNUSED_SUBSTITUTE,
                        minutes_played=0,
                        sub_in_minute=None,
                        sub_out_minute=None,
                        event_count=player_event_counts.get(p_id, 0),
                    )
                else:
                    # Player made an on-pitch appearance
                    first_pos = positions[0]
                    is_starter = (first_pos.get("start_reason") == "Starting XI")
                    app_status = AppearanceStatus.STARTER if is_starter else AppearanceStatus.SUBSTITUTE_USED
                    pos_id = first_pos.get("position_id")
                    pos_name = first_pos.get("position")
                    role = self.rating_service.classify_role(pos_id)

                    # Compute playing time from positional stints
                    total_seconds = 0
                    sub_in_min: Optional[int] = None
                    sub_out_min: Optional[int] = None

                    if not is_starter:
                        # Extract sub on minute
                        f_str = first_pos.get("from", "00:00")
                        sub_in_min = int(f_str.split(":")[0])

                    for pos_item in positions:
                        f_str = pos_item.get("from", "00:00")
                        f_parts = f_str.split(":")
                        f_sec = int(f_parts[0]) * 60 + int(f_parts[1]) if len(f_parts) >= 2 else 0

                        t_str = pos_item.get("to")
                        end_reason = pos_item.get("end_reason", "")
                        if t_str:
                            t_parts = t_str.split(":")
                            t_sec = int(t_parts[0]) * 60 + int(t_parts[1]) if len(t_parts) >= 2 else nominal_full_time_min * 60
                            # If subbed off or sent off
                            if "Substitution - Off" in end_reason or "Player Off" in end_reason:
                                sub_out_min = int(t_parts[0])
                        else:
                            # Ended at final whistle
                            t_sec = nominal_full_time_min * 60

                        total_seconds += max(0, t_sec - f_sec)

                    # Determine playing minutes robustly
                    if is_starter:
                        if sub_out_min is not None:
                            mins_played = min(nominal_full_time_min, max(1, round(total_seconds / 60) if total_seconds > 0 else sub_out_min))
                        else:
                            mins_played = nominal_full_time_min
                    else:
                        if sub_out_min is not None and sub_in_min is not None:
                            mins_played = max(1, sub_out_min - sub_in_min)
                        elif sub_in_min is not None:
                            mins_played = max(1, nominal_full_time_min - sub_in_min)
                        else:
                            mins_played = min(nominal_full_time_min, max(1, round(total_seconds / 60)) if total_seconds > 0 else 1)

                    entry = PlayerParticipation(
                        player_id=p_id,
                        player_name=p_name,
                        player_nickname=p_nick,
                        team_id=t_id,
                        team_name=t_name,
                        jersey_number=jersey,
                        position_id=pos_id,
                        position_name=pos_name,
                        role=role,
                        is_starter=is_starter,
                        appearance_status=app_status,
                        minutes_played=mins_played,
                        sub_in_minute=sub_in_min,
                        sub_out_minute=sub_out_minute if (sub_out_minute := sub_out_min) else None,
                        event_count=player_event_counts.get(p_id, 0),
                    )

                if is_home:
                    home_players.append(entry)
                else:
                    away_players.append(entry)

        # Sort: Starters first (by position), then active subs (by minutes), then unused subs
        def sort_key(p: PlayerParticipation):
            status_order = {
                AppearanceStatus.STARTER: 0,
                AppearanceStatus.SUBSTITUTE_USED: 1,
                AppearanceStatus.UNUSED_SUBSTITUTE: 2,
            }
            return (status_order[p.appearance_status], -(p.minutes_played or 0), p.jersey_number or 99)

        home_players.sort(key=sort_key)
        away_players.sort(key=sort_key)

        metadata = {
            "match_id": match_id,
            "nominal_full_time_minutes": nominal_full_time_min,
            "has_extra_time": (max_period >= 3),
            "total_home_players": len(home_players),
            "total_away_players": len(away_players),
        }

        return MatchPlayerListOut(
            match_id=match_id,
            home_team_id=home_id,
            home_team_name=match_obj.home_team.team_name,
            away_team_id=away_id,
            away_team_name=match_obj.away_team.team_name,
            home_players=home_players,
            away_players=away_players,
            metadata=metadata,
        )

    # =========================================================================
    # 2. INDIVIDUAL PLAYER ANALYTICS PROFILE
    # =========================================================================

    def get_player_analytics(self, match_id: int, player_id: int) -> PlayerAnalyticsOut:
        """
        Compute complete, deterministic player analytics profile across attacking,
        passing, defensive, discipline, goalkeeper, and per-90 metrics.
        """
        roster_out = self.get_match_players(match_id)
        all_players = roster_out.home_players + roster_out.away_players
        part = next((p for p in all_players if p.player_id == player_id), None)

        if not part:
            raise StatsBombResourceNotFoundError(f"Player ID {player_id} was not found in match {match_id} rosters.")

        events = self.event_service.get_raw_events(match_id)
        mins = part.minutes_played

        # Collect player events (excluding Period 5 shootout from normal metrics)
        p_events = []
        p_received_passes = 0
        for e in events:
            if e.get("period", 1) == 5:
                continue  # Segregate shootout kicks from normal regulation/ET stats

            if e.get("player", {}).get("id") == player_id:
                p_events.append(e)

            # Check passes received
            if e.get("type", {}).get("name") == "Pass":
                rec = e.get("pass", {}).get("recipient", {})
                if rec and rec.get("id") == player_id:
                    p_received_passes += 1

        # ---------------------------------------------------------------------
        # Attacking Metrics
        # ---------------------------------------------------------------------
        shots = [e for e in p_events if e.get("type", {}).get("name") == "Shot"]
        total_shots = len(shots)
        goals = 0
        open_play_goals = 0
        penalty_goals = 0
        shots_on_target = 0
        shots_off_target = 0
        blocked_shots = 0
        total_xg = 0.0

        for s in shots:
            s_obj = s.get("shot", {})
            out = s_obj.get("outcome", {}).get("name", "")
            xg_val = float(s_obj.get("statsbomb_xg") or 0.0)
            total_xg += xg_val
            shot_type = s_obj.get("type", {}).get("name", "Open Play")

            if out == "Goal":
                goals += 1
                if shot_type == "Penalty":
                    penalty_goals += 1
                elif shot_type == "Open Play":
                    open_play_goals += 1
            if out in ("Goal", "Saved", "Saved to Post"):
                shots_on_target += 1
            elif out == "Blocked":
                blocked_shots += 1
            else:
                shots_off_target += 1

        # Assists (StatsBomb pass with goal_assist == True)
        assists = len([e for e in p_events if e.get("type", {}).get("name") == "Pass" and e.get("pass", {}).get("goal_assist")])

        # Key passes (shot assist or assisted shot id)
        key_passes = len([e for e in p_events if e.get("type", {}).get("name") == "Pass" and (
            e.get("pass", {}).get("shot_assist") or e.get("pass", {}).get("assisted_shot_id") or e.get("pass", {}).get("goal_assist")
        )])

        # Carries
        carries = [e for e in p_events if e.get("type", {}).get("name") == "Carry"]
        successful_carries = len(carries)
        progressive_carries = 0
        for c in carries:
            loc = c.get("location")
            c_obj = c.get("carry", {})
            end_loc = c_obj.get("end_location")
            if loc and end_loc and len(loc) >= 2 and len(end_loc) >= 2:
                sx, sy = float(loc[0]), float(loc[1])
                ex, ey = float(end_loc[0]), float(end_loc[1])
                # Progressive: moving >= 10 units forward towards goal or into 18-yard box
                dist_start = math.hypot(120.0 - sx, 40.0 - sy)
                dist_end = math.hypot(120.0 - ex, 40.0 - ey)
                if (dist_start - dist_end >= 10.0 and sx >= 36.0) or (ex >= 102.0 and 18.0 <= ey <= 62.0 and sx < 102.0):
                    progressive_carries += 1

        # Crosses & Through balls
        crosses = len([e for e in p_events if e.get("type", {}).get("name") == "Pass" and e.get("pass", {}).get("cross")])
        succ_crosses = len([e for e in p_events if e.get("type", {}).get("name") == "Pass" and e.get("pass", {}).get("cross") and not e.get("pass", {}).get("outcome")])
        through_balls = len([e for e in p_events if e.get("type", {}).get("name") == "Pass" and e.get("pass", {}).get("through_ball")])

        xg_per_shot = round(total_xg / total_shots, 3) if total_shots > 0 else 0.0
        conversion = round((goals / total_shots) * 100.0, 1) if total_shots > 0 else 0.0
        accuracy = round((shots_on_target / total_shots) * 100.0, 1) if total_shots > 0 else 0.0
        goals_diff = round(goals - total_xg, 2)

        attacking_stats = PlayerAttackingStats(
            goals=build_metric("goals", "Total Goals", goals, "goals", methodology="Open play and penalty goals (shootout excluded)"),
            open_play_goals=build_metric("open_play_goals", "Open Play Goals", open_play_goals, "goals", methodology="Goals from open-play shot events"),
            penalty_goals=build_metric("penalty_goals", "Penalty Goals", penalty_goals, "goals", methodology="Goals from match penalty spot-kicks"),
            assists=build_metric("assists", "Assists", assists, "assists", methodology="Passes directly leading to a scored goal (pass.goal_assist)"),
            total_shots=build_metric("total_shots", "Total Shots", total_shots, "shots", methodology="Sum of all shot attempts"),
            shots_on_target=build_metric("shots_on_target", "Shots on Target", shots_on_target, "shots", methodology="Shots resulting in Goal, Saved, or Saved to Post"),
            shots_off_target=build_metric("shots_off_target", "Shots off Target", shots_off_target, "shots", methodology="Shots off target, wayward, or against post"),
            blocked_shots=build_metric("blocked_shots", "Blocked Shots", blocked_shots, "shots", methodology="Shots blocked by opposing outfield defenders"),
            xg=build_metric("xg", "Expected Goals (xG)", round(total_xg, 3), "xG", methodology="Cumulative StatsBomb Expected Goals across shot attempts"),
            xg_per_shot=build_metric("xg_per_shot", "xG per Shot", xg_per_shot, "xG/shot", numerator=round(total_xg, 3), denominator=total_shots, methodology="Total xG / Total Shots"),
            goals_minus_xg=build_metric("goals_minus_xg", "Goals minus xG", goals_diff, "goals", methodology="Actual goals scored minus expected goals (finishing over/underperformance)"),
            shot_conversion_rate=build_metric("shot_conversion_rate", "Shot Conversion Rate", conversion, "%", numerator=goals, denominator=total_shots, methodology="(Goals / Shots) * 100"),
            shot_accuracy_rate=build_metric("shot_accuracy_rate", "Shot Accuracy Rate", accuracy, "%", numerator=shots_on_target, denominator=total_shots, methodology="(Shots on Target / Total Shots) * 100"),
            key_passes=build_metric("key_passes", "Key Passes", key_passes, "passes", methodology="Passes leading directly to a shot attempt (pass.shot_assist)"),
            successful_carries=build_metric("successful_carries", "Successful Carries", successful_carries, "carries", methodology="Total controlled ball carries completed"),
            progressive_carries=build_metric("progressive_carries", "Progressive Carries", progressive_carries, "carries", methodology="Carries advancing ball >= 10 units toward opponent goal center"),
            crosses=build_metric("crosses", "Crosses", crosses, "crosses", methodology="Passes classified as crosses into penalty area"),
            successful_crosses=build_metric("successful_crosses", "Successful Crosses", succ_crosses, "crosses", methodology="Crosses successfully reaching recipient"),
            through_balls=build_metric("through_balls", "Through Balls", through_balls, "passes", methodology="Passes sent into open space behind defensive line"),
        )

        # ---------------------------------------------------------------------
        # Passing Metrics
        # ---------------------------------------------------------------------
        passes = [e for e in p_events if e.get("type", {}).get("name") == "Pass"]
        total_passes = len(passes)
        completed_passes = 0
        forward_passes = 0
        backward_passes = 0
        lateral_passes = 0
        prog_passes = 0
        switches = 0
        final_third_passes = 0
        box_passes = 0

        for p_ev in passes:
            p_obj = p_ev.get("pass", {})
            out = p_obj.get("outcome")
            is_comp = (out is None)
            if is_comp:
                completed_passes += 1

            loc = p_ev.get("location")
            end_loc = p_obj.get("end_location")
            if loc and end_loc and len(loc) >= 2 and len(end_loc) >= 2:
                sx, sy = float(loc[0]), float(loc[1])
                ex, ey = float(end_loc[0]), float(end_loc[1])

                if ex > sx + 0.5:
                    forward_passes += 1
                elif ex < sx - 0.5:
                    backward_passes += 1
                else:
                    lateral_passes += 1

                if is_comp:
                    # Progressive pass: distance advancement >= 10u
                    dist_start = math.hypot(120.0 - sx, 40.0 - sy)
                    dist_end = math.hypot(120.0 - ex, 40.0 - ey)
                    if (dist_start - dist_end >= 10.0 and sx >= 36.0) or (ex >= 102.0 and 18.0 <= ey <= 62.0 and sx < 102.0):
                        prog_passes += 1

                    # Final third entry: pass starts < 80 and ends >= 80
                    if sx < 80.0 and ex >= 80.0:
                        final_third_passes += 1

                    # Penalty box entry
                    if ex >= 102.0 and 18.0 <= ey <= 62.0 and not (sx >= 102.0 and 18.0 <= sy <= 62.0):
                        box_passes += 1

            if p_obj.get("switch") or (loc and end_loc and abs(float(end_loc[1]) - float(loc[1])) >= 35.0):
                switches += 1

        incomplete_passes = total_passes - completed_passes
        pass_acc = round((completed_passes / total_passes) * 100.0, 1) if total_passes > 0 else 0.0

        passing_stats = PlayerPassingStats(
            total_passes=build_metric("total_passes", "Total Passes", total_passes, "passes", methodology="Total pass attempts"),
            completed_passes=build_metric("completed_passes", "Completed Passes", completed_passes, "passes", methodology="Passes successfully received by teammate"),
            incomplete_passes=build_metric("incomplete_passes", "Incomplete Passes", incomplete_passes, "passes", methodology="Passes intercepted, blocked, or out of play"),
            pass_completion_rate=build_metric("pass_completion_rate", "Pass Completion Rate", pass_acc, "%", numerator=completed_passes, denominator=total_passes, methodology="(Completed Passes / Total Passes) * 100"),
            key_passes=build_metric("key_passes", "Key Passes", key_passes, "passes", methodology="Passes directly setting up a shot attempt"),
            progressive_passes=build_metric("progressive_passes", "Progressive Passes", prog_passes, "passes", methodology="Completed passes advancing >= 10 units toward opponent goal"),
            forward_passes=build_metric("forward_passes", "Forward Passes", forward_passes, "passes", methodology="Passes directed toward opponent endline"),
            backward_passes=build_metric("backward_passes", "Backward Passes", backward_passes, "passes", methodology="Passes directed toward own goal"),
            lateral_passes=build_metric("lateral_passes", "Lateral Passes", lateral_passes, "passes", methodology="Square / sideways passes"),
            through_balls=build_metric("through_balls", "Through Balls", through_balls, "passes", methodology="Passes behind the opposition backline into space"),
            crosses=build_metric("crosses", "Crosses", crosses, "crosses", methodology="Crosses into penalty area"),
            switches=build_metric("switches", "Switches of Play", switches, "switches", methodology="Passes traversing >= 35 units of pitch width"),
            passes_into_final_third=build_metric("passes_into_final_third", "Passes into Final Third", final_third_passes, "passes", methodology="Completed passes starting < 80 and ending in attacking third (X >= 80)"),
            passes_into_penalty_area=build_metric("passes_into_penalty_area", "Passes into Penalty Area", box_passes, "passes", methodology="Completed passes into opponent 18-yard penalty area"),
            passes_received=build_metric("passes_received", "Passes Received", p_received_passes, "passes", methodology="Teammate passes successfully intended for and directed to player"),
        )

        # ---------------------------------------------------------------------
        # Defensive Metrics
        # ---------------------------------------------------------------------
        tackles = 0
        succ_tackles = 0
        interceptions = 0
        clearances = 0
        ball_recoveries = 0
        blocks = 0
        pressures = 0
        counterpressures = 0
        ground_contested = 0
        ground_won = 0
        aerial_contested = 0
        aerial_won = 0

        for d_ev in p_events:
            t_name = d_ev.get("type", {}).get("name", "")

            if t_name == "Duel":
                d_type = d_ev.get("duel", {}).get("type", {}).get("name", "")
                d_out = d_ev.get("duel", {}).get("outcome", {}).get("name", "")

                if d_type == "Tackle":
                    tackles += 1
                    if d_out in ("Won", "Success In Play", "Success Out"):
                        succ_tackles += 1
                elif d_type in ("Aerial Lost", "Aerial Won"):
                    aerial_contested += 1
                    if d_type == "Aerial Won" or d_out in ("Won", "Success In Play"):
                        aerial_won += 1
                else:
                    ground_contested += 1
                    if d_out in ("Won", "Success In Play"):
                        ground_won += 1

            elif t_name == "Tackle":
                tackles += 1
                succ_tackles += 1
            elif t_name == "Interception":
                interceptions += 1
            elif t_name == "Clearance":
                clearances += 1
            elif t_name == "Ball Recovery":
                ball_recoveries += 1
            elif t_name == "Block":
                blocks += 1
            elif t_name == "Pressure":
                pressures += 1
                if d_ev.get("counterpress"):
                    counterpressures += 1

        fouls_comm = len([e for e in p_events if e.get("type", {}).get("name") == "Foul Committed"])
        aerial_win_pct = round((aerial_won / aerial_contested) * 100.0, 1) if aerial_contested > 0 else 0.0

        defensive_stats = PlayerDefensiveStats(
            tackles=build_metric("tackles", "Tackles Attempted", tackles, "tackles", methodology="Defensive challenge tackles attempted"),
            successful_tackles=build_metric("successful_tackles", "Successful Tackles", succ_tackles, "tackles", methodology="Tackles resulting in ball regain or stoppage"),
            interceptions=build_metric("interceptions", "Interceptions", interceptions, "interceptions", methodology="Opposition passes cut or disrupted"),
            clearances=build_metric("clearances", "Clearances", clearances, "clearances", methodology="Defensive actions clearing ball out of danger area"),
            ball_recoveries=build_metric("ball_recoveries", "Ball Recoveries", ball_recoveries, "recoveries", methodology="Loose ball regains in open play"),
            blocks=build_metric("blocks", "Blocks", blocks, "blocks", methodology="Passes and shot attempts blocked by player"),
            pressures=build_metric("pressures", "Pressures", pressures, "pressures", methodology="Closing down and applying pressure to opponent in possession"),
            counterpressures=build_metric("counterpressures", "Counterpressures", counterpressures, "pressures", methodology="Pressures initiated within 5s of team losing possession"),
            fouls_committed=build_metric("fouls_committed", "Fouls Committed", fouls_comm, "fouls", methodology="Infringements penalized by match referee"),
            ground_duels_contested=build_metric("ground_duels_contested", "Ground Duels Contested", ground_contested, "duels", methodology="Physical 50-50 ground contests"),
            ground_duels_won=build_metric("ground_duels_won", "Ground Duels Won", ground_won, "duels", methodology="Ground duels won by player"),
            aerial_duels_contested=build_metric("aerial_duels_contested", "Aerial Duels Contested", aerial_contested, "duels", methodology="Contested airborne aerial challenges"),
            aerial_duels_won=build_metric("aerial_duels_won", "Aerial Duels Won", aerial_won, "duels", methodology="Aerial challenges won by player"),
            aerial_duel_win_rate=build_metric("aerial_duel_win_rate", "Aerial Duel Win Rate", aerial_win_pct, "%", numerator=aerial_won, denominator=aerial_contested, methodology="(Aerials Won / Aerials Contested) * 100"),
        )

        # ---------------------------------------------------------------------
        # Discipline Metrics
        # ---------------------------------------------------------------------
        yellow_cards = 0
        second_yellows = 0
        straight_reds = 0
        for f_ev in p_events:
            fc_obj = f_ev.get("foul_committed", {})
            card = fc_obj.get("card", {}).get("name")
            if card == "Yellow Card":
                yellow_cards += 1
            elif card == "Second Yellow":
                second_yellows += 1
            elif card == "Red Card":
                straight_reds += 1

            # Check Bad Behaviour events
            if f_ev.get("type", {}).get("name") == "Bad Behaviour":
                bb_card = f_ev.get("bad_behaviour", {}).get("card", {}).get("name")
                if bb_card == "Yellow Card":
                    yellow_cards += 1
                elif bb_card == "Second Yellow":
                    second_yellows += 1
                elif bb_card == "Red Card":
                    straight_reds += 1

        total_dismissals = second_yellows + straight_reds
        fouls_won = len([e for e in p_events if e.get("type", {}).get("name") == "Foul Won"])
        offsides = len([e for e in p_events if e.get("type", {}).get("name") == "Offside" or e.get("pass", {}).get("outcome", {}).get("name") == "Pass Offside"])

        penalties_conceded = len([e for e in p_events if e.get("foul_committed", {}).get("penalty")])
        penalties_won = len([e for e in p_events if e.get("foul_won", {}).get("penalty")])

        discipline_stats = PlayerDisciplineStats(
            yellow_cards=build_metric("yellow_cards", "Yellow Cards", yellow_cards, "cards", methodology="Official yellow cautions issued by referee"),
            second_yellow_red_cards=build_metric("second_yellow_red_cards", "Second Yellow Red Cards", second_yellows, "cards", methodology="Dismissals resulting from a second yellow card"),
            straight_red_cards=build_metric("straight_red_cards", "Straight Red Cards", straight_reds, "cards", methodology="Direct red card dismissals"),
            total_dismissals=build_metric("total_dismissals", "Total Dismissals", total_dismissals, "cards", methodology="Total match dismissals (Second Yellows + Straight Reds)"),
            fouls_committed=build_metric("fouls_committed", "Fouls Committed", fouls_comm, "fouls", methodology="Fouls penalized by match referee"),
            fouls_won=build_metric("fouls_won", "Fouls Won", fouls_won, "fouls", methodology="Fouls drawn / won from opposition players"),
            offsides=build_metric("offsides", "Offsides", offsides, "offsides", methodology="Offside infractions flagged against player"),
            penalties_conceded=build_metric("penalties_conceded", "Penalties Conceded", penalties_conceded, "penalties", methodology="Fouls committed by player inside penalty box resulting in spot-kick"),
            penalties_won=build_metric("penalties_won", "Penalties Won", penalties_won, "penalties", methodology="Fouls drawn by player resulting in penalty spot-kick awarded"),
        )

        # ---------------------------------------------------------------------
        # Goalkeeper Metrics (Only computed if GK or has goalkeeper events)
        # ---------------------------------------------------------------------
        gk_stats: Optional[PlayerGoalkeeperStats] = None
        gk_events = [e for e in p_events if e.get("type", {}).get("name") == "Goal Keeper"]

        if part.role == PlayerRole.GOALKEEPER or len(gk_events) > 0:
            saves = 0
            shot_goals_conceded = 0
            penalties_saved = 0
            punches = 0
            claims = 0
            sweepers = 0

            for g_ev in gk_events:
                g_obj = g_ev.get("goalkeeper", {})
                g_type = g_obj.get("type", {}).get("name", "")

                if g_type in ("Shot Saved", "Saved to Post", "Saved Twice"):
                    saves += 1
                elif g_type in ("Goal Conceded", "Penalty Conceded"):
                    shot_goals_conceded += 1
                elif g_type == "Penalty Saved":
                    penalties_saved += 1
                elif g_type == "Punch":
                    punches += 1
                elif g_type in ("Collected", "Claim"):
                    claims += 1
                elif g_type == "Keeper Sweeper":
                    sweepers += 1

            # Check own goals conceded by goalkeeper's team while goalkeeper was on the pitch
            own_goals_conceded = len([
                e for e in events
                if e.get("period", 1) != 5
                and e.get("type", {}).get("name") == "Own Goal Against"
                and e.get("team", {}).get("id") == part.team_id
                and (part.sub_in_minute is None or e.get("minute", 0) >= part.sub_in_minute)
                and (part.sub_out_minute is None or e.get("minute", 0) <= part.sub_out_minute)
            ])
            goals_conceded = shot_goals_conceded + own_goals_conceded

            # Opponent shots on target faced = saves + shot goals conceded
            shots_faced = saves + shot_goals_conceded
            save_pct = round((saves / shots_faced) * 100.0, 1) if shots_faced > 0 else 0.0

            # GK pass distribution
            gk_passes = [e for e in p_events if e.get("type", {}).get("name") == "Pass"]
            gk_pass_count = len(gk_passes)
            gk_pass_comp = len([e for e in gk_passes if not e.get("pass", {}).get("outcome")])
            gk_pass_acc = round((gk_pass_comp / gk_pass_count) * 100.0, 1) if gk_pass_count > 0 else 0.0

            gk_stats = PlayerGoalkeeperStats(
                saves=build_metric("saves", "Saves Made", saves, "saves", methodology="Shots on target stopped / saved by goalkeeper"),
                goals_conceded=build_metric("goals_conceded", "Goals Conceded", goals_conceded, "goals", methodology="Goals conceded while goalkeeper was on pitch (open play, penalties, and own goals)"),
                shots_faced_on_target=build_metric("shots_faced_on_target", "Shots Faced on Target", shots_faced, "shots", methodology="Opponent shots on target faced (Saves + Opponent Shot Goals)"),
                save_percentage=build_metric(
                    "save_percentage",
                    "Save Percentage",
                    save_pct if shots_faced > 0 else None,
                    "%",
                    numerator=saves,
                    denominator=shots_faced,
                    status=MetricStatus.AVAILABLE if shots_faced > 0 else MetricStatus.INSUFFICIENT_DATA,
                    methodology="(Saves / Opponent Shots Faced on Target) * 100",
                    notes="No opponent shots on target faced" if shots_faced == 0 else None,
                ),
                penalties_saved=build_metric("penalties_saved", "Penalties Saved", penalties_saved, "saves", methodology="Penalty kicks saved during regular and extra time"),
                punches=build_metric("punches", "Punches", punches, "punches", methodology="Aerial ball clearances executed via punching"),
                claims=build_metric("claims", "Claims & Catches", claims, "claims", methodology="Crosses and aerial balls securely collected"),
                keeper_sweeper_actions=build_metric("keeper_sweeper_actions", "Sweeper Keeper Actions", sweepers, "actions", methodology="Defensive interventions outside the penalty box"),
                distribution_passes=build_metric("distribution_passes", "Distribution Passes", gk_pass_count, "passes", methodology="Passes initiated from open play and goal kicks"),
                distribution_accuracy=build_metric("distribution_accuracy", "Distribution Accuracy", gk_pass_acc, "%", numerator=gk_pass_comp, denominator=gk_pass_count, methodology="(Completed Distribution Passes / Total Distribution Passes) * 100"),
            )

        # ---------------------------------------------------------------------
        # Per-90 Metrics (computed if minutes >= 15)
        # ---------------------------------------------------------------------
        per_90_stats: Optional[PlayerPer90Stats] = None
        if mins > 0:
            reliable = (mins >= 15)

            def calc_per_90(val: float, metric_key: str, label: str, unit: str) -> AnalyticsMetric:
                p90 = round((val / mins) * 90.0, 2)
                return build_metric(
                    metric_key,
                    label,
                    p90,
                    unit,
                    numerator=val,
                    denominator=mins,
                    status=MetricStatus.AVAILABLE if reliable else MetricStatus.PARTIAL,
                    methodology=f"({label} / {mins} minutes played) * 90",
                    notes="Small sample size caveat applies" if not reliable else None,
                )

            per_90_stats = PlayerPer90Stats(
                minutes_basis=mins,
                is_statistically_reliable=reliable,
                goals_per_90=calc_per_90(goals, "goals_per_90", "Goals / 90", "goals/90"),
                assists_per_90=calc_per_90(assists, "assists_per_90", "Assists / 90", "assists/90"),
                shots_per_90=calc_per_90(total_shots, "shots_per_90", "Shots / 90", "shots/90"),
                xg_per_90=calc_per_90(total_xg, "xg_per_90", "xG / 90", "xG/90"),
                key_passes_per_90=calc_per_90(key_passes, "key_passes_per_90", "Key Passes / 90", "passes/90"),
                total_passes_per_90=calc_per_90(total_passes, "total_passes_per_90", "Passes / 90", "passes/90"),
                completed_passes_per_90=calc_per_90(completed_passes, "completed_passes_per_90", "Completed Passes / 90", "passes/90"),
                tackles_per_90=calc_per_90(tackles, "tackles_per_90", "Tackles / 90", "tackles/90"),
                interceptions_per_90=calc_per_90(interceptions, "interceptions_per_90", "Interceptions / 90", "interceptions/90"),
                ball_recoveries_per_90=calc_per_90(ball_recoveries, "ball_recoveries_per_90", "Recoveries / 90", "recoveries/90"),
                pressures_per_90=calc_per_90(pressures, "pressures_per_90", "Pressures / 90", "pressures/90"),
            )

        # ---------------------------------------------------------------------
        # Rating Calculation
        # ---------------------------------------------------------------------
        raw_stats_for_rating = {
            "goals": goals,
            "assists": assists,
            "xg": total_xg,
            "shots_on_target": shots_on_target,
            "shots_off_target": shots_off_target,
            "key_passes": key_passes,
            "total_passes": total_passes,
            "completed_passes": completed_passes,
            "progressive_passes": prog_passes,
            "through_balls": through_balls,
            "passes_into_final_third": final_third_passes,
            "successful_tackles": succ_tackles,
            "interceptions": interceptions,
            "clearances": clearances,
            "ball_recoveries": ball_recoveries,
            "blocks": blocks,
            "pressures": pressures,
            "aerial_duels_won": aerial_won,
            "successful_carries": successful_carries,
            "progressive_carries": progressive_carries,
            "switches": switches,
            "passes_into_penalty_area": box_passes,
            "fouls_committed": fouls_comm,
            "yellow_cards": yellow_cards,
            "total_dismissals": total_dismissals,
            "penalties_conceded": penalties_conceded,
            "saves": gk_stats.saves.value if gk_stats and gk_stats.saves.value else 0,
            "goals_conceded": gk_stats.goals_conceded.value if gk_stats and gk_stats.goals_conceded.value else 0,
            "penalties_saved": gk_stats.penalties_saved.value if gk_stats and gk_stats.penalties_saved.value else 0,
            "claims": gk_stats.claims.value if gk_stats and gk_stats.claims.value else 0,
            "punches": gk_stats.punches.value if gk_stats and gk_stats.punches.value else 0,
            "keeper_sweeper_actions": gk_stats.keeper_sweeper_actions.value if gk_stats and gk_stats.keeper_sweeper_actions.value else 0,
        }

        rating_out = self.rating_service.calculate_rating(
            player_id=player_id,
            player_name=part.player_name,
            role=part.role,
            minutes_played=mins,
            raw_stats=raw_stats_for_rating,
        )

        metadata = {
            "match_id": match_id,
            "player_id": player_id,
            "shootout_excluded": True,
            "minutes_played": mins,
            "appearance_status": part.appearance_status.value,
        }

        return PlayerAnalyticsOut(
            match_id=match_id,
            participation=part,
            attacking=attacking_stats,
            passing=passing_stats,
            defensive=defensive_stats,
            discipline=discipline_stats,
            goalkeeping=gk_stats,
            per_90=per_90_stats,
            rating=rating_out,
            metadata=metadata,
        )

    # =========================================================================
    # 3. PLAYER PERFORMANCE RATING WRAPPER
    # =========================================================================

    def get_player_rating(self, match_id: int, player_id: int) -> PlayerRatingOut:
        """Convenience method returning rating profile directly."""
        profile = self.get_player_analytics(match_id, player_id)
        return profile.rating

    # =========================================================================
    # 4. HEAD-TO-HEAD PLAYER COMPARISON
    # =========================================================================

    def compare_players(
        self,
        match_id: int,
        player_id_1: int,
        player_id_2: int,
    ) -> PlayerComparisonOut:
        """
        Direct head-to-head comparison between two players from the same match.
        Includes normalized 0-100 radar metrics and role compatibility notes.
        """
        p1 = self.get_player_analytics(match_id, player_id_1)
        p2 = self.get_player_analytics(match_id, player_id_2)

        # Check role compatibility
        is_p1_gk = (p1.participation.role == PlayerRole.GOALKEEPER)
        is_p2_gk = (p2.participation.role == PlayerRole.GOALKEEPER)
        is_compatible = (is_p1_gk == is_p2_gk)

        compatibility_note: Optional[str] = None
        if not is_compatible:
            compatibility_note = "Comparing a Goalkeeper with an Outfield player. Positional tasks and statistical profiles differ fundamentally."
        elif abs(p1.participation.minutes_played - p2.participation.minutes_played) >= 45:
            compatibility_note = (
                f"Significant playing time difference: {p1.participation.player_name} ({p1.participation.minutes_played}m) vs "
                f"{p2.participation.player_name} ({p2.participation.minutes_played}m). Per-90 comparisons are recommended."
            )

        # Construct normalized 0-100 radar metrics for compatible comparison visualization
        def norm(val1: float, val2: float, max_benchmark: float) -> Tuple[float, float]:
            s1 = min(100.0, max(0.0, (val1 / max_benchmark) * 100.0))
            s2 = min(100.0, max(0.0, (val2 / max_benchmark) * 100.0))
            return round(s1, 1), round(s2, 1)

        radar_metrics: List[Dict[str, Any]] = []

        if is_p1_gk and is_p2_gk:
            # Goalkeeper-specific radar
            s1_save_pct = p1.goalkeeping.save_percentage.value or 0.0 if p1.goalkeeping else 0.0
            s2_save_pct = p2.goalkeeping.save_percentage.value or 0.0 if p2.goalkeeping else 0.0
            r_sp_1, r_sp_2 = norm(s1_save_pct, s2_save_pct, 100.0)

            s1_saves = p1.goalkeeping.saves.value or 0.0 if p1.goalkeeping else 0.0
            s2_saves = p2.goalkeeping.saves.value or 0.0 if p2.goalkeeping else 0.0
            r_sv_1, r_sv_2 = norm(s1_saves, s2_saves, 6.0)

            s1_acc = p1.passing.pass_completion_rate.value or 0.0
            s2_acc = p2.passing.pass_completion_rate.value or 0.0
            r_acc_1, r_acc_2 = norm(s1_acc, s2_acc, 100.0)

            radar_metrics = [
                {
                    "metric": "Save %",
                    "label": "Save %",
                    "player_1_norm": r_sp_1,
                    "player_2_norm": r_sp_2,
                    "player_1_raw": s1_save_pct,
                    "player_2_raw": s2_save_pct,
                    "p1": r_sp_1,
                    "p2": r_sp_2,
                    "raw1": s1_save_pct,
                    "raw2": s2_save_pct,
                    "unit": "%",
                },
                {
                    "metric": "Saves",
                    "label": "Saves Made",
                    "player_1_norm": r_sv_1,
                    "player_2_norm": r_sv_2,
                    "player_1_raw": s1_saves,
                    "player_2_raw": s2_saves,
                    "p1": r_sv_1,
                    "p2": r_sv_2,
                    "raw1": s1_saves,
                    "raw2": s2_saves,
                    "unit": "saves",
                },
                {
                    "metric": "Pass Acc",
                    "label": "Pass Accuracy",
                    "player_1_norm": r_acc_1,
                    "player_2_norm": r_acc_2,
                    "player_1_raw": s1_acc,
                    "player_2_raw": s2_acc,
                    "p1": r_acc_1,
                    "p2": r_acc_2,
                    "raw1": s1_acc,
                    "raw2": s2_acc,
                    "unit": "%",
                },
            ]
        else:
            # Outfield players radar
            p1_acc = p1.passing.pass_completion_rate.value or 0.0
            p2_acc = p2.passing.pass_completion_rate.value or 0.0
            r_acc_1, r_acc_2 = norm(p1_acc, p2_acc, 100.0)

            p1_pass = p1.passing.completed_passes.value or 0.0
            p2_pass = p2.passing.completed_passes.value or 0.0
            r_pass_1, r_pass_2 = norm(p1_pass, p2_pass, 60.0)

            p1_prog = p1.passing.progressive_passes.value or 0.0
            p2_prog = p2.passing.progressive_passes.value or 0.0
            r_prog_1, r_prog_2 = norm(p1_prog, p2_prog, 10.0)

            p1_tkl = p1.defensive.successful_tackles.value or 0.0
            p2_tkl = p2.defensive.successful_tackles.value or 0.0
            r_tkl_1, r_tkl_2 = norm(p1_tkl, p2_tkl, 5.0)

            p1_int = p1.defensive.interceptions.value or 0.0
            p2_int = p2.defensive.interceptions.value or 0.0
            r_int_1, r_int_2 = norm(p1_int, p2_int, 4.0)

            p1_rec = p1.defensive.ball_recoveries.value or 0.0
            p2_rec = p2.defensive.ball_recoveries.value or 0.0
            r_rec_1, r_rec_2 = norm(p1_rec, p2_rec, 10.0)

            p1_key = p1.attacking.key_passes.value or 0.0
            p2_key = p2.attacking.key_passes.value or 0.0
            r_key_1, r_key_2 = norm(p1_key, p2_key, 4.0)

            p1_xg = p1.attacking.xg.value or 0.0
            p2_xg = p2.attacking.xg.value or 0.0
            r_xg_1, r_xg_2 = norm(p1_xg, p2_xg, 0.8)

            radar_metrics = [
                {
                    "metric": "Pass Acc",
                    "label": "Pass Accuracy %",
                    "player_1_norm": r_acc_1,
                    "player_2_norm": r_acc_2,
                    "player_1_raw": p1_acc,
                    "player_2_raw": p2_acc,
                    "p1": r_acc_1,
                    "p2": r_acc_2,
                    "raw1": p1_acc,
                    "raw2": p2_acc,
                    "unit": "%",
                },
                {
                    "metric": "Pass Vol",
                    "label": "Completed Passes",
                    "player_1_norm": r_pass_1,
                    "player_2_norm": r_pass_2,
                    "player_1_raw": p1_pass,
                    "player_2_raw": p2_pass,
                    "p1": r_pass_1,
                    "p2": r_pass_2,
                    "raw1": p1_pass,
                    "raw2": p2_pass,
                    "unit": "passes",
                },
                {
                    "metric": "Prog Passes",
                    "label": "Prog. Passes",
                    "player_1_norm": r_prog_1,
                    "player_2_norm": r_prog_2,
                    "player_1_raw": p1_prog,
                    "player_2_raw": p2_prog,
                    "p1": r_prog_1,
                    "p2": r_prog_2,
                    "raw1": p1_prog,
                    "raw2": p2_prog,
                    "unit": "passes",
                },
                {
                    "metric": "Key Passes",
                    "label": "Key Passes",
                    "player_1_norm": r_key_1,
                    "player_2_norm": r_key_2,
                    "player_1_raw": p1_key,
                    "player_2_raw": p2_key,
                    "p1": r_key_1,
                    "p2": r_key_2,
                    "raw1": p1_key,
                    "raw2": p2_key,
                    "unit": "passes",
                },
                {
                    "metric": "xG Threat",
                    "label": "xG Threat",
                    "player_1_norm": r_xg_1,
                    "player_2_norm": r_xg_2,
                    "player_1_raw": round(p1_xg, 2),
                    "player_2_raw": round(p2_xg, 2),
                    "p1": r_xg_1,
                    "p2": r_xg_2,
                    "raw1": round(p1_xg, 2),
                    "raw2": round(p2_xg, 2),
                    "unit": "xG",
                },
                {
                    "metric": "Tackles",
                    "label": "Tackles Won",
                    "player_1_norm": r_tkl_1,
                    "player_2_norm": r_tkl_2,
                    "player_1_raw": p1_tkl,
                    "player_2_raw": p2_tkl,
                    "p1": r_tkl_1,
                    "p2": r_tkl_2,
                    "raw1": p1_tkl,
                    "raw2": p2_tkl,
                    "unit": "tackles",
                },
                {
                    "metric": "Intercepts",
                    "label": "Interceptions",
                    "player_1_norm": r_int_1,
                    "player_2_norm": r_int_2,
                    "player_1_raw": p1_int,
                    "player_2_raw": p2_int,
                    "p1": r_int_1,
                    "p2": r_int_2,
                    "raw1": p1_int,
                    "raw2": p2_int,
                    "unit": "interceptions",
                },
                {
                    "metric": "Recoveries",
                    "label": "Ball Recoveries",
                    "player_1_norm": r_rec_1,
                    "player_2_norm": r_rec_2,
                    "player_1_raw": p1_rec,
                    "player_2_raw": p2_rec,
                    "p1": r_rec_1,
                    "p2": r_rec_2,
                    "raw1": p1_rec,
                    "raw2": p2_rec,
                    "unit": "recoveries",
                },
            ]

        metadata = {
            "match_id": match_id,
            "player_id_1": player_id_1,
            "player_id_2": player_id_2,
            "is_compatible_roles": is_compatible,
        }

        return PlayerComparisonOut(
            match_id=match_id,
            player_1=p1,
            player_2=p2,
            is_compatible_roles=is_compatible,
            compatibility_note=compatibility_note,
            radar_metrics=radar_metrics,
            metadata=metadata,
        )


player_analytics_service = PlayerAnalyticsService()
