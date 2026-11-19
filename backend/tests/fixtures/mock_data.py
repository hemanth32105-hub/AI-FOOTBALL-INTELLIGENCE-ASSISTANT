"""
Controlled offline test fixtures for Phase 2 Football Data Engine verification.
These synthetic fixtures are strictly for unit testing and are never stored in production paths.
"""

MOCK_COMPETITIONS = [
    {
        "competition_id": 43,
        "season_id": 106,
        "country_name": "International",
        "competition_name": "FIFA World Cup",
        "competition_gender": "male",
        "competition_youth": False,
        "competition_international": True,
        "season_name": "2022",
        "match_updated": "2024-05-19T11:11:14.192381",
        "match_updated_360": "2024-05-19T11:11:14.192381",
        "match_available_360": "2024-05-19T11:11:14.192381",
        "match_available": "2024-05-19T11:11:14.192381",
    },
    {
        "competition_id": 43,
        "season_id": 3,
        "country_name": "International",
        "competition_name": "FIFA World Cup",
        "competition_gender": "male",
        "competition_youth": False,
        "competition_international": True,
        "season_name": "2018",
        "match_updated": "2023-07-24T20:46:38.893391",
        "match_updated_360": None,
        "match_available_360": None,
        "match_available": "2023-07-24T20:46:38.893391",
    },
    {
        "competition_id": 11,
        "season_id": 90,
        "country_name": "Spain",
        "competition_name": "La Liga",
        "competition_gender": "male",
        "competition_youth": False,
        "competition_international": False,
        "season_name": "2020/2021",
        "match_updated": "2023-05-19T11:11:14.192381",
        "match_updated_360": None,
        "match_available_360": None,
        "match_available": "2023-05-19T11:11:14.192381",
    },
]

MOCK_MATCHES = [
    {
        "match_id": 999001,
        "match_date": "2022-12-01",
        "kick_off": "16:00:00.000",
        "competition": {
            "competition_id": 43,
            "country_name": "International",
            "competition_name": "FIFA World Cup",
        },
        "season": {"season_id": 106, "season_name": "2022"},
        "home_team": {
            "home_team_id": 792,
            "home_team_name": "Canada",
            "home_team_gender": "male",
            "home_team_group": "Group F",
            "country": {"id": 40, "name": "Canada"},
            "managers": [{"id": 101, "name": "John Herdman", "nickname": None}],
        },
        "away_team": {
            "away_team_id": 783,
            "away_team_name": "Morocco",
            "away_team_gender": "male",
            "away_team_group": "Group F",
            "country": {"id": 154, "name": "Morocco"},
            "managers": [{"id": 102, "name": "Walid Regragui", "nickname": None}],
        },
        "home_score": 1,
        "away_score": 2,
        "match_status": "available",
        "match_status_360": "available",
        "last_updated": "2023-07-24T14:15:20.000000",
        "last_updated_360": "2023-07-24T14:15:20.000000",
        "metadata": {"data_version": "1.1.0"},
        "match_week": 3,
        "competition_stage": {"id": 10, "name": "Group Stage"},
        "stadium": {"id": 4858, "name": "Al Thumama Stadium"},
        "referee": {"id": 725, "name": "Raphael Claus"},
    },
    {
        "match_id": 999002,
        "match_date": "2022-12-06",
        "kick_off": "16:00:00.000",
        "competition": {
            "competition_id": 43,
            "country_name": "International",
            "competition_name": "FIFA World Cup",
        },
        "season": {"season_id": 106, "season_name": "2022"},
        "home_team": {
            "home_team_id": 783,
            "home_team_name": "Morocco",
            "home_team_gender": "male",
            "country": {"id": 154, "name": "Morocco"},
        },
        "away_team": {
            "away_team_id": 772,
            "away_team_name": "Spain",
            "away_team_gender": "male",
            "country": {"id": 214, "name": "Spain"},
        },
        "home_score": 0,
        "away_score": 0,
        "match_status": "available",
        "match_status_360": None,
        "match_week": 4,
        "competition_stage": {"id": 33, "name": "Round of 16"},
    },
]

# Intentionally includes out-of-order index to test sorting, nested structures, and missing optional fields
MOCK_EVENTS = [
    {
        "id": "evt-003",
        "index": 3,
        "period": 1,
        "timestamp": "00:00:05.120",
        "minute": 0,
        "second": 5,
        "type": {"id": 30, "name": "Pass"},
        "possession": 2,
        "possession_team": {"id": 783, "name": "Morocco"},
        "play_pattern": {"id": 1, "name": "Regular Play"},
        "team": {"id": 783, "name": "Morocco"},
        "player": {"id": 5503, "name": "Achraf Hakimi"},
        "position": {"id": 2, "name": "Right Back"},
        "location": [45.2, 72.1],
        "duration": 1.25,
        "under_pressure": True,
        "pass": {
            "recipient": {"id": 5504, "name": "Hakim Ziyech"},
            "length": 18.5,
            "angle": -0.45,
            "height": {"id": 1, "name": "Ground Pass"},
            "end_location": [62.1, 65.4],
            "body_part": {"id": 40, "name": "Right Foot"},
            "type": {"id": 65, "name": "Interception Pass"},
        },
        "related_events": ["evt-004"],
        "custom_statsbomb_extension": "preserved_field_val",
    },
    {
        "id": "evt-001",
        "index": 1,
        "period": 1,
        "timestamp": "00:00:00.000",
        "minute": 0,
        "second": 0,
        "type": {"id": 35, "name": "Starting XI"},
        "possession": 1,
        "possession_team": {"id": 792, "name": "Canada"},
        "team": {"id": 792, "name": "Canada"},
        "tactics": {
            "formation": 433,
            "lineup": [
                {"player": {"id": 1001, "name": "Milan Borjan"}, "position": {"id": 1, "name": "Goalkeeper"}, "jersey_number": 18}
            ],
        },
    },
    {
        "id": "evt-002",
        "index": 2,
        "period": 1,
        "timestamp": "00:00:01.000",
        "minute": 0,
        "second": 1,
        "type": {"id": 18, "name": "Half Start"},
        "possession": 1,
        "possession_team": {"id": 792, "name": "Canada"},
        "team": {"id": 792, "name": "Canada"},
    },
    {
        "id": "evt-005",
        "index": 5,
        "period": 1,
        "timestamp": "00:03:45.300",
        "minute": 3,
        "second": 45,
        "type": {"id": 16, "name": "Shot"},
        "possession": 5,
        "possession_team": {"id": 783, "name": "Morocco"},
        "team": {"id": 783, "name": "Morocco"},
        "player": {"id": 5504, "name": "Hakim Ziyech"},
        "position": {"id": 17, "name": "Right Wing"},
        "location": [92.4, 45.1],
        "duration": 0.85,
        "shot": {
            "statsbomb_xg": 0.384,
            "end_location": [120.0, 39.8, 1.2],
            "body_part": {"id": 38, "name": "Left Foot"},
            "type": {"id": 87, "name": "Open Play"},
            "outcome": {"id": 97, "name": "Goal"},
            "technique": {"id": 93, "name": "Lob"},
        },
    },
    {
        "id": "evt-004",
        "index": 4,
        "period": 1,
        "timestamp": "00:01:10.000",
        "minute": 1,
        "second": 10,
        "type": {"id": 43, "name": "Carry"},
        "possession": 3,
        "possession_team": {"id": 792, "name": "Canada"},
        "team": {"id": 792, "name": "Canada"},
        "player": {"id": 1002, "name": "Alphonso Davies"},
        "position": {"id": 6, "name": "Left Back"},
        "location": [35.0, 15.0],
        "carry": {"end_location": [55.0, 18.0]},
    },
    {
        "id": "evt-006",
        "index": 6,
        "period": 2,
        "timestamp": "00:15:20.000",
        "minute": 60,
        "second": 20,
        "type": {"id": 19, "name": "Substitution"},
        "possession": 15,
        "possession_team": {"id": 783, "name": "Morocco"},
        "team": {"id": 783, "name": "Morocco"},
        "player": {"id": 5505, "name": "Sofiane Boufal"},
        "position": {"id": 21, "name": "Left Wing"},
        "substitution": {
            "outcome": {"id": 103, "name": "Tactical"},
            "replacement": {"id": 5510, "name": "Zakaria Aboukhlal"},
        },
    },
]

MOCK_LINEUPS = [
    {
        "team_id": 783,
        "team_name": "Morocco",
        "lineup": [
            {
                "player_id": 5503,
                "player_name": "Achraf Hakimi",
                "player_nickname": None,
                "jersey_number": 2,
                "country": {"id": 154, "name": "Morocco"},
                "positions": [
                    {
                        "position_id": 2,
                        "position": "Right Back",
                        "from": "00:00",
                        "to": "85:00",
                        "from_period": 1,
                        "to_period": 2,
                        "start_reason": "Starting XI",
                        "end_reason": "Substitution",
                    }
                ],
                "cards": [],
            },
            {
                "player_id": 5504,
                "player_name": "Hakim Ziyech",
                "player_nickname": None,
                "jersey_number": 7,
                "country": {"id": 154, "name": "Morocco"},
                "positions": [
                    {
                        "position_id": 17,
                        "position": "Right Wing",
                        "from": "00:00",
                        "to": None,
                        "from_period": 1,
                        "to_period": None,
                        "start_reason": "Starting XI",
                        "end_reason": None,
                    }
                ],
                "cards": [
                    {"time": "83:15", "card_type": "Yellow Card", "reason": "Foul", "period": 2}
                ],
            },
        ],
    },
    {
        "team_id": 792,
        "team_name": "Canada",
        "lineup": [
            {
                "player_id": 1002,
                "player_name": "Alphonso Davies",
                "player_nickname": None,
                "jersey_number": 19,
                "country": {"id": 40, "name": "Canada"},
                "positions": [
                    {
                        "position_id": 6,
                        "position": "Left Back",
                        "from": "00:00",
                        "to": None,
                        "from_period": 1,
                        "to_period": None,
                        "start_reason": "Starting XI",
                        "end_reason": None,
                    }
                ],
                "cards": [],
            }
        ],
    },
]

MOCK_360 = [
    {
        "event_uuid": "evt-003",
        "visible_area": [0.0, 0.0, 120.0, 80.0],
        "freeze_frame": [
            {"teammate": True, "actor": True, "keeper": False, "location": [45.2, 72.1]},
            {"teammate": False, "actor": False, "keeper": False, "location": [48.1, 70.3]},
        ],
    }
]
