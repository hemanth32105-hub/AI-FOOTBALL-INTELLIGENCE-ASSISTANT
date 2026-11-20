import logging
from typing import Any, Dict, List, Optional, Set, Tuple

from backend.app.schemas.tactical import (
    ShotMarkerData,
    ShotMapSummary,
    ShotMapOut,
    HeatmapCell,
    HeatmapOut,
    PassingNetworkNode,
    PassingNetworkEdge,
    PassingNetworkOut,
    FormationPlayerPosition,
    SubstitutePlayerData,
    TeamFormationData,
    TacticalFormationsOut,
    TeamEventDistribution,
    EventDistributionOut,
)
from backend.app.services.match_service import match_service, MatchService
from backend.app.services.event_service import event_service, EventService

logger = logging.getLogger("football_intelligence.tactical_visualization_service")

# Standard mapping of StatsBomb position IDs/names to canonical pitch coordinates [0, 120] x [0, 80]
# Coordinate origin (0, 0) is top-left corner of team's defending half.
# Attacking direction is always Left-to-Right (X: 0 -> 120, Y: 0 -> 80).
POSITION_COORDINATE_MAP: Dict[int, Tuple[float, float]] = {
    1: (10.0, 40.0),   # Goalkeeper
    2: (30.0, 70.0),   # Right Back
    3: (26.0, 52.0),   # Right Center Back
    4: (24.0, 40.0),   # Center Back
    5: (26.0, 28.0),   # Left Center Back
    6: (30.0, 10.0),   # Left Back
    7: (38.0, 72.0),   # Right Wing Back
    8: (38.0, 8.0),    # Left Wing Back
    9: (46.0, 56.0),   # Right Defensive Midfield
    10: (44.0, 40.0),  # Center Defensive Midfield
    11: (46.0, 24.0),  # Left Defensive Midfield
    12: (62.0, 70.0),  # Right Midfield
    13: (58.0, 52.0),  # Right Center Midfield
    14: (56.0, 40.0),  # Center Midfield
    15: (58.0, 28.0),  # Left Center Midfield
    16: (62.0, 10.0),  # Left Midfield
    17: (85.0, 68.0),  # Right Wing
    18: (76.0, 54.0),  # Right Attacking Midfield
    19: (74.0, 40.0),  # Center Attacking Midfield
    20: (76.0, 26.0),  # Left Attacking Midfield
    21: (85.0, 12.0),  # Left Wing
    22: (98.0, 48.0),  # Right Center Forward
    23: (100.0, 40.0), # Center Forward
    24: (98.0, 32.0),  # Left Center Forward
    25: (90.0, 40.0),  # Secondary Striker
}


def format_formation_string(raw_val: Any) -> str:
    """Format raw integer or string formation into hyphenated standard notation (e.g., 433 -> '4-3-3')."""
    if raw_val is None:
        return "Unknown"
    s = str(raw_val).strip()
    if "-" in s:
        return s
    if len(s) in (3, 4, 5) and s.isdigit():
        return "-".join(list(s))
    return s


class TacticalVisualizationService:
    """
    Service responsible for tactical pitch visualizations:
    - Interactive Shot Maps
    - 2D Event Heatmaps (Team and Player)
    - Passing Networks
    - Tactical Formations & Starting Positions
    - Tactical Event Distribution
    """

    def __init__(
        self,
        match_svc: Optional[MatchService] = None,
        event_svc: Optional[EventService] = None,
    ):
        self.match_service = match_svc or match_service
        self.event_service = event_svc or event_service

    # =========================================================================
    # 1. SHOT MAP
    # =========================================================================

    def get_shot_map(
        self,
        match_id: int,
        team_id: Optional[int] = None,
        player_id: Optional[int] = None,
        period: Optional[int] = None,
        outcome: Optional[str] = None,
        include_shootout: bool = False,
    ) -> ShotMapOut:
        """
        Extract all shot events for the match with xG metrics, spatial coordinates,
        and outcome categorizations. Shootouts (Period 5) excluded unless requested.
        """
        events = self.event_service.get_raw_events(match_id)
        match_obj = self.match_service.get_match_by_id(match_id)

        shots_out: List[ShotMarkerData] = []
        total_shots = 0
        goals_count = 0
        total_xg = 0.0
        on_target_count = 0
        blocked_count = 0
        off_target_count = 0

        for e in events:
            if e.get("type", {}).get("name") != "Shot":
                continue

            e_period = e.get("period", 1)
            is_shootout = (e_period == 5)
            if is_shootout and not include_shootout and period != 5:
                continue

            if period is not None and e_period != period:
                continue

            e_team_id = e.get("team", {}).get("id")
            if team_id is not None and e_team_id != team_id:
                continue

            e_player_id = e.get("player", {}).get("id")
            if player_id is not None and e_player_id != player_id:
                continue

            shot_obj = e.get("shot", {})
            shot_outcome = shot_obj.get("outcome", {}).get("name", "Unknown")

            if outcome is not None and shot_outcome.lower() != outcome.lower():
                continue

            loc = e.get("location")
            if not loc or not isinstance(loc, (list, tuple)) or len(loc) < 2:
                continue
            if loc[0] is None or loc[1] is None:
                continue

            x = float(loc[0])
            y = float(loc[1])

            end_loc = shot_obj.get("end_location")
            end_x: Optional[float] = None
            end_y: Optional[float] = None
            end_z: Optional[float] = None
            if end_loc and isinstance(end_loc, (list, tuple)):
                if len(end_loc) >= 1 and end_loc[0] is not None:
                    end_x = float(end_loc[0])
                if len(end_loc) >= 2 and end_loc[1] is not None:
                    end_y = float(end_loc[1])
                if len(end_loc) >= 3 and end_loc[2] is not None:
                    end_z = float(end_loc[2])

            xg_val = float(shot_obj.get("statsbomb_xg") or 0.0)
            is_goal = (shot_outcome == "Goal")

            marker = ShotMarkerData(
                id=str(e.get("id")),
                index=int(e.get("index", 0)),
                minute=int(e.get("minute", 0)),
                second=int(e.get("second", 0)),
                period=int(e_period),
                team_id=int(e_team_id or 0),
                team_name=str(e.get("team", {}).get("name", "Unknown Team")),
                player_id=e_player_id,
                player_name=e.get("player", {}).get("name"),
                x=round(x, 2),
                y=round(y, 2),
                end_x=round(end_x, 2) if end_x is not None else None,
                end_y=round(end_y, 2) if end_y is not None else None,
                end_z=round(end_z, 2) if end_z is not None else None,
                xg=round(xg_val, 4),
                outcome=shot_outcome,
                type=str(shot_obj.get("type", {}).get("name", "Open Play")),
                body_part=shot_obj.get("body_part", {}).get("name"),
                technique=shot_obj.get("technique", {}).get("name"),
                is_goal=is_goal,
                is_penalty_shootout=is_shootout,
            )
            shots_out.append(marker)

            total_shots += 1
            total_xg += xg_val
            if is_goal:
                goals_count += 1

            if shot_outcome in ("Goal", "Saved", "Saved to Post"):
                on_target_count += 1
            elif shot_outcome == "Blocked":
                blocked_count += 1
            else:
                off_target_count += 1

        avg_xg = round(total_xg / total_shots, 4) if total_shots > 0 else 0.0

        summary = ShotMapSummary(
            total_shots=total_shots,
            goals=goals_count,
            total_xg=round(total_xg, 4),
            avg_xg=avg_xg,
            on_target_count=on_target_count,
            blocked_count=blocked_count,
            off_target_count=off_target_count,
        )

        teams_info = [
            {"team_id": match_obj.home_team.team_id, "team_name": match_obj.home_team.team_name, "is_home": True},
            {"team_id": match_obj.away_team.team_id, "team_name": match_obj.away_team.team_name, "is_home": False},
        ]

        metadata = {
            "coordinate_system": "StatsBomb [0, 120] x [0, 80]",
            "attacking_direction": "Left to Right (X: 0 -> 120)",
            "include_shootout": include_shootout,
            "period_filter": period,
            "team_filter": team_id,
            "player_filter": player_id,
            "outcome_filter": outcome,
        }

        return ShotMapOut(
            match_id=match_id,
            shots=shots_out,
            summary=summary,
            teams=teams_info,
            metadata=metadata,
        )

    # =========================================================================
    # 2. EVENT HEATMAP
    # =========================================================================

    def get_heatmap(
        self,
        match_id: int,
        team_id: Optional[int] = None,
        player_id: Optional[int] = None,
        category: str = "all",
        period: Optional[int] = None,
        grid_cols: int = 12,
        grid_rows: int = 8,
    ) -> HeatmapOut:
        """
        Compute a 2D spatial aggregation grid on the 120x80 pitch.
        Period 5 (shootouts) excluded by default.
        """
        if grid_cols <= 0:
            grid_cols = 12
        if grid_rows <= 0:
            grid_rows = 8

        cell_width = 120.0 / grid_cols
        cell_height = 80.0 / grid_rows

        events = self.event_service.get_raw_events(match_id)
        match_obj = self.match_service.get_match_by_id(match_id)

        # Initialize grid cells
        grid: Dict[Tuple[int, int], int] = {}
        for c in range(grid_cols):
            for r in range(grid_rows):
                grid[(c, r)] = 0

        target_team_name: Optional[str] = None
        target_player_name: Optional[str] = None
        if team_id is not None:
            if team_id == match_obj.home_team.team_id:
                target_team_name = match_obj.home_team.team_name
            elif team_id == match_obj.away_team.team_id:
                target_team_name = match_obj.away_team.team_name

        total_binned = 0
        cat_lower = category.lower().strip()

        for e in events:
            # Exclude shootout by default unless specific period requested
            e_period = e.get("period", 1)
            if period is not None:
                if e_period != period:
                    continue
            else:
                if e_period == 5:
                    continue

            # Team filter
            e_team_id = e.get("team", {}).get("id")
            if team_id is not None and e_team_id != team_id:
                continue

            # Player filter
            e_player_id = e.get("player", {}).get("id")
            if player_id is not None:
                if e_player_id != player_id:
                    continue
                if target_player_name is None and e.get("player", {}).get("name"):
                    target_player_name = e.get("player", {}).get("name")

            # Category filter
            type_name = e.get("type", {}).get("name", "")
            if cat_lower in ("passes", "pass"):
                if type_name != "Pass":
                    continue
            elif cat_lower in ("carries", "carry"):
                if type_name != "Carry":
                    continue
            elif cat_lower in ("shots", "shot"):
                if type_name != "Shot":
                    continue
            elif cat_lower in ("pressures", "pressure"):
                if type_name != "Pressure":
                    continue
            elif cat_lower in ("recoveries", "recovery", "ball recovery"):
                if type_name != "Ball Recovery":
                    continue
            elif cat_lower in ("interceptions", "interception"):
                if type_name != "Interception":
                    continue
            elif cat_lower in ("tackles", "tackle"):
                # Duel tackle or explicit tackle
                is_tackle = (type_name == "Duel" and e.get("duel", {}).get("type", {}).get("name") == "Tackle") or (type_name == "Tackle")
                if not is_tackle:
                    continue
            elif cat_lower == "defensive":
                # Consolidated defensive category
                is_defensive = type_name in ("Pressure", "Interception", "Clearance", "Block", "Ball Recovery") or (
                    type_name == "Duel" and e.get("duel", {}).get("type", {}).get("name") in ("Tackle", "Aerial Lost")
                )
                if not is_defensive:
                    continue
            elif cat_lower not in ("all", ""):
                # Fallback to direct type match
                if type_name.lower() != cat_lower:
                    continue

            # Check location
            loc = e.get("location")
            if not loc or not isinstance(loc, (list, tuple)) or len(loc) < 2:
                continue
            if loc[0] is None or loc[1] is None:
                continue

            x = float(loc[0])
            y = float(loc[1])

            # Discard out-of-bounds coordinates
            if x < 0.0 or x > 120.0 or y < 0.0 or y > 80.0:
                continue

            col = min(grid_cols - 1, max(0, int(x // cell_width)))
            row = min(grid_rows - 1, max(0, int(y // cell_height)))

            grid[(col, row)] += 1
            total_binned += 1

        max_count = max(grid.values()) if grid else 0

        cells: List[HeatmapCell] = []
        for (col, row), count in grid.items():
            density = round(count / max_count, 4) if max_count > 0 else 0.0
            cells.append(
                HeatmapCell(
                    x_bin=col,
                    y_bin=row,
                    x_min=round(col * cell_width, 2),
                    x_max=round((col + 1) * cell_width, 2),
                    y_min=round(row * cell_height, 2),
                    y_max=round((row + 1) * cell_height, 2),
                    count=count,
                    density=density,
                )
            )

        # Sort cells deterministically by row then column
        cells.sort(key=lambda c: (c.y_bin, c.x_bin))

        metadata = {
            "coordinate_system": "StatsBomb [0, 120] x [0, 80]",
            "binning_method": "deterministic 2D spatial grid",
            "is_tracking_data": False,
            "disclaimer": "Heatmap represents discrete on-ball event locations, not continuous player tracking.",
        }

        return HeatmapOut(
            match_id=match_id,
            team_id=team_id,
            team_name=target_team_name,
            player_id=player_id,
            player_name=target_player_name,
            category=cat_lower,
            period=period,
            grid_cols=grid_cols,
            grid_rows=grid_rows,
            cell_width=round(cell_width, 2),
            cell_height=round(cell_height, 2),
            total_events=total_binned,
            max_cell_count=max_count,
            cells=cells,
            metadata=metadata,
        )

    # =========================================================================
    # 3. PASSING NETWORK
    # =========================================================================

    def get_passing_network(
        self,
        match_id: int,
        team_id: int,
        period: Optional[int] = None,
        completed_only: bool = True,
        min_pass_threshold: int = 1,
    ) -> PassingNetworkOut:
        """
        Construct team passing network:
        - Nodes: players positioned at average valid pass origin coordinates.
        - Edges: directed pass count and completion rate between passer and recipient.
        """
        events = self.event_service.get_raw_events(match_id)
        match_obj = self.match_service.get_match_by_id(match_id)

        team_name = "Team"
        if team_id == match_obj.home_team.team_id:
            team_name = match_obj.home_team.team_name
        elif team_id == match_obj.away_team.team_id:
            team_name = match_obj.away_team.team_name

        # Extract Starting XI to know positions and jersey numbers
        starting_xi_players: Dict[int, Dict[str, Any]] = {}
        for e in events:
            if e.get("type", {}).get("name") == "Starting XI" and e.get("team", {}).get("id") == team_id:
                for item in e.get("tactics", {}).get("lineup", []):
                    p_info = item.get("player", {})
                    p_id = p_info.get("id")
                    if p_id:
                        starting_xi_players[p_id] = {
                            "name": p_info.get("name"),
                            "jersey_number": item.get("jersey_number"),
                            "position_name": item.get("position", {}).get("name"),
                        }

        # Track per-player pass coordinates and totals
        player_coords: Dict[int, List[Tuple[float, float]]] = {}
        player_totals: Dict[int, Dict[str, Any]] = {}
        # Track pairwise pass counts: (passer_id, recipient_id) -> {"total": int, "completed": int}
        pairwise_edges: Dict[Tuple[int, int], Dict[str, Any]] = {}

        for e in events:
            if e.get("type", {}).get("name") != "Pass":
                continue
            if e.get("team", {}).get("id") != team_id:
                continue

            e_period = e.get("period", 1)
            # Default exclude shootout period 5
            if period is not None:
                if e_period != period:
                    continue
            else:
                if e_period == 5:
                    continue

            passer = e.get("player")
            if not passer or not passer.get("id"):
                continue

            passer_id = passer["id"]
            passer_name = passer.get("name", "Unknown Player")

            loc = e.get("location")
            if not loc or not isinstance(loc, (list, tuple)) or len(loc) < 2:
                continue
            if loc[0] is None or loc[1] is None:
                continue

            px, py = float(loc[0]), float(loc[1])

            pass_obj = e.get("pass", {})
            outcome = pass_obj.get("outcome")
            is_completed = (outcome is None)

            # Initialize player tracking
            if passer_id not in player_coords:
                player_coords[passer_id] = []
                player_totals[passer_id] = {
                    "name": passer_name,
                    "total": 0,
                    "completed": 0,
                }

            player_coords[passer_id].append((px, py))
            player_totals[passer_id]["total"] += 1
            if is_completed:
                player_totals[passer_id]["completed"] += 1

            # Recipient interaction
            recipient = pass_obj.get("recipient")
            if recipient and isinstance(recipient, dict) and recipient.get("id"):
                rec_id = recipient["id"]
                rec_name = recipient.get("name", "Unknown Player")

                # If recipient not yet in player_totals, register basic info
                if rec_id not in player_totals:
                    player_totals[rec_id] = {
                        "name": rec_name,
                        "total": 0,
                        "completed": 0,
                    }

                edge_key = (passer_id, rec_id)
                if edge_key not in pairwise_edges:
                    pairwise_edges[edge_key] = {
                        "passer_id": passer_id,
                        "passer_name": passer_name,
                        "recipient_id": rec_id,
                        "recipient_name": rec_name,
                        "total": 0,
                        "completed": 0,
                    }

                pairwise_edges[edge_key]["total"] += 1
                if is_completed:
                    pairwise_edges[edge_key]["completed"] += 1

        # Construct nodes
        nodes: List[PassingNetworkNode] = []
        for p_id, coords in player_coords.items():
            tot_info = player_totals[p_id]
            avg_x = sum(c[0] for c in coords) / len(coords)
            avg_y = sum(c[1] for c in coords) / len(coords)

            st_info = starting_xi_players.get(p_id, {})
            jersey_num = st_info.get("jersey_number")
            pos_name = st_info.get("position_name")
            is_starter = (p_id in starting_xi_players)

            acc = round((tot_info["completed"] / tot_info["total"]) * 100.0, 1) if tot_info["total"] > 0 else 0.0

            nodes.append(
                PassingNetworkNode(
                    player_id=p_id,
                    player_name=tot_info["name"],
                    jersey_number=jersey_num,
                    position_name=pos_name,
                    avg_x=round(avg_x, 2),
                    avg_y=round(avg_y, 2),
                    total_passes=tot_info["total"],
                    completed_passes=tot_info["completed"],
                    pass_accuracy=acc,
                    is_starter=is_starter,
                )
            )

        # Sort nodes: starters first, then by completed passes descending
        nodes.sort(key=lambda n: (not n.is_starter, -n.completed_passes))

        # Construct edges
        edges: List[PassingNetworkEdge] = []
        total_net_passes = 0
        min_thresh = max(1, min_pass_threshold)

        for edge_data in pairwise_edges.values():
            count_to_check = edge_data["completed"] if completed_only else edge_data["total"]
            if count_to_check < min_thresh:
                continue

            comp_rate = round((edge_data["completed"] / edge_data["total"]) * 100.0, 1) if edge_data["total"] > 0 else 0.0

            edges.append(
                PassingNetworkEdge(
                    passer_id=edge_data["passer_id"],
                    passer_name=edge_data["passer_name"],
                    recipient_id=edge_data["recipient_id"],
                    recipient_name=edge_data["recipient_name"],
                    pass_count=edge_data["total"],
                    completed_count=edge_data["completed"],
                    completion_rate=comp_rate,
                )
            )
            total_net_passes += count_to_check

        # Sort edges by completed_count descending
        edges.sort(key=lambda e: -e.completed_count)

        metadata = {
            "coordinate_system": "StatsBomb [0, 120] x [0, 80]",
            "node_positioning": "Average (x, y) location of pass start events",
            "completed_only_edges": completed_only,
            "min_pass_threshold": min_thresh,
        }

        return PassingNetworkOut(
            match_id=match_id,
            team_id=team_id,
            team_name=team_name,
            period=period,
            completed_only=completed_only,
            min_pass_threshold=min_thresh,
            total_network_passes=total_net_passes,
            nodes=nodes,
            edges=edges,
            metadata=metadata,
        )

    # =========================================================================
    # 4. FORMATIONS & STARTING POSITIONS
    # =========================================================================

    def get_formations(self, match_id: int) -> TacticalFormationsOut:
        """
        Extract starting XI formations and substitute rosters for both teams.
        Maps official StatsBomb position IDs to pitch locations on [0, 120] x [0, 80].
        """
        events = self.event_service.get_raw_events(match_id)
        match_obj = self.match_service.get_match_by_id(match_id)
        raw_lineups = self.match_service.get_raw_lineups(match_id)

        # Build lookup of full team rosters from lineups
        team_rosters: Dict[int, List[Dict[str, Any]]] = {}
        for tl in raw_lineups:
            t_id = tl.get("team_id")
            if t_id:
                team_rosters[t_id] = tl.get("lineup", [])

        # Find Starting XI events
        starting_xi_events: Dict[int, Dict[str, Any]] = {}
        for e in events:
            if e.get("type", {}).get("name") == "Starting XI":
                t_id = e.get("team", {}).get("id")
                if t_id and t_id not in starting_xi_events:
                    starting_xi_events[t_id] = e

        def build_team_formation(team_id: int, fallback_team_name: str) -> TeamFormationData:
            s_event = starting_xi_events.get(team_id)
            roster = team_rosters.get(team_id, [])

            team_name = fallback_team_name
            if s_event and s_event.get("team", {}).get("name"):
                team_name = s_event.get("team", {}).get("name")

            raw_form = s_event.get("tactics", {}).get("formation") if s_event else None
            formation_label = format_formation_string(raw_form)

            starters: List[FormationPlayerPosition] = []
            starter_ids: Set[int] = set()

            if s_event:
                lineup_items = s_event.get("tactics", {}).get("lineup", [])
                for item in lineup_items:
                    p = item.get("player", {})
                    p_id = p.get("id")
                    if not p_id:
                        continue
                    starter_ids.add(p_id)

                    pos_obj = item.get("position", {})
                    pos_id = pos_obj.get("id")
                    pos_name = pos_obj.get("name")

                    coords = POSITION_COORDINATE_MAP.get(pos_id, (50.0, 40.0))

                    starters.append(
                        FormationPlayerPosition(
                            player_id=p_id,
                            player_name=p.get("name", "Unknown Player"),
                            jersey_number=item.get("jersey_number"),
                            position_id=pos_id,
                            position_name=pos_name,
                            x=coords[0],
                            y=coords[1],
                            is_starter=True,
                        )
                    )

            # Sort starters by X ascending (GK -> DEF -> MID -> ATT)
            starters.sort(key=lambda p: (p.x, p.y))

            substitutes: List[SubstitutePlayerData] = []
            for p in roster:
                p_id = p.get("player_id")
                if p_id and p_id not in starter_ids:
                    pos_list = p.get("positions", [])
                    pos_name = pos_list[0].get("position") if pos_list else None
                    substitutes.append(
                        SubstitutePlayerData(
                            player_id=p_id,
                            player_name=p.get("player_name", "Unknown Player"),
                            jersey_number=p.get("jersey_number"),
                            position_name=pos_name,
                        )
                    )

            return TeamFormationData(
                team_id=team_id,
                team_name=team_name,
                formation=formation_label,
                starters=starters,
                substitutes=substitutes,
            )

        home_formation = build_team_formation(match_obj.home_team.team_id, match_obj.home_team.team_name)
        away_formation = build_team_formation(match_obj.away_team.team_id, match_obj.away_team.team_name)

        metadata = {
            "coordinate_system": "StatsBomb Standard Pitch [0, 120] x [0, 80]",
            "source": "StatsBomb Starting XI events & Lineup files",
            "representation_type": "Schematic role-based display coordinates mapped from official StatsBomb position IDs (1-25). Not actual recorded physical GPS coordinates.",
        }

        return TacticalFormationsOut(
            match_id=match_id,
            home_team=home_formation,
            away_team=away_formation,
            metadata=metadata,
        )

    # =========================================================================
    # 5. TACTICAL EVENT DISTRIBUTION
    # =========================================================================

    def get_event_distribution(
        self,
        match_id: int,
        period: Optional[int] = None,
    ) -> EventDistributionOut:
        """
        Compute event counts categorized by tactical action type for both teams.
        Period 5 shootout excluded by default unless explicitly specified.
        """
        events = self.event_service.get_raw_events(match_id)
        match_obj = self.match_service.get_match_by_id(match_id)

        home_id = match_obj.home_team.team_id
        away_id = match_obj.away_team.team_id

        home_counts: Dict[str, int] = {
            "passes": 0, "carries": 0, "shots": 0, "pressures": 0,
            "tackles": 0, "interceptions": 0, "clearances": 0,
            "ball_recoveries": 0, "blocks": 0, "fouls_committed": 0, "aerial_duels": 0,
        }
        away_counts: Dict[str, int] = {
            "passes": 0, "carries": 0, "shots": 0, "pressures": 0,
            "tackles": 0, "interceptions": 0, "clearances": 0,
            "ball_recoveries": 0, "blocks": 0, "fouls_committed": 0, "aerial_duels": 0,
        }

        for e in events:
            e_period = e.get("period", 1)
            if period is not None:
                if e_period != period:
                    continue
            else:
                if e_period == 5:
                    continue

            t_id = e.get("team", {}).get("id")
            if t_id == home_id:
                counts = home_counts
            elif t_id == away_id:
                counts = away_counts
            else:
                continue

            t_name = e.get("type", {}).get("name", "")

            if t_name == "Pass":
                counts["passes"] += 1
            elif t_name == "Carry":
                counts["carries"] += 1
            elif t_name == "Shot":
                counts["shots"] += 1
            elif t_name == "Pressure":
                counts["pressures"] += 1
            elif t_name == "Duel":
                d_type = e.get("duel", {}).get("type", {}).get("name", "")
                if d_type == "Tackle":
                    counts["tackles"] += 1
                elif d_type in ("Aerial Lost", "Aerial Won"):
                    counts["aerial_duels"] += 1
            elif t_name == "Tackle":
                counts["tackles"] += 1
            elif t_name == "Interception":
                counts["interceptions"] += 1
            elif t_name == "Clearance":
                counts["clearances"] += 1
            elif t_name == "Ball Recovery":
                counts["ball_recoveries"] += 1
            elif t_name == "Block":
                counts["blocks"] += 1
            elif t_name == "Foul Committed":
                counts["fouls_committed"] += 1

        home_dist = TeamEventDistribution(
            team_id=home_id,
            team_name=match_obj.home_team.team_name,
            **home_counts,
        )

        away_dist = TeamEventDistribution(
            team_id=away_id,
            team_name=match_obj.away_team.team_name,
            **away_counts,
        )

        metadata = {
            "period_filter": period,
            "shootout_excluded": (period != 5),
            "description": "Tactical action frequency distribution based on StatsBomb event categories",
        }

        return EventDistributionOut(
            match_id=match_id,
            period=period,
            home_team=home_dist,
            away_team=away_dist,
            metadata=metadata,
        )


tactical_visualization_service = TacticalVisualizationService()
