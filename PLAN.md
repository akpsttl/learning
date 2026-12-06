# Project Plan: Full-Stack CRUD Application (FastAPI + Vanilla HTML)

## 1. Shared API Contract (Single Source of Truth)
Base URL: `http://localhost:8000/api/items`

### Data Schema (`Item`)
```json
{
  "id": 1,
  "title": "Sample Task",
  "description": "Optional details",
  "is_completed": false,
  "created_at": "2026-12-06T10:00:00Z"
}
```

### Endpoints
| Method | Endpoint | Request Body | Response (`200` / `201`) | Errors |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/items` | None | `Item[]` | — |
| `POST` | `/api/items` | `{"title": str, "description": str \| null}` | `Item` (`201`) | `422` Validation |
| `GET` | `/api/items/{id}` | None | `Item` | `404` Not Found |
| `PUT` | `/api/items/{id}` | `{"title"?: str, "description"?: str, "is_completed"?: bool}` | `Item` | `404`, `422` |
| `DELETE` | `/api/items/{id}` | None | `{"message": "Deleted"}` | `404` Not Found |

---

## 2. Task Breakdown & Agent Assignment

### Phase 1: Backend Foundation (`backend` agent)
- [x] **Task 1.1:** Initialize `backend/database.py` with SQLite engine, `SessionLocal`, and `Base`.
- [x] **Task 1.2:** Define SQLAlchemy `Item` model in `backend/models.py` and Pydantic schemas (`ItemCreate`, `ItemUpdate`, `ItemResponse`) in `backend/schemas.py`.
- [x] **Task 1.3:** Implement all 5 CRUD routes in `backend/main.py` with `CORSMiddleware` enabled.
- [x] **Task 1.4:** Write `backend/tests/test_items.py` covering Create, Read, Update, Delete, and `404` edge cases, and pass `pytest`.

### Phase 2: Frontend UI (`frontend` agent — runs in parallel using API contract above)
- [x] **Task 2.1:** Create semantic layout in `frontend/index.html` (create form, item list container, edit modal/inline editor, status banner).
- [x] **Task 2.2:** Style responsive, clean UI in `frontend/styles.css` (card layout, loading/error states, completed item styling).
- [x] **Task 2.3:** Implement `frontend/app.js` using `fetch()` wired to `http://localhost:8000/api/items` for all CRUD operations with optimistic/refreshed DOM updates and error alerts.

### Phase 3: Integration & Verification (Lead / Reviewer)
- [x] **Task 3.1:** Start FastAPI server on port `8000` and frontend on port `3000`.
- [x] **Task 3.2:** Verify full end-to-end flow: Create item -> Reload page (persists in SQLite) -> Toggle complete / Edit -> Delete.