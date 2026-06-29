import subprocess
import time
import asyncio
import concurrent.futures
import requests
import wave
from pathlib import Path
from .config import AUDIO_DIR, DATA_DIR
from .schemas import TTSResponse

MODEL_DIR = DATA_DIR / "models"
MODEL_DIR.mkdir(exist_ok=True)

# Piper voice models mapping (offline neural TTS)
PIPER_VOICES = {
    "en": {
        "model_name": "en_US-lessac-high.onnx",
        "voice_name": "lessac-high",
        "url": "https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/lessac/high/en_US-lessac-high.onnx",
    },
    "hi": {
        "model_name": "hi_IN-rohan-medium.onnx",
        "voice_name": "rohan-medium",
        "url": "https://huggingface.co/rhasspy/piper-voices/resolve/main/hi/hi_IN/rohan/medium/hi_IN-rohan-medium.onnx",
    },
    "te": {
        "model_name": "te_IN-venkatesh-medium.onnx",
        "voice_name": "venkatesh-medium",
        "url": "https://huggingface.co/rhasspy/piper-voices/resolve/main/te/te_IN/venkatesh/medium/te_IN-venkatesh-medium.onnx",
    },
}

NEURAL_VOICES = {
    "en": "en-US-JennyNeural",
    "english": "en-US-JennyNeural",
    "hi": "hi-IN-MadhurNeural",
    "hindi": "hi-IN-MadhurNeural",
    "te": "te-IN-MohanNeural",
    "telugu": "te-IN-MohanNeural",
}

FALLBACK_VOICES = {
    "en": "Samantha",
    "english": "Samantha",
    "hi": "Lekha",
    "hindi": "Lekha",
    "te": "Geeta",
    "telugu": "Geeta",
}


def _download_file(url: str, dest_path: Path) -> bool:
    """Download a file with streaming to handle large models."""
    try:
        response = requests.get(url, stream=True, timeout=60)
        response.raise_for_status()
        with open(dest_path, "wb") as f:
            for chunk in response.iter_content(chunk_size=8192):
                if chunk:
                    f.write(chunk)
        return True
    except Exception as e:
        print(f"Failed to download {url}: {e}")
        return False


def _generate_piper_thread(
    text: str, model_path: Path, config_path: Path, output_path: Path
):
    """Run Piper voice synthesis in a worker thread."""
    from piper.voice import PiperVoice

    voice = PiperVoice.load(str(model_path), str(config_path))
    with wave.open(str(output_path), "wb") as wav_file:
        voice.synthesize_wav(text, wav_file)


def _generate_edge_tts_thread(text: str, voice: str, output_path: str):
    import edge_tts

    async def _generate():
        communicate = edge_tts.Communicate(text, voice)
        await communicate.save(output_path)

    with concurrent.futures.ThreadPoolExecutor() as pool:

        def _run():
            new_loop = asyncio.new_event_loop()
            try:
                new_loop.run_until_complete(_generate())
            finally:
                new_loop.close()

        future = pool.submit(_run)
        future.result(timeout=60)


def _generate_pyttsx3_thread(text: str, output_path: str):
    import pyttsx3

    engine = pyttsx3.init()
    engine.save_to_file(text, output_path)
    engine.runAndWait()


def _resolve_lang_key(language: str) -> str:
    full_name_map = {"english": "en", "hindi": "hi", "telugu": "te"}
    raw = language.lower().strip()
    if raw in full_name_map:
        return full_name_map[raw]
    return raw[:2]


def generate_tts(story_text: str, language: str = "en") -> TTSResponse:
    start_time = time.time()
    timestamp = int(time.time())
    lang_key = _resolve_lang_key(language)
    lang_suffix = lang_key

    # 1. TRY PIPER (Primary Neural Offline TTS)
    try:
        if lang_key not in PIPER_VOICES:
            lang_key = "en"

        voice_cfg = PIPER_VOICES[lang_key]
        model_name = voice_cfg["model_name"]
        config_name = f"{model_name}.json"

        model_path = MODEL_DIR / model_name
        config_path = MODEL_DIR / config_name

        # Download files if they do not exist
        if not model_path.exists() or model_path.stat().st_size == 0:
            print(f"Downloading Piper model {model_name}...")
            if not _download_file(voice_cfg["url"], model_path):
                raise Exception("Failed to download Piper model ONNX file")

        if not config_path.exists() or config_path.stat().st_size == 0:
            print(f"Downloading Piper model config {config_name}...")
            json_url = f"{voice_cfg['url']}.json"
            if not _download_file(json_url, config_path):
                raise Exception("Failed to download Piper model JSON config")

        audio_filename = f"narration_{lang_suffix}_{timestamp}.wav"
        audio_path = AUDIO_DIR / audio_filename
        audio_path_str = str(audio_path)

        # Run Piper synthesis in executor thread to keep FastAPI responsive
        with concurrent.futures.ThreadPoolExecutor() as pool:
            future = pool.submit(
                _generate_piper_thread, story_text, model_path, config_path, audio_path
            )
            future.result(timeout=120)

        duration = time.time() - start_time

        if audio_path.exists() and audio_path.stat().st_size > 0:
            return TTSResponse(
                audio_file=audio_path_str,
                duration_seconds=round(duration, 2),
                tts_engine=f"piper_{voice_cfg['voice_name']}",
                status="generated",
            )
        else:
            raise Exception("Piper wav file not created or empty")

    except Exception as e:
        print(f"Piper TTS failed: {e}. Trying Edge TTS fallback...")

    # 2. TRY EDGE TTS (High-Quality Online Fallback)
    try:
        neural_voice = NEURAL_VOICES.get(lang_key, NEURAL_VOICES["en"])
        audio_filename = f"narration_{lang_suffix}_{timestamp}.mp3"
        audio_path = AUDIO_DIR / audio_filename
        audio_path_str = str(audio_path)

        _generate_edge_tts_thread(story_text, neural_voice, audio_path_str)
        duration = time.time() - start_time

        if audio_path.exists() and audio_path.stat().st_size > 0:
            return TTSResponse(
                audio_file=audio_path_str,
                duration_seconds=round(duration, 2),
                tts_engine=f"edge-tts_{neural_voice}",
                status="generated",
            )
        else:
            raise Exception("Edge-TTS file not created")

    except Exception as e:
        print(f"Edge-TTS failed: {e}. Trying macOS native say fallback...")

    # 3. TRY MACOS SAY (Local Offline macOS-only Fallback)
    try:
        fallback_voice = FALLBACK_VOICES.get(lang_key, "Samantha")
        aiff_filename = f"narration_{lang_suffix}_{timestamp}.aiff"
        aiff_path = AUDIO_DIR / aiff_filename
        aiff_path_str = str(aiff_path)

        subprocess.run(
            ["say", "-v", fallback_voice, "-o", aiff_path_str, story_text],
            check=True,
            capture_output=True,
            text=True,
        )
        duration = time.time() - start_time

        if aiff_path.exists() and aiff_path.stat().st_size > 0:
            return TTSResponse(
                audio_file=aiff_path_str,
                duration_seconds=round(duration, 2),
                tts_engine=f"macos_say_{fallback_voice}",
                status="generated",
            )
        else:
            raise Exception("macOS say file not created")

    except Exception as e:
        print(f"macOS say failed: {e}. Trying pyttsx3 fallback...")

    # 4. TRY PYTTSX3 (Cross-platform Local Offline Fallback)
    try:
        audio_filename = f"narration_{lang_suffix}_{timestamp}.wav"
        audio_path = AUDIO_DIR / audio_filename
        audio_path_str = str(audio_path)

        with concurrent.futures.ThreadPoolExecutor() as pool:
            future = pool.submit(_generate_pyttsx3_thread, story_text, audio_path_str)
            future.result(timeout=60)

        duration = time.time() - start_time

        if audio_path.exists() and audio_path.stat().st_size > 0:
            return TTSResponse(
                audio_file=audio_path_str,
                duration_seconds=round(duration, 2),
                tts_engine="pyttsx3",
                status="generated",
            )
        else:
            raise Exception("pyttsx3 file not created")

    except Exception as e:
        print(f"All TTS engines failed: {e}")
        return TTSResponse(
            audio_file=None,
            duration_seconds=0,
            tts_engine="unavailable",
            status=f"error: {str(e)}",
        )


def get_audio_duration(audio_path: str) -> float:
    # Try reading the wav metadata first (fast, offline, no ffprobe requirement)
    try:
        if audio_path.endswith(".wav"):
            with wave.open(audio_path, "rb") as w:
                frames = w.getnframes()
                rate = w.getframerate()
                if rate > 0:
                    return float(frames) / float(rate)
    except Exception:
        pass

    try:
        result = subprocess.run(
            [
                "ffprobe",
                "-v",
                "error",
                "-show_entries",
                "format=duration",
                "-of",
                "default=noprint_wrappers=1:nokey=1",
                audio_path,
            ],
            capture_output=True,
            text=True,
        )
        return float(result.stdout.strip())
    except Exception:
        return 0.0
