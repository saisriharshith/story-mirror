# StoryMirror CLI - Step by Step Guide

## Prerequisites

- Python 3.8+
- macOS (for TTS via `say` command)
- Ollama (optional, for AI analysis)

## Step 1: Setup

```bash
# Navigate to project
cd storymirror

# Create virtual environment
python -m venv .venv

# Activate environment
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Install CLI
pip install -e .
```

## Step 2: Start Backend

```bash
# Terminal 1
uvicorn backend.main:app --reload
```

Backend runs on: `http://localhost:8000`

## Step 3: Use CLI

Open a new terminal (Terminal 2):

```bash
# Activate environment
source .venv/bin/activate
```

### Check Backend Health

```bash
storymirror health
```

Output:
```
Backend is healthy and running.
```

### Analyze a Story

```bash
storymirror analyze "The old lighthouse keeper climbed the winding stairs for the last time."
```

### Analyze from File

```bash
storymirror analyze --file demo_story.txt
```

### Generate Text-to-Speech

```bash
storymirror tts "The rain sounded like old memories returning."
```

### View System Metrics

```bash
storymirror metrics
```

### Run Full Demo

```bash
storymirror demo
```

## Step 4: Enable Full AI Analysis (Optional)

```bash
# Start Ollama
ollama serve

# Pull model (one-time)
ollama pull qwen2.5:1.5b
```

Now `storymirror analyze` will use real AI feedback.

## Step 5: Verify with Tests

```bash
python -m pytest tests/ -v
```

All 11 tests should pass.
