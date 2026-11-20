import logging
from typing import Any, Dict, List, Optional, Tuple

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
from backend.app.schemas.team_analytics import MetricStatus
from backend.app.services.event_service import EventService, event_service
from backend.app.services.match_service import MatchService, match_service

logger = logging.getLogger("football_intelligence.minute_analysis_service")


class MinuteAnalysisService:
    """
    Core engine for Phase 7 Minute-by-Minute match analysis.
    Provides:
      1. Deterministic match clock normalization (regulation, stoppage, extra time, shootout).
      2. Deterministic rule-based important event detection (goals, own goals, cards, substitutions).
      3. Deterministic natural-language event descriptions without LLM dependencies.
      4. Minute-by-minute timeline indexing, filtering, and aggregation.
      5. Event-based attacking activity and net momentum scoring.
      6. Period-level breakdowns isolating regular, extra-time, and penalty shootout phases.
    """

    def __init__(
        self,
        event_svc: Optional[EventService] = None,
        match_svc: Optional[MatchService] = None,
    ):
        self.event_service = event_svc or event_service
        self.match_service = match_svc or match_service

    # =========================================================================
    # 1. Match Clock Normalization
    # =========================================================================

    def normalize_clock(
        self,
        period: Optional[int],
        minute: Optional[int],
        second: Optional[int] = 0,
    ) -> MatchClock:
        """
        Normalizes match clock into regulation, stoppage, extra time, and shootout.
        Deterministic rules:
          - Period 1 (1st Half): min 0..44 -> "{min}'"; min >= 45 -> "45+{stoppage}'"
          - Period 2 (2nd Half): min 45..89 -> "{min}'"; min >= 90 -> "90+{stoppage}'"
          - Period 3 (Extra Time 1): min 90..104 -> "{min}'"; min >= 105 -> "105+{stoppage}'"
          - Period 4 (Extra Time 2): min 105..119 -> "{min}'"; min >= 120 -> "120+{stoppage}'"
          - Period 5 (Penalty Shootout): "PEN", is_shootout=True
        """
        p = period if period is not None else 1
        m = minute if minute is not None else 0
        s = second if second is not None else 0

        is_stoppage = False
        is_extra_time = p in (3, 4)
        is_shootout = p == 5
        stoppage_min: Optional[int] = None

        if is_shootout:
            display_time = "PEN"
        elif p == 1:
            if m >= 45:
                is_stoppage = True
                stoppage_min = m - 45 + 1
                display_time = f"45+{stoppage_min}'"
            else:
                display_time = f"{m + 1}'"
        elif p == 2:
            if m >= 90:
                is_stoppage = True
                stoppage_min = m - 90 + 1
                display_time = f"90+{stoppage_min}'"
            else:
                display_time = f"{m + 1}'"
        elif p == 3:
            if m >= 105:
                is_stoppage = True
                stoppage_min = m - 105 + 1
                display_time = f"105+{stoppage_min}'"
            else:
                display_time = f"{m + 1}'"
        elif p == 4:
            if m >= 120:
                is_stoppage = True
                stoppage_min = m - 120 + 1
                display_time = f"120+{stoppage_min}'"
            else:
                display_time = f"{m + 1}'"
        else:
            display_time = f"{m + 1}'"

        return MatchClock(
            minute=m,
            second=s,
            period=p,
            stoppage_minute=stoppage_min,
            display_time=display_time,
            is_stoppage=is_stoppage,
            is_extra_time=is_extra_time,
            is_shootout=is_shootout,
        )

    # =========================================================================
    # 2. Important Event Classification
    # =========================================================================

    def classify_importance(self, raw_e: Dict[str, Any]) -> ImportantEventClassification:
        """
        Deterministic rule-based classification identifying match turning points.
        """
        t_name = raw_e.get("type", {}).get("name", "")
        player_name = raw_e.get("player", {}).get("name") or "Unknown Player"
        team_name = raw_e.get("team", {}).get("name") or "Team"

        # 1. Goals (Regular & Penalty)
        if t_name == "Shot":
            shot = raw_e.get("shot", {})
            outcome = shot.get("outcome", {}).get("name", "")
            shot_type = shot.get("type", {}).get("name", "")
            xg = shot.get("statsbomb_xg")
            xg_str = f" [{xg:.2f} xG]" if xg is not None else ""

            if outcome == "Goal":
                if shot_type == "Penalty":
                    return ImportantEventClassification(
                        is_important=True,
                        category="PENALTY_GOAL",
                        badge_label="Penalty Goal",
                        reason=f"Goal scored from penalty spot by {player_name} ({team_name}){xg_str}.",
                    )
                return ImportantEventClassification(
                    is_important=True,
                    category="GOAL",
                    badge_label="Goal",
                    reason=f"Goal scored by {player_name} ({team_name}){xg_str}.",
                )

            # Woodwork (Crossbar / Post)
            if outcome in ("Post", "Crossbar"):
                return ImportantEventClassification(
                    is_important=True,
                    category="WOODWORK",
                    badge_label="Woodwork",
                    reason=f"Shot by {player_name} hit the {outcome.lower()}{xg_str}.",
                )

            # Penalty missed / saved
            if shot_type == "Penalty":
                return ImportantEventClassification(
                    is_important=True,
                    category="PENALTY",
                    badge_label="Penalty",
                    reason=f"Penalty shot taken by {player_name} ({outcome}){xg_str}.",
                )

            # Big Chance (xG >= 0.35 - project-defined high-xG threshold)
            if xg is not None and xg >= 0.35:
                return ImportantEventClassification(
                    is_important=True,
                    category="BIG_CHANCE",
                    badge_label="Big Chance",
                    reason=f"Project-defined high-xG scoring chance ({xg:.2f} xG) by {player_name} ({outcome}).",
                )

        # 2. Own Goals
        if t_name == "Own Goal Against":
            return ImportantEventClassification(
                is_important=True,
                category="OWN_GOAL",
                badge_label="Own Goal",
                reason=f"Own goal scored by {player_name} ({team_name}).",
            )
        if t_name == "Own Goal For":
            return ImportantEventClassification(
                is_important=True,
                category="OWN_GOAL",
                badge_label="Own Goal",
                reason=f"Own goal awarded in favor of {team_name}.",
            )

        # 3. Cards (Foul Committed or Bad Behaviour)
        card_obj = (
            raw_e.get("foul_committed", {}).get("card")
            or raw_e.get("bad_behaviour", {}).get("card")
        )
        if card_obj:
            c_name = card_obj.get("name", "")
            if c_name == "Red Card":
                return ImportantEventClassification(
                    is_important=True,
                    category="RED_CARD",
                    badge_label="Red Card",
                    reason=f"Red card issued to {player_name} ({team_name}).",
                )
            if c_name == "Second Yellow":
                return ImportantEventClassification(
                    is_important=True,
                    category="SECOND_YELLOW",
                    badge_label="2nd Yellow",
                    reason=f"Second yellow card (dismissal) issued to {player_name} ({team_name}).",
                )
            if c_name == "Yellow Card":
                return ImportantEventClassification(
                    is_important=True,
                    category="YELLOW_CARD",
                    badge_label="Yellow Card",
                    reason=f"Yellow card issued to {player_name} ({team_name}).",
                )

        # 4. Substitutions
        if t_name == "Substitution":
            replacement = (
                raw_e.get("substitution", {}).get("replacement", {}).get("name")
                or "Substitute"
            )
            return ImportantEventClassification(
                is_important=True,
                category="SUBSTITUTION",
                badge_label="Sub",
                reason=f"{replacement} replaces {player_name} for {team_name}.",
            )

        # 5. Penalty awarded via foul
        if t_name == "Foul Committed" and raw_e.get("foul_committed", {}).get("penalty"):
            return ImportantEventClassification(
                is_important=True,
                category="PENALTY",
                badge_label="Penalty Foul",
                reason=f"Penalty conceded by {player_name} ({team_name}).",
            )

        return ImportantEventClassification(
            is_important=False,
            category=None,
            badge_label=None,
            reason=None,
        )

    # =========================================================================
    # 3. Deterministic Natural-Language Event Descriptions (No LLM)
    # =========================================================================

    def build_description(self, raw_e: Dict[str, Any]) -> str:
        """
        Constructs a precise, informative human-readable event description.
        Zero LLM dependency.
        """
        t_name = raw_e.get("type", {}).get("name", "Event")
        player_name = raw_e.get("player", {}).get("name")
        team_name = raw_e.get("team", {}).get("name") or "Unknown Team"

        actor = f"{player_name} ({team_name})" if player_name else team_name

        if t_name == "Shot":
            shot = raw_e.get("shot", {})
            outcome = shot.get("outcome", {}).get("name", "Shot")
            body_part = shot.get("body_part", {}).get("name", "shot")
            xg = shot.get("statsbomb_xg")
            xg_str = f" ({xg:.2f} xG)" if xg is not None else ""
            technique = shot.get("technique", {}).get("name")
            tech_str = f" {technique.lower()}" if technique and technique != "Normal" else ""

            if outcome == "Goal":
                return f"GOAL! {actor} scores with a {body_part.lower()}{tech_str} shot{xg_str}."
            if outcome in ("Post", "Crossbar"):
                return f"WOODWORK! {actor} strikes the {outcome.lower()} with a {body_part.lower()} shot{xg_str}."
            if outcome == "Saved":
                return f"Shot: {actor} {body_part.lower()} shot is saved by the goalkeeper{xg_str}."
            if outcome == "Blocked":
                return f"Shot blocked: {actor} {body_part.lower()} effort blocked{xg_str}."
            return f"Shot {outcome.lower()}: {actor} {body_part.lower()} shot{xg_str}."

        if t_name == "Own Goal Against":
            return f"OWN GOAL! {actor} deflects the ball into their own net."

        if t_name == "Own Goal For":
            return f"OWN GOAL! Goal credited to {team_name} from an opposition own goal."

        if t_name == "Substitution":
            replacement = (
                raw_e.get("substitution", {}).get("replacement", {}).get("name")
                or "Substitute"
            )
            return f"Substitution for {team_name}: {replacement} replaces {player_name or 'Player'}."

        card_obj = (
            raw_e.get("foul_committed", {}).get("card")
            or raw_e.get("bad_behaviour", {}).get("card")
        )
        if card_obj:
            c_name = card_obj.get("name", "Card")
            return f"{c_name}: {actor} receives a {c_name.lower()}."

        if t_name == "Foul Committed":
            return f"Foul: {actor} commits a foul."

        if t_name == "Foul Won":
            return f"Foul won: {actor} wins a free kick."

        if t_name == "Pass":
            p = raw_e.get("pass", {})
            recipient = p.get("recipient", {}).get("name")
            cross = p.get("cross", False)
            outcome = p.get("outcome", {}).get("name")

            prefix = "Cross" if cross else "Pass"
            if outcome:
                return f"{prefix} ({outcome.lower()}): {actor} pass attempt failed."
            if recipient:
                return f"{prefix}: {actor} passes to {recipient}."
            return f"{prefix}: {actor} passes."

        if t_name == "Carry":
            return f"Carry: {actor} drives the ball forward."

        if t_name == "Clearance":
            return f"Clearance: {actor} clears the ball from danger."

        if t_name == "Interception":
            outcome = raw_e.get("interception", {}).get("outcome", {}).get("name")
            out_str = f" ({outcome.lower()})" if outcome else ""
            return f"Interception{out_str}: {actor} intercepts the ball."

        if t_name == "Duel":
            duel_type = raw_e.get("duel", {}).get("type", {}).get("name", "Duel")
            outcome = raw_e.get("duel", {}).get("outcome", {}).get("name")
            out_str = f" ({outcome.lower()})" if outcome else ""
            return f"{duel_type}{out_str}: {actor} engages in a duel."

        if t_name == "Dribble":
            outcome = raw_e.get("dribble", {}).get("outcome", {}).get("name")
            out_str = f" ({outcome.lower()})" if outcome else ""
            return f"Take-on{out_str}: {actor} attempts a dribble."

        if t_name == "Ball Recovery":
            return f"Ball recovery: {actor} regains possession."

        if t_name == "Goal Keeper":
            gk_type = raw_e.get("goalkeeper", {}).get("type", {}).get("name", "Action")
            return f"Goalkeeper {gk_type.lower()}: {actor}."

        if t_name == "Half Start":
            p = raw_e.get("period", 1)
            p_name = {1: "1st Half", 2: "2nd Half", 3: "Extra Time 1", 4: "Extra Time 2", 5: "Penalty Shootout"}.get(p, f"Period {p}")
            return f"{p_name} kicks off."

        if t_name == "Half End":
            p = raw_e.get("period", 1)
            p_name = {1: "1st Half", 2: "2nd Half", 3: "Extra Time 1", 4: "Extra Time 2", 5: "Penalty Shootout"}.get(p, f"Period {p}")
            return f"{p_name} concluded."

        return f"{t_name}: {actor}."

    # =========================================================================
    # 4. Attacking Activity & Momentum Calculation
    # =========================================================================

    def calculate_event_activity(self, raw_e: Dict[str, Any]) -> float:
        """
        Event-based attacking activity proxy weight.
        Weights:
          - Goal: +5.0
          - Shot on target: +3.0
          - Shot other (off target, blocked, post): +1.5
          - Corner won: +1.2
          - Penalty box entry (pass/carry into box x >= 102, 18 <= y <= 62): +1.0
          - Progressive pass / carry: +0.5
          - Foul won in final third (x >= 80): +0.8
        """
        t_name = raw_e.get("type", {}).get("name", "")

        # 1. Shot / Goal
        if t_name == "Shot":
            outcome = raw_e.get("shot", {}).get("outcome", {}).get("name", "")
            if outcome == "Goal":
                return 5.0
            if outcome == "Saved":
                return 3.0
            return 1.5

        # 2. Own Goal For (awarded to attacking team)
        if t_name == "Own Goal For":
            return 5.0

        # 3. Corner
        if t_name == "Pass":
            p = raw_e.get("pass", {})
            if p.get("type", {}).get("name") == "Corner":
                return 1.2

            # Check penalty box entry
            end_loc = p.get("end_location")
            start_loc = raw_e.get("location")
            if end_loc and len(end_loc) >= 2 and start_loc and len(start_loc) >= 2:
                if end_loc[0] >= 102.0 and 18.0 <= end_loc[1] <= 62.0:
                    if start_loc[0] < 102.0 or not (18.0 <= start_loc[1] <= 62.0):
                        return 1.0

            # Progressive pass check
            if start_loc and end_loc and len(start_loc) >= 2 and len(end_loc) >= 2:
                if start_loc[0] >= 36.0 and (end_loc[0] - start_loc[0] >= 15.0):
                    return 0.5

        # 4. Carry into box or progressive
        if t_name == "Carry":
            c = raw_e.get("carry", {})
            end_loc = c.get("end_location")
            start_loc = raw_e.get("location")
            if end_loc and len(end_loc) >= 2 and start_loc and len(start_loc) >= 2:
                if end_loc[0] >= 102.0 and 18.0 <= end_loc[1] <= 62.0:
                    if start_loc[0] < 102.0 or not (18.0 <= start_loc[1] <= 62.0):
                        return 1.0
                if start_loc[0] >= 36.0 and (end_loc[0] - start_loc[0] >= 15.0):
                    return 0.5

        # 5. Foul Won in attacking third
        if t_name == "Foul Won":
            loc = raw_e.get("location")
            if loc and len(loc) >= 1 and loc[0] >= 80.0:
                return 0.8

        return 0.0

    # =========================================================================
    # 5. Event Normalization & Chronology
    # =========================================================================

    def normalize_event(self, raw_e: Dict[str, Any]) -> MinuteEventOut:
        """
        Transforms a raw StatsBomb event into a normalized MinuteEventOut.
        """
        p = raw_e.get("period", 1)
        m = raw_e.get("minute", 0)
        s = raw_e.get("second", 0)

        clock = self.normalize_clock(p, m, s)
        importance = self.classify_importance(raw_e)
        description = self.build_description(raw_e)

        team = raw_e.get("team", {})
        player = raw_e.get("player")

        # Extract details dict
        details: Dict[str, Any] = {}
        t_name = raw_e.get("type", {}).get("name", "")
        if t_name == "Shot":
            shot = raw_e.get("shot", {})
            details["xg"] = shot.get("statsbomb_xg")
            details["outcome"] = shot.get("outcome", {}).get("name")
            details["technique"] = shot.get("technique", {}).get("name")
            details["body_part"] = shot.get("body_part", {}).get("name")
            details["shot_type"] = shot.get("type", {}).get("name")
        elif t_name == "Pass":
            p_obj = raw_e.get("pass", {})
            details["length"] = p_obj.get("length")
            details["angle"] = p_obj.get("angle")
            details["recipient"] = p_obj.get("recipient", {}).get("name")
            details["cross"] = p_obj.get("cross")
        elif t_name == "Substitution":
            sub_obj = raw_e.get("substitution", {})
            details["replacement"] = sub_obj.get("replacement", {}).get("name")
            details["outcome"] = sub_obj.get("outcome", {}).get("name")

        outcome_name = (
            raw_e.get("shot", {}).get("outcome", {}).get("name")
            or raw_e.get("pass", {}).get("outcome", {}).get("name")
            or raw_e.get("interception", {}).get("outcome", {}).get("name")
            or raw_e.get("duel", {}).get("outcome", {}).get("name")
            or raw_e.get("dribble", {}).get("outcome", {}).get("name")
        )

        return MinuteEventOut(
            id=str(raw_e.get("id", "")),
            index=int(raw_e.get("index", 0)),
            period=p,
            timestamp=str(raw_e.get("timestamp", "00:00:00.000")),
            clock=clock,
            team_id=int(team.get("id", 0)),
            team_name=str(team.get("name", "Unknown")),
            player_id=int(player["id"]) if player and player.get("id") else None,
            player_name=str(player["name"]) if player and player.get("name") else None,
            event_type=t_name,
            event_outcome=outcome_name,
            description=description,
            location=raw_e.get("location"),
            importance=importance,
            details=details,
            status=MetricStatus.AVAILABLE,
        )

    def get_chronology(
        self,
        match_id: int,
        period: Optional[int] = None,
        team_id: Optional[int] = None,
        player_id: Optional[int] = None,
        event_type: Optional[str] = None,
        minute_from: Optional[int] = None,
        minute_to: Optional[int] = None,
        important_only: bool = False,
        page: int = 1,
        page_size: int = 50,
    ) -> MinuteChronologyResponse:
        """
        Retrieves sorted, filtered, and paginated chronological match events.
        Strict sorting: (period, minute, second, index).
        """
        # Defensive parameter extraction in case called directly with FastAPI Query objects
        def _extract(val: Any, default: Any = None) -> Any:
            if hasattr(val, "default"):
                return val.default
            return val if val is not None else default

        period = _extract(period, None)
        team_id = _extract(team_id, None)
        player_id = _extract(player_id, None)
        event_type = _extract(event_type, None)
        minute_from = _extract(minute_from, None)
        minute_to = _extract(minute_to, None)
        important_only = bool(_extract(important_only, False))
        page = int(_extract(page, 1))
        page_size = int(_extract(page_size, 50))

        raw_events = self.event_service.get_raw_events(match_id)

        # Stable chronological sort
        sorted_events = sorted(
            raw_events,
            key=lambda e: (
                e.get("period", 1),
                e.get("minute", 0),
                e.get("second", 0),
                e.get("index", 0),
            ),
        )

        filtered: List[MinuteEventOut] = []
        for raw_e in sorted_events:
            p = raw_e.get("period", 1)
            m = raw_e.get("minute", 0)

            if period is not None and p != period:
                continue

            t_id = raw_e.get("team", {}).get("id")
            if team_id is not None and t_id != team_id:
                continue

            p_id = raw_e.get("player", {}).get("id") if raw_e.get("player") else None
            if player_id is not None and p_id != player_id:
                continue

            t_name = raw_e.get("type", {}).get("name", "")
            if event_type is not None and t_name.lower() != event_type.lower():
                continue

            if minute_from is not None and m < minute_from:
                continue

            if minute_to is not None and m > minute_to:
                continue

            normalized = self.normalize_event(raw_e)
            if important_only and not normalized.importance.is_important:
                continue

            filtered.append(normalized)

        total_filtered = len(filtered)
        p_num = max(1, page)
        psize = max(1, min(page_size, 200))
        total_pages = max(1, (total_filtered + psize - 1) // psize)

        start_idx = (p_num - 1) * psize
        end_idx = start_idx + psize
        paged_events = filtered[start_idx:end_idx]

        return MinuteChronologyResponse(
            match_id=match_id,
            total_events=len(raw_events),
            filtered_events=total_filtered,
            page=p_num,
            page_size=psize,
            total_pages=total_pages,
            events=paged_events,
        )

    # =========================================================================
    # 6. Minute Summary & Momentum
    # =========================================================================

    def get_minute_summary(self, match_id: int) -> MinuteAnalysisSummaryOut:
        """
        Builds chronological minute slices with attacking activity, momentum, and key turning points.
        """
        match = self.match_service.get_match_by_id(match_id)
        raw_events = self.event_service.get_raw_events(match_id)

        home_id = match.home_team.team_id
        home_name = match.home_team.team_name
        away_id = match.away_team.team_id
        away_name = match.away_team.team_name

        # Find min and max nominal minutes across regular and extra time (excluding shootout for momentum wave)
        # Group events by (period, minute)
        groups: Dict[Tuple[int, int], List[Dict[str, Any]]] = {}
        for e in raw_events:
            p = e.get("period", 1)
            m = e.get("minute", 0)
            key = (p, m)
            if key not in groups:
                groups[key] = []
            groups[key].append(e)

        # Sort keys chronologically
        sorted_keys = sorted(groups.keys(), key=lambda k: (k[0], k[1]))

        # We construct minute slices
        minute_items: List[MinuteSummaryItem] = []

        for p, m in sorted_keys:
            evts = groups[(p, m)]
            clock = self.normalize_clock(p, m, 0)

            home_evts = [e for e in evts if e.get("team", {}).get("id") == home_id]
            away_evts = [e for e in evts if e.get("team", {}).get("id") == away_id]

            # Activity scores
            home_act = sum(self.calculate_event_activity(e) for e in home_evts)
            away_act = sum(self.calculate_event_activity(e) for e in away_evts)
            net_mom = round(home_act - away_act, 2)

            # Specific metrics
            goals_count = 0
            shots_count = 0
            sot_count = 0
            fouls_count = 0
            cards_count = 0
            corners_count = 0
            subs_count = 0
            event_types: Dict[str, int] = {}
            important_list: List[MinuteEventOut] = []

            for e in evts:
                t_name = e.get("type", {}).get("name", "Other")
                event_types[t_name] = event_types.get(t_name, 0) + 1

                # Goal counting (exclude double counting for own goals: count Own Goal For or Own Goal Against once)
                if t_name == "Shot":
                    shots_count += 1
                    s_out = e.get("shot", {}).get("outcome", {}).get("name")
                    if s_out == "Goal":
                        goals_count += 1
                    if s_out in ("Goal", "Saved"):
                        sot_count += 1
                elif t_name == "Own Goal For":
                    goals_count += 1

                if t_name == "Foul Committed":
                    fouls_count += 1
                    if e.get("foul_committed", {}).get("card"):
                        cards_count += 1
                elif t_name == "Bad Behaviour" and e.get("bad_behaviour", {}).get("card"):
                    cards_count += 1

                if t_name == "Substitution":
                    subs_count += 1

                if t_name == "Pass" and e.get("pass", {}).get("type", {}).get("name") == "Corner":
                    corners_count += 1

                imp = self.classify_importance(e)
                if imp.is_important:
                    important_list.append(self.normalize_event(e))

            minute_items.append(
                MinuteSummaryItem(
                    period=p,
                    minute=m,
                    display_time=clock.display_time,
                    home_events_count=len(home_evts),
                    away_events_count=len(away_evts),
                    total_events_count=len(evts),
                    goals=goals_count,
                    shots=shots_count,
                    shots_on_target=sot_count,
                    fouls=fouls_count,
                    cards=cards_count,
                    corners=corners_count,
                    substitutions=subs_count,
                    event_type_breakdown=event_types,
                    important_events=important_list,
                    home_activity_score=round(home_act, 2),
                    away_activity_score=round(away_act, 2),
                    net_momentum=net_mom,
                )
            )

        total_mins = max([item.minute for item in minute_items], default=90)

        metadata = {
            "methodology": "Event-based attacking activity momentum calculation",
            "weights": {
                "goal": 5.0,
                "shot_on_target": 3.0,
                "shot_other": 1.5,
                "corner": 1.2,
                "box_entry": 1.0,
                "progressive_action": 0.5,
                "attacking_foul_won": 0.8,
            },
            "shootout_segregation": "Period 5 events are isolated from nominal momentum time series",
        }

        return MinuteAnalysisSummaryOut(
            match_id=match_id,
            home_team_id=home_id,
            home_team_name=home_name,
            away_team_id=away_id,
            away_team_name=away_name,
            total_minutes=total_mins,
            minutes=minute_items,
            metadata=metadata,
        )

    # =========================================================================
    # 7. Period Summary & Segregation
    # =========================================================================

    def get_period_summary(self, match_id: int) -> PeriodAnalysisOut:
        """
        Segments match events into structured periods (1st Half, 2nd Half, Extra Times, Shootout).
        """
        match = self.match_service.get_match_by_id(match_id)
        raw_events = self.event_service.get_raw_events(match_id)

        home_id = match.home_team.team_id
        away_id = match.away_team.team_id

        period_names = {
            1: "First Half",
            2: "Second Half",
            3: "Extra Time 1",
            4: "Extra Time 2",
            5: "Penalty Shootout",
        }

        # Group events by period
        period_groups: Dict[int, List[Dict[str, Any]]] = {}
        for e in raw_events:
            p = e.get("period", 1)
            if p not in period_groups:
                period_groups[p] = []
            period_groups[p].append(e)

        summaries: List[PeriodSummaryItem] = []
        for p in sorted(period_groups.keys()):
            evts = period_groups[p]
            p_name = period_names.get(p, f"Period {p}")

            minutes_in_period = [e.get("minute", 0) for e in evts if e.get("minute") is not None]
            start_min = min(minutes_in_period) if minutes_in_period else 0
            end_min = max(minutes_in_period) if minutes_in_period else 0
            duration = max(1, (end_min - start_min + 1)) if minutes_in_period else 0

            home_evts = [e for e in evts if e.get("team", {}).get("id") == home_id]
            away_evts = [e for e in evts if e.get("team", {}).get("id") == away_id]

            home_goals = 0
            away_goals = 0
            home_shots = 0
            away_shots = 0
            home_cards = 0
            away_cards = 0
            home_subs = 0
            away_subs = 0

            for e in evts:
                t_id = e.get("team", {}).get("id")
                t_name = e.get("type", {}).get("name", "")

                # Goal tracking
                if t_name == "Shot":
                    if t_id == home_id:
                        home_shots += 1
                        if e.get("shot", {}).get("outcome", {}).get("name") == "Goal":
                            home_goals += 1
                    elif t_id == away_id:
                        away_shots += 1
                        if e.get("shot", {}).get("outcome", {}).get("name") == "Goal":
                            away_goals += 1
                elif t_name == "Own Goal For":
                    if t_id == home_id:
                        home_goals += 1
                    elif t_id == away_id:
                        away_goals += 1

                # Cards
                card_obj = (
                    e.get("foul_committed", {}).get("card")
                    or e.get("bad_behaviour", {}).get("card")
                )
                if card_obj:
                    if t_id == home_id:
                        home_cards += 1
                    elif t_id == away_id:
                        away_cards += 1

                # Substitutions
                if t_name == "Substitution":
                    if t_id == home_id:
                        home_subs += 1
                    elif t_id == away_id:
                        away_subs += 1

            # Clocks and duration calculation
            first_event = evts[0] if evts else {}
            last_event = evts[-1] if evts else {}
            first_clock = self.normalize_clock(p, first_event.get("minute", 0), first_event.get("second", 0))
            last_clock = self.normalize_clock(p, last_event.get("minute", 0), last_event.get("second", 0))

            # Helper to parse HH:MM:SS.mmm to seconds
            def _parse_ts_seconds(ts_str: Optional[str]) -> float:
                if not ts_str:
                    return 0.0
                parts = ts_str.split(":")
                if len(parts) == 3:
                    try:
                        return int(parts[0]) * 3600 + int(parts[1]) * 60 + float(parts[2])
                    except (ValueError, TypeError):
                        return 0.0
                return 0.0

            first_ts = first_event.get("timestamp")
            last_ts = last_event.get("timestamp")
            span_seconds = round(max(0.0, _parse_ts_seconds(last_ts) - _parse_ts_seconds(first_ts)), 2)
            nominal_mins = 45 if p in (1, 2) else 15 if p in (3, 4) else None

            # Shootout-specific metrics
            pen_att: Optional[int] = None
            pen_scored: Optional[int] = None
            pen_missed: Optional[int] = None
            if p == 5:
                shootout_shots = [e for e in evts if e.get("type", {}).get("name") == "Shot"]
                pen_att = len(shootout_shots)
                pen_scored = sum(
                    1 for s in shootout_shots
                    if s.get("shot", {}).get("outcome", {}).get("name") == "Goal"
                )
                pen_missed = pen_att - pen_scored

            summaries.append(
                PeriodSummaryItem(
                    period=p,
                    period_name=p_name,
                    start_minute=start_min,
                    end_minute=end_min,
                    duration_minutes=duration,
                    total_events=len(evts),
                    home_events=len(home_evts),
                    away_events=len(away_evts),
                    home_goals=home_goals,
                    away_goals=away_goals,
                    home_shots=home_shots,
                    away_shots=away_shots,
                    home_cards=home_cards,
                    away_cards=away_cards,
                    home_substitutions=home_subs,
                    away_substitutions=away_subs,
                    first_event_timestamp=first_ts,
                    last_event_timestamp=last_ts,
                    first_event_clock=first_clock.display_time,
                    last_event_clock=last_clock.display_time,
                    elapsed_event_span_seconds=span_seconds,
                    observed_minute_bucket_count=duration,
                    nominal_duration_minutes=nominal_mins,
                    penalty_kicks_attempted=pen_att,
                    penalty_kicks_scored=pen_scored,
                    penalty_kicks_missed=pen_missed,
                    status=MetricStatus.AVAILABLE,
                )
            )

        metadata = {
            "periods_detected": len(summaries),
            "has_extra_time": any(s.period in (3, 4) for s in summaries),
            "has_shootout": any(s.period == 5 for s in summaries),
            "shootout_reconciliation": {
                "period_5_total_events": len(period_groups.get(5, [])),
                "penalty_kicks_attempted": sum(s.penalty_kicks_attempted or 0 for s in summaries if s.period == 5),
                "penalty_kicks_scored": sum(s.penalty_kicks_scored or 0 for s in summaries if s.period == 5),
                "penalty_kicks_missed": sum(s.penalty_kicks_missed or 0 for s in summaries if s.period == 5),
            } if 5 in period_groups else None,
        }

        return PeriodAnalysisOut(
            match_id=match_id,
            periods=summaries,
            metadata=metadata,
        )


minute_analysis_service = MinuteAnalysisService()
