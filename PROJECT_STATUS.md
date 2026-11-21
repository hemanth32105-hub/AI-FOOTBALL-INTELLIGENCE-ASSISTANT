# AI Football Intelligence Platform — Version 2
## Project Status & Master Blueprint

---

### 1. Project Objective

Build a professional, modern, modular AI Football Intelligence Platform from the ground up using clean architectural separation between a fast, decoupled web frontend and a Python analytics/AI backend. The platform provides in-depth tactical telemetry, player analytics, minute-by-minute match narrative, tactical pitch visualizations, and local AI-driven tactical intelligence using StatsBomb Open Data and local Ollama inference.

The platform is structured into six core modules:
1. **Match Centre**: Overview of matches, lineups, match events, score telemetry, and high-level game stats.
2. **Team Analytics**: Team-level metrics, xG timelines, possession flow, pressing metrics, pass networks, and spatial territorial dominance.
3. **Player Analytics**: Individual player profiles, radar charts, shot maps, heatmaps, pass maps, and performance index.
4. **Tactical Visualizations**: Interactive custom SVG pitches displaying formations, pass clusters, progressive passes, defensive actions, and carry networks.
5. **Minute-by-Minute Analysis**: Granular timeline analysis, phase-by-phase momentum shifts, key event breakdowns, and tactical transitions.
6. **AI Football Intelligence**: Tactical assistant powered by local Ollama (`llama2` / `mistral`), combining StatsBomb event telemetry with FIFA coaching knowledge via FAISS vector retrieval (RAG).

---

### 2. Strict Project Safety Rules

1. **Original Project Isolation**: The original project is located at `C:\Users\Public\e-RegragAI\`. It is a working Streamlit application.
2. **Zero Modification Policy**: Under no circumstances will any file or directory in `C:\Users\Public\e-RegragAI\` be modified, deleted, renamed, moved, overwritten, or restructured.
3. **Independent Runtime**: The new project is strictly contained within `C:\Users\Public\e-RegragAI-V2\`. No cross-project runtime references or direct path couplings are permitted.
4. **Clean Reuse**: Logic from the original codebase (such as StatsBomb transformation routines or RAG extraction logic) may be inspected and adapted, but all rewritten or ported logic belongs exclusively to Version 2.
5. **No Premature Implementation**: Work progresses strictly phase-by-phase. No premature implementation of subsequent phases without thorough validation of earlier phases.

---

### 3. Core Architectural Requirement: Fully Dynamic Match-Driven Platform

The entire platform is strictly dynamic and match-driven:
- **Zero Permanent Hardcoding:** No team names, player names, match statistics, scores, formations, events, or analytics may be hardcoded into UI components or backend routines.
- **Single Source of Truth:** All football metrics originate exclusively from verified StatsBomb Open Data files downloaded and cached on demand.
- **Centralized Active Match Context (Phase 3 Core Architecture):**
  - Managed via `frontend/src/context/MatchContext.tsx` and custom hook `useMatch()`.
  - `selectedMatchId: number | null` acts as the single primary global identifier across all 6 application views.
  - When the user selects Match A, all modules display Match A's data.
  - When the user switches to Match B, all match-dependent states are synchronously invalidated and purged during the transition to guarantee **zero stale data leakage** between matches.
  - Stale responses from out-of-order async calls are discarded via strict `sequenceRef` and `activeMatchIdRef` checks, supplemented by Axios `AbortController`.
  - If no match is selected, all downstream analytics sections render clean "Awaiting Match Selection" empty states.
- **Data Integrity & Metric Authenticity:**
  - Numeric metrics are computed on the backend using Python analytical engines and verified event logs (`backend/app/services/match_statistics_service.py`).
  - Missing data is distinctly classified (`AVAILABLE`, `NOT_DOWNLOADED`, `NOT_PROVIDED`, `FAILED`) and never coerced to 0.0.
  - Possession is never derived from simplistic event counts and is marked explicitly unavailable.
  - Event locations are strictly treated as action coordinates on the standardized StatsBomb [0, 120] x [0, 80] reference grid, not continuous physical player tracking traces or stadium yard measurements.
  - **StatsBomb Data Licence:** Governed by the official *StatsBomb Public Data User Agreement* (research/educational use only, non-commercial, mandatory StatsBomb brand logo attribution on publication of analysis, raw dataset redistribution prohibited). Software source code licence is kept strictly separate from data rights.

---

### 4. Detected & Configured Environment Versions

| Tool / Runtime | Verified Version | Status / Notes |
| :--- | :--- | :--- |
| **Backend Python Runtime** | `Python 3.12.0` (64-bit) | Dedicated virtual environment at `backend\venv` |
| **System Python Base** | `C:\Users\Welcome\AppData\Local\Programs\Python\Python312\python.exe` | Used for virtual environment bootstrapping |
| **FastAPI Backend Framework** | `0.165.0` | Installed & verified with Uvicorn standard `0.54.0` |
| **Pydantic Validation Engine** | `2.14.4` (Core `2.50.5`) | Schemas for competitions, matches, events, lineups, statistics |
| **Data Processing Core** | `pandas 3.1.1`, `numpy 2.5.5` | Installed & verified |
| **StatsBomb Data Engine** | Open Data Client | Atomic caching, 100% event payload preservation, statistics engine |
| **Node.js** | `v24.16.0` | Verified active |
| **npm** | `11.13.0` | Verified active |
| **Frontend Framework** | `React 19.3.1`, `TypeScript ~7.0.2` | Clean Vite 8 SPA scaffolded with production build |
| **Frontend Styling** | `Tailwind CSS 4.3.5` (`@tailwindcss/vite`) | Configured with dark tactical pitch theme |
| **Frontend Routing & Viz** | `react-router-dom 7.18.6`, `recharts 3.11.0`, `lucide-react 1.76.0` | Installed & verified in production build |
| **Git** | `2.52.0.windows.1` | Initialized in `C:\Users\Public\e-RegragAI-V2` |
| **Ollama Service & LLM** | Ollama `0.40.16` on `127.0.0.1:11434` | Verified local models: `llama2:latest`, `mistral:latest` |
| **Original Project Folder** | `C:\Users\Public\e-RegragAI\` | Verified intact, untouched, and isolated |

---

### 5. Official 11-Phase Development Roadmap

- [x] **Phase 0: Preparation and protection** (COMPLETED)
  - Toolchain inspection, original project isolation, backup path verification, Python 3.12 discovery.
- [x] **Phase 1: Project foundation** (COMPLETED)
  - Git initialization, .gitignore rules, Python 3.12 virtual environment (`backend/venv`), foundational backend packages, modular backend skeleton, `/api/health` endpoint with unit testing, React 19 + TypeScript + Vite + Tailwind CSS v4 frontend, React Router shell with all 6 navigation modules, dark tactical pitch design system, zero mock data policy.
- [x] **Phase 2: Football data engine** (COMPLETED)
  - StatsBomb Open Data ingestion client with atomic raw JSON caching under `backend/data/raw/`, full raw event payload preservation (`raw_event` field), normalized Pydantic schemas (competitions, seasons, matches, events, lineups, availability), chronologically sorted event streams, pagination and filtering by period/team/event_type, full test suite (20 offline unit tests + live integration test), Phase 1 regression verification, and dynamic match architecture audit.
- [x] **Phase 3: Match Centre & Centralized Active Match Context** (COMPLETED)
  - Centralized `MatchContext` provider and custom hook `useMatch()`.
  - Cascading selectors for Competition, Season, and Match with search and sorting.
  - Backend match statistics calculation engine (`backend/app/services/match_statistics_service.py`) and endpoint `GET /api/matches/{id}/statistics`.
  - Professional Match Scoreboard with teams, score, stadium, referee, stage, and 360 badges.
  - Match Statistics comparison bars (xG, shots, on target, passes, pass completion %, cards, fouls, corners, formations, and explicit possession unavailable notice).
  - Chronological Match Timeline with goals, own goals, penalties, yellow/red cards, substitutions, stoppage time notation (`45+2'`, `90+4'`), and interactive filtering.
  - Team Lineups view with Starting XI, tactical positions, jersey numbers, used/unused substitutes, and disciplinary cards.
  - Data Availability Audit panel (`AVAILABLE`, `NOT_DOWNLOADED`, `NOT_PROVIDED`, `FAILED`).
  - Match Information panel with venue, schedule, and coaching staff.
  - Synchronous state purge and async request cancellation (`AbortController` + sequence checks) for zero stale data leakage on match switch.
  - Automated unit and integration test suite: 29 backend tests passing (including 7 new statistics tests and 2 live tests), 1 health check test passing, frontend integration tests passing with 0 stale leaks, production build passing in 957ms.
- [x] **Phase 4: Team Analytics** (COMPLETED)
  - Dedicated analytical calculation engine (`backend/app/services/team_analytics_service.py`) and API endpoint `GET /api/matches/{id}/team-analytics`.
  - Comprehensive Pydantic models with transparent methodology, numerators, denominators, source field mappings, and clear availability classifications (`backend/app/schemas/team_analytics.py`).
  - Attacking Analytics: Goals (open play, penalties, own goals awarded), total shots, on target, off target, blocked, saved, xG, xG per shot, shot conversion rate, and shot accuracy rate.
  - Passing Analytics: Total passes, completed, incomplete, pass completion rate, directional breakdown (Forward, Lateral, Backward), distance tiers (Short <15u, Medium 15-30u, Long >=30u), crosses, through balls, switches, key passes, assists, and progressive passes.
  - Defensive Analytics: Tackles attempted/won, interceptions, clearances, blocks, ball recoveries, pressures, counterpressures, ground duels, aerial duels won/lost, and aerial duel win rate.
  - Discipline Analytics: Fouls committed, yellow cards, second yellow dismissals, straight reds, total dismissals, offsides, penalties conceded, penalties won.
  - Territorial Analytics: Field Tilt % (share of match final-third completed passes in zone X >= 80), final-third entries (passes and carries entering X >= 80 from deep), final-third completed passes, final-third carries, and progressive carries (advancing >= 10u towards goal center or into penalty box starting beyond own 30%).
  - Advanced Analytics: PPDA pressing intensity with documented pressing zone (opponent passes in def 60% X <= 72 / pressing team defensive actions in opp 60% X >= 48), attack efficiency (goals / SoT), xG differential, and shot volume differential.
  - Period 5 Shootout Segregation: Penalty shootout kicks in tournament knockout games strictly segregated from regulation and extra-time statistics.
  - Zero mock data guarantee: All statistics derived deterministically from StatsBomb event data; missing values distinctly classified as `NOT_PROVIDED` or `INSUFFICIENT_DATA` rather than coerced to 0.0.
  - Centralized MatchContext consumption: `/team-analytics` page consumes `useMatch()`, cleanly handles empty state when no match is selected, purges stale analytics synchronously on match change, and cancels in-flight async requests via `AbortController`.
  - Modular frontend dashboard with navigation tabs ('All Modules', 'Comparison', 'Attacking', 'Passing', 'Defending', 'Discipline', 'Territorial', 'Advanced'), dual-team comparative progress bars, methodology tooltips, dark tactical shimmer skeleton, and mathematical provenance panel.
  - Automated test suite: 39 backend tests passing (including 9 new team analytics unit/integration tests and ASGI endpoint tests), 15 frontend Vitest tests passing with 0 errors, production build passing with 0 errors.
- [x] **Phase 5: Tactical Visualizations** (COMPLETED)
  - Reusable SVG Football Pitch Component (`TacticalPitch.tsx`) strictly mapped to StatsBomb continuous coordinate system `[0, 120] x [0, 80]`, featuring canonical pitch geometry, penalty boxes, 6-yard areas, center circle ($R=9.15$), penalty spots, penalty arcs, corner arcs, and left-to-right attacking direction arrow.
  - Interactive Shot Maps (`ShotMap.tsx`, `ShotMarker.tsx`, `ShotDetailPanel.tsx`): Shot markers with circle radius scaled to Expected Goals ($xG$), outcome color encoding (Goal: Emerald/Gold, Saved: Sky Blue, Blocked: Orange, Off Target: Rose), trajectory lines to destination coordinates on hover/selection, detailed shot inspector, KPI summary cards (Total Shots, Goals, xG, Avg xG, Accuracy %, Conversion %), and filters for team, period, outcome, and shootout kicks.
  - Spatial Event Heatmaps (`TeamHeatmap.tsx`, `PlayerHeatmap.tsx`): Deterministic 2D grid spatial aggregation ($12 \times 8$ cells, $10 \times 10$ units), normalized density ($0.0 \rightarrow 1.0$) with heat color ramp, raw count vs density % toggle, cell hover inspector, category filters (All Events, Passes, Carries, Shots, Defensive Actions, Pressures, Recoveries, Interceptions, Tackles), and period filters with shootout excluded by default.
  - Individual Player Heatmaps: Player selector dropdown from team starters/bench, event location density rendering, and strict methodological disclaimer distinguishing discrete event locations from continuous physical GPS tracking.
  - Team Passing Networks (`PassingNetwork.tsx`): Player nodes positioned at average valid pass origin locations $(\bar{x}, \bar{y})$, directed passing edges with stroke thickness scaled to pass volume, completion rate % and count metrics, minimum pass volume threshold filter ($\ge 1, \ge 2, \ge 3, \ge 5, \ge 8$), completed passes only toggle, and interactive hover highlighting connected passing lines.
  - Formation & Starting Positions (`FormationView.tsx`): Starting XI pitch placement from official StatsBomb `Starting XI` events mapped to canonical pitch coordinates, hyphenated formation labels (e.g. 4-3-3, 4-4-1-1), starters roster, and substitutes bench.
  - Tactical Event Distribution (`EventDistribution.tsx`): Categorized event frequency comparison (Passes, Carries, Shots, Pressures, Tackles, Interceptions, Clearances, Recoveries, Blocks, Fouls, Aerial Duels) with proportional dual-team split bars.
  - Dedicated backend endpoints under `/api/matches/{match_id}/tactical/`:
    - `GET /shot-map`
    - `GET /heatmap`
    - `GET /passing-network`
    - `GET /formations`
    - `GET /event-distribution`
  - Dedicated frontend page at `/tactical-viz` (and `/tactical`) consuming `useMatch()` with synchronous state invalidation, zero stale leakage, loading skeleton, error retry, and empty state.
  - Comprehensive automated test suite: 56 backend unit/integration/ASGI tests passing (including 12 new tactical tests), 22 frontend Vitest tests passing with 0 errors, production build passing with 0 errors in 1.04s.
- [x] **Phase 6: Player Analytics** (COMPLETED)
  - Dedicated analytical calculation engine (`backend/app/services/player_analytics_service.py`), deterministic role-weighted rating engine (`backend/app/services/player_rating_service.py`), and dedicated API router (`backend/app/api/v1/players.py`).
  - Comprehensive Pydantic models for participation telemetry, statistical sections (Attacking, Passing, Defending, Discipline, Goalkeeping), Per-90 normalized stats, deterministic 0–10 ratings, and dual-player head-to-head comparisons (`backend/app/schemas/player_analytics.py`).
  - Match Player Roster Extraction: Squad rosters for both teams, starter vs substitute participation classification, exact playing time computation (supporting nominal regulation 90-min matches, 120-min extra-time knockout games, and tactical substitutions).
  - Deterministic Player Performance Rating Engine (0.0 to 10.0 scale, baseline 6.0): 8 tactical role profiles (Goalkeeper, Centre-Back, Full-Back, Defensive Midfielder, Central Midfielder, Attacking Midfielder, Winger, Striker), role-weighted component dimensions (Attacking, Passing, Defending, Progression, Discipline, Goalkeeping), positive & negative key contribution event factors (+/- delta score tracking), and transparent confidence classifications based on minutes played (High >=60m, Medium 30-59m, Partial 15-29m, Insufficient <15m).
  - Per-90 Normalization Engine: Normalized rates for goals, assists, shots, xG, key passes, total passes, completed passes, tackles, interceptions, recoveries, and pressures, with explicit statistical sample reliability flags (minimum 15 minutes threshold).
  - Head-to-Head Comparative Engine: Dual player comparison across identical or contrasting tactical roles, role compatibility assessment with contextual disparity notes, and normalized 0-100 radar metric dimensions for multi-axis radar visualization.
  - Dedicated backend endpoints under `/api/matches/{match_id}/players/`:
    - `GET /matches/{match_id}/players` (Squad rosters, positions, playing minutes, and event counts)
    - `GET /matches/{match_id}/players/{player_id}/analytics` (Comprehensive single-player profile)
    - `GET /matches/{match_id}/players/{player_id}/rating` (Isolated deterministic rating breakdown)
    - `GET /matches/{match_id}/players/compare` (Dual player comparison & radar data)
  - Modular frontend dashboard at `/player-analytics` (and `/players`) consuming `useMatch()`:
    - Squad selector sidebar (`PlayerSelector.tsx`) with Home/Away team tabs, live search bar, and Starter vs Used Sub vs Bench groupings.
    - Player profile header (`PlayerProfileHeader.tsx`) with jersey badge, position, role, playing time, actions count, and overall rating badge.
    - Role-adaptive KPI overview cards (`PlayerOverviewCards.tsx`) adapting between outfield players (Goals, Assists, xG, Pass Acc %, Tackles, Rating) and goalkeepers (Saves, Conceded, Save %, Sweeper Actions, Distribution Acc, Rating).
    - Detailed statistical sections (`PlayerStatisticalSections.tsx`) with tabbed category inspectors for Attacking, Passing, Defending, Discipline, and Goalkeeping.
    - Performance rating breakdown card (`PlayerRatingCard.tsx`) displaying overall score, role-specific component bars, key positive/negative event contribution pills, and methodology documentation.
    - Per-90 normalized table (`PlayerPer90Table.tsx`) with reliability sample badges and formula definitions.
    - Recharts multi-axis radar chart & comparison view (`PlayerComparisonView.tsx`) with role compatibility indicators and side-by-side winning metric highlighting.
    - Spatial action heatmap (`PlayerHeatmapWrapper.tsx`) displaying pitch action density across categories (All, Passes, Carries, Shots, Defensive).
    - Synchronous state purge and async request cancellation (`AbortController`) on match switch to prevent stale data leakage.
  - Automated test suite: 76 backend tests passing (including 16 new player analytics unit, integration, and ASGI tests), 30 frontend tests passing with 0 errors across 4 test suites, production build passing with 0 errors in 1.69s.
- [x] **Phase 7: Minute-by-Minute Analysis** (COMPLETED)
  - Core calculation engine (`backend/app/services/minute_analysis_service.py`), comprehensive schemas (`backend/app/schemas/minute_analysis.py`), and dedicated API endpoints (`backend/app/api/v1/minute_analysis.py`).
  - Match clock normalization engine deterministically formatting regulation, additional stoppage time (`45+2'`, `90+4'`, `105+1'`, `120+3'`), extra time periods (1, 2, 3, 4), and isolating penalty shootouts (Period 5 `[PEN]`).
  - Deterministic important turning point detection and categorization (GOAL, OWN_GOAL, PENALTY_GOAL, RED_CARD, SECOND_YELLOW, YELLOW_CARD, SUBSTITUTION, WOODWORK, BIG_CHANCE) with explicit UI pills and justification reasons.
  - Deterministic natural-language event description generator generating rich, contextual text (e.g. shot outcomes, xG, body part, substitutions incoming/outgoing, cards, fouls, duels, clearances, period starts/ends) without any LLM dependency.
  - Event-based attacking activity and net momentum scoring algorithm (+5.0 goal, +3.0 shot on target, +1.5 other shot, +1.2 corner, +1.0 penalty box entry, +0.5 progressive action, +0.8 attacking third foul won) with shootout phase segregation.
  - Structured period breakdown engine segmenting performance (start/end minutes, durations, goals, shots, cards, substitutions, timestamps) across First Half, Second Half, Extra Time 1, Extra Time 2, and Penalty Shootout.
  - Dedicated backend endpoints under `/api/matches/{match_id}/minute-analysis`:
    - `GET /matches/{match_id}/minute-analysis` (Chronological paginated feed with filters for period, team, player, event type, minute range, turning points only)
    - `GET /matches/{match_id}/minute-analysis/summary` (Minute slices with event breakdown, attacking activity, and net momentum)
    - `GET /matches/{match_id}/minute-analysis/periods` (Period-by-period segment analysis)
  - Modular frontend dashboard at `/minute-analysis` integrated with centralized `MatchContext`:
    - `PeriodSelector.tsx`: Interactive period pill selector with score and shot tallies.
    - `EventBasedActivityChart.tsx`: Recharts attacking momentum wave with Home (+) vs Away (-) balance and interactive minute focus.
    - `MinuteBreakdownPanel.tsx`: Granular inspector for any focused minute slice showing action breakdowns and key turning points.
    - `ImportantEventsList.tsx`: Highlights reel of critical match turning points.
    - `EventFilterBar.tsx`: Multi-criteria filter controls (team, action type, minute window, turning points toggle).
    - `MatchEventTimeline.tsx`: Full chronological event stream with pagination, clock badges, and detail triggers.
    - `EventDetailModal.tsx`: Modal popup with interactive pitch preview plotting event coordinates on [0, 120] x [0, 80] StatsBomb grid and technical attributes.
    - Synchronous state purge and `AbortController` cancellation on match switch to prevent stale data leakage.
  - Complete automated test suite: 112 backend tests passing (including 25 new minute analysis unit/regression tests), 38 frontend Vitest tests passing with 0 errors across 5 test suites, production build passing with 0 errors in 1.34s.
- [x] **Phase 8: AI Football Intelligence** (COMPLETED)
  - Core AI engine under `backend/app/ai_engine/`: non-blocking Ollama client (`ollama_client.py`), FAISS CPU vector retrieval over GFCC coaching documents (`coaching_rag.py`), regex/intent classifier (`intent_detector.py`), multi-service analytical evidence extractor (`evidence_orchestrator.py`), JSON session persistence (`conversation_service.py`), and master orchestrator (`ai_intelligence_service.py`).
  - Dual RAG Pipeline: Coaching RAG with 37 semantic sections across 32 pages of the official GFCC Part 2 course textbook (`gfcc-part-2.pdf`) citing document name, page number, and similarity score; Match Knowledge RAG extracting exact StatsBomb metrics across Phases 1–7.
  - Source-grounded reliability architecture: deterministic structured fallback engine active whenever local Ollama is offline or unconfigured, ensuring evidence-grounded tactical responses with citations, while numeric metrics remain strictly calculated by deterministic backend services.
  - Canonical match clocks: strictly enforces canonical notation ($45+1'$, $90+2'$, $105+1'$, $120+1'$, $PEN$).
  - Dedicated backend endpoints under `/api/ai`: `/status`, `/models`, `/config`, `/config/model`, `/chat`, `/chat/stream`, `/conversations`, `/conversations/{id}`, `/rag/reindex`.
  - Comprehensive frontend workspace at `/ai-intelligence` (and `/ai`):
    - `AIWorkspaceHeader.tsx`: match telemetry, Ollama connectivity status, active model pill, and RAG re-index trigger.
    - `AIConversationSidebar.tsx`: session history, message counts, active conversation switching, and deletion.
    - `AIMessageList.tsx`: chat message stream with user/assistant bubbles, role avatars, intent badges, and evidence drawer triggers.
    - `AIMessageComposer.tsx`: auto-expanding composer with quick-prompt chips, keyboard shortcuts, and disabled states.
    - `AIEvidenceDrawer.tsx`: slide-out drawer displaying verified StatsBomb metrics and GFCC citations.
    - `AIModelSelectorModal.tsx`: modal dialog for switching active Ollama models.
  - Automated test suite: 15 backend unit and integration tests passing (`test_ai_intelligence.py`), 45 frontend tests passing across all 6 test suites, production build passing with 0 errors in 1.73s.
- [x] **Phase 9: Professional Match Reports** (COMPLETED)
  - Dedicated match report assembly and publication-quality PDF generation engine using ReportLab (`backend/app/services/report_generation_service.py`).
  - Professional multi-page PDF generation with `NumberedCanvas` (dynamic two-pass rendering for running header on pages 2+, running footer with "Page X of Y", and official StatsBomb branding/open data compliance notices).
  - End-to-end report coverage synthesizing Phase 1-8 outputs: Match facts, executive summary, comprehensive comparative stats table with Home vs Away proportional bars, team tactical profiles, tactical systems/pitch visualization summaries, top performers with deterministic ratings and confidence badges, canonical timeline ($45+1'$, $90+2'$, $105+1'$, $120+1'$, $PEN$), and AI analyst commentary grounded in verified StatsBomb telemetry and GFCC coaching materials.
  - Transparent data availability handling: Possession % strictly marked `NOT_PROVIDED` ("N/A") and never coerced to 0 or 0.0%.
  - Extra time and penalty shootout segregation: Period 5 shootout excluded from regulation statistics while preserved in chronological timeline and score banner.
  - Dedicated FastAPI endpoints under `/api/matches/{match_id}/reports`:
    - `POST /matches/{match_id}/reports` (Generate and persist report JSON & PDF)
    - `GET /matches/{match_id}/reports` (List generated reports for match)
    - `GET /matches/{match_id}/reports/{report_id}` (Retrieve report JSON)
    - `GET /matches/{match_id}/reports/{report_id}/pdf` (Download binary PDF document)
  - Dedicated frontend workspace at `/match-reports` (and `/reports`) integrated with centralized `MatchContext`:
    - `ReportHeader.tsx`: Title, active match score hero banner, duration, extra time & shootout pills, regenerate and download PDF triggers.
    - `ReportSectionNavigation.tsx`: Sticky quick-scroll tab navigation across all 7 report sections.
    - `ReportExecutiveSummary.tsx`: Outcome headline, key match events, statistical disparities, attacking/defensive observations, and data coverage audit checklist.
    - `ReportStatisticsSection.tsx`: Comparative table with proportional visual bars and missing data footnotes.
    - `ReportTeamAnalysis.tsx`: Attacking, Passing, Defending, Pressing (PPDA), Field Tilt, and Discipline cards with home/away/comparative views.
    - `ReportTacticalSection.tsx`: Formations, shot map, passing network, and field dominance spatial summaries.
    - `ReportPlayerSection.tsx`: Top performers with overall rating out of 10.00, role, minutes played, and Rating Confidence badges (`HIGH`, `MEDIUM`, `PARTIAL`, `INSUFFICIENT`).
    - `ReportTimelineSection.tsx`: Chronological events with canonical match clock formatting ($4'$, $23'$, $45+1'$, $90+2'$, $105+1'$, $120+1'$, $PEN$).
    - `ReportAICommentary.tsx`: Tactical narrative, team strengths/vulnerabilities, coaching directives, citations, and disclaimer.
  - Automated test suite: 142 backend unit and regression tests passing (100%), 50 frontend Vitest tests passing with 0 errors across all 7 test suites, production build passing with 0 errors in 1.78s.
- [x] **Phase 10: Final integration, verification & production readiness** (COMPLETED)
  - System-wide integration and cross-service domain harmonization across all 7 tactical workspaces (Match Centre, Team Analytics, Tactical Visualizations, Player Analytics, Minute-by-Minute Analysis, AI Football Intelligence, and Professional Match Reports).
  - Authoritative football data reconciliation verified 100% bitwise identical across all domain services (`MatchStatisticsService`, `TeamAnalyticsService`, `TacticalVisualizationService`, `PlayerAnalyticsService`, `MinuteAnalysisService`, and `ReportGenerationService`) for benchmark fixtures Canada vs Morocco (`3857276`) and Argentina vs France (`3869685`).
  - Strict preservation of data integrity: Possession % strictly marked `NOT_PROVIDED` ("N/A"), canonical stoppage time notation ($45+1'$, $90+2'$, $105+1'$, $120+1'$), and shootout event segregation from regulation tallies.
  - Centralized `MatchContext` audit: Zero stale data leakage between fixtures with synchronous state purges and out-of-order race protection (`sequenceRef`, `activeMatchIdRef`, `AbortController`).
  - Security hardening: Path traversal prevention via filename regex validation and strict match boundary isolation.
  - Complete regression test telemetry: 147 backend unit/integration tests passing (100% in 94.18s), 51 frontend Vitest tests passing across all 7 test suites (100% in 7.57s), production build passing with 0 errors in 1.97s, and oxlint linter passing with 0 errors.
  - Final integration report documented in `PHASE_10_FINAL_INTEGRATION_REPORT.md`. All 10 phases completed and verified. Production ready.
