#!/usr/bin/env python3
"""Lightweight Markdown checks for repository documentation."""

from __future__ import annotations

import re
import sys
from pathlib import Path


LINK_PATTERN = re.compile(r"\[[^\]]+\]\(([^)]+)\)")
EXCLUDED_DIRS = {".git", ".github", ".specify", "node_modules", "dist"}


def markdown_files(root: Path) -> list[Path]:
    files: list[Path] = []
    for path in root.rglob("*.md"):
        if any(part in EXCLUDED_DIRS for part in path.parts):
            continue
        files.append(path)
    return sorted(files)


def check_file(root: Path, path: Path) -> list[str]:
    failures: list[str] = []
    text = path.read_text(encoding="utf-8")
    rel_path = path.relative_to(root)
    lines = text.splitlines()

    if not lines or not lines[0].startswith("# "):
        failures.append(f"{rel_path}:1: Markdown file must start with one H1 heading")

    for index, line in enumerate(lines, start=1):
        if line.rstrip() != line:
            failures.append(f"{rel_path}:{index}: trailing whitespace")

    for match in LINK_PATTERN.finditer(text):
        target = match.group(1).strip()
        if (
            target.startswith(("http://", "https://", "mailto:", "#"))
            or target == ""
        ):
            continue

        target_path = (path.parent / target.split("#", 1)[0]).resolve()
        if not target_path.exists():
            failures.append(f"{rel_path}: relative link does not exist: {target}")

    return failures


def main() -> int:
    root = Path(__file__).resolve().parents[1]
    failures: list[str] = []

    files = markdown_files(root)
    if not files:
        print("No Markdown files found.")
        return 1

    for path in files:
        failures.extend(check_file(root, path))

    if failures:
        print("Markdown checks failed:")
        for failure in failures:
            print(f"- {failure}")
        return 1

    print(f"Markdown checks passed for {len(files)} file(s).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
