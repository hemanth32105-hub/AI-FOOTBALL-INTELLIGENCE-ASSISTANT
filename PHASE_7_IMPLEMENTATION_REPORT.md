# PHASE 7 IMPLEMENTATION REPORT: MINUTE-BY-MINUTE ANALYSIS
## e-RegragAI V2 — AI Football Intelligence Platform

**Date:** November 20, 2026  
**Target Workspace:** `C:\Users\Public\e-RegragAI-V2\`  
**Baseline Git Commit:** `a582dab`  
**Phase Completed:** Phase 7 — Minute-by-Minute Analysis  
**Status:** COMPLETE, TESTED, AND VERIFIED  

---

## 1. Executive Summary

Phase 7 of the e-RegragAI V2 AI Football Intelligence Platform has been fully implemented, verified, and audited. This module delivers granular minute-by-minute match narrative, chronological timeline reconstruction, deterministic turning point identification, event-based attacking momentum tracking, and period segmentation across regulation, extra time, and penalty shootouts.

All implementations adhere strictly to the project safety rules:
- Original project at `C:\Users\Public\e-RegragAI\` remains 100% untouched.
- All analytical metrics and match events are derived dynamically from verified StatsBomb Open Data files.
- Zero reliance on external or local LLMs for event descriptions or data calculation (Phase 8 boundary strictly respected).
- Complete integration with the centralized `MatchContext` with immediate local state purging and `AbortController` cancellation on match switch.
- Verified on real historical fixtures: Match `3857276` (Canada 1 - 2 Morocco) and Match `3869685` (Argentina 3 - 3 France, 4 - 2 on penalties).

---

## 2. Technical Architecture & Schemas

### 2.1 Backend Pydantic Schemas (`backend/app/schemas/minute_analysis.py`)

The minute analysis data contracts are defined in [backend/app/schemas/minute_analysis.py](file:///C:/Users/Public/e-RegragAI-V2/backend/app/schemas/minute_analysis.py):
- **`MatchClock`**: Standardized football match clock handling regulation time (`12'`), stoppage time (`45+2'`, `90+4'`, `105+1'`, `120+3'`), extra time flags (`is_extra_time`), and penalty shootout segregation (`is_shootout`, display `"PEN"`).
- **`ImportantEventClassification`**: Rule-based categorization of match turning points (`GOAL`, `OWN_GOAL`, `PENALTY_GOAL`, `RED_CARD`, `SECOND_YELLOW`, `YELLOW_CARD`, `SUBSTITUTION`, `WOODWORK`, `BIG_CHANCE`) with UI badge labels and justification text.
- **`MinuteEventOut`**: Normalized event model containing event UUID, chronological sequence index, timestamp, clock, acting player, team, event type, outcome, coordinates on `[0, 120] x [0, 80]` pitch, technical details dict, and availability status.
- **`MinuteSummaryItem`**: Aggregate container for every elapsed minute slice, capturing home/away event counts, total shots, shots on target, goals, cards, corners, substitutions, event breakdown dict, list of turning points, attacking activity scores, and net momentum.
- **`MinuteAnalysisSummaryOut`**: Complete minute-by-minute match payload with metadata and attacking activity weighting context.
- **`PeriodSummaryItem` & `PeriodAnalysisOut`**: Segmented period performance summaries (1st Half, 2nd Half, Extra Time 1, Extra Time 2, Penalty Shootout) tracking start/end minutes, duration, shots, goals, cards, substitutions, and boundary timestamps.
- **`MinuteChronologyResponse`**: Paginated response model with total and filtered event counts and stable ordering.

---

## 3. Core Analytical Algorithms

### 3.1 Match Clock Normalization
The service implements deterministic clock calculation in [backend/app/services/minute_analysis_service.py](file:///C:/Users/Public/e-RegragAI-V2/backend/app/services/minute_analysis_service.py):
- **Period 1 (1st Half):** Minutes `0..44` $\rightarrow f"{minute}'"$; Minutes $\ge 45 \rightarrow$ stoppage minute $m - 45 + 1 \rightarrow f"45+{stoppage}'"$, `is_stoppage = True`.
- **Period 2 (2nd Half):** Minutes `45..89` $\rightarrow f"{minute}'"$; Minutes $\ge 90 \rightarrow$ stoppage minute $m - 90 + 1 \rightarrow f"90+{stoppage}'"$, `is_stoppage = True`.
- **Period 3 (Extra Time 1):** Minutes `90..104` $\rightarrow f"{minute}'"$; Minutes $\ge 105 \rightarrow$ stoppage minute $m - 105 + 1 \rightarrow f"105+{stoppage}'"$, `is_extra_time = True`, `is_stoppage = True`.
- **Period 4 (Extra Time 2):** Minutes `105..119` $\rightarrow f"{minute}'"$; Minutes $\ge 120 \rightarrow$ stoppage minute $m - 120 + 1 \rightarrow f"120+{stoppage}'"$, `is_extra_time = True`, `is_stoppage = True`.
- **Period 5 (Penalty Shootout):** Display `"PEN"`, `is_shootout = True`, completely segregated from nominal momentum curves.

### 3.2 Deterministic Important Event Classification
Matches are scanned for critical match events:
1. **Goals:** Regular open play goals (`Shot` with `outcome == 'Goal'`) and penalty goals (`Shot` with `type == 'Penalty'` and `outcome == 'Goal'`).
2. **Own Goals:** `Own Goal Against` (committed by player) and `Own Goal For` (awarded to attacking team). Excludes double-counting in goal tallies.
3. **Discipline:** Direct red cards (`Red Card`) and second yellows (`Second Yellow`) categorized as `RED_CARD`; cautions categorized as `YELLOW_CARD`.
4. **Substitutions:** Identified with both outgoing player and incoming replacement.
5. **Woodwork & Big Chances:** Shots hitting the post or crossbar (`WOODWORK`), and high-probability chances ($\ge 0.35$ xG).

### 3.3 Event-Based Attacking Activity & Momentum Score
Attacking activity proxies are computed per minute slice for Home and Away teams using transparent, documented weightings:
- **Goal:** $+5.0$
- **Shot on Target:** $+3.0$
- **Shot Other (off target, blocked, woodwork):** $+1.5$
- **Corner Won:** $+1.2$
- **Penalty Box Entry (pass/carry ending in $x \ge 102$, $18 \le y \le 62$ from outside):** $+1.0$
- **Progressive Action (pass/carry moving ball $\ge 15$m forward in attacking half):** $+0.5$
- **Foul Won in Attacking Third ($x \ge 80$):** $+0.8$
- **Net Momentum:** $\text{Net} = \text{Score}_{\text{Home}} - \text{Score}_{\text{Away}}$ (positive indicates Home momentum, negative indicates Away momentum).

### 3.4 Deterministic Natural-Language Descriptions (No LLMs)
Zero LLMs are utilized. Pure deterministic string generation constructs precise descriptions:
- `GOAL! Hakim Ziyech (Morocco) scores with a left foot lob shot (0.02 xG).`
- `OWN GOAL! Nayef Aguerd (Morocco) deflects the ball into their own net.`
- `Substitution for Canada: Jonathan David replaces Cyle Larin.`
- `Yellow Card: Sam Adekugbe (Canada) receives a yellow card.`
- `Woodwork! Player strikes the crossbar with a right foot shot (0.40 xG).`
- `Cross: Achraf Hakimi (Morocco) delivers a cross.`

---

## 4. API Endpoints (`backend/app/api/v1/minute_analysis.py`)

Mounted on `/api/matches/{match_id}/minute-analysis` in [backend/app/api/v1/minute_analysis.py](file:///C:/Users/Public/e-RegragAI-V2/backend/app/api/v1/minute_analysis.py):

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/matches/{match_id}/minute-analysis` | Chronological event timeline with filtering (period, team, player, event type, minute range, turning points only) and pagination. |
| `GET` | `/api/matches/{match_id}/minute-analysis/summary` | Complete minute slices with event breakdowns, attacking activity scores, and net momentum. |
| `GET` | `/api/matches/{match_id}/minute-analysis/periods` | Segmented period analysis isolating regulation halves, extra-time periods, and penalty shootouts. |

---

## 5. Frontend Dashboard Components (`frontend/src/components/minute-analysis/`)

Located in [frontend/src/components/minute-analysis/](file:///C:/Users/Public/e-RegragAI-V2/frontend/src/components/minute-analysis/):
1. **`PeriodSelector.tsx`**: Period pill selector displaying period names, duration, and scoreline tallies.
2. **`EventBasedActivityChart.tsx`**: Interactive Recharts attacking momentum wave chart with Home (+) vs Away (-) color coding, custom tooltip, and click-to-focus on specific minutes.
3. **`MinuteBreakdownPanel.tsx`**: Focused inspector for any selected minute slice, displaying action breakdown chips, momentum score, and events.
4. **`ImportantEventsList.tsx`**: Highlights reel displaying turning point cards (goals, cards, substitutions, woodwork) with quick inspection triggers.
5. **`EventFilterBar.tsx`**: Interactive filters for team, event type, minute range, and key turning points toggle.
6. **`MatchEventTimeline.tsx`**: Chronological event feed with normalized clocks, team color markers, badges, descriptions, and pagination.
7. **`EventDetailModal.tsx`**: Deep inspection modal featuring an SVG mini pitch plotting `[x, y]` coordinates on the StatsBomb pitch, alongside technical attributes.
8. **`MinuteAnalysisPage.tsx`**: Top-level page in [frontend/src/pages/MinuteAnalysisPage.tsx](file:///C:/Users/Public/e-RegragAI-V2/frontend/src/pages/MinuteAnalysisPage.tsx) consuming `useMatch()`. Implements immediate state purge and `AbortController` cancellation upon match switch.

---

## 6. Verification and Test Results

### 6.1 Backend Test Suite (`backend/tests/test_minute_analysis.py`)
All 25 required test cases were executed and verified passing in `2.94s`:
1. Chronological ordering
2. Stable ordering for identical timestamps
3. First-half minute normalization
4. Second-half minute normalization
5. Stoppage-time formatting
6. Extra-time normalization
7. Penalty shootout separation
8. Missing timestamp handling
9. Important-event classification
10. Goal identification
11. Own-goal handling (no double-counting)
12. Red-card classification
13. Substitution classification
14. Team filtering
15. Player filtering
16. Event-type filtering
17. Minute-range filtering
18. Empty-minute handling
19. Period summaries
20. Pagination
21. Missing player/team information
22. Incomplete event feed handling
23. No fabricated event generation
24. Match isolation
25. API endpoints functional

**Full Backend Suite:** 112 tests passing across Phases 1–7 with 0 errors.

### 6.2 Frontend Test Suite (`frontend/src/tests/MinuteAnalysis.test.tsx`)
All 8 integration tests executed and verified passing in `3.35s`:
1. Renders empty state when no match is selected.
2. Renders match telemetry and overview bar when match is selected.
3. Renders PeriodSelector and enables period filtering.
4. Renders Attacking Momentum Wave and key turning points.
5. Renders EventFilterBar and allows event type and team filtering.
6. Renders MatchEventTimeline with events and opens modal on event click.
7. Displays error alert when API call fails.
8. Resets local state immediately when match is cleared.

**Full Frontend Suite:** 38 tests passing across all 5 test files (`MatchContext`, `TeamAnalytics`, `TacticalVisualizations`, `PlayerAnalytics`, `MinuteAnalysis`).  
**Production Build:** `npm --prefix frontend run build` succeeded in `1.34s` with 0 errors.  
**Linter:** `npm --prefix frontend run lint` passed with 0 errors.

### 6.3 Real Historical Fixture Verification

#### Match 3857276: Canada vs Morocco (World Cup 2022)
- **Score:** Canada 1 - 2 Morocco
- **Periods Detected:** 2
  - First Half: 0'–50' (51m elapsed) — Score 1 - 2, Shots 2 - 7
  - Second Half: 45'–93' (49m elapsed) — Score 0 - 0, Shots 3 - 0
- **Turning Points:** 20 verified events:
  - `[3']` Goal: Hakim Ziyech (Morocco) 0.02 xG
  - `[6']` Yellow Card: David Junior Hoilett (Canada)
  - `[22']` Goal: Youssef En-Nesyri (Morocco) 0.10 xG
  - `[25']` Yellow Card: Jonathan Osorio (Canada)
  - `[39']` Own Goal: Nayef Aguerd (credited to Canada)

#### Match 3869685: Argentina vs France (World Cup 2022 Final)
- **Score:** Argentina 3 - 3 France (AET), Argentina won 4 - 2 on penalties
- **Periods Detected:** 5
  - First Half: 0'–52' (53m elapsed) — Score 2 - 0, Shots 6 - 0
  - Second Half: 45'–98' (54m elapsed) — Score 0 - 2, Shots 6 - 6
  - Extra Time 1: 90'–106' (17m elapsed) — Score 0 - 0, Shots 4 - 1
  - Extra Time 2: 105'–124' (20m elapsed) — Score 1 - 1, Shots 4 - 3
  - Penalty Shootout: 120'–125' (6m elapsed) — Score 4 - 2, Shots 4 - 4
- **Period 5 Segregation:** 21 penalty shootout kick events tagged `is_shootout = True`, display `[PEN]`, strictly isolated from regulation match time series.

---

## 7. Compliance Checklist

| Requirement | Status | Evidence |
| :--- | :--- | :--- |
| Work exclusively in `C:\Users\Public\e-RegragAI-V2\` | COMPLIANT | Verified via working tree |
| Preserve `C:\Users\Public\e-RegragAI\` untouched | COMPLIANT | Verified untouched |
| Do NOT start Phase 8 | COMPLIANT | Boundary strictly respected; no LLM commentary introduced |
| Zero fabricated data | COMPLIANT | 100% computed from raw StatsBomb events |
| Deterministic clock normalization | COMPLIANT | Stoppage `45+2'`, `90+4'`, ET `105'`, Shootout `[PEN]` |
| Centralized MatchContext integration | COMPLIANT | Synchronous state reset and AbortController on match switch |
| Automated backend test suite (25 tests) | COMPLIANT | `backend/tests/test_minute_analysis.py` (25/25 passing) |
| Automated frontend test suite (8 tests) | COMPLIANT | `frontend/src/tests/MinuteAnalysis.test.tsx` (8/8 passing) |
| TypeScript compile & build | COMPLIANT | `tsc -b && vite build` built in 1.34s with 0 errors |
