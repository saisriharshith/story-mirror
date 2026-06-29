from pathlib import Path


def test_no_cloud_api_imports():
    backend_dir = Path(__file__).parent.parent / "backend"
    forbidden_terms = [
        "openai",
        "google-generativeai",
        "anthropic",
        "gemini",
        "claude",
        "gpt-4",
        "gpt-3",
        "api_key",
        "API_KEY",
    ]

    for py_file in backend_dir.glob("*.py"):
        with open(py_file, "r") as f:
            content = f.read().lower()
            for term in forbidden_terms:
                assert (
                    term.lower() not in content
                ), f"Found forbidden term '{term}' in {py_file.name}"


def test_no_gpu_dependencies():
    backend_dir = Path(__file__).parent.parent / "backend"
    gpu_terms = ["cuda", "torch.cuda", "gpu", "nvidia", "cudnn"]

    for py_file in backend_dir.glob("*.py"):
        with open(py_file, "r") as f:
            content = f.read().lower()
            for term in gpu_terms:
                assert (
                    term.lower() not in content
                ), f"Found GPU-related term '{term}' in {py_file.name}"


def test_no_remote_tts():
    backend_dir = Path(__file__).parent.parent / "backend"
    remote_tts_terms = [
        "elevenlabs",
        "google.cloud.texttospeech",
        "amazon.polly",
        "azure.cognitiveservices",
    ]

    for py_file in backend_dir.glob("*.py"):
        with open(py_file, "r") as f:
            content = f.read().lower()
            for term in remote_tts_terms:
                assert (
                    term.lower() not in content
                ), f"Found remote TTS term '{term}' in {py_file.name}"


def test_requirements_no_cloud():
    requirements_path = Path(__file__).parent.parent / "requirements.txt"
    if requirements_path.exists():
        with open(requirements_path, "r") as f:
            content = f.read().lower()
            cloud_packages = ["openai", "google-cloud", "anthropic", "boto3", "azure"]
            for package in cloud_packages:
                assert (
                    package.lower() not in content
                ), f"Found cloud package '{package}' in requirements.txt"


def test_database_uses_sqlite():
    config_path = Path(__file__).parent.parent / "backend" / "config.py"
    with open(config_path, "r") as f:
        content = f.read()
        assert (
            "sqlite" in content.lower()
        ), "Database should use SQLite for offline operation"


def test_ollama_local_url():
    config_path = Path(__file__).parent.parent / "backend" / "config.py"
    with open(config_path, "r") as f:
        content = f.read()
        assert (
            "localhost" in content or "127.0.0.1" in content
        ), "Ollama should use local URL"
