# PHASE 7 — FINAL INDEPENDENT ANALYTICAL ACCURACY AUDIT REPORT
## e-RegragAI V2 — Minute-by-Minute Analysis

**Project:** e-RegragAI V2 — AI Football Intelligence Platform  
**Target Workspace:** `C:\Users\Public\e-RegragAI-V2\`  
**Implementation Baseline Commit:** `ce3696b` (`feat(phase-7): implement dynamic minute-by-minute match analysis`)  
**Audit Hardening Commit:** `5fd9140` (`fix(phase-7): harden clock normalization, shootout reconciliation, and duration metrics`)  
**Audit Date:** November 20, 2026  
**Audit Scope:** Phase 7 — Minute-by-Minute Analysis  
**Prior Approved Baselines:** Phase 0, Phase 1, Phase 2, Phase 3, Phase 4, Phase 5, Phase 6  
**Audit Verdict:** **PASSED / FORMAL APPROVAL RECOMMENDED**

---

## 1. EXECUTIVE AUDIT SUMMARY

An exhaustive, independent technical, statistical, mathematical, and architectural audit was performed on Phase 7 (Minute-by-Minute Analysis) of the `e-RegragAI V2` platform.

### Protection Boundaries Verified
1. **Legacy Directory Untouched:** `C:\Users\Public\e-RegragAI\` remains strictly untouched and pristine.
2. **Phase Boundary Respected:** No Phase 8 features (LLM tactical assistant, streaming commentary, natural language commentary generation) have been introduced.
3. **Zero Fabricated Data:** Every minute slice, cumulative timeline, period breakdown, and event narrative is 100% derived from authentic StatsBomb Open Data events.
4. **Clean Working Tree:** All tests (112 backend, 38 frontend) pass without warnings or failures, production build compiles cleanly, and Git working directory is clean.

---

## 2. AUDIT OF CRITICAL QUESTIONS & FINDINGS

### Question 1: Match Clock Normalization and Stoppage Time
**Inspection Target:** `backend/app/services/minute_analysis_service.py` (`normalize_clock`) and `frontend/src/components/minute-analysis/MatchEventTimeline.tsx`.

#### 1. StatsBomb Raw Minute Distribution
In StatsBomb event schemas, `minute` is an integer offset measuring nominal time from kickoff of the first half:
- **Period 1 (First Half):** Raw minute ranges from `0` to `52` (nominal 45 minutes + 7 stoppage minutes).
- **Period 2 (Second Half):** Raw minute ranges from `45` to `98` (nominal 45 minutes + 8 stoppage minutes).
- **Period 3 (Extra Time 1):** Raw minute ranges from `90` to `106` (nominal 15 minutes + 1 stoppage minute).
- **Period 4 (Extra Time 2):** Raw minute ranges from `105` to `124` (nominal 15 minutes + 4 stoppage minutes).
- **Period 5 (Penalty Shootout):** Raw minute ranges from `120` to `125`.

#### 2. Normalization Methodology & Monotonicity
The audited service implements standard football broadcast clock notation via deterministic period-specific formulas:

$$\text{Display Time} = \begin{cases} 
\text{raw\_minute}' & \text{if Period 1 and raw\_minute } < 45 \\
45 + (\text{raw\_minute} - 45 + 1)' & \text{if Period 1 and raw\_minute } \ge 45 \\
\text{raw\_minute}' & \text{if Period 2 and raw\_minute } < 90 \\
90 + (\text{raw\_minute} - 90 + 1)' & \text{if Period 2 and raw\_minute } \ge 90 \\
\text{raw\_minute}' & \text{if Period 3 and raw\_minute } < 105 \\
105 + (\text{raw\_minute} - 105 + 1)' & \text{if Period 3 and raw\_minute } \ge 105 \\
\text{raw\_minute}' & \text{if Period 4 and raw\_minute } < 120 \\
120 + (\text{raw\_minute} - 120 + 1)' & \text{if Period 4 and raw\_minute } \ge 120 \\
\text{"PEN"} & \text{if Period 5 (Shootout)}
\end{cases}$$

- **Monotonicity:** Slices and timeline entries sort primarily by `(period, minute, second, index)`. This ensures that stoppage time events (`45+1'`, `45+2'`) always appear after regulation events (`44'`), and second half kickoff (`45'`) starts cleanly after first half stoppage time without backward chronological jumps.
- **Shootout Isolation:** Period 5 events are flagged `is_shootout = True` with `display_time = "PEN"`, preventing false spikes in regular time momentum charts.

---

### Question 2: Argentina vs France Shootout (Match 3869685)
**Investigation Target:** Shootout event classification, kick reconciliation, and discrepancy resolution between the reported "21 penalty kick events" and the 8 actual penalty kicks taken.

#### 1. StatsBomb Event Breakdown for Period 5 (Match 3869685)
An exhaustive inspection of raw StatsBomb events for Match `3869685` in Period 5 revealed exactly **21 total events**:

| Event Type | Count | Attribution / Details | Analytical Function |
| :--- | :---: | :--- | :--- |
| **Shot** | **8** | 4 Argentina kicks, 4 France kicks | The actual penalty kicks taken |
| **Goal Keeper** | **8** | 4 Martínez actions, 4 Lloris actions | Paired goalkeeper reactions (Facing, Saved) |
| **Half Start** | **2** | 1 Argentina, 1 France | Period 5 kickoff markers |
| **Half End** | **2** | 1 Argentina, 1 France | Period 5 conclusion markers |
| **Bad Behaviour** | **1** | Emiliano Martínez (Yellow Card at 120:00) | Goalkeeper gamesmanship caution |
| **Total Period 5 Events** | **21** | Complete Event Set | Reconciled 100% |

#### 2. Penalty Shootout Audit (8 Real Kicks)
The 8 penalty kicks taken in the 2022 World Cup Final shootout:
1. **FRA:** Kylian Mbappé — Goal (1-0 FRA)
2. **ARG:** Lionel Messi — Goal (1-1)
3. **FRA:** Kingsley Coman — Saved by Emiliano Martínez (1-1)
4. **ARG:** Paulo Dybala — Goal (2-1 ARG)
5. **FRA:** Aurélien Tchouaméni — Missed (Off target) (2-1 ARG)
6. **ARG:** Leandro Paredes — Goal (3-1 ARG)
7. **FRA:** Randal Kolo Muani — Goal (3-2 ARG)
8. **ARG:** Gonzalo Montiel — Goal (4-2 ARG — Argentina Champions)

**Audit Resolution:** The Phase 7 implementation report informally described all 21 Period 5 events as "penalty kick events". To prevent analytical ambiguity, commit `5fd9140` added dedicated fields to `PeriodSummaryItem` and `ShootoutReconciliation`:
- `penalty_kicks_attempted: 8` (4 ARG, 4 FRA)
- `penalty_kicks_scored: 6` (4 ARG, 2 FRA)
- `penalty_kicks_missed: 2` (2 FRA: 1 saved, 1 off-target)

---

### Question 3: Period Duration Calculation
**Investigation Target:** Reconciliation of reported period durations: 53m (P1), 54m (P2), 17m (P3), 20m (P4), 6m (P5).

#### 1. Clarification: Observed Minute Buckets vs Elapsed Clock Time
In the initial implementation, duration was calculated as `end_minute - start_minute + 1`. This metric represents the **observed minute bucket count** (the number of distinct integer minute intervals spanning the events), NOT the elapsed clock time.

#### 2. Reconciled Duration Metrics for Match 3869685

| Period | First Event Clock | Last Event Clock | First $\rightarrow$ Last Timestamp | Elapsed Seconds (Exact) | Observed Buckets | Nominal Mins |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **1st Half (P1)** | 0' | 45+8' | 00:00:00 $\rightarrow$ 00:52:34.570 | 3,154.57s (52m 34.57s) | 53 buckets (0..52) | 45m |
| **2nd Half (P2)** | 45' | 90+9' | 00:00:00 $\rightarrow$ 00:53:37.925 | 3,217.92s (53m 37.92s) | 54 buckets (45..98) | 45m |
| **ET 1 (P3)** | 90' | 105+2' | 00:00:00 $\rightarrow$ 00:16:04.654 | 964.65s (16m 04.65s) | 17 buckets (90..106) | 15m |
| **ET 2 (P4)** | 105' | 120+5' | 00:00:00 $\rightarrow$ 00:19:07.476 | 1,147.48s (19m 07.48s) | 20 buckets (105..124) | 15m |
| **Shootout (P5)** | PEN | PEN | 00:00:00 $\rightarrow$ 00:05:58.874 | 358.87s (5m 58.87s) | 6 buckets (120..125) | None |

**Audit Hardening:** `PeriodSummaryItem` now provides explicit transparency:
- `first_event_clock`: Clock format at period start (e.g., `0'`, `45'`, `90'`, `105'`, `PEN`).
- `last_event_clock`: Clock format at final whistle (e.g., `45+8'`, `90+9'`, `105+2'`, `120+5'`, `PEN`).
- `elapsed_event_span_seconds`: Precise continuous second differential.
- `observed_minute_bucket_count`: Discrete integer buckets count.
- `nominal_duration_minutes`: Official regulation period length.

---

### Question 4: Event-Based Activity and Momentum Formula
**Inspection Target:** `calculate_event_activity` in `backend/app/services/minute_analysis_service.py` and `EventBasedActivityChart.tsx`.

#### 1. Activity Weighting Table
The platform computes attacking activity strictly from discrete StatsBomb event triggers:

| Event Type | Condition / Subtype | Weight | Analytical Justification |
| :--- | :--- | :---: | :--- |
| **Goal** | Shot Outcome == "Goal" | **+5.0** | Maximum attacking leverage |
| **Shot on Target** | Saved, Saved to Post, Saved Off Line | **+3.0** | High-danger goal attempt |
| **Other Shot** | Blocked, Off Target, Wayward, Woodwork | **+1.5** | Direct attacking effort |
| **Corner Kick** | Pass Subtype == "Corner" | **+1.2** | Set piece dangerous box delivery |
| **Penalty Box Entry** | Pass or Carry ending inside opposition box | **+1.0** | High-threat territorial penetration |
| **Progressive Action** | Pass or Carry advancing $>15\text{m}$ toward goal | **+0.5** | Attacking progression |
| **Attacking Foul Won** | Foul Won located in final 35% of pitch ($x \ge 80$) | **+0.8** | Dangerous set-piece situation created |

#### 2. Mutual Exclusivity and No Double-Counting
The code employs an early-return evaluation structure (`if ...: return weight`) that guarantees:
- A Goal (+5.0) is never double-counted as a Shot on Target (+3.0) or Other Shot (+1.5).
- A Penalty Box Entry (+1.0) is checked prior to Progressive Action (+0.5), preventing duplicate attribution for single actions.
- Own goals award attacking activity (+5.0) to the beneficiary team, not the defending team.

#### 3. Frontend Disclaimer & Nomenclature Alignment
In `EventBasedActivityChart.tsx`:
- Re-labeled feature header: **`Event-Based Attacking Activity (Attacking Momentum Wave Proxy)`**.
- Re-labeled series legend: **`+ Net Activity`** / **`- Net Activity`**.
- Prominent methodology alert:
  > *"Event-based attacking activity is an experimental proxy index computed from discrete StatsBomb events. It does not represent continuous player tracking, physical territory dominance, possession duration, or a scientifically validated momentum metric."*

---

### Question 5: Important Event Classification & Descriptions
**Inspection Target:** `classify_importance` and `build_description` in `backend/app/services/minute_analysis_service.py`.

#### 1. Classification Coverage
- **Goals:** Categorized as `GOAL` or `PENALTY_GOAL` or `OWN_GOAL`.
- **Woodwork:** Shots hitting the crossbar or post classified as `WOODWORK`.
- **Penalties:** Missed or saved penalty kicks classified as `PENALTY`.
- **Big Chances:** Open play or set-piece shots with $\ge 0.35$ StatsBomb xG classified as `BIG_CHANCE` (project-defined threshold).
- **Disciplinary Cards:**
  - Direct Red Cards $\rightarrow$ `RED_CARD` (`🟥 Direct Red Card`).
  - Second Yellow Cards $\rightarrow$ `SECOND_YELLOW` (`🟨🟥 Second Yellow Card`).
  - Yellow Cards $\rightarrow$ `YELLOW_CARD` (`🟨 Yellow Card`).
- **Substitutions:** Tactically significant bench changes classified as `SUBSTITUTION` (`🔄 Substitution`).

#### 2. Deterministic Descriptions & None-Safety
- Descriptions are 100% deterministic, composed purely of player name, team name, shot outcome, card type, or substitution details.
- Guarded against `None` values in `statsbomb_xg` to prevent string interpolation exceptions (`TypeError: unsupported format string passed to NoneType.__format__`).

---

### Question 6: Frontend Architecture and User Interaction
**Inspection Target:**
- `frontend/src/pages/MinuteAnalysisPage.tsx`
- `frontend/src/components/minute-analysis/EventBasedActivityChart.tsx`
- `frontend/src/components/minute-analysis/MatchEventTimeline.tsx`
- `frontend/src/components/minute-analysis/ImportantEventsList.tsx`
- `frontend/src/components/minute-analysis/PeriodSelector.tsx`
- `frontend/src/components/minute-analysis/EventFilterBar.tsx`
- `frontend/src/components/minute-analysis/MatchEventModal.tsx`

#### Verified Capabilities:
1. **Interactive Synchronization:** Clicking any minute slice on the activity wave immediately filters the chronological timeline and highlights key turning points.
2. **Context Resets:** Switching matches in `MatchContext` immediately aborts pending network requests via `AbortController` and wipes local state, avoiding cross-match data leakage.
3. **Empty & Error States:** Graceful rendering when no match is selected or when API responses are delayed or unavailable.
4. **Modal Deep-Dive:** Clicking an event opens `MatchEventModal` showing timestamp, pitch coordinates, event type, xG (if applicable), and raw metadata.

---

## 3. VERIFICATION & TEST RESULTS

### 1. Backend Test Suite Execution
Executed command:
```powershell
python -m unittest discover -s backend/tests
```
**Results:**
- **Ran 112 tests in 22.915s**
- **Status: OK (112 passed, 0 failed, 0 errors)**
- Includes **25 comprehensive tests** in `test_minute_analysis.py` covering:
  - Normalization of match clocks, regulation time, and stoppage time offsets.
  - Extra time (ET1, ET2) and penalty shootout clock formatting.
  - Shootout event reconciliation (8 penalty shots vs 21 total Period 5 events).
  - Duration metrics, elapsed seconds, bucket counts, and nominal lengths.
  - Event activity weighting and exclusion of shootout from regular wave.
  - Classification of second yellow cards (`SECOND_YELLOW`) vs direct red cards.
  - None-safe xG formatting.
  - 100% data preservation and absence of fabricated events.

### 2. Frontend Test Suite Execution
Executed command:
```powershell
npm --prefix frontend test -- --run
```
**Results:**
- **5 Test Files passed (5/5)**:
  - `MatchContext.test.tsx` (9 tests passed)
  - `TacticalVisualizations.test.tsx` (7 tests passed)
  - `TeamAnalytics.test.tsx` (6 tests passed)
  - `PlayerAnalytics.test.tsx` (8 tests passed)
  - `MinuteAnalysis.test.tsx` (8 tests passed)
- **Total: 38 passed (38/38, 0 failed)**

### 3. Production Build and Typechecking
Executed command:
```powershell
npm --prefix frontend run build
```
**Results:**
- `tsc -b && vite build` succeeded in 1.30s.
- 0 TypeScript errors.
- 0 bundle build errors.

### 4. Code Quality & Linting
Executed command:
```powershell
npm --prefix frontend run lint
```
**Results:**
- `oxlint` finished with 0 errors across 87 files.

### 5. Live Historical Fixture Verification
Verified live endpoints against authentic historical matches:
- **Match 3857276 (Canada vs Morocco — 2022 World Cup):**
  - Total events: 3,388.
  - Regulation match concluded with 94 nominal minutes (P1: 52 buckets, P2: 48 buckets).
  - Highlights correctly captured: Ziyech goal (4'), En-Nesyri goal (23'), Aguerd own goal (40').
- **Match 3869685 (Argentina vs France — 2022 World Cup Final):**
  - Total events: 4,374 across 5 periods.
  - Highlights correctly captured: Messi penalty (23'), Di María goal (36'), Mbappé penalty (80'), Mbappé volley (81'), Messi goal (108'), Mbappé penalty (118').
  - Shootout correctly reconciled: 8 penalty kicks, 6 scored, 2 missed/saved, 21 total Period 5 events.

---

## 4. CODE MODIFICATIONS (AUDIT HARDENING)

During the independent audit, the following files were hardened and committed under `5fd9140`:

| File | Nature of Correction |
| :--- | :--- |
| `backend/app/schemas/minute_analysis.py` | Added explicit fields to `PeriodSummaryItem`: `first_event_clock`, `last_event_clock`, `elapsed_event_span_seconds`, `observed_minute_bucket_count`, `nominal_duration_minutes`, `penalty_kicks_attempted`, `penalty_kicks_scored`, `penalty_kicks_missed`. |
| `backend/app/services/minute_analysis_service.py` | Implemented `SECOND_YELLOW` badge and category; added None-safe xG formatting; added duration clock metrics and shootout kick reconciliation. |
| `backend/tests/test_minute_analysis.py` | Added unit tests verifying `SECOND_YELLOW` classification, None xG safety, and enhanced period duration fields. |
| `frontend/src/components/minute-analysis/EventBasedActivityChart.tsx` | Re-labeled header to `Event-Based Attacking Activity (Attacking Momentum Wave Proxy)` and added prominent methodology disclaimer. |
| `frontend/src/components/minute-analysis/ImportantEventsList.tsx` | Added visual icon (`🟨🟥`) and badge styling for `SECOND_YELLOW`. |
| `frontend/src/types/minuteAnalysis.ts` | Aligned TypeScript interfaces with enhanced backend schema fields. |

---

## 5. FINAL RECOMMENDATION

Phase 7 (Minute-by-Minute Analysis) is **fully verified, mathematically consistent, analytically sound, and regression-free**.

- **Recommendation:** **FORMAL APPROVAL RECOMMENDED**
- **Git Baseline for Phase 8:** Commit `5fd9140` on branch `master`.
- **Next Phase:** Phase 8 (LLM Commentary / Tactical AI Assistant) is ready to begin upon explicit user authorization.
