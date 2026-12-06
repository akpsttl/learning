# Project Guardrails & Conventions

## Tech Stack
- **Backend:** Python 3.11+, FastAPI, SQLAlchemy (or SQLModel), Pydantic v2, SQLite (`app.db`)
- **Frontend:** Vanilla HTML5, CSS3, and ES6+ JavaScript (`fetch` API) — no React, Vue, or build bundlers
- **Testing:** `pytest` + `httpx` (`TestClient`)

## Commands
- **Install Backend Deps:** `pip install fastapi uvicorn sqlalchemy pydantic pytest httpx`
- **Run Backend Server:** `uvicorn backend.main:app --reload --port 8000`
- **Run Tests:** `pytest backend/tests`
- **Serve Frontend:** Open `frontend/index.html` via Live Server or `python -m http.server 3000 --directory frontend`

## Directory Ownership (Strict Boundaries)
- `backend/` — Owned exclusively by the `backend` agent.
- `frontend/` — Owned exclusively by the `frontend` agent.
- `PLAN.md` — Shared API contract and task checklist. Do not deviate from the JSON schemas in `PLAN.md` without updating it first.

## Rules
1. **CORS:** Backend must explicitly allow `http://localhost:3000` and `null` (local `file://`) origins in FastAPI `CORSMiddleware`.
2. **Error Handling:** Backend endpoints must return standard HTTP status codes (`200`, `201`, `404`, `422`) with `{"detail": "..."}` JSON payloads.
3. **No Hardcoded Secrets:** Never commit `.env` files or API keys.
4. **Verification:** Every task requires running `pytest` (backend) or verifying zero console errors on all CRUD actions (frontend) before marking complete.