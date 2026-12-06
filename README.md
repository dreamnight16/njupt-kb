# njupt-kb

English | [简体中文](README.zh-CN.md) | [繁體中文](README.zh-Hant.md) | [日本語](README.ja.md)

A fork of [2552555/njupt-kb](https://github.com/2552555/njupt-kb), a campus knowledge base for Nanjing University of Posts and Telecommunications (NJUPT). Students share course resources, publish Baoyan (graduate recommendation) experience posts, and search existing material.

Maintained by [dreamnight16](https://github.com/dreamnight16). The upstream boundary, license status and the exact list of files changed in this fork are in [docs/UPSTREAM.md](docs/UPSTREAM.md).

## Why this fork

Upstream is a v1.0 snapshot. Its frontend and backend disagreed on the login contract (the frontend sent multipart `username`, the backend accepted JSON `email` and returned `token`, while the frontend read `access_token`), the AI page answered from hard-coded presets without calling the API, and no automated tests covered either path. This fork fixes the contract, replaces the fake AI answers with bounded local retrieval, and adds tests for the API and permission boundaries.

## Implemented

- FastAPI backend with SQLAlchemy async models, JWT authentication, resources, points, comments, favorites, search, Baoyan/competition/transfer/kaoyan catalogs.
- Login and registration accept JSON `{email, password}` and return `{token, user}`.
- Resource update/delete is limited to the uploader or an admin. Downloads cost 2 points and award 1 point to the uploader; downloads are rejected with 400 when points are insufficient.
- `/api/ai/chat` performs local keyword retrieval over active resources and Baoyan experiences, returns matched sources, reports `model_used="local-keyword-retrieval"`, and never claims to generate an answer. No external model API is called.
- Next.js frontend uses the JSON login contract and shows only server-provided profile fields; the fabricated activity heatmap and level/rating values were removed.
- 27 pytest tests cover the login contract, JWT rejection paths, resource ownership/admin permissions, download accounting, and AI retrieval/saving.

## Layout

- `backend/` FastAPI application, SQLAlchemy models, pytest suite.
- `frontend/` Next.js 16 application (React 19, Zustand, axios).
- `docs/UPSTREAM.md` upstream attribution and change boundary.

## Backend

Python 3.11 or newer. The suite below was run with Python 3.14.3.

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt -r requirements-dev.txt
uvicorn app.main:app --reload --port 8000
```

The API listens on `http://localhost:8000`; OpenAPI docs are at `/docs` and a health check at `/api/health`. By default the database is the SQLite file configured by `DATABASE_URL` in `backend/.env`. Tables are created on startup; there are no migration files.

## Frontend

Node.js 20 or newer (tested with 24.14.1).

```powershell
cd frontend
npm install
npm run dev
```

The UI runs at `http://localhost:3000` and rewrites `/api/*` to `NEXT_PUBLIC_API_URL` (default `http://localhost:8000`).

## Tests

```powershell
cd backend
python -m pytest
```

Expected current result: `27 passed`. The suite uses a temporary SQLite database and never touches campus accounts or private data.

## Usage

1. Register with an address ending in `@njupt.edu.cn`; any test account you create locally is fine.
2. Log in, upload or edit a resource, and use the search page or the AI page to retrieve matching resources and experience posts.
3. The AI page states in its first message that it performs local keyword retrieval, not answer generation.

## Limitations

- No Alembic migrations; schema is created with `create_all` at startup.
- No CI configuration. Tests and builds were run locally on Windows.
- Retrieval is substring matching over title/description/target university/major/advice. It is not semantic search and does not generate prose.
- No campus SSO and no email verification; registration only checks the domain and password length.
- `backend/.env` and `.env.production` are inherited from upstream and remain tracked. Do not put real secrets there; replace the development `SECRET_KEY` before any deployment.
- This fork was not deployed or release-tested.

## License

No upstream LICENSE file was present when this fork was inspected (2026-12-06); the GitHub API reports `license: null`. Upstream code is not relicensed here. See [docs/UPSTREAM.md](docs/UPSTREAM.md) before redistributing.
