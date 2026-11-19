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
  - The frontend will manage the active selection via a centralized `MatchContext` provider.
  - Stored `selectedMatchId: number | null` acts as the primary global identifier across all 6 application views.
  - When the user selects Match A, all modules display Match A's data.
  - When the user switches to Match B, all match-dependent states are synchronously invalidated and purged during the transition to guarantee **zero stale data leakage** between matches.
  - If no match is selected, all downstream analytics sections render clean "Awaiting Match Selection" empty states.
- **Data Integrity & Metric Authenticity:**
  - Numeric metrics are computed on the backend using Python analytical engines and verified event logs.
  - Missing data is distinctly classified (`AVAILABLE`, `NOT_DOWNLOADED`, `NOT_PROVIDED`, `FAILED`) and never coerced to 0.0.
  - Possession is never derived from simplistic event counts.
  - Event locations are strictly treated as action coordinates on the standardized StatsBomb [0, 120] x [0, 80] reference grid, not continuous physical player tracking traces or stadium yard measurements.
  - **StatsBomb Data Licence:** Governed by the official *StatsBomb Public Data User Agreement* (research/educational use only, non-commercial, mandatory StatsBomb brand logo attribution on publication of analysis, raw dataset redistribution prohibited). Software source code licence is kept strictly separate from data rights.

---

### 4. Detected & Configured Environment Versions

| Tool / Runtime | Verified Version | Status / Notes |
| :--- | :--- | :--- |
| **Backend Python Runtime** | `Python 3.12.0` (64-bit) | Dedicated virtual environment at `backend\venv` |
| **System Python Base** | `C:\Users\Welcome\AppData\Local\Programs\Python\Python312\python.exe` | Used for virtual environment bootstrapping |
| **FastAPI Backend Framework** | `0.165.0` | Installed & verified with Uvicorn standard `0.54.0` |
| **Pydantic Validation Engine** | `2.14.4` (Core `2.50.5`) | Schemas for competitions, matches, events, and lineups |
| **Data Processing Core** | `pandas 3.1.1`, `numpy 2.5.5` | Installed & verified |
| **StatsBomb Data Engine** | Open Data Client | Atomic caching, 100% event payload preservation, availability auditing |
| **Node.js** | `v24.16.0` | Verified active |
| **npm** | `11.13.0` | Verified active |
| **Frontend Framework** | `React 19.3.1`, `TypeScript ~7.0.2` | Clean Vite 8 SPA scaffolded |
| **Frontend Styling** | `Tailwind CSS 4.3.5` (`@tailwindcss/vite`) | Configured with dark pitch theme |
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
- [ ] **Phase 3: Match Centre & Centralized Active Match Context** (NEXT)
  - Implementation of frontend `MatchContext` provider and custom hook `useMatch()`.
  - Competition & Season dropdown cascading selectors.
  - Match card picker and scoreboard telemetry component.
  - Verified lineups viewer, referee info, and chronological event telemetry feed.
  - Synchronous cache invalidation on match switch to prevent stale data.
- [ ] **Phase 4: Team Analytics**
  - Expected Goals (xG) progression curves, field tilt / territorial control, pressing intensity (PPDA), and pass network topology.
- [ ] **Phase 5: Tactical Visualizations**
  - Custom SVG football pitch component (responsive, interactive), team formation plots, progressive carry vectors, and defensive heatmaps.
- [ ] **Phase 6: Player Analytics**
  - Player profile benchmarks, Recharts multi-metric radar charts, shot maps with outcome indicators, and spatial corridor touch heatmaps.
- [ ] **Phase 7: Minute-by-Minute Analysis**
  - 60-second event chunking, dynamic match momentum wave algorithm, and substitution impact analysis.
- [ ] **Phase 8: AI Football Intelligence**
  - Local Ollama connection (`llama2:latest` / `mistral:latest`), SentenceTransformers embedding generation, and FAISS vector retrieval on FIFA coaching guidelines.
- [ ] **Phase 9: Professional Match Reports**
  - Automated structured post-match tactical critique generator synthesizing event telemetry and coaching principles into clean markdown/PDF formats.
- [ ] **Phase 10: Final integration and testing**
  - Cross-module end-to-end testing, offline runtime validation, performance profiling, responsive audit, and complete user operational manual.
