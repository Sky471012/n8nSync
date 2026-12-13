# n8nSync — Conversational n8n Workflow Automation

n8nSync is a full-stack application that lets you create, inspect, explain, and modify
[n8n](https://n8n.io) workflows through natural conversation. A chat interface drives an
AI agent (Gemini via a LangChain ReAct loop) that calls real tools against your n8n
instance's REST API — fetching workflows, creating them from prompts, explaining their
structure, and modifying them — while streaming its reasoning to the UI in real time.

- **Frontend:** React 19 + Vite + Tailwind CSS 4 (SPA, port 3000)
- **Backend:** FastAPI + LangChain ReAct agent + Gemini (port 8000)
- **Database:** MongoDB (users, chats, messages)
- **Auth:** Cloudflare Turnstile → Google OAuth → JWT in an httpOnly cookie
- **Streaming:** Server-Sent Events (thoughts, tool steps, answer tokens)

---

## 1. Project Overview & Setup

### Repository layout

```
n8nSyn/
├── frontend/               # React SPA (Vite root)
│   ├── src/
│   │   ├── pages/          # Landing, Login, Signup, ChatDashboard
│   │   ├── components/     # UI primitives, sidebar, modals, message renderer
│   │   ├── context/        # AuthContext, ChatContext (chat lifecycle + streaming)
│   │   ├── services/api.js # HTTP client + SSE stream reader
│   │   └── index.css       # design tokens (Tailwind @theme)
│   ├── tests/              # Vitest suite (API contracts, auth, chat/streaming)
│   ├── legacy/             # original vanilla HTML/CSS/JS site (reference/rollback)
│   └── vercel.json         # SPA catch-all rewrite for production
├── server/                 # FastAPI backend
│   ├── app.py              # routes, OAuth, agent streaming endpoint
│   ├── workflow_tools.py   # the 6 agent tools (n8n REST + LLM-assisted)
│   ├── prompt_templates.py # ReAct prompt
│   ├── custom_callback_handler.py  # agent events → SSE queue
│   ├── middleware_jwt.py   # JWT issue/verify
│   ├── db/                 # MongoDB access (motor)
│   └── .env.example        # all backend env vars
└── README.md
```

### Prerequisites

- Node.js 20+
- Python 3.10+ (virtualenv recommended)
- MongoDB instance (local or Atlas)
- Google OAuth credentials (OAuth client ID/secret, redirect URI → `{SERVER_URI}/auth/callback`)
- Cloudflare Turnstile site key + secret
- A Gemini API key (entered by the user in the UI, not configured server-side)
- A reachable n8n instance (cloud or local exposed via e.g. ngrok) — used by the agent tools

### Backend setup

```bash
cd server
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # then fill in values
uvicorn app:app --host 127.0.0.1 --port 8000
```

Key `.env` values (see `server/.env.example`): `MONGODB_URI`, `SERVER_URI`,
`FRONTEND_URI`, `GOOGLE_CLIENT_ID/SECRET`, `REDIRECT_URI`, `TURNSTILE_SITE_KEY/SECRET`,
`JWT_SECRET_KEY`, `GEMINI_API_KEY_1` (…`_N` for rotation used by tool-internal LLM calls).

### Frontend setup

```bash
cd frontend
npm install
cp .env.example .env        # N8NSYNC_API_BASE_URL, N8NSYNC_FRONTEND_BASE_URL, TURNSTILE_SITE_KEY
npm run dev                 # http://localhost:3000 (strict port — backend CORS requires it)
```

Other scripts: `npm run build` (production bundle), `npm test` (Vitest suite).

### Tests

`npm test` runs 24 Vitest tests covering the API contracts, auth guardrails, and the
chat lifecycle (init, create, select, send + SSE streaming, duplicate-send guard,
delete fallback, rename, API-key overlay). The suite needs **live services**:

1. Backend running on `http://localhost:8000`
2. MongoDB reachable (the test setup seeds/fetches through the real API)
3. `server/.venv` present (global setup mints a real JWT with the backend's own helper)

`frontend/tests/globalSetup.js` health-checks the backend and prints start instructions
if it is unreachable.

### Production deployment

- **Frontend → Vercel:** set project Root Directory to `frontend`. `frontend/vercel.json`
  provides the SPA catch-all rewrite (`/(.*) → /index.html`) so legacy callback paths
  (`/chat.html`, `/login.html`) resolve to the React router. Configure the three build-time
  env vars (`N8NSYNC_API_BASE_URL`, `N8NSYNC_FRONTEND_BASE_URL`, `TURNSTILE_SITE_KEY`).
- **Backend → any ASGI host** (e.g. Render): set `SERVER_URI`, `FRONTEND_URI`
  (exact frontend origin — used for CORS and OAuth redirects), Turnstile/Google/JWT
  secrets, `MONGODB_URI`.
- **Turnstile:** add the production domain to the site key's allowed domains.

---

## 2. Architecture & Implementation

```
┌────────────────────────── Browser ──────────────────────────┐
│  React SPA (Vite/ Tailwind)                                 │
│  AuthContext ── /auth/validate, /auth/logout                │
│  ChatContext ── chat CRUD + SSE consumer                    │
│  localStorage: API keys, user cache, turnstile token        │
└──────────────┬──────────────────────────────▲───────────────┘
               │ fetch /agent/stream (SSE)    │ cookie: auth_token (JWT)
┌──────────────▼──────────────────────────────┴───────────────┐
│  FastAPI                                                    │
│  /login (Turnstile verify → Google OAuth)                   │
│  /auth/callback (code exchange → JWT cookie)                │
│  /agent/stream ──► LangChain ReAct AgentExecutor            │
│        │              · Gemini (gemini-3.5-flash-lite)      │
│        │              · 6 tools, max_iterations=6           │
│        │              · ConversationBufferMemory            │
│        ▼                                                    │
│  CustomCallBackHandler → asyncio.Queue → SSE frames         │
│  /chat/* CRUD  ──► MongoDB (users, chats, messages)         │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼  X-N8N-API-KEY
                       n8n REST API (workflows)
```

### Agent (backend)

- **Loop:** LangChain `create_react_agent` + `AgentExecutor` with
  `ReActSingleInputOutputParser`, `handle_parsing_errors=True`,
  `early_stopping_method="force"`, and **`max_iterations=6`** — the step limit that
  prevents infinite tool-calling loops.
- **Model:** `gemini-3.5-flash-lite` (temperature 0.3) via `langchain_google_genai`;
  a second rotating key pool (`GEMINI_API_KEY_N`, `api_key_manager.py`) powers the
  tool-internal helper LLM calls (create/explain/modify).
- **Tools (6):** `fetch_existing_workflow`, `get_all_existing_workflows`,
  `post_workflow` (direct n8n REST), `create_workflow_from_prompt`,
  `explain_workflow`, `modify_workflow` (LLM-assisted JSON transformation).
  n8n payloads are cleaned of volatile fields before reaching the model.
- **Input/output validation:** requests validated by Pydantic (`ChatMessage`),
  agent output parsed by the ReAct parser with parse-error recovery; tool results are
  JSON-shaped dicts with explicit `success`/`error` fields.
- **Memory:** a `ConversationBufferMemory` is cleared and reloaded from MongoDB for the
  active chat at the start of every request, so conversation context survives reloads
  and sessions for that chat.
- **Streaming:** `CustomCallBackHandler` emits `thought` (tool name+input),
  `observation`, `final_answer_start/end`, and per-character `token` events into an
  `asyncio.Queue`; `/agent/stream` bridges the queue to SSE and classifies failures as
  `error` or `invalid_api_key` frames.

### Streaming protocol (SSE)

Each frame is `data: {json}\n\n` with a `type` field:

| type                   | meaning                                    |
| ---------------------- | ------------------------------------------ |
| `thought`              | reasoning / tool selection step            |
| `observation`          | tool execution result                      |
| `token`                | incremental answer text                    |
| `final_answer_start/_end` | boundaries of the final answer         |
| `error`                | agent/LLM/tool failure (surfaced in UI)    |
| `invalid_api_key`      | Gemini rejected the key → reopen key modal |
| `end`                  | stream complete                            |

The frontend reader buffers partial lines, appends tokens, targets messages by
client-side id, and discards stale responses when the user switches chats mid-load
(`loadSeqRef`) or double-sends (`isSendingRef`).

### Auth flow

1. Login/Signup page renders Turnstile (explicit render); the token is kept in
   `localStorage.turnstileToken`.
2. `GET /login?captchaToken=…` → server verifies with Cloudflare → redirects to Google
   OAuth consent.
3. `/auth/callback` exchanges the code, upserts the user, sets **`auth_token` (JWT,
   httpOnly, 24 h)**, redirects to `/chat.html` (legacy path) → React router → `/dashboard`.
4. `GET /auth/validate` re-hydrates the session; `/auth/logout` clears cookie + localStorage.

### API surface (unchanged contracts)

`GET /auth/validate`, `POST /auth/logout`, `GET /login`, `POST /validate-n8n-api-key`,
`POST /validate-gemini-api-key`, `POST /agent/stream`, `POST /chat/new`,
`GET /chat/list`, `GET /chat/recent`, `GET /chat/{id}/messages`,
`PUT /chat/{id}/title`, `DELETE /chat/{id}`.

### Frontend

- Routes: `/` (landing), `/login`, `/signup`, `/dashboard` (auth-guarded), plus legacy
  redirects (`/index.html`, `/login.html`, `/signup.html`, `/chat.html`, `/chat`).
- **Agent transparency:** assistant messages render collapsible *Thinking…* blocks
  (tool calls + observations), a streaming indicator, token text, JSON code cards with
  copy buttons, and error rows.
- **UX states:** loading skeletons/text, history load failure + Retry, action error
  modal, API-key modal (forced until keys validate — legacy behavior), rename modal.
- **Composer:** Enter to send, Shift+Enter newline, IME-composition guard, auto-grow,
  disabled/duplicate-send protection.
- Responsive: CSS-breakpoint sidebar drawer (no `matchMedia`, so it works under jsdom).
- Design tokens live only in `src/index.css` (`@theme`): surfaces `#0D0B14/#161321/#211C33`,
  borders `#2B2542`, yellow accent `#FFEB3B`, purple AI bubble `#673AB7`.

---

## 3. Key Technical Decisions, Alternatives & Trade-offs

| Decision | Alternative(s) considered | Trade-off |
| --- | --- | --- |
| **Rewrite only the UI; keep FastAPI + endpoint contracts** | Rewrite backend in the same pass | Preserved a working agent/OAuth/streaming stack and kept the migration testable against the old API; backend modernization (async tools, typed routes) deferred. |
| **LangChain ReAct `AgentExecutor` as the orchestration loop** | Hand-rolled agent loop; other agent SDKs | ReAct gives proven tool-calling + parse-error recovery with little code; less control over the step loop than a custom loop, mitigated by `max_iterations=6` and forced early stopping. |
| **SSE (one-directional) for streaming** | WebSockets; polling | SSE works over plain `fetch`, survives proxies, and matches the firehose-shaped UX (server → client only); it does not give a server-acknowledged cancel channel — stopping is client-side (abort on unmount/chat switch). |
| **Bridge agent callbacks → SSE via `asyncio.Queue` + 1 s poll** | Fully async token stream from the LLM | The LangChain callback API is push-based; the queue decouples it from the generator cleanly at the cost of up to ~1 s latency on idle boundaries. |
| **User API keys in `localStorage`, sent per request, never persisted server-side** | Server-side credential vault | Matches the product promise ("we don't store your keys") and keeps the backend stateless w.r.t. n8n/Gemini; susceptible to XSS exfiltration — mitigated by same-origin SPA hygiene, not by encryption. |
| **JWT in an httpOnly cookie** | Bearer token in localStorage | Blocks JS access to the session token; requires `SameSite=None; Secure` for the cross-site OAuth return. |
| **Turnstile before OAuth redirect** | CAPTCHA on the callback; no CAPTCHA | Stops bot-initiated OAuth flows at the cheapest point; adds one client-side widget and a server round-trip per login. |
| **Forced API-key modal (no dismiss) on missing/invalid keys** | Dismissible drawer | Mirrors legacy behavior: the agent is unusable without keys, so the UI blocks until they validate; slightly intrusive after `invalid_api_key`. |
| **React SPA (JSX, plain JavaScript)** | Next.js; React + TypeScript | Fast iteration and a direct port of the vanilla site; gives up Next.js SSR (irrelevant for an auth-gated app) and TS type safety (see limitations). |
| **Vitest against live backend (contract/integration tests)** | Mocked fetch layer | Tests the real contracts, SSE shape, and JWT flow end-to-end; requires running services and is slower than pure unit tests. |
| **Keep the original site under `frontend/legacy/`** | Delete after porting | Provides copy/behavior reference and a rollback path at the cost of repo clutter. |

---

## 4. Known Limitations

- **No TypeScript** — the frontend is JSX/JavaScript; type errors surface at runtime
  rather than compile time.
- **No in-UI "stop generation" control** — the stream aborts on unmount/chat switch
  (AbortController), but there is no visible stop button, and agent tools use
  synchronous HTTP (`requests`), so a long tool call can outlive the client's abort.
- **Single global `ConversationBufferMemory`** — history is cleared and reloaded per
  request, which is correct for one active session but not safe for concurrent users
  sharing one server process (context can interleave under parallel requests).
- **Tests depend on live services** — no mocked network layer; the backend must be
  running with a reachable MongoDB, and `server/.venv` must exist (JWT minting).
  Google OAuth and Turnstile themselves are not covered by automated tests (they
  require real external services).
- **Tool reliability is bounded by the n8n instance** — tools return structured
  `success/error` dicts (including `unauthorized` / `Connection Issue`), but there is
  no retry/backoff, and unreachable n8n degrades to an agent-visible error, not a
  self-healing retry.
- **Agent quality is covered by contract tests, not evals** — behavior is verified
  (streaming, guards, persistence) but there is no scored evaluation set for answer
  quality.

---

## 5. Using AI Tools During Development

This project was built with an AI coding assistant as an active pair programmer:
the assistant audited the legacy vanilla site and backend contracts, scaffolded the
Vite/React/Tailwind app, ported the UI page-by-page, wrote the Vitest suite, and ran
builds/tests after each change. Review was iterative — generated code was exercised
against the live backend and fixed when it misbehaved.

**Example of AI-generated code that had to be fixed:**

1. **Markdown renderer double-escaping (caught in review).** The AI-generated
   `MessageContent.jsx` applied heading replacements to raw text and *then* passed the
   result through `escapeHtml()` — which escaped the `<h3>` tags it had just created,
   rendering literal `&lt;h3&gt;` in assistant replies. Fixed by reordering the
   pipeline: escape the raw text **first**, then run the legacy transform chain
   (headings → bold/italic/code/links → lists → paragraphs):

   ```js
   // before: replace headings → escape (escapes the tags just produced)
   // after:
   let html = escapeHtml(text)
     .replace(/^### (.*$)/gm, '<h3>$1</h3>')
     .replace(/^## (.*$)/gm,  '<h2>$1</h2>')
     // …
   ```

2. **SSE reader dropping partial frames (caught by tests).** The first generated
   `streamAgentMessage` was not async-iterable and split chunks on newlines without
   buffering incomplete lines — mid-frame splits silently lost events. Fixed by making
   it an async generator with a carry-over buffer for partial `data:` lines.

3. **Test-pool startup failures (caught by the suite).** Vitest's default fork pool
   could not spawn workers in the WSL environment; the config was switched to
   `pool: 'threads'`, after which all 24 tests passed.
