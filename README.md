# BriefReady

**A clearer start to every project.**

Organise client expectations, define project scope and identify what needs clarification before work begins.

BriefReady is a full-stack web application that converts a pasted client project request into a structured, editable project brief with evidence-backed requirement analysis, prioritised client questions, visual breakdowns, and a polished PDF export.

---

## 1. Overview

Client discovery messages often arrive as informal emails, chat threads, or rough notes. Critical details are mixed with subjective adjectives, tentative ideas, and unspoken assumptions. BriefReady sits between that initial conversation and project kickoff—preserving the client's exact words while helping teams separate what is confirmed from what needs clarification before quoting or building.

## 2. Problem BriefReady Solves

When scoping a new project from an informal message, teams commonly run into three avoidable mistakes:

- Treating vague descriptions (such as *"modern"*, *"simple"*, or *"ASAP"*) as concrete specifications.
- Turning conditional remarks (such as *"maybe later"* or *"if possible"*) into committed phase-one deliverables.
- Overlooking essential missing decisions (budget, target launch date, content ownership, hosting, or editing access) until development is already underway.

BriefReady addresses these issues by combining a structured Gemini API analysis pipeline, server-side verbatim evidence verification, an editable brief workspace, and a consulting-style PDF export.

## 3. Main Features

- **Editorial Three-Stage Workflow** — Calm, distraction-free progression from `01 Welcome` → `02 Request` → `03 Analysis` with clickable progress navigation.
- **Controlled Project Request Screen** — Paste any client request, load the built-in Hearth & Grain example request, view live word count, and see clear inline validation and API error messages with retry support.
- **Evidence-Backed AI Analysis** — Calls Google's Gemini API (`gemini-3.5-flash-lite`) via the Express backend to return structured JSON separating **Confirmed**, **Unclear**, and **Missing** items.
- **Server-Side Quote Verification** — Validates every `Confirmed` and `Unclear` quotation against the original pasted request (normalising whitespace, case, and smart quotes) and downgrades unsupported claims so fabricated quotes are never retained.
- **Interactive Data Visualisations** — Pure SVG/CSS donut chart (requirements by status) and horizontal bar chart (unresolved client questions by priority), computed dynamically from the live analysis object.
- **Compact Reference Sidebar** — Displays a collapsible **Original Request** card (exact wording preserved) and a scrollable **Client Questions** card with one-click **Copy** and **Copy all** actions.
- **Editable Draft Brief & Deliverables Checklist** — Edit the project title, objective, scope & boundaries, and timeline/budget notes. Add, edit, remove, and check off deliverables with live completion counts. Changes never mutate the original API response.
- **Editorial PDF Export** — Generates and downloads a formatted, paginated A4 PDF using `jsPDF` containing the live analysis, current edited brief state, vector checklist statuses, priority-grouped questions, and verbatim original request.
- **Demo Data Honesty** — The UI and PDF show a `DEMO DATA` notice strictly when `analysis.isDemoData === true`. Live Gemini responses return `isDemoData: false` and never display a demo banner.

## 4. Complete User Workflow

1. **Stage 1 — Welcome (`WelcomePage.jsx`)**
   - Displays BriefReady branding, the headline *"A clearer start to every project."*, the supporting text *"Organise client expectations, define project scope and identify what needs clarification before work begins."*, a concise three-step overview (`01 Share your request`, `02 Review the analysis`, `03 Build your brief`), and the **Let's get started →** button.
2. **Stage 2 — Project Request (`RequestInput.jsx`)**
   - User pastes a client message or clicks **Load example request** (loads `SAMPLE_REQUEST`).
   - Clicking **Analyse Request** validates that the input is non-empty, disables inputs to prevent duplicate submissions, shows a loading indicator, and sends `POST http://localhost:3001/api/analyse` with `{ "rawRequest": "..." }`.
   - Navigation to Stage 3 happens only after a valid response is received. On error, the user stays on Stage 2 with a clear message and **Try again** button (demo data is never substituted).
3. **Stage 3 — Analysis Workspace (`App.jsx` + `AnalysisPanel.jsx`)**
   - **Left sidebar (~27% desktop width):** Collapsible **Original Request** card (auto-collapsed past 220 characters) and compact **Client Questions** list with `High` / `Medium` / `Low` labels and clipboard copy buttons.
   - **Main area (~73% desktop width):** Analysis summary, status metric cards, `RequirementChart`, separated **Confirmed** / **Unclear** / **Missing** sections, `BriefEditor` with deliverables checklist, and `ExportButton`.
   - **Navigation preservation:** Moving back to Stage 2 via **← Edit Request** or `02 Request` keeps the original request, analysis, and edited brief intact in React state for the current session.

## 5. Technology Stack and Dependencies

### Runtime Requirements
- **Node.js `>= 22.0.0`** (required by `@google/genai` `3.12.0`; developed and tested on Node.js `v24.21.0`).
- **npm** (tested on `12.2.0`).

### Frontend (`frontend/package.json`)
| Package | Version | Role |
| --- | --- | --- |
| `react` | `^19.3.1` | Component UI and state management (`useState`) |
| `react-dom` | `^19.3.1` | Browser DOM rendering |
| `jspdf` | `^4.2.1` | Client-side A4 PDF generation and download |
| `vite` *(dev)* | `^8.4.6` | Development server and production bundler |
| `@vitejs/plugin-react` *(dev)* | `^6.4.0` | React Fast Refresh and JSX transformation |

*(HTTP requests use the browser's built-in `fetch()` API; charts use pure SVG and CSS; styling uses plain CSS with Google Fonts `Newsreader` and `Inter` plus system fallbacks.)*

### Backend (`backend/package.json`)
| Package | Version | Role |
| --- | --- | --- |
| `express` | `^5.3.0` | HTTP server and REST API routing |
| `cors` | `^2.8.6` | Enables cross-origin requests from the Vite dev server |
| `dotenv` | `^18.0.10` | Loads environment variables from `backend/.env` |
| `@google/genai` | `^3.12.0` | Official Google Gen AI SDK for the Gemini API |

## 6. Actual Project Folder Structure

Set the project root to `frontend/` for the static Vite site and to `backend/` for the Express service in any hosting dashboard that builds these packages separately. The frontend build output is `dist/`.

```text
briefready/
├── .gitignore                        # Excludes node_modules, .env secrets, dist/build, logs
├── README.md                         # Project documentation (source of truth)
├── README.pdf                        # Formatted PDF version of README.md
├── frontend/                           # React + Vite frontend
│   ├── index.html                    # HTML entry point & Google Fonts links
│   ├── package.json                  # Frontend dependencies and scripts
│   ├── package-lock.json
│   ├── vite.config.js                # Vite configuration with React plugin
│   └── src/
│       ├── main.jsx                  # React entry point mounting <App />
│       ├── App.jsx                   # Top-level state, API call, 3-stage navigation
│       ├── components/
│       │   ├── Header.jsx            # Brand mark and 01/02/03 progress stepper
│       │   ├── WelcomePage.jsx       # Stage 1 welcome screen
│       │   ├── RequestInput.jsx      # Stage 2 controlled textarea, loading & error UI
│       │   ├── AnalysisPanel.jsx     # Stage 3 main analysis area & brief composition
│       │   ├── RequirementChart.jsx  # SVG donut chart & priority horizontal bar chart
│       │   ├── QuestionList.jsx      # Compact sidebar questions with Copy / Copy all
│       │   ├── BriefEditor.jsx       # Editable brief fields & deliverables checklist
│       │   └── ExportButton.jsx      # PDF export trigger, loading & status messages
│       ├── data/
│       │   └── sampleData.js         # SAMPLE_REQUEST & SAMPLE_ANALYSIS reference data
│       ├── styles/
│       │   └── App.css               # Editorial design tokens & responsive layouts
│       └── utils/
│           └── exportPdf.js          # jsPDF document builder, pagination & filename helper
└── backend/                           # Node.js + Express backend
    ├── .env                          # Local secrets (gitignored — create from .env.example)
    ├── .env.example                  # Template showing required environment variables
    ├── index.js                      # Express app, dotenv loader, /api/health, /api/analyse
    ├── package.json                  # Backend dependencies and scripts
    ├── package-lock.json
    └── services/
        ├── gemini.js                 # Gemini API client, system prompt & JSON schema
        └── validateAnalysis.js       # Structure validator & verbatim quote verifier
```

## 7. Explanation of Important Folders and Files

- **`.gitignore`** — Prevents `node_modules/`, `.env`, `.env.*` (while keeping `.env.example`), `dist/`, `build/`, logs, and editor folders from being committed to Git.
- **`frontend/src/App.jsx`** — Owns shared application state (`stage`, `requestText`, `submittedRequest`, `analysis`, `draftBrief`, `validationError`, `apiError`, `isLoading`, `isRequestExpanded`) and handles `POST http://localhost:3001/api/analyse`.
- **`frontend/src/data/sampleData.js`** — Exports `SAMPLE_REQUEST` (used by the **Load example request** button) and `SAMPLE_ANALYSIS` (reference schema shape; no longer substituted for live requests).
- **`frontend/src/utils/exportPdf.js`** — Exports `buildBriefPdf`, `exportBriefToPdf`, and `buildPdfFilename`. Keeps all PDF layout, character normalisation, pagination, and drawing logic out of React components.
- **`backend/index.js`** — Configures Express 5, loads `backend/.env` via `fileURLToPath`, enforces a `100kb` JSON body limit and `20,000`-character input cap, exposes `GET /api/health` and `POST /api/analyse`, and returns safe error messages without leaking stack traces or keys.
- **`backend/services/gemini.js`** — Encapsulates the `@google/genai` SDK call, model name (`gemini-3.5-flash-lite`), strict anti-assumption system instructions, and structured output JSON schema.
- **`backend/services/validateAnalysis.js`** — Validates the returned JSON shape, verifies supporting quotes verbatim against `rawRequest`, discards fabricated quotes, assigns unique server-side IDs, and enforces frontend contract defaults.

## 8. Frontend Architecture and React Components

All shared state lives in `App.jsx` using React `useState` (no external state library or context needed):

| Component | Responsibility |
| --- | --- |
| `Header.jsx` | Sticky editorial header with clickable brand button (returns to Stage 1) and interactive `01 Welcome → 02 Request → 03 Analysis` progress stepper on Stages 2 and 3. |
| `WelcomePage.jsx` | Positive, client-friendly Stage 1 landing page with headline, supporting copy, CTA button, and 3-step explanation. |
| `RequestInput.jsx` | Stage 2 controlled textarea, example loader, word count, inline validation, API error box with **Try again**, and loading state locking controls to prevent duplicate submits. |
| `QuestionList.jsx` | Compact scrollable sidebar card listing prioritised follow-up questions with individual **Copy** and **Copy all** clipboard actions (with fallback for older browsers). |
| `AnalysisPanel.jsx` | Main Stage 3 column rendering conditional `DEMO DATA` banner (`analysis.isDemoData === true`), overview summary, 3 metric cards, `RequirementChart`, `Confirmed` / `Unclear` / `Missing` sections (with empty states), `BriefEditor`, and `ExportButton`. |
| `RequirementChart.jsx` | Dynamic SVG donut chart (`Requirements by Status`) and CSS horizontal bar chart (`Unresolved Decisions by Priority`) with explicit empty states when counts are zero. |
| `BriefEditor.jsx` | Editable `Project Title`, `Project Objective`, `Scope & Boundaries`, `Timeline & Budget Notes`, and deliverables checklist (toggle complete, edit inline, delete, add new). |
| `ExportButton.jsx` | Triggers `exportBriefToPdf` inside a yielded frame so the `"Generating PDF…"` spinner renders, displays safe error messages on failure, and shows the downloaded filename on success. |

## 9. Backend Architecture and API Routes

The Express 5 backend keeps the Gemini API key strictly server-side and acts as a validation boundary between the browser and the AI model:

```text
Browser (React)
   │  POST /api/analyse  { rawRequest }
   ▼
backend/index.js
   │  1. Validate non-empty string (<= 20,000 chars)
   │  2. analyseProjectRequest(rawRequest)  [backend/services/gemini.js]
   │  3. validateAnalysis(raw, rawRequest)  [backend/services/validateAnalysis.js]
   ▼
Validated JSON response  ──►  Browser (React state)
```

`backend/index.js` resolves `backend/.env` relative to its own file path using `fileURLToPath(import.meta.url)` and `path.dirname(...)`, so environment variables load reliably whether Node is launched from `backend/` or from the repository root.

## 10. Gemini API Integration and Analysis Process

In `backend/services/gemini.js`:

- Reads `process.env.GEMINI_API_KEY` inside `analyseProjectRequest()` (not at module load time) and throws a safe `MISSING_API_KEY` error if absent.
- Calls `ai.models.generateContent(...)` using model **`gemini-3.5-flash-lite`** and **`temperature: 0.1`** for faithful, low-hallucination extraction.
- Uses `responseMimeType: 'application/json'` and a strict `responseSchema` defining `summary`, `confirmed`, `unclear`, `missing`, `questions`, and `draftBrief` (including `enum` constraints for `priority` and `relatedStatus`).
- Wraps pasted client text inside `<client_request>...</client_request>` tags so untrusted client text is treated as data to analyse rather than instructions.

## 11. How Confirmed, Unclear, and Missing Requirements Are Handled

- **Confirmed (`confirmed`):** Only explicitly, unambiguously stated requirements with an exact verbatim `quote` from the original request.
- **Unclear (`unclear`):** Mentions that are subjective, vague, ambiguous, conditional, or incomplete—explicitly flagging terms such as *modern*, *simple*, *clean*, *professional*, *fast*, *quickly*, *ASAP*, *maybe*, *possibly*, *later*, and *if possible*. Includes both a verbatim `quote` and an explanatory `reason`.
- **Missing (`missing`):** Important project decisions absent from the request (for example: budget, launch date, target audience, content ownership, hosting/domain, CMS expectations). Never includes a `quote` field.

The system instructions also forbid inventing budgets, deadlines, pages, or standard industry features (such as SEO, logins, payments, or analytics), and instruct the model to write `"To be confirmed"` for unresolved brief fields.

## 12. Evidence Validation and Protection Against Fabricated Quotes

`backend/services/validateAnalysis.js` enforces strict checks before any response reaches React:

1. **Structural validation:** Verifies `summary` is a non-empty string, `confirmed` / `unclear` / `missing` / `questions` are arrays, and `draftBrief` contains all required string fields plus a `deliverables` array.
2. **Normalised quote matching:** Collapses whitespace, converts curly quotes to straight quotes, lowercases both strings, and verifies that each `confirmed` and `unclear` `quote` (minimum 3 characters) exists inside the original request.
3. **Safe downgrading:** Any `confirmed` or `unclear` item whose quote cannot be verified verbatim is **downgraded to `missing`** and its unverified quote is discarded. Fabricated quotes are never returned.
4. **Server-side normalisation:** Generates unique sequential IDs (`c1..`, `u1..`, `m1..`, `q1..`, `d1..`), normalises `priority` to `'High' | 'Medium' | 'Low'`, normalises `relatedStatus` to `'Unclear' | 'Missing'`, forces every deliverable to `done: false`, fills blank draft brief strings with `'To be confirmed'`, and always sets `isDemoData: false`.

## 13. Editable Draft Brief and Deliverables Functionality

When `App.jsx` receives a validated response, it stores the original object in `analysis` and passes a **deep clone** of `analysis.draftBrief` (including cloned deliverable objects) into `draftBrief` state. Users can edit:

- **Project Title**
- **Project Objective**
- **Scope & Boundaries**
- **Timeline & Budget Notes**
- **Deliverables Checklist** — check/uncheck completion, edit wording inline, remove items (`×`), and add new items.

Because edits update only `draftBrief`, the original `analysis` response object is never mutated, and both the UI and exported PDF reflect the user's latest edits.

## 14. PDF Generation and Export Process

`frontend/src/utils/exportPdf.js` builds an A4 editorial consulting-style report using `jsPDF`:

- **Typography & Palette:** `times` (serif) for branding, prominent `26pt` project title, section headings, and verbatim quotes; `helvetica` (sans-serif) for body copy, metadata, and explanations; warm charcoal, muted terracotta, forest green, warm ochre, and rust accents matching the web app.
- **Included Sections:** Cover header + metrics strip (`Confirmed`, `Unclear`, `Missing`, `Client Questions`), Analysis Summary, Project Objective, Scope & Boundaries, Timeline & Budget Notes, Deliverables Checklist (vector checkboxes + `[Complete]` / `[Pending]` labels), Confirmed / Unclear / Missing requirement cards (with indented quote rails visually distinct from explanations), Client Questions grouped by priority, and verbatim Original Client Request.
- **Pagination & Safety:** Equal `16mm` side margins, automatic page breaks, section heading orphan protection, intact card measurement (pushing cards to the next page instead of splitting them awkwardly), line-by-line streaming for oversized text blocks, running headers (pages 2+), and `Page X of Y` footers.
- **Filename & Character Safety:** `buildPdfFilename()` sanitises special characters and falls back to `briefready-project-brief.pdf`. `toPdfSafeText()` normalises smart quotes, dashes, ellipses, arrows, and strips unsupported non-Latin-1 glyphs.
- **Demo Notice:** Printed in the PDF only when `analysis.isDemoData === true`.

## 15. Environment Variable Configuration

Create `backend/.env` by copying the template `backend/.env.example`:

```text
GEMINI_API_KEY=your_api_key_here
PORT=3001
```

| Variable | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | Yes | Your personal Gemini API key from Google AI Studio. Used exclusively on the backend. |
| `PORT` | No | Port for the Express server. Defaults to `3001`. |

### How to Obtain Your Own Gemini API Key
1. Visit **Google AI Studio** (`https://aistudio.google.com/`).
2. Sign in with your Google account.
3. Open **Get API key** and create a new API key for your project.
4. Paste it into your local `backend/.env` file as `GEMINI_API_KEY=...` (do not add quotes around the key).
5. Restart the backend server if it is already running.

`backend/.env.example` exists solely as a safe, shareable template showing which variable names are needed—never put real keys in `.env.example` or commit `backend/.env`.

## 16. Installation Instructions (From a Fresh Clone)

Use **Windows PowerShell**:

```powershell
# 1. Clone the repository and enter the project folder
git clone <your-repo-url>
cd briefready

# 2. Install backend dependencies
cd backend
npm install

# 3. Create your local environment file from the template
Copy-Item .env.example .env
# Now open backend\.env and replace your_api_key_here with your real Gemini API key

# 4. Install frontend dependencies
cd ..\frontend
npm install
```

## 17. How to Run Frontend and Backend in Separate Terminals

**Terminal 1 — Backend (Express server):**

```powershell
cd backend
npm run dev
```

Runs on `http://localhost:3001` (verify with `http://localhost:3001/api/health`).

**Terminal 2 — Frontend (React + Vite):**

```powershell
cd frontend
npm run dev
```

Starts the Vite dev server and prints the local URL (typically `http://localhost:5173`).

## 18. Available npm Scripts

### Inside `frontend/`
| Command | Underlying Script | Purpose |
| --- | --- | --- |
| `npm run dev` | `vite` | Starts the local frontend development server with Hot Module Replacement. |
| `npm run build` | `vite build` | Bundles the production frontend into `frontend/dist/`. |
| `npm run preview` | `vite preview` | Serves the production build locally for inspection. |

### Inside `backend/`
| Command | Underlying Script | Purpose |
| --- | --- | --- |
| `npm start` | `node index.js` | Starts the Express backend once. |
| `npm run dev` | `node --watch index.js` | Starts the backend with Node's built-in file watcher (restarts on edits). |

## 19. API Endpoint Documentation

### `GET /api/health`
Health check endpoint confirming the backend server is reachable.

**Response (`200 OK`):**
```json
{
  "status": "ok",
  "message": "BriefReady server is running"
}
```

### `POST /api/analyse`
Analyses a client project request with Gemini and validates the structured output.

**Request Headers:** `Content-Type: application/json`

**Request Body:**
```json
{
  "rawRequest": "Client's original project request text..."
}
```
- Must be a non-empty string.
- Maximum length: `20,000` characters (`100kb` JSON body limit).

**Success Response (`200 OK`):**
```json
{
  "isDemoData": false,
  "summary": "Factual overview of what is requested and what remains unresolved.",
  "confirmed": [
    {
      "id": "c1",
      "title": "Requirement title",
      "quote": "Exact verbatim phrase from rawRequest"
    }
  ],
  "unclear": [
    {
      "id": "u1",
      "title": "Ambiguous item title",
      "quote": "Exact verbatim phrase from rawRequest",
      "reason": "Why this item needs clarification"
    }
  ],
  "missing": [
    {
      "id": "m1",
      "title": "Missing decision title",
      "reason": "Why this detail matters for scoping or pricing"
    }
  ],
  "questions": [
    {
      "id": "q1",
      "priority": "High",
      "relatedStatus": "Missing",
      "text": "Specific question to ask the client"
    }
  ],
  "draftBrief": {
    "title": "Project title",
    "objective": "Objective grounded in confirmed information or 'To be confirmed'",
    "scopeNotes": "Scope notes or 'To be confirmed'",
    "timelineBudget": "To be confirmed",
    "deliverables": [
      {
        "id": "d1",
        "text": "Explicitly confirmed deliverable",
        "done": false
      }
    ]
  }
}
```

**Error Responses:**
| HTTP Status | Cause | Response Shape |
| --- | --- | --- |
| `400` | Missing, empty, non-string, malformed JSON, or `> 20,000`-character input | `{ "error": "..." }` |
| `429` | Gemini API rate limit or quota reached | `{ "error": "..." }` |
| `502` | Gemini authentication error or empty/invalid AI JSON response | `{ "error": "..." }` |
| `503` | `GEMINI_API_KEY` is missing on the server | `{ "error": "..." }` |
| `500` | Unexpected server or AI error | `{ "error": "..." }` |

## 20. Testing Instructions

There is no automated test runner package installed; verification is performed using Node checks, production builds, and manual browser walkthroughs:

```powershell
# Syntax check backend files (from project root)
node --check backend/index.js
node --check backend/services/gemini.js
node --check backend/services/validateAnalysis.js

# Build the frontend for production
npm --prefix frontend run build

# Health check (while backend is running)
Invoke-RestMethod http://localhost:3001/api/health
```

**Recommended manual end-to-end checklist:**
1. Open the app → verify the Welcome screen copy (*"A clearer start to every project."*) → click **Let's get started →**.
2. Click **Analyse Request** with an empty box → confirm inline validation prevents submission.
3. Click **Load example request** → **Analyse Request** → verify loading state, no `DEMO DATA` banner, live charts/counts, and collapsible **Original Request** sidebar.
4. Copy a single question and click **Copy all** → verify clipboard output.
5. Edit brief fields and add/edit/check/remove deliverables → navigate to `02 Request` and back to `03 Analysis` → verify edits persist.
6. Click **Export PDF** → verify the downloaded PDF opens cleanly with all edits, checked statuses, grouped questions, verbatim original request, and balanced pagination.
7. Stop the backend (`Ctrl+C`) → click **Analyse Request** → verify the error box appears with **Try again** and never substitutes demo data. Restart the backend and click **Try again**.

## 21. Common Errors and Troubleshooting

- **"Unable to reach the BriefReady server at http://localhost:3001"** — Confirm the backend terminal is running (`cd backend` then `npm run dev`) and listening on port `3001`.
- **`503` — Analysis service not configured** — Ensure `backend/.env` exists (copied from `backend/.env.example`) and contains a non-empty `GEMINI_API_KEY`, then restart the backend.
- **`429` — Rate limit or quota reached** — Free-tier Gemini keys enforce per-minute/daily limits; wait briefly and click **Try again**.
- **`502` — Unable to authenticate with the AI service** — Verify your `GEMINI_API_KEY` is valid and has no extra quotes or trailing spaces in `backend/.env`.
- **Model `404` errors** — If Google retires a model name in the future, update `GEMINI_MODEL` in `backend/services/gemini.js` to a currently supported model.
- **`npm install` fails or Node version mismatch** — Check `node -v`; `@google/genai` `3.12.0` requires Node.js `22.0.0` or newer.
- **Vite build chunk-size warning** — Vite warns that the main JS bundle exceeds `500 kB` because `jsPDF` is statically imported. This warning is non-blocking.

## 22. Security Considerations

- **API key stays strictly server-side:** `GEMINI_API_KEY` is read only in `backend/services/gemini.js` via `process.env.GEMINI_API_KEY`. It is never imported, bundled, or exposed in `frontend/`.
- **Git exclusion:** `.gitignore` ignores `.env` and `.env.*` while keeping `.env.example`. Always run `git status` before pushing to verify `backend/.env` is not staged.
- **Safe error responses:** `backend/index.js` returns generic, meaningful messages and never returns credentials, raw client text, or stack traces to callers.
- **Prompt boundary:** Pasted client requests are delimited inside `<client_request>` tags to reduce prompt-injection risk against classification rules.
- **Input limits:** Express caps JSON bodies at `100kb` and rejects `rawRequest` inputs longer than `20,000` characters.

## 23. Current Limitations

- **No persistence or user accounts:** Requests, analyses, and brief edits live only in React state for the current browser session and reset on page refresh.
- **Hardcoded local API URL:** `frontend/src/App.jsx` posts directly to `http://localhost:3001/api/analyse`; deploying to production will require configuring an environment-based frontend API URL (e.g., `VITE_API_URL`) and restricting CORS origins.
- **Standard PDF font encoding:** Built-in `jsPDF` fonts (`times` / `helvetica`) support ASCII and Latin-1 reliably, so `toPdfSafeText()` normalises smart punctuation and strips emojis and non-Latin scripts (such as Hindi, Arabic, or Japanese).
- **Static `jsPDF` import:** Produces a non-blocking Vite chunk-size warning (`> 500 kB`) on build.
- **No automated test suite:** Validation and PDF checks are run with ad-hoc Node scripts and manual browser verification rather than Jest/Vitest.
- **Single-pass analysis:** BriefReady analyses one pasted request at a time rather than multi-message threads or file attachments.

## 24. Possible Future Improvements

*(Not currently implemented—listed as potential next steps after the hackathon.)*

- Environment-driven API URL (`VITE_API_URL`) and production CORS allowlist for cloud deployment.
- Dynamic `import('jspdf')` code-splitting to shrink the initial frontend bundle size.
- Embedded Unicode TTF fonts in `jsPDF` for full multi-language PDF support.
- Local storage or database persistence for saving and revisiting past project briefs.
- Reclassifying requirement items directly in the UI (e.g., moving an item from **Unclear** to **Confirmed** after a client call).
- Automated unit and integration tests using Vitest and Supertest.
- Exporting client questions as Markdown or email-ready text alongside the PDF brief.
