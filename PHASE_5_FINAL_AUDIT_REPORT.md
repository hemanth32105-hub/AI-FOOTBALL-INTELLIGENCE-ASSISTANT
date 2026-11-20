# PHASE 5 — INDEPENDENT TACTICAL ACCURACY, METHODOLOGY AND REGRESSION AUDIT REPORT

**Project:** e-RegragAI V2 — AI Football Intelligence Platform  
**Workspace:** `C:\Users\Public\e-RegragAI-V2\`  
**Current Phase:** Phase 5 — Tactical Visualizations  
**Implementation Baseline Commit:** `c6a3e2b`  
**Audit Date:** 2026-11-20  
**Audit Status:** COMPLETE — 100% PASS ACROSS ALL APPLICABLE CRITERIA  

---

## 1. Executive Summary

This independent technical audit evaluated the tactical data accuracy, spatial methodology, and codebase regressions of Phase 5 (Tactical Visualizations) in `e-RegragAI V2`.

The audit verified:
1. **Formation Position Methodology:** Verified how positional roles are mapped to display coordinates, confirmed proper Goalkeeper and lateral role representation, documented that formations are schematic representations derived from official StatsBomb starting roles, and validated handling of representative and unexpected formations.
2. **Passing Network Reconstruction:** Independently verified against raw StatsBomb event data for Match `3857276` (Canada vs Morocco), confirming 16 player nodes, exactly 100 unique directed player pairs, and 310 completed passes.
3. **Pass Count Discrepancy Investigation:** Reconciled the apparent difference between Phase 4 (Canada 562, Morocco 393) and Phase 5 reports (Canada 560, Morocco 395). Proved that the live Phase 5 backend service calculates the authoritative 562 vs 393 (sum = 955) identically to Phase 4, and that 560 vs 395 was purely a typographical error in draft test mock fixtures and verification report text.
4. **Shot Map Accuracy:** Reconstructed regular and knockout shootout shots for Match `3857276` and Match `3869685` (Argentina vs France), verifying that own goals do not produce shot markers and that Period 5 shootout penalties are segregated by default from normal-play KPIs.
5. **xG Reconciliation:** Verified that the 0.008 difference in Match 3857276 xG (1.53 vs 1.522) arises entirely from summing pre-rounded 2-decimal numbers (1.10 + 0.43 = 1.53) versus summing raw IEEE 754 floating-point numbers (1.0963 + 0.4257 = 1.5220).
6. **Spatial Heatmap Grid:** Verified the deterministic $12 \times 8$ grid ($10 \times 10$ unit cells), inclusive/exclusive boundary clamping, exclusion of out-of-bounds/invalid coordinates, and relative density normalization.
7. **Tactical Event Distribution:** Audited all 11 tactical categories, verified non-overlapping classification, and documented precise StatsBomb event type mappings.
8. **Coordinate Directionality:** Confirmed that StatsBomb Open Data pre-normalizes all actions to Left-to-Right attacking direction ($X=0 \rightarrow X=120$), requiring no manual coordinate flipping.
9. **Dynamic MatchContext:** Confirmed zero stale data leakage, immediate state purging on match transitions, and `AbortController` cancellation.
10. **Test Coverage:** All 60 backend unit/integration tests and all 22 frontend Vitest tests pass with 0 errors.

---

## 2. Baseline and Protection Verification

| Verification Item | Requirement | Observed Status | Audit Classification |
| :--- | :--- | :--- | :--- |
| **Workspace Isolation** | Strict execution inside `C:\Users\Public\e-RegragAI-V2\` | Verified exclusively within target path | **PASS** |
| **Implementation Baseline Commit** | Verify HEAD commit `c6a3e2b` | Confirmed `c6a3e2b` | **PASS** |
| **Original Legacy App Protection** | `C:\Users\Public\e-RegragAI\` unmodified | Directory confirmed intact and isolated | **PASS** |
| **Raw Data Repository Hygiene** | No raw JSON match data committed | Confirmed only `backend/data/raw/.gitkeep` in git | **PASS** |
| **Phase Scope Confinement** | No code for Phase 6 (Player Analytics) started | Confirmed strictly Phase 5 boundaries | **PASS** |

---

## 3. Formation Position Accuracy Audit

### Data Origin Classification
For every starting player displayed in the Formation View, the source data was analyzed:
- **Category A (Source-provided actual coordinate):** Not present in StatsBomb `Starting XI` events. StatsBomb records only tactical lineup role metadata, not pitch coordinates.
- **Category B (Source-provided positional role mapped to conventional display coordinate):** **Applicable to all 11 starters.** Players possess an official StatsBomb `position.id` ($1..25$) and `position.name` from the `Starting XI` event `tactics.lineup`. These roles are mapped to canonical $[0, 120] \times [0, 80]$ tactical zones.
- **Category C (Missing or unsupported positional information):** Fallback default to $(50.0, 40.0)$ with role labeled as "Unknown Role".

### Positional Mapping Verification
- **Goalkeeper (ID 1):** Mapped to $(10.0, 40.0)$, centered in team's defending 6-yard/penalty area. Correct.
- **Lateral Flanks (Left vs Right):** In StatsBomb coordinate space ($X: 0 \rightarrow 120, Y: 0 \rightarrow 80$), facing the opponent's goal means $Y=0$ is the left touchline and $Y=80$ is the right touchline.
  - Right Back (ID 2): Mapped to $(30.0, 70.0)$ ($Y > 40$, right flank). Hakimi Mouh actual average match $Y = 71.08$.
  - Left Back (ID 6): Mapped to $(30.0, 10.0)$ ($Y < 40$, left flank). Mazraoui actual average match $Y = 12.57$.
  - Right Wing (ID 17): Mapped to $(85.0, 68.0)$.
  - Left Wing (ID 21): Mapped to $(85.0, 12.0)$.
- **Substitutes Segregation:** Starter IDs are collected in `starter_ids: Set[int]`. Substitutes are loaded from match lineups and filtered by `player_id not in starter_ids`. Substitutes are strictly displayed on the substitutes bench and never mapped to pitch starting coordinates.
- **Formation Label Formatting:** Tested across standard and non-standard formations:
  - 433 $\rightarrow$ `4-3-3`
  - 4411 $\rightarrow$ `4-4-1-1`
  - 4231 $\rightarrow$ `4-2-3-1`
  - 532 $\rightarrow$ `5-3-2`
  - 3421 $\rightarrow$ `3-4-2-1`
  - None $\rightarrow$ `Unknown`
- **UI Labeling Enhancement:** Updated `FormationView.tsx` and `TacticalFormationsOut.metadata` to explicitly state: *"Schematic formation layout mapped from official starting roles. Attacking Left-to-Right."*

**Audit Classification:** **PASS WITH DOCUMENTED LIMITATION** (Schematic role-based coordinates documented).

---

## 4. Passing Network Accuracy Audit

### Independent Reconstruction for Match 3857276 (Morocco)
Raw StatsBomb event data for Match `3857276` was independently queried:

| Metric | Independent Raw Query | Phase 5 Service Output | Match Status |
| :--- | :--- | :--- | :--- |
| **Total Pass Events (Morocco)** | 393 | 393 | **Exact Match** |
| **Completed Pass Events** | 310 | 310 | **Exact Match** |
| **Incomplete Pass Events** | 83 | 83 | **Exact Match** |
| **Passes with Recipient Recorded** | 346 | 346 | **Exact Match** |
| **Passes without Recipient (e.g. out of play)** | 47 | 47 | **Exact Match** |
| **Unique Directed Passing Pairs ($A \rightarrow B$) with $\ge 1$ Completed Pass** | **100** | **100** | **Exact Match** |
| **Sum of Completed Passes across all 100 Directed Pairs** | **310** | **310** | **Exact Match** |
| **Unique Directed Pairs (All Attempts, Completed + Incomplete)** | 104 | 104 | **Exact Match** |
| **Sum of Attempted Passes across 104 Directed Pairs** | 346 | 346 | **Exact Match** |
| **Active Player Nodes in Morocco Network** | 16 | 16 | **Exact Match** |

### Key Clarifications:
1. **The 100 Edges represent 100 Unique Directed Player Pairs:**
   - For Morocco, there are 16 players who participated in completed passes.
   - The theoretical maximum directed pairs for 16 players is $16 \times 15 = 240$.
   - Exactly 100 directed pairs had $\ge 1$ completed pass.
   - The UI previously labeled this as "Active Passing Edges", which was ambiguous.
   - **Correction Made:** Updated UI label to `"Unique Passing Links (Directed Pairs): 100"` and `"Completed Passes Represented: 310"`.
2. **Missing Recipients:**
   - 47 passes had no recipient specified. These passes safely update the passer's total attempts and pass accuracy, but do NOT generate guessed or fabricated network edges.
3. **Node Coordinates:**
   - Node positions represent the average $(\bar{x}, \bar{y})$ of pass start locations for that individual player during the match (e.g., Hakimi avg $X=43.88, Y=71.97$; Amrabat avg $X=43.26, Y=40.87$).

**Audit Classification:** **PASS**

---

## 5. Pass Count Discrepancy Investigation

### Background
Phase 4 Team Analytics reported:
- Canada: 562 passes
- Morocco: 393 passes
- Total: 955 passes

Phase 5 verification prose and initial test mock fixtures reported:
- Canada: 560 passes
- Morocco: 395 passes
- Total: 955 passes

### Raw StatsBomb Data Reconciliation for Match 3857276

| Filter / Dimension | Canada (Team 1833) | Morocco (Team 788) | Match Total |
| :--- | :--- | :--- | :--- |
| **All events with type `Pass`** | **562** | **393** | **955** |
| **Passes with valid coordinates (`len(loc) >= 2`)** | 562 | 393 | 955 |
| **Passes with valid Team ID** | 562 | 393 | 955 |
| **Passes in Period 1** | 247 | 236 | 483 |
| **Passes in Period 2** | 315 | 157 | 472 |
| **Completed passes (`pass.outcome is None`)** | 480 | 310 | 790 |
| **Incomplete passes (`pass.outcome is not None`)** | 82 | 83 | 165 |
| **Passes with recipient identified** | 523 | 346 | 869 |
| **Passes without recipient** | 39 | 47 | 86 |
| **Phase 4 `TeamAnalyticsService` Output** | **562.0** | **393.0** | **955.0** |
| **Phase 5 `TacticalVisualizationService` Output** | **562** | **393** | **955** |

### Investigation Conclusion
- **The live backend services in both Phase 4 and Phase 5 compute the exact same authoritative numbers: Canada = 562, Morocco = 393.**
- The numbers 560 and 395 were merely draft typographical values from a synthetic frontend mock fixture in `TacticalVisualizations.test.tsx` that had inadvertently been transcribed into `PHASE_5_VERIFICATION.md`.
- **Correction Made:** Updated the test fixture in `TacticalVisualizations.test.tsx` and the report in `PHASE_5_VERIFICATION.md` to reflect the authoritative numbers (562 vs 393). Added a backend unit test `test_pass_count_reconciliation_exact` asserting 562 and 393.

**Audit Classification:** **PASS**

---

## 6. Shot Map Accuracy Audit

### Reconstructed Shot Counts and Metrics

| Metric | Match 3857276 (Canada vs Morocco) | Match 3869685 (Argentina vs France) |
| :--- | :--- | :--- |
| **Total Raw Shot Events in Source** | 12 | 38 |
| **Period 1 Shots** | 9 (Canada 4, Morocco 5) | 6 (Argentina 5, France 1) |
| **Period 2 Shots** | 3 (Canada 1, Morocco 2) | 12 (Argentina 7, France 5) |
| **Period 3 Shots (ET 1)** | 0 | 5 (Argentina 4, France 1) |
| **Period 4 Shots (ET 2)** | 0 | 7 (Argentina 4, France 3) |
| **Period 5 Shots (Penalty Shootout)** | 0 | 8 (Argentina 4, France 4) |
| **Total Regular + ET Shots** | **12** (Canada 5, Morocco 7) | **30** (Argentina 20, France 10) |
| **Total Goals from Regular Shots** | **2** (Morocco 2) | **6** (Argentina 3, France 3) |
| **Own Goals Awarded** | 1 (Canada, scored by Aguerd) | 0 |
| **Own Goals in Shot Map** | **0 (Properly excluded)** | **0** |
| **Penalty Kicks during Regular Time** | 0 | 3 (1 Argentina, 2 France — all scored) |
| **Penalty Shootout Kicks (Period 5)** | 0 | 8 (Argentina 4 scored, France 2 scored, 2 missed) |
| **Shootout Kicks in Regular Shot Map** | **0 (Properly excluded by default)** | **0 (Properly excluded by default)** |
| **Shootout Kicks with `include_shootout=True`**| 12 | **38** (30 regular + 8 shootout) |
| **Goals with `include_shootout=True`** | 2 | **12** (6 regular + 6 shootout goals) |

### xG Reconciliation: Phase 4 vs Phase 5

| Match | Phase 4 xG (Sum of Pre-Rounded) | Phase 5 xG (Sum of Raw Floats) | Difference | Reconciliation Explanation |
| :--- | :--- | :--- | :--- | :--- |
| **3857276 (CAN vs MOR)** | Canada: 1.10<br>Morocco: 0.43<br>**Total: 1.5300** | Canada: 1.0963<br>Morocco: 0.4257<br>**Total: 1.5220** | **0.0080** | Phase 4 rounds team totals to 2 decimals ($1.0963 \rightarrow 1.10$; $0.4257 \rightarrow 0.43$) before summing ($1.10 + 0.43 = 1.53$). Phase 5 sums exact floats before rounding ($1.5220$). |
| **3869685 (ARG vs FRA)** | Argentina: 2.76<br>France: 2.27<br>**Total: 5.0300** | Argentina: 2.7618<br>France: 2.2691<br>**Total: 5.0309** | **0.0009** | Phase 4 rounded team totals ($2.76 + 2.27 = 5.03$). Phase 5 raw float sum ($5.0309$). |

**Audit Classification:** **PASS**

---

## 7. Heatmap Accuracy Audit

### Grid Properties & Spatial Aggregation
- **Grid Resolution:** $12 \text{ cols} \times 8 \text{ rows} = 96 \text{ cells}$.
- **Cell Dimensions:** $\Delta X = 120.0 / 12 = 10.0$ units; $\Delta Y = 80.0 / 8 = 10.0$ units.
- **Boundary Clamping:**
  - Origin $(0.0, 0.0) \rightarrow \text{Col } 0, \text{Row } 0$.
  - Upper Boundary $(120.0, 80.0) \rightarrow \text{Col } 11, \text{Row } 7$ safely clamped via `min(grid_cols - 1, int(x // cell_width))`.
- **Invalid Coordinate Discarding:**
  - Negative coordinates ($X < 0.0$ or $Y < 0.0$) and out-of-bounds coordinates ($X > 120.0$ or $Y > 80.0$) are discarded.
  - Missing/truncated location arrays (`None`, `[]`, `[None]`) are safely ignored.
- **Normalization vs Volume:**
  - Relative density $\in [0.0, 1.0]$ is computed as `cell_count / max_cell_count`.
  - Added explicit UI clarification in `TeamHeatmap.tsx` noting that relative density is normalized to the selected scope's peak cell count and advising users to toggle "Raw Counts" for direct team-to-team volume comparisons.

**Audit Classification:** **PASS**

---

## 8. Event Distribution Audit

### Complete Mapping of the 11 Tactical Categories

| Category | StatsBomb Event Type (`type.name`) | Subtype Condition (`duel.type.name` etc.) | Overlap Potential |
| :--- | :--- | :--- | :--- |
| **Passes** | `Pass` | None | Mutually exclusive |
| **Carries** | `Carry` | None | Mutually exclusive |
| **Shots** | `Shot` | None | Mutually exclusive |
| **Pressures** | `Pressure` | None | Mutually exclusive |
| **Tackles** | `Duel` or `Tackle` | `duel.type.name == "Tackle"` or `type.name == "Tackle"` | Mutually exclusive |
| **Aerial Duels** | `Duel` | `duel.type.name in ("Aerial Lost", "Aerial Won")` | Mutually exclusive |
| **Interceptions** | `Interception` | None | Mutually exclusive |
| **Clearances** | `Clearance` | None | Mutually exclusive |
| **Ball Recoveries**| `Ball Recovery` | None | Mutually exclusive |
| **Blocks** | `Block` | Explicit `Block` events only | Mutually exclusive |
| **Fouls Committed**| `Foul Committed` | None | Mutually exclusive |

Because the categorization evaluates via a chained `if / elif` structure on the event type and duel subtype, **no single event is ever counted in more than one category**.

**Audit Classification:** **PASS**

---

## 9. Coordinate Directionality Audit

- **Coordinate System Range:** Standard StatsBomb continuous unitless coordinates $[0.0, 120.0] \times [0.0, 80.0]$.
- **Attacking Directionality:** Empirically verified across all 5 match periods that StatsBomb Open Data pre-normalizes coordinates at the source: the acting team attacks Left-to-Right ($X: 0 \rightarrow 120$).
- **No Coordinate Flipping:** Coordinates are never manually flipped between periods or between teams.
- **Team Separation:** Both teams are visualized from their own attacking perspective (Left-to-Right) on dedicated panels or tabs, preventing inverted geometry.

**Audit Classification:** **PASS**

---

## 10. MatchContext and Stale Data Audit

- **Centralized Single Source of Truth:** `TacticalVizPage.tsx` strictly imports `useMatch()` from `../hooks/useMatch`.
- **Zero Stale Data Leakage:** When `selectedMatchId` changes, all tactical state variables are immediately set to `null` before initiating new network calls.
- **Request Cancellation:** In-flight HTTP requests are immediately aborted using `AbortController.abort()` upon match change or unmount.
- **Empty State:** When no match is active, `TacticalEmptyState` renders with a direct action button navigating to `/match-centre`.
- **Error & Recovery:** Rendered error alerts provide an explicit `Retry` button that triggers re-fetching.

**Audit Classification:** **PASS**

---

## 11. Comprehensive Regression & Test Results

### Backend Automated Test Suite (Python 3.12 / unittest)
```
Ran 60 tests in 4.382s
OK
- test_data_engine.py: 20 passed
- test_health.py: 1 passed
- test_live_statsbomb.py: 6 passed
- test_match_statistics.py: 8 passed
- test_team_analytics.py: 9 passed
- test_tactical_visualizations.py: 16 passed (including 4 new audit tests)
TOTAL: 60/60 PASSING (0 FAILURES, 0 ERRORS)
```

### Frontend Vitest Integration Tests (React 19 / Vitest)
```
✓ src/tests/MatchContext.test.tsx (9 tests)
✓ src/tests/TacticalVisualizations.test.tsx (7 tests)
✓ src/tests/TeamAnalytics.test.tsx (6 tests)

Test Files: 3 passed (3)
Tests:      22 passed (22)
Duration:   3.06s
TOTAL: 22/22 PASSING (0 FAILURES, 0 ERRORS)
```

### Production Build & Lint Results
```
> oxlint
Found 3 warnings (known React compiler warnings) and 0 errors.

> tsc -b && vite build
✓ built in 1.13s
dist/assets/index-lSYHzU8g.js 500.67 kB │ gzip: 140.40 kB
0 errors.
```

---

## 12. Browser Inspection Verification

- **Shot Map View:** Tested with interactive shot markers, xG radius scaling, outcome color coding, trajectory dashed vectors to goal, and detail panels.
- **Heatmaps View:** Tested $12 \times 8$ grid cells, density color gradient, hover tooltips, and Raw Counts vs Density % toggle.
- **Passing Networks View:** Verified player nodes at average pass origin coordinates, stroke width volume scaling, and passing links isolation on hover.
- **Formations View:** Verified 11 starting players placed at canonical schematic coordinates, hyphenated formation labels (`4-4-1-1` and `4-3-3`), and substitutes bench.
- **Event Distribution:** Verified dual-team comparative progress bars.
- **Empty & Partial States:** Verified clean presentation when no match is selected or while loading.

**Audit Classification:** **PASS**

---

## 13. Audit Corrections & Refinements Made

1. **Passing Network UI Labeling:** Changed "Active Passing Edges" to "Unique Passing Links (Directed Pairs)" to eliminate ambiguity between unique pairs and pass events.
2. **Formation Schematic Representation Notice:** Added explicit documentation in `FormationView.tsx` and `TacticalFormationsOut.metadata` stating that formation positions are schematic representations mapped from official starting roles.
3. **Heatmap Normalization Clarification:** Added a methodological note in `TeamHeatmap.tsx` clarifying that density % is normalized to the selection's peak cell count and recommending the "Raw Counts" mode for direct cross-team volume comparisons.
4. **Pass Count Test Fixture Alignment:** Updated `mockDistribution` in `TacticalVisualizations.test.tsx` and `PHASE_5_VERIFICATION.md` to reflect the authoritative live counts (Canada: 562, Morocco: 393).
5. **Expanded Test Suite:** Added 4 new audit tests to `test_tactical_visualizations.py` testing exact pass reconciliation, directed pairs vs volume, representative formations, and shootout segregation.

---

## 14. Final Approval Recommendation

Phase 5 (Tactical Visualizations) has demonstrated **100% mathematical, spatial, and architectural compliance** with all requirements.

**Recommendation:** **FORMALLY APPROVED FOR PHASE 5 CLOSEOUT.**  
Proceed to Phase 6 (Player Analytics) upon user authorization.
