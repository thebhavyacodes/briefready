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

- **Four-Stage Workflow** — Request → Scope Review → Draft Brief → Client Reply.
- **Controlled Project Request Screen** — Paste any client request, load the built-in Hearth & Grain example request, view live word count, and see clear inline validation and API error messages with retry support.
- **Evidence-Backed AI Analysis** — The Express backend classifies **Confirmed**, **Unclear**, and **Missing** requirements and tries alternate Gemini models before OpenRouter.
- **Server-Side Quote Verification** — Validates every `Confirmed` and `Unclear` quotation against the original pasted request (normalising whitespace, case, and smart quotes) and downgrades unsupported claims so fabricated quotes are never retained.
- **Interactive Data Visualisations** — Pure SVG/CSS donut chart (requirements by status) and horizontal bar chart (unresolved client questions by priority), computed dynamically from the live analysis object.
- **Compact Reference Sidebar** — Displays a collapsible **Original Request** card (exact wording preserved) and a scrollable **Client Questions** card with one-click **Copy** and **Copy all** actions.
- **Editable Draft Brief & Deliverables Checklist** — Edit the project title, objective, scope & boundaries, and timeline/budget notes. Add, edit, remove, and check off deliverables with live completion counts. Changes never mutate the original API response.
- **Editorial PDF Export** — Generates and downloads a formatted, paginated A4 PDF using `jsPDF` containing the live analysis, current edited brief state, vector checklist statuses, priority-grouped questions, and verbatim original request. It also includes acceptance criteria, assumptions, scope changes, and approval readiness.
- **Demo Data Honesty** — The UI and PDF show a `DEMO DATA` notice strictly when `analysis.isDemoData === true`. Live Gemini responses return `isDemoData: false` and never display a demo banner.

## 4. Complete User Workflow

1. **Request**. Paste the original client request or load the example.
2. **Scope Review**. Review the summary, classifications, confidence labels, source evidence, open questions, and assumptions.
3. **Draft Brief**. Edit the brief and deliverable acceptance criteria, view the client approval preview, or export a PDF.
4. **Client Reply**. Paste a follow-up to compare added, modified, removed, and unchanged requirements against the original analysis.

## 5. Technology Stack and Dependencies

### Runtime Requirements
- **Node.js 24** (tested with Node.js 24). Both packages use TypeScript.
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

Set the project root to `frontend/` for the static Vite site and to `backend/` for the Express service in any hosting dashboard that builds these packages separately. The frontend build output is `dist/`. Install backend build dependencies with `npm ci --include=dev` before running `npm start`.

```text
briefready/
├── .gitignore                        # Excludes node_modules, .env secrets, dist/build, logs
├── README.md                         # Project documentation (source of truth)
├── README.pdf                        # Formatted PDF version of README.md
├── frontend/                           # React + Vite frontend
│   ├── index.html                    # HTML entry point & Google Fonts links
│   ├── package.json                  # Frontend dependencies and scripts
│   ├── package-lock.json
│   ├── vite.config.ts                # Vite configuration with React plugin
│   └── src/
│       ├── main.tsx                  # React entry point mounting <App />
│       ├── App.tsx                   # Top-level state, API call, four-stage navigation
│       ├── types.ts                # Frontend analysis and workflow types
│       ├── components/
│       │   ├── Header.tsx            # Brand mark and 01/02/03 progress stepper
│       │   ├── WelcomePage.tsx       # Welcome screen
│       │   ├── RequestInput.tsx      # Request textarea, loading & error UI
│       │   ├── AnalysisPanel.tsx     # Scope Review dashboard
│       │   ├── RequirementChart.tsx  # SVG donut chart & priority horizontal bar chart
│       │   ├── QuestionList.tsx      # Compact sidebar questions with Copy / Copy all
│       │   ├── BriefEditor.tsx       # Editable brief fields & deliverables checklist
│       │   └── ExportButton.tsx      # PDF export trigger, loading & status messages
│       ├── data/
│       │   └── sampleData.ts         # SAMPLE_REQUEST & SAMPLE_ANALYSIS reference data
│       ├── styles/
│       │   └── App.css               # Editorial design tokens & responsive layouts
│       └── utils/
│           └── exportPdf.ts          # jsPDF document builder, pagination & filename helper
└── backend/                           # Node.js + Express backend
    ├── .env                          # Local secrets (gitignored — create from .env.example)
    ├── .env.example                  # Template showing required environment variables
    ├── package.json
    ├── package-lock.json
    ├── tsconfig.json
    ├── src/
    │   ├── index.ts                  # Express startup and environment loading
    │   ├── app.ts                    # /api/health and /api/analyse
    │   └── services/
    │       ├── analyseProjectRequest.ts  # Gemini and OpenRouter fallback
    │       ├── analysisPrompt.ts         # Analysis instructions and schema
    │       └── validateAnalysis.ts       # Structure and evidence validation
    └── test/
        └── analysis.test.ts
```

## 7. Explanation of Important Folders and Files

- **`.gitignore`** — Prevents `node_modules/`, `.env`, `.env.*` (while keeping `.env.example`), `dist/`, `build/`, logs, and editor folders from being committed to Git.
- **`frontend/src/App.tsx`** — Owns shared application state (`stage`, `requestText`, `submittedRequest`, `analysis`, `draftBrief`, `validationError`, `apiError`, `isLoading`, `isRequestExpanded`) and calls the configured backend’s `POST /api/analyse`.
- **`frontend/src/data/sampleData.ts`** — Exports `SAMPLE_REQUEST` (used by the **Load example request** button) and `SAMPLE_ANALYSIS` (reference schema shape; no longer substituted for live requests).
- **`frontend/src/utils/exportPdf.ts`** — Exports `buildBriefPdf`, `exportBriefToPdf`, and `buildPdfFilename`. Keeps all PDF layout, character normalisation, pagination, and drawing logic out of React components.
- **`backend/src/index.ts`** — Loads `backend/.env` and starts Express. Routes and request limits live in `backend/src/app.ts`.
- **`backend/src/services/analyseProjectRequest.ts`** — Runs the provider fallback chain and validates each result before returning it.
- **`backend/src/services/validateAnalysis.ts`** — Validates the returned JSON shape, verifies supporting quotes verbatim against `rawRequest`, discards fabricated quotes, assigns unique server-side IDs, and enforces frontend contract defaults.

## 8. Frontend Architecture and React Components

All shared state lives in `App.tsx` using React `useState` (no external state library or context needed):

| Component | Responsibility |
| --- | --- |
| `Header.tsx` | Brand navigation and the request processing dialog. |
| `WelcomePage.tsx` | Welcome screen and entry point for the workflow. |
| `RequestInput.tsx` | Request textarea, example loader, word count, inline validation, API error box with **Try again**, and loading state locking controls to prevent duplicate submits. |
| `QuestionList.tsx` | Compact scrollable sidebar card listing prioritised follow-up questions with individual **Copy** and **Copy all** clipboard actions (with fallback for older browsers). |
| `AnalysisPanel.tsx` | Scope Review rendering conditional `DEMO DATA` banner (`analysis.isDemoData === true`), overview summary, 3 metric cards, `RequirementChart`, `Confirmed` / `Unclear` / `Missing` sections (with empty states), `BriefEditor`, and `ExportButton`. |
| `RequirementChart.tsx` | Dynamic SVG donut chart (`Requirements by Status`) and CSS horizontal bar chart (`Unresolved Decisions by Priority`) with explicit empty states when counts are zero. |
| `BriefEditor.tsx` | Editable `Project Title`, `Project Objective`, `Scope & Boundaries`, `Timeline & Budget Notes`, and deliverables checklist (toggle complete, edit inline, delete, add new). |
| `ExportButton.tsx` | Triggers `exportBriefToPdf` inside a yielded frame so the `"Generating PDF…"` spinner renders, displays safe error messages on failure, and shows the downloaded filename on success. |

## 9. Backend Architecture and API Routes

The browser sends `POST /api/analyse` to Express. The route checks the body and sends the request to the configured providers. Each candidate response passes the same JSON and quote validation before it reaches the browser.

## 10. AI Model Fallback

The default order is `gemini-3.5-flash-lite` → `gemini-3.8-flash` → `gemini-3.6-flash` → `openrouter/free`. Each attempt has a 12-second timeout. A provider error, timeout, incomplete generation, or invalid response advances the chain. If all configured models fail, the API returns `503 AI_UNAVAILABLE` and the app shows an inline retry message.

The fallback sends the submitted client text to OpenRouter when an OpenRouter key is configured and the Gemini models fail. The server also supports running with only an OpenRouter key.

## 11. How Confirmed, Unclear, and Missing Requirements Are Handled

- **Confirmed (`confirmed`):** Only explicitly, unambiguously stated requirements with an exact verbatim `quote` from the original request.
- **Unclear (`unclear`):** Mentions that are subjective, vague, ambiguous, conditional, or incomplete—explicitly flagging terms such as *modern*, *simple*, *clean*, *professional*, *fast*, *quickly*, *ASAP*, *maybe*, *possibly*, *later*, and *if possible*. Includes both a verbatim `quote` and an explanatory `reason`.
- **Missing (`missing`):** Important project decisions absent from the request (for example: budget, launch date, target audience, content ownership, hosting/domain, CMS expectations). Never includes a `quote` field.

The system instructions also forbid inventing budgets, deadlines, pages, or standard industry features (such as SEO, logins, payments, or analytics), and instruct the model to write `"To be confirmed"` for unresolved brief fields.

## 12. Evidence Validation and Protection Against Fabricated Quotes

`backend/src/services/validateAnalysis.ts` enforces strict checks before any response reaches React:

1. **Structural validation:** Verifies `summary` is a non-empty string, `confirmed` / `unclear` / `missing` / `questions` are arrays, and `draftBrief` contains all required string fields plus a `deliverables` array.
2. **Normalised quote matching:** Collapses whitespace, converts curly quotes to straight quotes, lowercases both strings, and verifies that each `confirmed` and `unclear` `quote` (minimum 3 characters) exists inside the original request.
3. **Safe downgrading:** Any `confirmed` or `unclear` item whose quote cannot be verified verbatim is **downgraded to `missing`** and its unverified quote is discarded. Fabricated quotes are never returned.
4. **Server-side normalisation:** Generates unique sequential IDs (`c1..`, `u1..`, `m1..`, `q1..`, `d1..`), normalises `priority` to `'High' | 'Medium' | 'Low'`, normalises `relatedStatus` to `'Unclear' | 'Missing'`, forces every deliverable to `done: false`, fills blank draft brief strings with `'To be confirmed'`, and always sets `isDemoData: false`.

## 13. Editable Draft Brief and Deliverables Functionality

When `App.tsx` receives a validated response, it stores the original object in `analysis` and passes a **deep clone** of `analysis.draftBrief` (including cloned deliverable objects) into `draftBrief` state. Users can edit:

- **Project Title**
- **Project Objective**
- **Scope & Boundaries**
- **Timeline & Budget Notes**
- **Deliverables Checklist** — check/uncheck completion, edit wording inline, remove items (`×`), and add new items.

Because edits update only `draftBrief`, the original `analysis` response object is never mutated, and both the UI and exported PDF reflect the user's latest edits.

## 14. PDF Generation and Export Process

`frontend/src/utils/exportPdf.ts` builds an A4 editorial consulting-style report using `jsPDF`:

- **Typography & Palette:** `times` (serif) for branding, prominent `26pt` project title, section headings, and verbatim quotes; `helvetica` (sans-serif) for body copy, metadata, and explanations; warm charcoal, muted terracotta, forest green, warm ochre, and rust accents matching the web app.
- **Included Sections:** Cover header + metrics strip (`Confirmed`, `Unclear`, `Missing`, `Client Questions`), Analysis Summary, Project Objective, Scope & Boundaries, Timeline & Budget Notes, Deliverables Checklist (vector checkboxes + `[Complete]` / `[Pending]` labels), Confirmed / Unclear / Missing requirement cards (with indented quote rails visually distinct from explanations), Client Questions grouped by priority, and verbatim Original Client Request.
- **Pagination & Safety:** Equal `16mm` side margins, automatic page breaks, section heading orphan protection, intact card measurement (pushing cards to the next page instead of splitting them awkwardly), line-by-line streaming for oversized text blocks, running headers (pages 2+), and `Page X of Y` footers.
- **Filename & Character Safety:** `buildPdfFilename()` sanitises special characters and falls back to `briefready-project-brief.pdf`. `toPdfSafeText()` normalises smart quotes, dashes, ellipses, arrows, and strips unsupported non-Latin-1 glyphs.
- **Demo Notice:** Printed in the PDF only when `analysis.isDemoData === true`.

## 15. Environment Variable Configuration

Copy `backend/.env.example` to `backend/.env` for local development. Set the same variables in the backend hosting dashboard for a deployment.

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Server-side Gemini key. |
| `GEMINI_MODELS` | Ordered list of up to three distinct Gemini model IDs, separated by commas. |
| `OPENROUTER_API_KEY` | Server-side OpenRouter key that enables the final fallback. |
| `OPENROUTER_MODEL` | OpenRouter model ID. Defaults to `openrouter/free`. |
| `PORT` | Backend port. Defaults to `3001`. |
| `VITE_API_URL` | Optional frontend build-time backend base URL, without `/api/analyse`. Local dev defaults to `http://localhost:3001`. Production builds default to the existing hosted service. |

Configure both provider keys to use the full chain. Keep keys in the backend environment.

## 16. Installation Instructions (From a Fresh Clone)

Use **Windows PowerShell**:

```powershell
# 1. Clone the repository and enter the project folder
git clone https://github.com/thebhavyacodes/briefready.git
cd briefready

# 2. Install backend dependencies
cd backend
npm install

# 3. Create your local environment file from the template
Copy-Item .env.example .env
# Open backend\.env and fill in your provider API keys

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
| `npm run build` | `tsc --noEmit && vite build` | Bundles the production frontend into `frontend/dist/`. |
| `npm run preview` | `vite preview` | Serves the production build locally for inspection. |

### Inside `backend/`
| Command | Underlying Script | Purpose |
| --- | --- | --- |
| `npm start` | `node dist/index.js` | Builds through `prestart` and starts Express. |
| `npm run dev` | `node --watch --import tsx src/index.ts` | Runs the TypeScript backend and restarts on edits. |
| `npm test` | Node test runner | Exercises the real API route with mocked providers. |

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
Analyses a client project request using the configured provider chain and validates the structured output.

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
| `413` | Body exceeds 100 KB | `{ "error": "..." }` |
| `503` | No provider is configured or every configured provider failed | `{ "code": "AI_NOT_CONFIGURED" or "AI_UNAVAILABLE", "error": "..." }` |
| `500` | Unexpected application error | `{ "error": "..." }` |

## 20. Testing Instructions

From the project root, run:

```sh
npm --prefix frontend run build
npm --prefix backend run build
npm --prefix backend test
```

For a browser check, submit a request, click a supporting quote, edit an acceptance criterion, apply a client reply, and export the approval preview as a PDF.

## 21. Common Errors and Troubleshooting

- **Cannot reach the analysis service**. Check that Express is running and that the frontend’s `VITE_API_URL` points to it.
- **`AI_NOT_CONFIGURED`**. Add a provider key to the backend environment and restart the backend.
- **`AI_UNAVAILABLE`**. Retry in the app. If it persists, check provider credentials, quotas, and the model IDs in `GEMINI_MODELS` and `OPENROUTER_MODEL`.
- **Failed deployment after the folder move**. Set the frontend build root to `frontend` and the backend service root to `backend`.

## 22. Security Considerations

- **Provider keys stay server-side.** The backend reads `GEMINI_API_KEY` and `OPENROUTER_API_KEY` from its environment.
- **Git exclusion:** `.gitignore` ignores `.env` and `.env.*` while keeping `.env.example`. Always run `git status` before pushing to verify `backend/.env` is not staged.
- **Safe error responses:** `backend/src/index.ts` returns generic, meaningful messages and never returns credentials, raw client text, or stack traces to callers.
- **Prompt boundary:** Pasted client requests are delimited inside `<client_request>` tags to reduce prompt-injection risk against classification rules.
- **Input limits:** Express caps JSON bodies at `100kb` and rejects `rawRequest` inputs longer than `20,000` characters.

## 23. Current Limitations

- **No persistence or user accounts:** Requests, analyses, and brief edits live only in React state for the current browser session and reset on page refresh.
- **Standard PDF font encoding:** Built-in `jsPDF` fonts (`times` / `helvetica`) support ASCII and Latin-1 reliably, so `toPdfSafeText()` normalises smart punctuation and strips emojis and non-Latin scripts (such as Hindi, Arabic, or Japanese).
- **Single-pass analysis:** BriefReady analyses one pasted request at a time rather than multi-message threads or file attachments.

## 24. Possible Future Improvements

*(Not currently implemented—listed as potential next steps after the hackathon.)*

- Embedded Unicode TTF fonts in `jsPDF` for full multi-language PDF support.
- Local storage or database persistence for saving and revisiting past project briefs.
- Reclassifying requirement items directly in the UI (e.g., moving an item from **Unclear** to **Confirmed** after a client call).
- Exporting client questions as Markdown or email-ready text alongside the PDF brief.
