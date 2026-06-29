#!/bin/sh
set -e

echo "Starting Ollama server..."
ollama serve &

echo "Waiting for Ollama to be ready..."
for i in $(seq 1 30); do
    if curl -s http://localhost:11434/api/tags > /dev/null 2>&1; then
        echo "Ollama is ready!"
        break
    fi
    echo "Waiting... ($i/30)"
    sleep 2
done

echo "Ensuring model is available..."
ollama pull qwen2.5:1.5b 2>/dev/null || echo "Model may already be cached"

echo "Starting FastAPI..."
uvicorn backend.main:app --host 0.0.0.0 --port "$PORT"