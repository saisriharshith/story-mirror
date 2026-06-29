# StoryMirror Backend

Offline, CPU-optimized reader-feedback engine backend.

## Quick Start

### 1. Setup Environment

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

### 2. Run Backend

```bash
uvicorn backend.main:app --reload
```

Backend runs on: http://localhost:8000

### 3. Test Endpoints

```bash
# Health check
curl http://localhost:8000/health

# Analyze story
curl -X POST http://localhost:8000/analyze \
  -H "Content-Type: application/json" \
  -d '{"story_text":"Your story text here"}'

# Get metrics
curl http://localhost:8000/metrics
```

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | /health | Health check |
| POST | /analyze | Analyze story text |
| POST /tts | Generate text-to-speech |
| GET | /metrics | Get system metrics |

## Features

- Offline-first design
- CPU-only inference
- SQLite storage
- Local TTS via macOS `say` command
- CORS enabled for frontend

## Testing

```bash
pytest tests/ -v
```

## Code Quality

```bash
black backend tests
ruff check backend tests
bandit -r backend
```
