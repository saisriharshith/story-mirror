# AGENTS.md - StoryMirror

## Project Overview

Offline-first, CPU-first AI reader companion. Analyzes stories from a reader's perspective and provides structured feedback. Uses Ollama locally (no cloud APIs).

## Repository Structure

```
storymirror/
├── frontend/          # React + Vite + plain CSS (port 5173)
├── backend/           # Python + FastAPI (port 8000)
├── tests/             # Backend pytest tests
├── scripts/           # Repo compliance checks
├── data/              # SQLite DB + audio files (auto-created)
├── storymirror_cli.py # CLI entrypoint
└── pyproject.toml     # Python package config
```

## Key Commands

### Frontend (run from `frontend/`)

```bash
npm install          # Install dependencies
npm run dev          # Dev server at localhost:5173
npm run lint         # ESLint check
npm run build        # Production build
```

### Backend (run from repo root)

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

uvicorn backend.main:app --reload   # API at localhost:8000
pytest tests/ -v                    # Run backend tests
```

### Code Quality (run from repo root)

```bash
black backend tests          # Format Python
ruff check backend tests     # Lint Python
bandit -r backend            # Security scan
```

### Repo Compliance Checks

```bash
python3 scripts/check_markdown.py          # Markdown lint
python3 scripts/check_repo_compliance.py   # CPU-first/cloud-free audit
```

## Architecture Notes

- **Backend API**: FastAPI app at `backend/main.py`. Key endpoints: `/analyze`, `/tts`, `/rephrase`, `/health`, `/metrics`
- **AI Runtime**: Ollama at `127.0.0.1:11434` using `qwen2.5:1.5b`. Falls back to mock data if Ollama unavailable.
- **TTS Chain**: Piper (primary) -> Edge-TTS -> macOS `say` -> pyttsx3. Downloads Piper models to `data/models/` on first use.
- **Database**: SQLite at `data/storymirror.db` via SQLAlchemy. Tables: drafts, feedback, narrations, metrics.
- **Frontend**: React + Vite + Tailwind CSS v4. Components in `frontend/src/components/`: `Sidebar`, `InsightsPanel`, `AudioDock`, `ConfidenceLabel`. App state managed via hooks in `App.jsx`. Drafts stored in `localStorage`. API calls to `http://127.0.0.1:8000`.
- **Schemas**: All request/response models in `backend/schemas.py`. The `StoryFeedback` schema is the canonical output format.

## Critical Constraints

- **No cloud APIs allowed** - enforced by `scripts/check_repo_compliance.py` and `tests/test_offline_cpu_compliance.py`
- **No GPU dependencies** - CPU-only inference enforced by compliance checks
- **No committed `.env` files** - compliance check fails if found
- **License**: AGPL-3.0 (not MIT despite pyproject.toml typo)

## Testing

- Backend tests: `pytest tests/ -v` (tests endpoints + offline/CPU compliance)
- Frontend: no test suite, lint only via `npm run lint`
- Compliance tests verify no cloud API imports, no GPU code, SQLite config, local Ollama URL

## Common Gotchas

- Backend expects `data/` directory to exist (auto-created by `backend/config.py`)
- Frontend hardcodes `API_BASE_URL = 'http://127.0.0.1:8000'` in `App.jsx`
- Piper TTS models auto-download on first use (requires internet once)
- TTS has 4-tier fallback chain; macOS `say` only works on macOS
- `pyproject.toml` says MIT but LICENSE file is AGPL-3.0 - trust the LICENSE file
