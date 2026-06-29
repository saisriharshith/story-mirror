# StoryMirror

StoryMirror is an offline-first, CPU-first AI reader companion that helps writers understand how their story feels to a reader.

Instead of only checking grammar, StoryMirror reads a story like a real audience member would. It helps writers hear their story aloud, identify weak spots, and receive structured reader-style feedback on flow, emotion, pacing, clarity, repetition, confusing parts, strong moments, and suggested fixes.

The current MVP turns pasted or uploaded story text into structured mock reader feedback in the browser. Backend inference, local TTS, SQLite storage, and model integration are planned next.

---

## One-Line Pitch

StoryMirror is an offline, CPU-optimized reading companion that narrates your story locally and converts reader-style reactions into structured, editable feedback — preserving privacy while giving writers a real first-reader perspective.

---

## Authors

- [@archishasingh](https://code.swecha.org/archishasingh)
- [@konthamsaisreeharshith99](https://code.swecha.org/konthamsaisreeharshith99)

---

## Repository

```bash
https://code.swecha.org/archishasingh/storymirror
```

---

## Project Goal

The goal of StoryMirror is to help writers see their story from the outside.

Many writers know what they want to say, but they may not know how a new reader will understand the story. StoryMirror solves this by acting like a reader and giving simple, structured feedback.

Writers can paste or upload a story and receive mock feedback that explains where the story feels slow, emotional, confusing, repetitive, or strong.

---

## Why This Project Is Needed

Writers often struggle to judge their own drafts because they are too close to the story.

StoryMirror helps by giving a fresh-reader perspective.

It can help identify:

- Confusing lines
- Slow sections
- Repetitive phrases
- Unclear transitions
- Emotional peaks
- Strong story moments
- Areas that need rewriting
- Reader-style suggestions for improvement

Because everything runs locally, the writer’s draft stays private.

---

## Hackathon Fit

StoryMirror fits the CPU-first hackathon because it converts unstructured input into clean structured data.

### Hackathon Mission

The hackathon asks teams to:

> Turn unstructured input into clean structured data.
> Run inference on CPU.
> Make it work offline.

StoryMirror does this by converting unstructured story text into structured reader-feedback data. The current frontend uses mock data first so the UI flow is testable before backend inference is connected.

### Input

The user provides unstructured story text by:

- Pasting text into the app
- Uploading a `.txt` file

### Output

The app produces structured reader feedback, including:

- Overall reader impression
- Emotional tone
- Pacing feedback
- Strong sections
- Confusing sections
- Repetitive parts
- Suggested fixes
- Confidence scores

---

## CPU-First Approach

StoryMirror is designed for CPU-only local inference.

No GPU or cloud inference is required for the intended core app. The current frontend does not call any backend or cloud model.

### Planned Model and Runtime

- Runtime: Ollama CPU mode
- Model: `qwen2.5:1.5b`
- Text-to-speech: Offline TTS using `pyttsx3` / `eSpeak`
- Storage: SQLite
- Backend: Python + FastAPI
- Frontend: React + Vite + plain CSS

The planned model is intentionally small so that it can run on normal laptops in CPU-only environments.

---

## Offline-First Approach

The frontend MVP works without backend upload or cloud API calls after dependencies are installed.

The hackathon demo will show StoryMirror running with the network turned off.

Current offline-safe frontend features include:

- Paste or upload story text
- Store drafts locally
- Read `.txt` files directly in the browser
- Preserve paragraphs and line breaks in story preview
- Analyze story using mock reader feedback data
- Display structured feedback inside the app
- Show confidence labels that explain how accurate the AI thinks feedback is
- Show basic placeholder CPU, memory, and inference-time metrics

Planned offline backend features include:

- Narrate the story using offline text-to-speech
- Analyze the story using a local CPU model
- Save feedback locally using SQLite
- Replace mock feedback with local model output

No external APIs are required for the core app.

---

## MVP Features

The current frontend MVP includes:

- Paste story text
- Upload `.txt` story file
- Display story in readable format
- Validate non-`.txt` upload attempts with a clear error
- Show file-read errors with a clear message
- Analyze story from a reader’s perspective using mock data
- Show confusing, slow, emotional, repetitive, and strong sections
- Show suggested fixes
- Show confidence as an accuracy scale instead of only percentages
- Store drafts in browser local storage
- Show CPU, memory, and inference-time placeholder cards
- Use plain CSS with React and Vite

---

## Feedback Schema

StoryMirror produces a strict structured JSON output.

Example:

```json
{
  "overall_impression": "The story feels emotional and reflective, but the middle section slows down.",
  "reader_profile": "general_reader",
  "confusing_sections": [
    {
      "text": "She looked at the door and remembered everything.",
      "reason": "The line is vague and does not explain what she remembered.",
      "confidence": 0.78
    }
  ],
  "slow_sections": [
    {
      "paragraph": 3,
      "reason": "The description continues for too long without action or emotional change.",
      "confidence": 0.72
    }
  ],
  "emotional_peaks": [
    {
      "paragraph": 5,
      "emotion": "sadness",
      "reason": "The character finally admits what they lost.",
      "confidence": 0.84
    }
  ],
  "repetitive_lines": [
    {
      "text": "She waited and waited.",
      "reason": "Similar waiting imagery appears multiple times.",
      "confidence": 0.69
    }
  ],
  "strong_lines": [
    {
      "text": "The rain sounded like old memories returning.",
      "reason": "The image is vivid and emotionally clear.",
      "confidence": 0.91
    }
  ],
  "suggested_fixes": [
    {
      "original": "She felt something, somehow, somewhere.",
      "suggestion": "She felt a tightness in her chest, like the room had become smaller.",
      "reason": "The revised line is more specific and emotional."
    }
  ],
  "summary": "The story has a strong emotional core, but it needs clearer transitions and tighter pacing.",
  "confidence_overall": 0.81
}
```

---

## Tech Stack

### Frontend

- React
- Vite
- Plain CSS

### Backend

- Python
- FastAPI

### Local AI Runtime

- Ollama CPU mode
- Model: `qwen2.5:1.5b`

### Text-to-Speech

- `pyttsx3`
- `eSpeak`

### Storage

- SQLite
- Local files for narration metadata and feedback JSON

---

## Project Structure

```text
storymirror/
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── mockFeedback.js
│   ├── package.json
│   └── vite.config.js
├── docs/
│   ├── SPEC.md
│   └── WORK_DIVISION.md
├── scripts/
│   ├── check_markdown.py
│   └── check_repo_compliance.py
├── README.md
└── LICENSE
```

---

## Installation

Clone the project:

```bash
git clone https://code.swecha.org/archishasingh/storymirror.git
```

Go to the project directory:

```bash
cd storymirror
```

Go to the frontend folder:

```bash
cd frontend
```

Install frontend dependencies:

```bash
npm install
```

Run local checks:

```bash
npm run lint
npm run build
```

Optional repository checks from the repo root:

```bash
python3 scripts/check_markdown.py
python3 scripts/check_repo_compliance.py
```

Planned backend setup will add Python, FastAPI, Ollama, TTS, and SQLite instructions when those files are implemented.

---

## Run Locally

Start the frontend:

```bash
cd frontend
npm run dev
```

Open the app in your browser:

```text
http://localhost:5173
```

---

## Current Frontend Flow

1. Paste story text into the textarea, or upload a `.txt` file.
2. The textarea and Story Preview update from the same story text state.
3. Paragraphs and line breaks are preserved in Story Preview.
4. Uploading a non-`.txt` file shows `Please upload a .txt file.`
5. Clicking `Analyze Story` with no text shows `Please paste or upload a story first.`
6. Clicking `Analyze Story` with text briefly shows `Analyzing story locally...`
7. Mock reader feedback appears with sections for confusing text, slow pacing, emotional peaks, repetition, strong lines, suggested fixes, and summary.
8. Confidence values are displayed as an accuracy scale such as `High confidence`, with a short explanation of how accurate the AI thinks the feedback is.

---

## Planned Backend Flow

The backend is not connected yet. Planned local backend work includes:

- FastAPI API for story analysis
- Local CPU inference through Ollama or another local CPU-compatible runtime
- Offline TTS
- SQLite persistence
- Runtime metrics for inference time and memory usage

---

## Offline Demo Mode

To test StoryMirror in offline mode:

1. Install all dependencies first.
2. Start the frontend locally.
3. Turn off Wi-Fi.
4. Paste or upload a `.txt` story.
5. Confirm the textarea and Story Preview both update.
6. Click `Analyze Story`.
7. Confirm that structured mock feedback appears.
8. Confirm that confidence labels explain how accurate the AI thinks each item is.
9. Confirm that placeholder CPU, memory, and inference-time metrics are visible.

Expected result:

```text
StoryMirror should work without internet after setup is complete.
```

---

## Deployment

StoryMirror is designed mainly for local offline use.

For the hackathon demo, build the frontend locally:

```bash
cd frontend
npm run build
```

Preview the production build locally:

```bash
npm run preview
```

The app can be demonstrated locally without cloud deployment.

---

## Environment Variables

StoryMirror does not require cloud credentials.

Optional local `.env` configuration:

```env
OLLAMA_MODEL=qwen2.5:1.5b
BACKEND_URL=http://localhost:8000
DATABASE_URL=./data/storymirror.db
OFFLINE_MODE=true
```

No cloud credential is required.

No external inference service is used by the current frontend.

---

## Demo Script

The hackathon demo will follow this flow:

1. Open StoryMirror with Wi-Fi turned off.
2. Paste a short story or chapter.
3. Upload a `.txt` file and show that the textarea and preview update.
4. Try a non-`.txt` file and show the validation message.
5. Click `Analyze Story`.
6. Show reader-style mock feedback.
7. Show confusing, slow, emotional, repetitive, and strong sections.
8. Show confidence scale labels and accuracy explanations.
9. Show CPU, memory, and inference-time placeholder metrics.

---

## Performance Metrics

StoryMirror currently shows placeholder local performance metrics:

- Offline mode readiness
- CPU-only inference readiness
- Last inference time
- Memory usage

Planned metrics include:

- Real inference time
- Narration generation time
- CPU usage
- Memory usage
- Number of sections analyzed
- Number of feedback items generated
- Confidence scale per feedback item

These metrics help prove that the app is CPU-first and measurable.

---

## Two-Person Team Plan

### Person A: AI / Backend

Responsibilities:

- Set up local CPU inference mode
- Integrate a small local model
- Implement local text analysis pipeline
- Generate structured JSON feedback from model output
- Integrate offline text-to-speech
- Store drafts and feedback in SQLite
- Add CPU, memory, and inference-time logging
- Ensure no cloud calls are used

### Person B: Frontend / Product

Responsibilities:

- Build paste/upload UI
- Build story display view
- Build mock feedback view
- Build confidence scale labels
- Build narration controls when backend/TTS is ready
- Build edit and accept/reject suggestion flow later
- Build metrics dashboard
- Prepare demo story
- Prepare demo script
- Test offline mode

---

## Phase 1 Submission Checklist

For Phase 1, the repository should contain:

- [x] README with project idea
- [x] Strong copyleft license
- [x] Spec kit
- [x] Issues with assignee, estimate, and due date
- [x] Work-division plan

Recommended files:

```text
README.md
LICENSE
docs/SPEC.md
docs/WORK_DIVISION.md
docs/WIREFRAME.md
docs/sample-story.txt
```

---

## Phase 2 MVP Checklist

For Phase 2, the MVP should demonstrate:

- [x] Paste story text
- [x] Upload `.txt` file
- [x] Story Preview preserves paragraphs and line breaks
- [x] Non-`.txt` upload error
- [x] File-read error handling
- [x] Mock Analyze Story flow
- [x] Structured mock feedback object
- [x] Confidence accuracy scale labels
- [x] Save Draft using browser local storage
- [x] Placeholder offline/CPU metrics
- [ ] Local narration
- [ ] Local AI analysis
- [ ] SQLite storage
- [ ] Real highlighted inline story sections
- [ ] End-to-end offline backend demo
- [ ] CPU-only inference

---

## Phase 3 Repo Audit Checklist

For Phase 3, the repo should include real checks, not fake stub jobs.

Current local checks:

- [x] Frontend lint with `npm run lint`
- [x] Frontend production build with `npm run build`
- [x] Markdown check with `python3 scripts/check_markdown.py`
- [x] Offline/CPU repository compliance check with `python3 scripts/check_repo_compliance.py`

Planned checks:

- [ ] Backend formatting check
- [ ] Backend lint check
- [ ] Backend unit tests
- [ ] Backend security scan
- [ ] Backend dependency check
- [ ] JSON schema validation test
- [ ] Offline mode test
- [ ] CPU-only configuration test
- [ ] CI pipeline after GitLab runner availability is confirmed

---

## Roadmap

### MVP

- Paste/upload story - done
- Story preview - done
- Mock reader feedback - done
- Confidence accuracy scale - done
- Placeholder CPU and memory metrics - done
- Local narration - planned
- Local analysis - planned
- SQLite storage - planned
- Feedback highlighting - planned
- End-to-end offline demo - planned

### Future Improvements

- Different reader moods
- Chapter-wise feedback
- Character consistency checks
- Emotional arc visualization
- Better narration styles
- Export feedback as PDF
- Compare two story drafts
- Genre-specific feedback

---

## FAQ

### What is StoryMirror?

StoryMirror is an offline AI reader companion that narrates and analyzes stories from a reader’s perspective.

### Is this just a text-to-speech app?

No. Narration is planned as one part of the app. StoryMirror also gives structured reader-style feedback.

### Does StoryMirror use cloud APIs?

No. The current frontend does not call cloud APIs. The planned backend is also designed to run locally.

### Does StoryMirror need internet?

No. After setup, the current frontend demo works offline. Backend model setup will need local model dependencies installed first.

### Does StoryMirror need a GPU?

No. StoryMirror is designed for CPU-only inference.

### Who is this for?

StoryMirror is for writers, students, bloggers, storytellers, and content creators.

---

## Screenshots

Screenshots will be added after the MVP UI is finalized.

Planned screenshots:

- Story input screen
- Story input and preview
- Mock feedback dashboard
- Confidence scale labels
- Metrics cards

---

## Contributing

Contributions are welcome.

To contribute:

1. Fork the repository.
2. Create a new branch.
3. Make your changes.
4. Submit a merge request.

Please follow the project code of conduct.

---

## Feedback and Support

For feedback, please open an issue in the GitLab repository:

```text
https://code.swecha.org/archishasingh/storymirror/-/issues
```

You can also contact:

```text
archisha.singh@gmail.com
```

---

## License

This project is licensed under the GNU Affero General Public License v3.0.

License: `AGPL-3.0`
