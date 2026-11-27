# e-RegragAI V2 — AI Football Intelligence Platform

> **AI-Powered Football Intelligence & Tactical Analysis Platform**  
> An advanced football intelligence system combining StatsBomb match event data, deterministic sports analytics, RAG-based coaching knowledge retrieval, and local Mistral LLM generation for evidence-grounded tactical analysis and player evaluation.

[![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688.svg?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-19.0-61DAFB.svg?logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-3178C6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-8.0-646CFF.svg?logo=vite&logoColor=white)](https://vitejs.dev)
[![Python](https://img.shields.io/badge/Python-3.12-3776AB.svg?logo=python&logoColor=white)](https://www.python.org)
[![Ollama](https://img.shields.io/badge/Ollama-Offline_Inference-black.svg?logo=ollama&logoColor=white)](https://ollama.com)
[![StatsBomb](https://img.shields.io/badge/Data-StatsBomb_Open_Data-red.svg)](https://github.com/statsbomb/open-data)

---

## 1. Project Introduction

**e-RegragAI V2** is a modular, full-stack football intelligence and tactical analysis platform engineered for football analysts, coaches, scouts, and researchers.

Modern sports analytics often suffers from a fundamental divide:
1. **Raw statistical engines** output disconnected numbers, tables, and charts that lack qualitative, tactical context.
2. **Generic generative AI chatbots** frequently hallucinate match events, invent fictional player statistics, and reverse numerical comparisons due to an absence of strict mathematical grounding.

**e-RegragAI V2** bridges this gap by enforcing **deterministic grounding**:
- Every team and player metric is computed deterministically in Python directly from authoritative StatsBomb event coordinates and timestamps.
- Mathematical differences, rankings, and leader labels are calculated before prompting the language model.
- An offline Retrieval-Augmented Generation (RAG) vector pipeline injects accredited coaching curriculum principles (GFCC Part II).
- The local Large Language Model (Mistral 7B via Ollama) focuses strictly on **tactical interpretation and contextual explanation**, rather than calculating or guessing statistical figures.
- When local LLM inference is constrained or unavailable, the platform seamlessly provides a complete, structured **deterministic evidence dossier** to ensure zero data loss.

---

## 2. Core Implemented Features

### ⚽ Football Match Intelligence & Centralized Context
- **Hierarchical Match Ingestion:** Dynamic discovery across competitions, seasons, and fixtures with atomic local caching.
- **Centralized Context Engine (`useMatch`):** Global React context synchronizing match selection across all analytics views with zero stale data leakage.
- **Event Audit & Availability Verification:** Live inspection of event completeness, 360 freeze frames, and lineup integrity.

### 📊 Team Analytics & Tactical Territory
- **Territory & Field Tilt:** Quantitative territorial dominance based on final-third pass volume shares.
- **Pressing Intensity (PPDA):** Passes allowed Per Defensive Action calculated across high-press zones.
- **Possession & Shooting Telemetry:** Real-time passing accuracy, shots inside the box, shots on target, and expected goals (xG).
- **Tactical Formations:** Pitch placement and Starting XI role mapping.

### 🎯 Tactical Visualizations
- **Continuous Coordinate Pitch Engine:** Responsive SVG football pitch mapped precisely to StatsBomb `[0, 120] × [0, 80]` dimensions.
- **Interactive Shot Maps:** xG-scaled markers with outcome classifications (Goal, Saved, Blocked, Off Target, Woodwork).
- **2D Spatial Event Heatmaps:** Kernel density representation of team territory and individual player action zones.
- **Passing Networks:** Node positions determined by average passing coordinates; edge thickness weighted by pass volume.

### 👤 Player Analytics & Deterministic Comparison
- **Role-Weighted Performance Ratings (0–10):** Calculated across 8 tactical profiles with sample size confidence bounds.
- **Per-90 Normalization:** Volume normalization for accurate comparison across variable minutes played.
- **Deterministic Head-to-Head Comparison:** Pre-computes mathematical deltas across 11 key dimensions (Rating, Goals, xG, Shots, Shots on Target, Completed Passes, Key Passes, Progressive Passes, Carries, Tackles, Pressures) directly in Python.
- **Radar Visualizations:** Multi-axis tactical comparison radars rendered via Recharts.

### ⏱️ Minute-by-Minute Analysis
- **Canonical Match Clock:** Chronological events tied to exact regulation minutes (e.g., `45+2'`, `90+3'`).
- **Momentum & Period Waves:** Period-by-period activity breakdown and turning-point substitution impact tracking.

### 🤖 Evidence-Grounded AI Football Intelligence (Chatbot)
- **Multi-Intent Natural Language Classifier:** Automatic intent routing across 9 specialized categories (`TACTICAL_ANALYSIS`, `PLAYER_COMPARISON`, `PLAYER_ANALYSIS`, `FORMATION_RECOMMENDATION`, `MINUTE_ANALYSIS`, `COACHING_RECOMMENDATION`, `TEAM_ANALYSIS`, `DATA_AVAILABILITY`, `GENERAL_MATCH_ANALYSIS`).
- **Deterministic Player Comparison Injection:** Mathematical rankings and leader annotations pre-injected into prompts to prevent numerical reversal hallucinations.
- **GFCC Coaching Knowledge Retrieval:** FAISS-backed semantic search indexing accredited coaching curriculum principles.
- **Real-Time Streaming via Server-Sent Events (SSE):** Token-by-token streaming with live evidence metadata and citation drawers.
- **Optimized Local Inference:** Payload tuned with `num_ctx: 2048` and `num_predict: 480` for low-latency completions.
- **Deterministic Offline Fallback:** If local LLM inference is unavailable or fails host memory limits, the system instantly generates and streams an exhaustive analytical evidence summary.

### 📑 Professional Match Reports
- **Multi-Section Synthesis:** Executive summary, comparative statistics, tactical formations, player ratings, and canonical timeline.
- **Export Capabilities:** Publication-quality PDF generation via ReportLab.

---

## 3. Technology Stack

```
e-RegragAI-V2/
├── Frontend               React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide React, Recharts
├── Backend                Python 3.12, FastAPI, Pydantic v2, Uvicorn Standard
├── Analytics & Math       Pandas, NumPy, Scikit-learn
├── AI Engine & Inference  Ollama, Mistral 7B (mistral:latest)
├── Vector Search & RAG    FAISS, TF-IDF Vectorization, PDFMiner
├── Data Provider          StatsBomb Open Data (Raw Event Ingestion)
└── Testing Suites         Python unittest (Backend), Vitest + React Testing Library (Frontend)
```

---

## 4. System Architecture

```mermaid
flowchart TD
    subgraph UI ["Client Layer (React 19 + TypeScript + Vite)"]
        A[User Query] --> B[AI Intelligence Chat Interface]
        B --> C[SSE Streaming Client - streamAIChat]
    end

    subgraph API ["API & Routing Layer (FastAPI)"]
        C -->|POST /api/ai/chat/stream| D[AI Router]
        D --> E[Intent Detector]
    end

    subgraph Data ["Deterministic Evidence Engine"]
        E --> F[Evidence Orchestrator]
        F --> G[StatsBomb Data Repository]
        F --> H[Team Analytics & PPDA Engine]
        F --> I[Tactical Formations Engine]
        F --> J[Player Analytics & Rating Engine]
        F --> K[Minute-by-Minute Chronology]
    end

    subgraph RAG ["Coaching Knowledge Subsystem"]
        E --> L[Coaching RAG Service]
        L --> M[(FAISS Vector Store)]
        M --> N[GFCC Coaching Principles]
    end

    subgraph Assembly ["Grounding & Precomputation"]
        G & H & I & J & K --> O[Deterministic Mathematical Comparison]
        O --> P[Grounded Prompt Assembly]
        N --> P
    end

    subgraph Inference ["Local Inference & Fallback"]
        P --> Q{Ollama Available & Has Memory?}
        Q -->|Yes| R[Ollama Client - mistral:latest\nnum_ctx=2048, num_predict=480]
        Q -->|No / OOM Exception| S[Deterministic Offline Fallback Engine]
        R -->|Token Stream| T[Server-Sent Events SSE Stream]
        S -->|Evidence Dossier| T
    end

    T -->|Stream Chunks| B
```

---

## 5. Repository Structure

```
e-RegragAI-V2/
├── backend/
│   ├── app/
│   │   ├── main.py                     # FastAPI application entrypoint & middleware
│   │   ├── api/
│   │   │   ├── router.py               # Central API router combining all modules
│   │   │   ├── health.py               # Health & runtime diagnostic endpoint
│   │   │   └── v1/
│   │   │       ├── ai.py               # AI intelligence & streaming chat routes
│   │   │       ├── competitions.py     # Competitions & seasons endpoints
│   │   │       ├── matches.py          # Match fixtures, metadata & statistics
│   │   │       ├── minute_analysis.py  # Chronology & period momentum endpoints
│   │   │       ├── players.py          # Player rosters, analytics & comparisons
│   │   │       ├── reports.py          # Match report generation & PDF export
│   │   │       └── tactical.py         # Shot maps, heatmaps & passing networks
│   │   ├── ai_engine/
│   │   │   ├── ai_intelligence_service.py # Prompt assembly, deterministic comparisons & fallback
│   │   │   ├── coaching_rag.py         # FAISS vector store & GFCC curriculum retrieval
│   │   │   ├── conversation_service.py # Conversation session persistence
│   │   │   ├── evidence_orchestrator.py # Multi-source match telemetry assembler
│   │   │   ├── intent_detector.py      # Multi-intent classification engine
│   │   │   └── ollama_client.py        # Ollama integration (num_ctx=2048, num_predict=480)
│   │   ├── core/
│   │   │   └── config.py               # Application settings & environment configuration
│   │   ├── schemas/                    # Pydantic v2 response & request validation models
│   │   └── services/                   # Core deterministic analytics & StatsBomb client
│   ├── data/
│   │   ├── documents/                  # Coaching knowledge assets (gfcc-part-2.pdf)
│   │   ├── processed/                  # Processed vector indices & conversation logs
│   │   └── raw/                        # Local atomic StatsBomb cache
│   └── tests/                          # Automated backend unit & integration tests
├── frontend/
│   ├── src/
│   │   ├── components/                 # Reusable UI widgets, navigation & modals
│   │   ├── context/                    # Centralized MatchContext & state machine
│   │   ├── pages/
│   │   │   ├── AIIntelligencePage.tsx   # Real-time streaming conversational assistant
│   │   │   ├── MatchCentrePage.tsx     # Match selector, scoreboard & statistics
│   │   │   ├── MatchReportPage.tsx     # Comprehensive match dossiers & PDF export
│   │   │   ├── MinuteAnalysisPage.tsx  # Chronological timeline & momentum waves
│   │   │   ├── PlayerAnalyticsPage.tsx # Individual player profiles & comparison radars
│   │   │   ├── TacticalVisualizationsPage.tsx # SVG pitch, shot maps & heatmaps
│   │   │   └── TeamAnalyticsPage.tsx   # Comparative team metrics & PPDA
│   │   ├── services/
│   │   │   └── api.ts                  # Axios client & SSE streaming reader
│   │   └── tests/                      # Frontend Vitest & component test suites
│   ├── package.json
│   └── vite.config.ts
├── .env.example                        # Template for environment configuration
├── .gitignore                          # Clean separation of dependencies, cache & models
└── README.md                           # Professional repository documentation
```

---

## 6. Installation & Local Setup

### Prerequisites
- **Python:** 3.12 or higher
- **Node.js:** 18.0 or higher (npm included)
- **Ollama:** Installed locally ([https://ollama.com](https://ollama.com))

---

### Step 1: Clone the Repository
```bash
git clone https://github.com/hemanth32105-hub/AI-FOOTBALL-INTELLIGENCE-ASSISTANT.git
cd AI-FOOTBALL-INTELLIGENCE-ASSISTANT
```

---

### Step 2: Backend Setup
```bash
# Navigate to backend directory
cd backend

# Create and activate virtual environment
python -m venv venv

# Windows (PowerShell)
venv\Scripts\Activate.ps1

# Linux / macOS
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Return to root
cd ..
```

---

### Step 3: Frontend Setup
```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Return to root
cd ..
```

---

### Step 4: Ollama Setup & Model Pull
Ensure the Ollama service is running on its default port (`http://127.0.0.1:11434`):
```bash
# Pull the verified Mistral model
ollama pull mistral:latest
```

---

### Step 5: Start the Application

#### Start the FastAPI Backend
```powershell
& .\backend\venv\Scripts\python.exe -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
```
- **Backend API:** `http://127.0.0.1:8000`
- **Interactive Swagger Docs:** `http://127.0.0.1:8000/docs`
- **API Health Check:** `http://127.0.0.1:8000/api/health`

#### Start the Vite React Frontend
In a separate terminal:
```powershell
cd frontend
npm run dev
```
- **Web Application:** `http://localhost:5173`

---

## 7. Running the Automated Test Suites

### Backend Unit Tests
```powershell
& .\backend\venv\Scripts\python.exe -m unittest backend.tests.test_ai_intelligence
```
*(All 19 automated tests verify intent detection, deterministic comparison math, prompt formatting, and error fallbacks).*

### Frontend Vitest Suite
```powershell
cd frontend
npm run test
```
*(All 51 integration tests across 7 test suites verify page components, MatchContext transitions, and UI widgets).*

### Frontend Production Build
```powershell
cd frontend
npm run build
```

---

## 8. Configuration & Resource Requirements

- **Model Sizing:** The platform is configured for `mistral:latest` (approx. 4.1 GB model weights on disk).
- **Context Length Optimization:** Request payloads explicitly set `"num_ctx": 2048` (reducing KV cache memory allocation from 512 MB to 256 MB) and `"num_predict": 480` for completion headroom.
- **Hardware & Memory Requirements:** Running local 7B LLM inference alongside the FastAPI backend and browser requires at least **16 GB of physical RAM** and sufficient virtual memory commit headroom (~4.5 GB free commit space).
- **Windows Memory Note:** On systems where the primary OS drive has minimal free space, Windows may be unable to expand its dynamic pagefile (`pagefile.sys`), causing Ollama's underlying `llama-server` process to encounter a memory allocation error (`unable to allocate buffer for model`). If host memory allocation fails, e-RegragAI V2 automatically falls back to its deterministic evidence engine without interruption.

---

## 9. Data Sources & Acknowledgements

### StatsBomb Open Data
This application interfaces with public football data provided by **StatsBomb Services Ltd** via their official repository:  
[https://github.com/statsbomb/open-data](https://github.com/statsbomb/open-data)

- **Intended Purpose:** Educational, analytical, and research understanding of football.
- **Attribution:** All match events, coordinates, lineups, and statistics are credited to **StatsBomb**.
- **Licence Separation:** Application software code is MIT licensed. The raw StatsBomb dataset is governed by the StatsBomb Public Data User Agreement and is never redistributed commercially.

### Coaching Knowledge Resources
Coaching curriculum excerpts utilized in the RAG retrieval pipeline are sourced from official grassroots football coaching documentation (*GFCC Part II*), providing pedagogical principles on defensive shape, transition phases, and attacking movement.

---

## 10. Current Project Status & Limitations

- **Platform Status:** Phases 1 through 9 are fully implemented, verified, and operational.
- **Deterministic Analytics:** 100% operational with full mathematical verification across match events, lineups, team analytics, shot maps, and player radars.
- **Local LLM Inference:** The prompt assembly, deterministic comparison precomputation, and SSE streaming mechanisms are fully implemented and verified. On hardware environments with constrained virtual memory or pagefile headroom, model tensor allocation within Ollama may trigger the deterministic fallback path. Full live inference validation is ongoing as host commit capacity allows.

---

## 11. Licence

This project is licensed under the **MIT Licence**. See the [LICENSE](LICENSE) file for full details.  
*(StatsBomb data remains subject to the StatsBomb Public Data User Agreement).*
