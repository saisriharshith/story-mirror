# Work Division

## Frontend

- Build the React and Vite interface for story input, upload, preview, feedback, and metrics.
- Keep styling in plain CSS.
- Maintain `npm run lint` and `npm run build`.

## Backend

- Implement the FastAPI service when backend work begins.
- Keep inference local and CPU-compatible.
- Add backend tests under `backend/tests/`.
- Maintain Python lint, format, security, dependency, and test checks.

## Local AI Runtime

- Configure the local model runtime for CPU mode.
- Avoid cloud inference and external API keys.
- Document model setup for the hackathon demo.

## Storage and Offline Demo

- Use SQLite or local browser storage for MVP data.
- Verify the demo can run without internet access after dependencies and models are installed.

## CI and Audit

- Keep GitLab CI jobs meaningful and non-stubbed.
- Maintain repository compliance checks for AGPL licensing, docs, offline-first language, CPU-first language, no committed `.env` files, no cloud API use, and no accelerator-only requirements.
