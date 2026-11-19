# PHASE 2: FOOTBALL DATA ENGINE VERIFICATION REPORT

**Project:** e-RegragAI V2 — AI Football Intelligence Platform  
**Target Workspace:** `C:\Users\Public\e-RegragAI-V2\`  
**Reference Legacy Project:** `C:\Users\Public\e-RegragAI\` (Verified untouched & strictly isolated)  
**Date & Verification Timestamp:** 2026-11-20T02:18:00+05:30  
**Phase Status:** Phase 2 Complete — Ready for Review & Verification  

---

## 1. Executive Summary & Objective

Phase 2 establishes a resilient, production-ready Football Data Engine built on the official **StatsBomb Open Data** repository. The engine provides ingestion, atomic disk caching, schema validation, normalization, and FastAPI REST endpoints across competitions, seasons, matches, lineups, granular events, and 360 freeze frames.

**Core Architectural Guarantee:**
The data engine preserves 100% of original StatsBomb event data. The complete, unmodified raw source event dictionary is preserved in `raw_event` for every single event. No fields are discarded, truncated, or reduced to synthetic summaries.

---

## 2. Data Source, Agreement & Licensing (StatsBomb Public Data User Agreement)

- **Upstream Repository:** [https://github.com/statsbomb/open-data](https://github.com/statsbomb/open-data)
- **Governing Legal Agreement:** **StatsBomb Public Data User Agreement** (formally documented in `LICENSE.pdf` of the upstream repository).
- **Exact Licensing Terms & Legal Scope:**
  - **Not Public Domain / Not CC-BY:** The underlying data is proprietary to StatsBomb Services Ltd and is **not** public domain, Creative Commons, or unrestricted open source.
  - **Permitted Use:** Granted solely as a research and educational tool for football analytics.
  - **Commercial Prohibition:** Commercial exploitation of the data or any derived analysis is strictly prohibited under Clause 1.2.2.
  - **Redistribution Prohibition:** Users may not edit, distort, distribute, reproduce, sell, or in any way provide the raw data to any external third party under Clause 1.2.1. Consequently, this repository **never packages or redistributes the raw dataset**; raw files are fetched dynamically and cached locally under `.gitignore`.
  - **Mandatory Brand Attribution:** Under Clause 1.4, any publication, sharing, or distribution of analysis formed from the data must accredit the source as **StatsBomb** and display the official **StatsBomb brand logo** (available in the StatsBomb Media Pack).
  - **Licence Separation:** The software source code developed for this platform is strictly separate from the proprietary rights and usage agreement governing the StatsBomb football dataset.
- **Terms Compliance:**
  - Zero paid APIs or external commercial dependencies introduced.
  - Selective lazy retrieval: Only requested resources are fetched.
  - No indiscriminate bulk repository scraping.

---

## 3. Raw Data Storage & Directory Architecture

Raw data is organized strictly under `backend/data/raw/`:

```text
backend/data/raw/
├── competitions.json                  # All available competitions and seasons
├── matches/
│   └── {competition_id}_{season_id}.json  # Competition season match schedules
├── events/
│   └── {match_id}.json               # Granular event telemetry (3000+ events per match)
├── lineups/
│   └── {match_id}.json               # Team starting rosters, substitutes, and positions
├── three-sixty/
│   └── {match_id}.json               # Optional 360 contextual spatial freeze frames
└── status/
    └── {match_id}_status.json        # Upstream resource availability audit tracking
```

### Atomic Disk Persistence Policy
All downloads are written to `<target>.tmp.<pid>` before executing an atomic replacement via `os.replace`. This prevents half-written or corrupted JSON files on disk during process interruptions. Files are validated as parseable JSON before being considered valid.

---

## 4. Normalized Data Structures & Schema Design

The engine maintains a strict separation between raw source data and normalized application models:

1. **Competitions & Seasons (`backend/app/schemas/competitions.py`)**:
   - `CompetitionOut`: ID, name, country, gender, youth/international flags, list of `available_seasons`.
   - `SeasonOut`: ID, name, match update timestamps, 360 availability flags.

2. **Matches (`backend/app/schemas/matches.py`)**:
   - `MatchOut`: ID, date, kickoff time, competition, season, home/away `TeamInfo`, scores, status, week, stage, stadium, referee, `has_360` flag, and source metadata.
   - `MatchAvailabilityOut`: Resource audit enum (`AVAILABLE`, `NOT_DOWNLOADED`, `NOT_PROVIDED`, `FAILED`) for metadata, events, lineups, and 360 data.

3. **Events (`backend/app/schemas/events.py`)**:
   - Common fields: `id`, `index`, `period`, `timestamp`, `minute`, `second`, `type`, `team`, `player`, `position`, `location`, `duration`, `under_pressure`, `off_camera`, `out`, `related_events`.
   - Domain nested blocks: `pass_details`, `shot_details`, `carry_details`, `dribble_details`, `duel_details`, `interception_details`, `ball_recovery_details`, `clearance_details`, `foul_committed_details`, `foul_won_details`, `substitution_details`, `tactics_details`, `goalkeeper_details`.
   - **`raw_event: Dict[str, Any]`**: Retains the complete original, unmodified event dictionary.

4. **Lineups (`backend/app/schemas/lineups.py`)**:
   - `TeamLineupOut`: Team ID, name, and list of `PlayerLineupOut`.
   - `PlayerLineupOut`: ID, name, jersey number, country, positional intervals, and disciplinary cards.

---

## 5. API Endpoints & Request Specifications

All endpoints are mounted under `/api` and configured with CORS for the frontend:

| Endpoint | Method | Query Parameters | Description |
| :--- | :---: | :--- | :--- |
| `/api/competitions` | `GET` | `refresh=bool` | List all discovered competitions and seasons |
| `/api/competitions/{id}/seasons` | `GET` | `refresh=bool` | List seasons for a specific competition |
| `/api/competitions/{id}/seasons/{id}/matches` | `GET` | `refresh=bool` | List all matches for a competition + season |
| `/api/matches/{id}` | `GET` | `refresh=bool` | Detailed match metadata |
| `/api/matches/{id}/events` | `GET` | `period=int`, `team=str`, `event_type=str`, `limit=int`, `offset=int`, `refresh=bool` | Filtered, paginated, chronologically sorted events |
| `/api/matches/{id}/lineups` | `GET` | `refresh=bool` | Squad lineups and player positions |
| `/api/matches/{id}/360` | `GET` | `refresh=bool` | 360 freeze frames (404 if not provided) |
| `/api/matches/{id}/availability` | `GET` | None | Real-time audit status across all resources |

---

## 6. Verification & Automated Test Results

### 6.1 Offline Unit Test Suite (20 / 20 PASSED)
Executed via: `python -m unittest backend/tests/test_data_engine.py`

| # | Test Requirement | Result | Verification Detail |
| :-: | :--- | :---: | :--- |
| 1 | Competition JSON parsing | **PASS** | Successfully parsed 2 test competitions with seasons |
| 2 | Season and match metadata parsing | **PASS** | Verified season IDs (106, 3) and home/away team fields |
| 3 | Match identification | **PASS** | Match 999001 correctly located by ID |
| 4 | Event normalization | **PASS** | Common event fields mapped accurately |
| 5 | Preservation of complete raw payload | **PASS** | `raw_event` preserves original dictionary intact |
| 6 | Preservation of nested pass info | **PASS** | Recipient, length, body part, angle preserved |
| 7 | Preservation of nested shot info | **PASS** | xG value (0.384), outcome ('Goal'), body part preserved |
| 8 | Handling of missing optional fields | **PASS** | Events without player/location/pass parse cleanly |
| 9 | Correct chronological event ordering | **PASS** | Verified sort by `(period, index)` |
| 10 | Event filtering by period | **PASS** | Period 1 and Period 2 correctly isolated |
| 11 | Event filtering by team | **PASS** | Filtered by team name ('Morocco') and ID ('783') |
| 12 | Event filtering by event type | **PASS** | Filtered by event type ('Shot') |
| 13 | Pagination | **PASS** | Verified limit and offset chunking |
| 14 | Cache retrieval | **PASS** | Subsequent calls hit disk cache; 0 network calls |
| 15 | Cache refresh | **PASS** | `refresh=True` forces fresh fetch |
| 16 | Corrupted JSON handling | **PASS** | Detected corrupt cache file; safely re-fetched |
| 17 | Missing optional 360 resources | **PASS** | Handled missing 360 as `NOT_PROVIDED` rather than crash |
| 18 | Invalid match ID handling | **PASS** | Non-existent match raises clean 404 |
| 19 | API response validation | **PASS** | ASGI endpoint `/api/competitions` returns valid HTTP 200 |
| 20 | Phase 1 health endpoint regression | **PASS** | `/api/health` returns HTTP 200 `healthy` |

### 6.2 Controlled Live StatsBomb Integration Test (PASSED)
Executed via: `python -m unittest backend/tests/test_live_statsbomb.py`

- **Live Competitions Count:** 24 distinct competitions discovered.
- **World Cup Verified:** 8 historical World Cup seasons discovered.
- **Match 3857276 (Canada vs Morocco, World Cup 2022):**
  - Lineups retrieved: `['Morocco', 'Canada']`.
  - Total granular events: **3,388 events**.
  - Complete raw event dictionaries verified: 100% preserved.
  - 360 frames verified: **2,873 freeze frames** present.

### 6.3 Phase 1 Health Regression Test (PASSED)
Executed via: `python backend/tests/test_health.py`
- HTTP status: `200 OK`
- App: `AI Football Intelligence API`
- Version: `2.0.0`
- Python runtime: `3.12.0`

---

## 7. Known Limitations of StatsBomb Open Data

1. **Varying Match Coverage:** Not every competition in StatsBomb Open Data includes full historical coverage. Some leagues only include select seasons or specific high-profile games.
2. **360 Freeze Frame Selectivity:** 360 data is available only for select tournaments (e.g., Euro 2020, World Cup 2022). Older seasons do not provide 360 frames. The engine flags these matches as `NOT_PROVIDED`.
3. **Event Locations vs. Optical Player Tracking & Physical Pitch Dimensions:** Event locations represent ball action coordinates on the standardized StatsBomb [0, 120] along X and [0, 80] along Y reference system. They do **not** represent physical stadium yard measurements (which vary per venue) and do **not** represent continuous 22-player optical tracking traces. Future pitch rendering transformations in Phase 5 map this [0, 120] x [0, 80] reference grid directly to SVG viewport units.
4. **Calculated Metrics Methodology:** Advanced metrics like Expected Goals (xG), Possession percentage, and Field Tilt must be derived according to verified mathematical formulas. xG should only be referenced where provided by the source or computed via validated analytical models in Phase 4.

---

## 8. Architectural Audit: Dynamic Match-Driven Platform & Match Context Protocol

### 8.1 Backend Dynamic Readiness
- **Audited Status: FULLY COMPLIANT**
- The backend contains zero hardcoded matches, scores, or teams.
- All endpoints accept dynamic identifiers (`/api/competitions/{id}/seasons/{id}/matches`, `/api/matches/{match_id}`, `/api/matches/{match_id}/events`, `/api/matches/{match_id}/lineups`, `/api/matches/{match_id}/360`, `/api/matches/{match_id}/availability`).
- Any match available in the StatsBomb Open Data catalog can be loaded dynamically, cached atomically, and served to the client on demand.

### 8.2 Frontend Active Match Context Design (Scheduled for Phase 3)
- **Current Status:** Not yet implemented in Phase 1/Phase 2 (placeholder shells only).
- **Target Implementation:** Phase 3 (Match Centre initialization).
- **Architecture Design:**
  - `MatchContext.tsx` provider wrapped at the application root (`App.tsx`).
  - Stores `selectedMatchId: number | null` and `selectedMatch: MatchInfo | null`.
  - Exposes `useMatch()` hook consumed across all 6 sections (Match Centre, Team Analytics, Tactical Viz, Player Analytics, Minute-by-Minute, AI Intelligence).
- **Stale Data Prevention Protocol:**
  - When `selectedMatchId` transitions from Match A to Match B:
    1. Downstream query caches are immediately invalidated and purged.
    2. Active page state transitions to a loading skeleton before rendering Match B.
    3. No components display cached statistics from Match A while Match B loads.
    4. If no match is selected, pages display an explicit "Awaiting Match Selection" callout.

### 8.3 Hardcoded Data Audit in Production Components
- **Audit Result: ZERO HARDCODED PRODUCTION FOOTBALL DATA**
- Scanned all TypeScript/React components in `frontend/src/`.
- No hardcoded team names, player rosters, match scores, or fake charts exist in any production UI view. All metrics originate from retrieved StatsBomb JSON feeds.

---

*(Phase 2 is fully implemented, verified, and audited. Ready for Phase 3 authorization.)*
