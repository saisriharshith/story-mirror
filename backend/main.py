from pathlib import Path

from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from starlette.staticfiles import StaticFiles
import json

from .config import FRONTEND_ORIGINS, AUDIO_DIR
from .schemas import (
    StoryInput,
    TTSInput,
    StoryFeedback,
    HealthResponse,
    TTSResponse,
    MetricsResponse,
    RephraseInput,
    RephraseResponse,
)
from .database import (
    init_db,
    save_draft,
    save_feedback,
    save_narration,
    save_metrics,
)
from .analyzer import analyze_story, rephrase_text
from .tts import generate_tts
from .metrics import MetricsCollector, get_current_metrics

BASE_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIST = BASE_DIR / "frontend" / "dist"

app = FastAPI(
    title="StoryMirror",
    description="Offline, CPU-optimized reader-feedback engine",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=FRONTEND_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

metrics_collector = MetricsCollector()

latest_metrics = {
    "last_inference_time_seconds": 0,
    "last_tts_time_seconds": 0,
    "cpu_usage_percent": 0,
    "memory_usage_mb": 0,
    "offline_mode": True,
    "cpu_only": True,
    "model": "qwen2.5:1.5b",
    "runtime": "Ollama CPU mode",
}


@app.on_event("startup")
async def startup_event():
    init_db()
    if FRONTEND_DIST.exists():
        app.mount("/", StaticFiles(directory=str(FRONTEND_DIST), html=True), name="frontend")


@app.get("/health", response_model=HealthResponse)
async def health_check():
    return HealthResponse(
        status="ok", app="StoryMirror", offline_ready=True, cpu_first=True
    )


@app.post("/analyze", response_model=StoryFeedback)
async def analyze_endpoint(input_data: StoryInput):
    if not input_data.story_text.strip():
        raise HTTPException(status_code=400, detail="Story text cannot be empty")

    metrics_collector.start_tracking()
    feedback = analyze_story(input_data.story_text)
    metrics_result = metrics_collector.stop_tracking()

    current_metrics = get_current_metrics()

    draft_id = save_draft(input_data.story_text)
    save_feedback(draft_id, json.dumps(feedback.dict()))
    save_metrics(
        draft_id=draft_id,
        operation="analyze",
        duration_seconds=metrics_result.duration_seconds,
        cpu_usage_percent=current_metrics["cpu_usage_percent"],
        memory_usage_mb=current_metrics["memory_usage_mb"],
    )

    latest_metrics["last_inference_time_seconds"] = metrics_result.duration_seconds
    latest_metrics["cpu_usage_percent"] = current_metrics["cpu_usage_percent"]
    latest_metrics["memory_usage_mb"] = current_metrics["memory_usage_mb"]

    return feedback


@app.post("/rephrase", response_model=RephraseResponse)
async def rephrase_endpoint(input_data: RephraseInput):
    if not input_data.text.strip():
        raise HTTPException(status_code=400, detail="Text to rephrase cannot be empty")

    suggestions = rephrase_text(input_data.text)
    return RephraseResponse(suggestions=suggestions)


@app.post("/tts", response_model=TTSResponse)
async def tts_endpoint(input_data: TTSInput):
    if not input_data.story_text.strip():
        raise HTTPException(status_code=400, detail="Story text cannot be empty")

    metrics_collector.start_tracking()
    tts_result = generate_tts(input_data.story_text, language=input_data.language)
    metrics_result = metrics_collector.stop_tracking()

    current_metrics = get_current_metrics()

    draft_id = save_draft(input_data.story_text)
    if tts_result.audio_file:
        save_narration(
            draft_id=draft_id,
            audio_file=tts_result.audio_file,
            tts_engine=tts_result.tts_engine,
            duration_seconds=tts_result.duration_seconds,
        )
    save_metrics(
        draft_id=draft_id,
        operation="tts",
        duration_seconds=metrics_result.duration_seconds,
        cpu_usage_percent=current_metrics["cpu_usage_percent"],
        memory_usage_mb=current_metrics["memory_usage_mb"],
    )

    latest_metrics["last_tts_time_seconds"] = tts_result.duration_seconds
    latest_metrics["cpu_usage_percent"] = current_metrics["cpu_usage_percent"]
    latest_metrics["memory_usage_mb"] = current_metrics["memory_usage_mb"]

    return tts_result


@app.get("/metrics", response_model=MetricsResponse)
async def metrics_endpoint():
    return MetricsResponse(**latest_metrics)


def send_bytes_range(file_path, start: int, end: int, chunk_size: int = 16384):
    with open(file_path, "rb") as f:
        f.seek(start)
        remaining = end - start + 1
        while remaining > 0:
            bytes_to_read = min(chunk_size, remaining)
            data = f.read(bytes_to_read)
            if not data:
                break
            remaining -= len(data)
            yield data


@app.get("/audio/{filename}")
async def get_audio(filename: str, request: Request):
    file_path = AUDIO_DIR / filename
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Audio file not found")

    file_size = file_path.stat().st_size
    ext = file_path.suffix.lower()

    if ext == ".mp3":
        media_type = "audio/mpeg"
    elif ext == ".wav":
        media_type = "audio/wav"
    elif ext == ".aiff" or ext == ".aif":
        media_type = "audio/x-aiff"
    else:
        media_type = "application/octet-stream"

    range_header = request.headers.get("Range")
    if range_header:
        try:
            range_type, range_val = range_header.strip().split("=")
            if range_type.lower() == "bytes":
                ranges = range_val.split("-")
                start = int(ranges[0]) if ranges[0] else 0
                end = int(ranges[1]) if len(ranges) > 1 and ranges[1] else file_size - 1

                if start >= file_size:
                    return Response(
                        status_code=416,
                        headers={"Content-Range": f"bytes */{file_size}"},
                    )
                end = min(end, file_size - 1)

                content_length = end - start + 1
                headers = {
                    "Content-Range": f"bytes {start}-{end}/{file_size}",
                    "Accept-Ranges": "bytes",
                    "Content-Length": str(content_length),
                }
                return StreamingResponse(
                    send_bytes_range(file_path, start, end),
                    status_code=206,
                    media_type=media_type,
                    headers=headers,
                )
        except Exception as e:
            print(f"Error parsing Range header: {e}")

    # Regular full file response
    headers = {
        "Accept-Ranges": "bytes",
        "Content-Length": str(file_size),
    }
    return FileResponse(
        path=file_path, media_type=media_type, filename=filename, headers=headers
    )
