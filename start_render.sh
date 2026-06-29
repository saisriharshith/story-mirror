#!/bin/bash
set -e

cd /app

echo "=== Installing system dependencies ==="
apt-get update -qq
apt-get install -y -qq curl ffmpeg espeak-ng libespeak1 > /dev/null 2>&1

echo "=== Installing Ollama ==="
curl -fsSL https://ollama.com/install.sh | sh

echo "=== Installing Python dependencies ==="
pip install --no-cache-dir -q -r requirements.txt

echo "=== Starting Ollama in background ==="
ollama serve &
OLLAMA_PID=$!

echo "=== Waiting for Ollama to start ==="
sleep 5

echo "=== Pulling AI model (first deploy only) ==="
ollama pull qwen2.5:1.5b || echo "Model already cached"

echo "=== Starting FastAPI on port $PORT ==="
uvicorn backend.main:app --host 0.0.0.0 --port "$PORT" &
API_PID=$!

echo "=== StoryMirror is running! ==="
echo "API PID: $API_PID, Ollama PID: $OLLAMA_PID"

# Keep container alive
wait