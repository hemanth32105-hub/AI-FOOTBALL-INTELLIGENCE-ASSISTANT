# e-RegragAI V2 — AI Football Intelligence Platform

A high-performance, modular AI Football Intelligence Platform built from scratch with a decoupled **React + TypeScript + Tailwind CSS** frontend and a **FastAPI + Pandas + StatsBomb** backend.

---

## 1. Core Architecture

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React, Recharts, Custom responsive SVG football pitch components.
- **Backend**: Python 3.12, FastAPI, Pydantic v2, Pandas, NumPy, Uvicorn.
- **Football Data**: StatsBomb Open Data (matches, lineups, coordinates, granular event telemetry).
- **AI & RAG Engine**: Local offline inference via Ollama (`llama2:latest` / `mistral:latest`), SentenceTransformers embeddings, and FAISS vector search across FIFA coaching guidelines.
- **Storage**: Local structured JSON match cache with SQLite for metadata.

---

## 2. Platform Navigation Modules

1. **Match Centre** (`/match-centre`): Match selector, scoreboards, team lineups, referee details, and chronological event feed.
2. **Team Analytics** (`/team-analytics`): Cumulative xG progression timeline, rolling possession flow, territorial tilt, and passing networks.
3. **Tactical Visualizations** (`/tactical-viz`): Custom SVG pitch visualizer (120x80 yards), tactical formations, progressive pass vectors, and defensive density heatmaps.
4. **Player Analytics** (`/player-analytics`): Player profile index, multi-attribute radar charts, shot maps with xG scaling, and spatial corridor touch heatmaps.
5. **Minute-by-Minute Analysis** (`/minute-analysis`): Granular 60s event chunking, dynamic match momentum waves, and substitution impact analysis.
6. **AI Football Intelligence** (`/ai-intelligence`): Conversational tactical assistant, FIFA coaching curriculum retrieval, and automated post-match tactical critique reports.

---

## 3. Project Roadmap (11 Phases)

- **Phase 0: Preparation and protection** (Completed)
- **Phase 1: Project foundation** (Completed)
- **Phase 2: Football data engine** (Next)
- **Phase 3: Match Centre**
- **Phase 4: Team Analytics**
- **Phase 5: Tactical Visualizations**
- **Phase 6: Player Analytics**
- **Phase 7: Minute-by-Minute Analysis**
- **Phase 8: AI Football Intelligence**
- **Phase 9: Professional Match Reports**
- **Phase 10: Final integration and testing**

---

## 4. Quickstart Guide

### Backend Setup (Python 3.12)
```powershell
cd backend
venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload
```
API Health Check: `http://localhost:8000/api/health`  
Interactive API Docs: `http://localhost:8000/docs`

### Frontend Setup (Vite + React)
```powershell
cd frontend
npm install
npm run dev
```
Local Web Dashboard: `http://localhost:5173`

---

## 5. Strict Safety & Isolation Rules

- The original legacy project (`C:\Users\Public\e-RegragAI\`) is strictly read-only and isolated.
- Zero mock or fabricated match statistics: all metrics are computed from verified StatsBomb events.
- Zero paid API dependencies: Ollama runs 100% locally on localhost:11434.
