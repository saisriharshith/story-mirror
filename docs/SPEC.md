# StoryMirror Specification

## Purpose

StoryMirror is an offline-first, CPU-first reader companion for writers. It accepts story text, runs local analysis, and returns structured reader-style feedback without sending drafts to cloud APIs.

## MVP Scope

- Accept pasted story text.
- Accept uploaded `.txt` files.
- Preserve story formatting in preview.
- Store drafts locally.
- Run local CPU inference for reader feedback.
- Use local text-to-speech for narration.
- Store app data in SQLite or browser-local storage during the MVP.
- Show basic runtime metrics such as CPU mode, memory usage, and inference time.

## Non-Goals

- No cloud inference.
- No external API keys.
- No accelerator-only runtime requirement.
- No deployment target during Phase 3.

## Architecture

- Frontend: React and Vite with plain CSS.
- Backend: Python and FastAPI when backend implementation is present.
- Local model runtime: Ollama CPU mode or another local CPU-compatible runtime.
- Text-to-speech: local TTS such as `pyttsx3` or eSpeak.
- Storage: SQLite for backend data and browser-local storage for frontend drafts.

## Compliance Expectations

- The app must run its core demo offline.
- The app must work on CPU-only machines.
- CI must run real repository, frontend, backend, security, and compliance checks.
- The license must remain AGPL-3.0 compatible.
