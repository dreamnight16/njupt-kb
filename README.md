# njupt-kb

[English](README.md) | [简体中文](README.zh-CN.md) | [繁體中文](README.zh-Hant.md) | [日本語](README.ja.md)

A fork of [2552555/njupt-kb](https://github.com/2552555/njupt-kb), a campus knowledge base for Nanjing University of Posts and Telecommunications (NJUPT). Students share course resources, publish Baoyan (graduate recommendation) experience posts, and search existing material.

Maintained by [dreamnight16](https://github.com/dreamnight16). The upstream boundary, license status and the exact list of files changed in this fork are in [docs/UPSTREAM.md](docs/UPSTREAM.md).

![njupt-kb home page, running locally](docs/screenshots/desktop-home.png)

*Home page from the local build: archive totals are read from the API; there are no mock counters.*

## Why this fork

Upstream is a v1.0 snapshot. Its frontend and backend disagreed on the login contract (the frontend sent multipart `username`, the backend accepted JSON `email` and returned `token`, while the frontend read `access_token`), the AI page answered from hard-coded presets without calling the API, and no automated tests covered either path. This fork fixes the contract, replaces the fake AI answers with bounded local retrieval, and adds tests for the API and permission boundaries.

## Implemented

- FastAPI backend with SQLAlchemy async models, JWT authentication, resources, points, comments, favorites, search, Baoyan/competition/transfer/kaoyan catalogs.
- Login and registration accept JSON `{email, password}` and return `{token, user}`.
- Resource update/delete is limited to the uploader or an admin. Downloads cost 2 points and award 1 point to the uploader; downloads are rejected with 400 when points are insufficient.
- `/api/ai/chat` performs local keyword retrieval over active resources and Baoyan experiences, returns matched sources, reports `model_used="local-keyword-retrieval"`, and never claims to generate an answer. No external model API is called.
- Next.js frontend uses the JSON login contract and shows only server-provided profile fields; the fabricated activity heatmap and level/rating values were removed.
- Passwords use salted scrypt (n=2^14, r=8, p=1); parameters and salt are stored in the hash string, and legacy unsalted SHA-256 hashes are verified once and upgraded on successful login.
- Login allows 5 failed attempts per 15 minutes per client IP + email in each backend process, then returns 429 with `Retry-After`.
- The backend refuses to start when `SECRET_KEY` is missing or still a known development placeholder; CORS defaults to explicit localhost origins, and a wildcard origin is rejected.
- 40 pytest tests cover the login contract, JWT rejection paths, password hashing/upgrade, login rate limiting, resource ownership/admin permissions, download accounting, and AI retrieval/saving.

## Interface

The frontend follows DNDL 3.0 (Precision Paper). The fixed layer under `frontend/public/vendor/dndl3/` (`tokens.css`, `dndl.css`, `js/dndl.js`, `assets/fonts/`) is copied unchanged from dreamnight-design revision 3c4937b (3.0.0-rc.1); `html[data-theme]` and `data-density` select the theme context and `frontend/src/kb.css` defines this product's composition. The domain-object to surface mapping is in [docs/DNDL-OBJECTS.md](docs/DNDL-OBJECTS.md); migration deviations are recorded in [docs/DNDL-DECISIONS.md](docs/DNDL-DECISIONS.md).

All screenshots below were captured from the running build with synthetic seed data on 2026-12-08 at 1440x900 and 390x844, in the paper theme unless labelled otherwise.

![Resource list with type filters](docs/screenshots/desktop-resources.png)

*Resource directory: type chips, search, sort and pagination are backed by the API.*

![Resource detail with metadata and comments](docs/screenshots/desktop-resource-detail.png)

*Resource detail: metadata plate, download/favorite/comment actions, and the uploader's own delete control.*

![Empty search result](docs/screenshots/desktop-empty-search.png)

*Empty search: the page reports that nothing matched and offers upload instead of inventing results.*

![Login failure with localized error](docs/screenshots/desktop-login-failure.png)

*Login failure: the backend's invalid-credentials response stays on the form and is shown in Chinese.*

![Home page in the terminal theme](docs/screenshots/desktop-home-terminal.png)

*The same build in the terminal theme: the fixed layer flips surfaces and ink, the archive plate stays the anchor.*

![Mobile home page](docs/screenshots/mobile-home.png)

*Mobile home at 390x844: the rail is hidden and all eight entries stay in a horizontally scrollable top bar.*

## Layout

- `backend/` FastAPI application, SQLAlchemy models, pytest suite.
- `frontend/` Next.js 16 application (React 19, Zustand, axios).
- `docs/UPSTREAM.md` upstream attribution and change boundary.
- `docs/DNDL-OBJECTS.md` object-to-surface mapping and DNDL token roles.
- `docs/DNDL-DECISIONS.md` DNDL 3.0 migration deviations, environment limits and audit evidence.

## Backend

Python 3.11 or newer. The suite below was run with Python 3.14.3.

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt -r requirements-dev.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload --port 8000
```

Set `SECRET_KEY` in the new `.env` to a random value, for example the output of `python -c "import secrets; print(secrets.token_urlsafe(32))"`. The server refuses to start while it is empty or a known placeholder.

The API listens on `http://localhost:8000`; OpenAPI docs are at `/docs` and a health check at `/api/health`. The database defaults to the SQLite file configured by `DATABASE_URL` in `backend/.env`. Tables are created on startup; there are no migration files.

## Frontend

Node.js 20 or newer (tested with 24.14.1).

```powershell
cd frontend
npm install
npm run dev
```

The UI runs at `http://localhost:3000` and rewrites `/api/*` to `NEXT_PUBLIC_API_URL` (default `http://localhost:8000`).

The production build includes the TypeScript check and must pass before a release. It was verified on Next.js 16.2.12 with 15/15 static pages and exit 0; `tsc --noEmit` also exits 0 on its own. Because the F: drive stalled during `npm install` and the host sandbox blocks child-process pipes, the build ran in a C: working copy whose sources match this repository (see [docs/DNDL-DECISIONS.md](docs/DNDL-DECISIONS.md)).

```powershell
npm run build
```

The DNDL 3.0 audit reports 0 violations for `/login` and `/register` at 1440px in both themes; signed-in app routes were audited with a local seed account and are recorded in `frontend/docs/audit/`.


## Tests

```powershell
cd backend
python -m pytest
```

Expected current result: `40 passed`. The suite uses a temporary SQLite database and never touches campus accounts or private data.

## Usage

1. Register with an address ending in `@njupt.edu.cn`; any test account you create locally is fine.
2. Log in, upload or edit a resource, and use the search page or the AI page to retrieve matching resources and experience posts.
3. The AI page states in its first message that it performs local keyword retrieval, not answer generation.

## Limitations

- No Alembic migrations; schema is created with `create_all` at startup.
- No CI configuration. Tests and builds were run locally on Windows.
- Retrieval is substring matching over title/description/target university/major/advice. It is not semantic search and does not generate prose.
- No campus SSO and no email verification; registration only checks the domain and password length.
- `backend/.env` is not tracked; copy `.env.example` to `.env` and generate a secret. `.env.production` remains an inherited template with placeholders. Startup fails without a non-placeholder `SECRET_KEY`.
- Login rate limiting is per backend process and resets on restart; multiple workers or instances do not share the failure table. It keys on `request.client.host` + email, so a reverse proxy must forward the real client address if that distinction matters.
- Legacy password hashes are only upgraded when the account logs in successfully; inactive accounts keep the old hash until then.
- This fork was not deployed or release-tested.

## License

No upstream LICENSE file was present when this fork was inspected (2026-12-06); the GitHub API reports `license: null`. Upstream code is not relicensed here. See [docs/UPSTREAM.md](docs/UPSTREAM.md) before redistributing.