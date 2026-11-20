# e-RegragAI V2 — AI Football Intelligence Platform

A high-performance, modular AI Football Intelligence Platform built from scratch with a decoupled **React + TypeScript + Tailwind CSS** frontend and a **FastAPI + Pandas + StatsBomb** backend.

---

## 1. Core Architecture

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide React, Recharts, Custom responsive SVG football pitch components.
- **Backend**: Python 3.12, FastAPI, Pydantic v2, Pandas, NumPy, Uvicorn standard.
- **Football Data Engine**: StatsBomb Open Data ingestion client with atomic raw JSON caching, schema validation, and full payload preservation.
- **Match Centre & Context**: Centralized active match context (`MatchContext` / `useMatch`) driving all downstream analytics views with zero stale data leakage.
- **AI & RAG Engine**: Local offline inference via Ollama (`llama2:latest` / `mistral:latest`), SentenceTransformers embeddings, and FAISS vector search across FIFA coaching guidelines.
- **Storage**: Local structured JSON match cache with atomic file writes.

---

## 2. Data Attribution & Licence Notice

This application interfaces with public football data provided by **StatsBomb Services Ltd** via their official GitHub repository ([https://github.com/statsbomb/open-data](https://github.com/statsbomb/open-data)).

### Terms of the StatsBomb Public Data User Agreement:
- **Intended Purpose:** The data is provided as a research tool to encourage and facilitate research and analytical understanding of football.
- **Attribution Requirement:** Any publication, sharing, or distribution of research, analysis, or insights based on this data must state the data source as **StatsBomb** and display the official **StatsBomb brand logo** (available in the StatsBomb Media Pack).
- **Redistribution & Commercial Restrictions:** The agreement strictly prohibits users from editing, distorting, distributing, reproducing, selling, or providing the raw data to any third party, or commercially exploiting the data or analysis derived from it.
- **Licence Separation:** The software source code of this application (which is proprietary/MIT) is strictly separate from the proprietary rights and User Agreement governing StatsBomb's match data. The raw dataset is never packaged, committed to version control, or redistributed with this repository.

---

## 3. Platform Navigation Modules

1. **Match Centre** (`/match-centre`): Cascading competition/season/match selectors, scoreboard, match statistics (xG, passes, shots, cards, fouls, corners), team lineups (Starting XI, substitutes, positions), referee and stadium details, chronological key event timeline, and data availability audit.
2. **Team Analytics** (`/team-analytics`): Comprehensive comparative analytical dashboard (attacking, passing, defending, discipline, territorial tilt, and advanced PPDA metrics) derived deterministically from StatsBomb event data with transparent mathematical provenance and zero mock values.
3. **Tactical Visualizations** (`/tactical-viz` or `/tactical`): Interactive custom SVG pitch mapped to StatsBomb [0, 120] x [0, 80] continuous coordinates. Features interactive shot maps with xG-scaled markers, 2D deterministic event heatmaps (team and individual player), passing networks with volume-scaled edges and node pass accuracy, starting formations with Starting XI placement, and tactical event distribution comparisons.
4. **Player Analytics** (`/player-analytics` or `/players`): Comprehensive individual player analytics dashboard featuring dynamic squad rosters, deterministic 0–10 role-weighted performance ratings across 8 tactical profiles, role-adaptive KPI overview cards, detailed statistical panels (Attacking, Passing, Defending, Discipline, Goalkeeping), Per-90 normalized metrics with sample reliability evaluation, Recharts multi-axis radar charts, head-to-head player comparisons, and spatial action heatmaps.
5. **Minute-by-Minute Analysis** (`/minute-analysis`): Granular 60s event chunking, dynamic match momentum waves, and substitution impact analysis.
6. **AI Football Intelligence** (`/ai-intelligence`): Conversational tactical assistant, FIFA coaching curriculum retrieval, and automated post-match tactical critique reports.
7. **Match Reports** (`/match-reports` or `/reports`): Comprehensive professional match dossiers synthesizing StatsBomb event telemetry, executive summary, comparative match statistics, team profiles, tactical visualizations, player ratings with confidence scores, canonical timeline, and publication-quality PDF export via ReportLab.

---

## 4. Project Roadmap (11 Phases)

- [x] **Phase 0: Preparation and protection** (Completed)
- [x] **Phase 1: Project foundation** (Completed)
- [x] **Phase 2: Football data engine** (Completed)
- [x] **Phase 3: Match Centre & Centralized Context** (Completed)
- [x] **Phase 4: Team Analytics** (Completed)
- [x] **Phase 5: Tactical Visualizations** (Completed)
- [x] **Phase 6: Player Analytics** (Completed)
- [x] **Phase 7: Minute-by-Minute Analysis** (Completed)
- [x] **Phase 8: AI Football Intelligence** (Completed)
- [x] **Phase 9: Professional Match Reports** (Completed)
- [ ] **Phase 10: Final integration and testing** (Not Authorized)

---

## 5. Quickstart Guide

### Backend Setup (Python 3.12)
```powershell
cd backend
venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload
```
API Health Check: `http://localhost:8000/api/health`  
Interactive API Docs: `http://localhost:8000/docs`

### Running Backend Tests
```powershell
# Run comprehensive test suite (29 tests: data engine, match statistics, live StatsBomb)
python -m unittest discover -s backend/tests

# Run health endpoint regression test
python -m backend.tests.test_health
```

### Frontend Setup (Vite + React)
```powershell
cd frontend
npm install
npm test          # Runs Critical MatchContext State Machine Integration Test
npm run build     # Production TypeScript & Vite build
npm run dev       # Start development server
```
Local Web Dashboard: `http://localhost:5173`

---

## 6. Endpoints Overview

- `GET /api/competitions`: All discovered competitions & seasons
- `GET /api/competitions/{competition_id}/seasons`: Seasons for competition
- `GET /api/competitions/{competition_id}/seasons/{season_id}/matches`: Matches for season
- `GET /api/matches/{match_id}`: Match metadata, teams, scores, referee
- `GET /api/matches/{match_id}/statistics`: Verified match-level statistics (shots, on target, xG, pass completion, cards, corners, fouls, formations)
- `GET /api/matches/{match_id}/events`: Chronologically sorted events with pagination (`?limit=100&offset=0`) and filters (`?period=1&team=Morocco&event_type=Pass`)
- `GET /api/matches/{match_id}/lineups`: Full team lineups, squad numbers, and positions
- `GET /api/matches/{match_id}/360`: 360 freeze frames when provided (404 if absent)
- `GET /api/matches/{match_id}/availability`: Availability audit summary
- Add `?refresh=true` to any data endpoint to bypass local disk cache.

---

## 7. Strict Safety & Isolation Rules

- The original legacy project (`C:\Users\Public\e-RegragAI\`) is strictly read-only and isolated.
- Zero mock or fabricated match statistics: all metrics are computed from verified StatsBomb events.
- Zero paid API dependencies: local Ollama inference on `localhost:11434`.
