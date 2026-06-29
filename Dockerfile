FROM python:3.12-slim

WORKDIR /app

# Install system deps for Piper TTS + Ollama
RUN apt-get update && apt-get install -y \
    curl \
    libespeak1 \
    ffmpeg \
    && rm -rf /var/lib/apt/lists/*

# Install Ollama (CPU)
RUN curl -fsSL https://ollama.com/install.sh | sh

# Copy app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Install piper
RUN pip install piper-tts

COPY backend/ ./backend/
COPY data/ ./data/
COPY storymirror_cli.py .

# Pre-pull model so container starts fast
ENV OLLAMA_HOST=0.0.0.0
RUN ollama pull qwen2.5:1.5b || true

EXPOSE 8000

CMD ["sh", "-c", "ollama serve & sleep 5 && uvicorn backend.main:app --host 0.0.0.0 --port 8000"]