#!/usr/bin/env python3
"""Repository compliance checks for StoryMirror's CPU-first hackathon rules."""

from __future__ import annotations

import argparse
import os
import re
import sys
from pathlib import Path


DEFAULT_EXCLUDED_DIRS = {
    ".git",
    ".github",
    ".mypy_cache",
    ".pytest_cache",
    ".ruff_cache",
    ".specify",
    ".venv",
    "dist",
    "node_modules",
    "__pycache__",
}

TEXT_EXTENSIONS = {
    ".css",
    ".env",
    ".example",
    ".html",
    ".ini",
    ".js",
    ".json",
    ".jsx",
    ".md",
    ".py",
    ".toml",
    ".ts",
    ".tsx",
    ".txt",
    ".yml",
    ".yaml",
}

CLOUD_PATTERNS = [
    (re.compile(r"\bOPENAI_API_KEY\b", re.IGNORECASE), "OpenAI API key reference"),
    (re.compile(r"\bapi\.openai\.com\b", re.IGNORECASE), "OpenAI API endpoint"),
    (re.compile(r"\bopenai\b", re.IGNORECASE), "OpenAI SDK/API reference"),
    (re.compile(r"\bGEMINI_API_KEY\b", re.IGNORECASE), "Gemini API key reference"),
    (re.compile(r"\bgenerativelanguage\.googleapis\.com\b", re.IGNORECASE), "Gemini API endpoint"),
    (re.compile(r"\bgoogle-generativeai\b", re.IGNORECASE), "Gemini SDK reference"),
    (re.compile(r"\bANTHROPIC_API_KEY\b", re.IGNORECASE), "Claude API key reference"),
    (re.compile(r"\banthropic\b", re.IGNORECASE), "Claude SDK/API reference"),
    (re.compile(r"\bapi\.anthropic\.com\b", re.IGNORECASE), "Claude API endpoint"),
    (re.compile(r"\bANOTHER_API_KEY\b", re.IGNORECASE), "placeholder API key"),
]

SECRET_PATTERNS = [
    (re.compile(r"\b[A-Z0-9_]*API_KEY\s*=\s*['\"]?[^'\"\s]+", re.IGNORECASE), "hardcoded API key assignment"),
    (re.compile(r"\b[A-Z0-9_]*SECRET\s*=\s*['\"]?[^'\"\s]+", re.IGNORECASE), "hardcoded secret assignment"),
]

GPU_PATTERNS = [
    (re.compile(r"\bcuda\b", re.IGNORECASE), "CUDA reference"),
    (re.compile(r"\bcudnn\b", re.IGNORECASE), "cuDNN reference"),
    (re.compile(r"\btensorRT\b", re.IGNORECASE), "TensorRT reference"),
    (re.compile(r"\bgpu-only\b", re.IGNORECASE), "GPU-only reference"),
    (re.compile(r"\btorch.*\+cu\d+\b", re.IGNORECASE), "CUDA PyTorch dependency"),
]


def iter_repo_files(root: Path):
    checker_path = Path(__file__).resolve()
    for current_root, dir_names, file_names in os.walk(root):
        dir_names[:] = [
            name for name in dir_names if name not in DEFAULT_EXCLUDED_DIRS
        ]
        current = Path(current_root)

        for file_name in file_names:
            path = current / file_name
            if path.resolve() == checker_path:
                continue
            if path.suffix.lower() in TEXT_EXTENSIONS or file_name in {
                "LICENSE",
                "README",
            }:
                yield path


def read_text(path: Path) -> str:
    try:
        return path.read_text(encoding="utf-8")
    except UnicodeDecodeError:
        return path.read_text(encoding="utf-8", errors="ignore")


def line_number(text: str, index: int) -> int:
    return text.count("\n", 0, index) + 1


def scan_patterns(root: Path, patterns, description: str) -> list[str]:
    findings: list[str] = []
    for path in iter_repo_files(root):
        rel_path = path.relative_to(root)
        text = read_text(path)
        for pattern, label in patterns:
            for match in pattern.finditer(text):
                findings.append(
                    f"{rel_path}:{line_number(text, match.start())}: {description}: {label}"
                )
    return findings


def check_required_files(root: Path) -> list[str]:
    failures: list[str] = []
    required = [
        root / "README.md",
        root / "LICENSE",
        root / "docs" / "WORK_DIVISION.md",
    ]

    for path in required:
        if not path.is_file():
            failures.append(f"Missing required file: {path.relative_to(root)}")

    if not (root / "docs" / "SPEC.md").is_file() and not (root / "specs").is_dir():
        failures.append("Missing required specification: docs/SPEC.md or specs/")

    return failures


def check_license(root: Path) -> list[str]:
    license_path = root / "LICENSE"
    if not license_path.is_file():
        return ["LICENSE file is missing"]

    text = read_text(license_path).lower()
    if "gnu affero general public license" not in text and "agpl" not in text:
        return ["LICENSE must mention AGPL / GNU Affero General Public License"]

    return []


def check_readme_positioning(root: Path) -> list[str]:
    readme_path = root / "README.md"
    if not readme_path.is_file():
        return ["README.md is missing"]

    text = read_text(readme_path).lower()
    required_terms = {
        "cpu-first": "README must mention CPU-first",
        "offline-first": "README must mention offline-first",
        "local": "README must mention local execution/inference",
    }
    return [message for term, message in required_terms.items() if term not in text]


def check_committed_env_files(root: Path) -> list[str]:
    failures: list[str] = []
    for path in iter_repo_files(root):
        if path.name == ".env":
            failures.append(f"Committed .env file is not allowed: {path.relative_to(root)}")
    return failures


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--root",
        default=Path(__file__).resolve().parents[1],
        type=Path,
        help="Repository root to scan",
    )
    args = parser.parse_args()
    root = args.root.resolve()

    failures: list[str] = []
    failures.extend(check_required_files(root))
    failures.extend(check_license(root))
    failures.extend(check_readme_positioning(root))
    failures.extend(check_committed_env_files(root))
    failures.extend(scan_patterns(root, CLOUD_PATTERNS, "cloud API usage is disallowed"))
    failures.extend(scan_patterns(root, SECRET_PATTERNS, "secrets must not be committed"))
    failures.extend(scan_patterns(root, GPU_PATTERNS, "GPU/CUDA-only usage is disallowed"))

    if failures:
        print("StoryMirror repository compliance check failed:")
        for failure in failures:
            print(f"- {failure}")
        return 1

    print("StoryMirror repository compliance check passed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
