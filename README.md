# Hotel Operations Console

[![CI](https://github.com/jingzhanAI/hotel-operations-console/actions/workflows/ci.yml/badge.svg)](https://github.com/jingzhanAI/hotel-operations-console/actions/workflows/ci.yml)

A read-only operations workspace for hotel staff: occupancy, arrivals, departures, a room
board, and housekeeping tasks, with role-based access.
React + TypeScript frontend, FastAPI + PostgreSQL backend, packaged with Docker Compose.

The project began as an app built on Palantir Foundry (OSDK + Ontology) and was migrated
to this standalone stack; the interface was then rewritten from its functional
specification. Product rules: [docs/PRODUCT.md](docs/PRODUCT.md).

| Overview | Room board |
| --- | --- |
| ![Overview: occupancy figures, status ring, and arrivals](docs/screenshots/overview.png) | ![Room board with search, filters, and status tiles](docs/screenshots/rooms.png) |
| **Sign-in** | **Mobile** |
| ![Sign-in page](docs/screenshots/sign-in.png) | ![Overview at phone width with top navigation](docs/screenshots/mobile.png) |

All data in the screenshots is synthetic (see [docs/DATA.md](docs/DATA.md)).

**Highlights**

- Migration from a vendor platform (Palantir Foundry OSDK) to React + FastAPI + PostgreSQL,
  with business rules moved server-side and covered by tests
- JWT sessions in httpOnly cookies, Argon2 password hashing, role-based access enforced by the API
- Docker Compose stack with health-ordered startup; GitHub Codespaces dev container
- CI: gitleaks secret scan, migrations up/down/up on real PostgreSQL, frontend checks,
  and a Docker end-to-end smoke test
- Published from an isolated Git history after a documented security and provenance review

| Environment | Best for | Start here |
| --- | --- | --- |
| **GitHub Codespaces** | Primary development: nothing to install, same toolchain for everyone | [GitHub Codespaces](#github-codespaces) |
| **Local Docker** | Running the full app on your own machine | [Quick start (local Docker)](#quick-start-local-docker) |
| **Local without Docker** | Hot-reload development on your own machine | [Run without Docker](#run-without-docker-local-development) |

Learning notes: [architecture](docs/ARCHITECTURE.md) · [publishing and security review](docs/PUBLISHING.md) · [reusable patterns](docs/REUSABLE-PATTERNS.md).

---

## GitHub Codespaces

The repository includes a dev container (`.devcontainer/`) with Python 3.12, uv, Node 24,
Docker + Compose v2, and Claude Code. Creating a codespace prepares everything but
**starts nothing**, so it does not burn compute until you need it.

### 1. (Optional, recommended) Store your secrets in GitHub

GitHub → your avatar → **Settings → Codespaces → Secrets → New secret**, and give each
secret access to this repository only:

| Secret | Value | If not set |
| --- | --- | --- |
| `JWT_SECRET` | ≥ 32 random characters, e.g. `openssl rand -hex 32` | generated per codespace |
| `DEMO_PASSWORD` | password for the demo logins | generated per codespace |
| `ANTHROPIC_API_KEY` | only if you use Claude Code with an API key | sign in with `/login` instead |

Secrets stored this way are encrypted by GitHub, exposed to your codespaces as
environment variables, and never written to the repository.

### 2. Create the codespace

On the repository page: **Code → Codespaces → ⋯ → New with options**, choose
**4-core / 16 GB** or larger (the dev container requests at least 4 cores and 8 GB),
then **Create codespace**.

The first build takes a few minutes. `.devcontainer/post-create.sh` then:

1. creates `.env` from `.env.example` with generated secrets (`.devcontainer/init-env.sh`;
   an existing `.env` is never overwritten, and secrets are never printed),
2. installs uv 0.13.10 and the locked backend dependencies (`uv sync --frozen`),
3. installs the locked frontend dependencies (`npm ci`).

### 3. Start the app

```sh
docker compose up --build -d
docker compose ps            # wait until all three services are "healthy"
grep ^DEMO_PASSWORD= .env    # the demo password (unless you set the secret)
```

Open the **Ports** tab and click the globe icon next to **Console (Docker Compose) — 8080**.
The URL looks like `https://<codespace-name>-8080.app.github.dev`. Sign in as `manager`,
`frontdesk`, or `housekeeping`.

API docs: the **API + /docs — 8000** port, path `/docs`.

> Keep ports **Private** (the default): only you, signed in to GitHub, can open them.
> Always use the app through port 8080 (or 5173 in hot-reload mode). Do not set
> `VITE_API_URL` and do not call port 8000 from the browser: each forwarded port is a
> different site, and the session cookie only works on the app's own origin.

### 4. Hot-reload development (optional)

Edit code and see changes immediately. Use three terminals:

```sh
# Terminal 1 — database only, published on localhost:5432 inside the codespace
docker compose stop backend frontend 2>/dev/null; \
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d db

# Terminal 2 — FastAPI with auto-reload on port 8000
cd backend
set -a; . ../.env; set +a            # load .env into this shell
uv run alembic upgrade head
uv run python -m app.seed            # first time only
uv run uvicorn app.main:app --reload --port 8000

# Terminal 3 — Vite with hot module replacement on port 5173
cd frontend && npm run dev
```

Open **Console (Vite dev, hot reload) — 5173** in the Ports tab.

### 5. Stop, data, and cost

- **Stop the app:** `docker compose down` (data kept) or `docker compose down -v` (data deleted).
- **Data persistence:** PostgreSQL data lives in the `pgdata` Docker volume on the
  codespace's disk. It survives stopping and restarting the codespace, and is **lost
  when the codespace is deleted**. Back it up first if it matters:
  `docker compose exec db pg_dump -U hotelops hotelops > backup.sql`.
- **Stop the codespace** when you are done: Codespaces menu (bottom-left) → *Stop
  Current Codespace*, or let the idle timeout (30 minutes by default) stop it.

Cost (check GitHub's current Codespaces billing page; figures are for personal accounts):

| Item | Notes |
| --- | --- |
| Compute | Billed per core-hour while the codespace is **running**. A 4-core machine uses 4 core-hours per hour. The free monthly allowance of GitHub Free (120 core-hours) is about **30 hours** of 4-core use. |
| Storage | Billed per GB-month while the codespace **exists**, even when stopped (Docker images and the database count). Free monthly allowance: 15 GB-month. |
| Overage | Personal accounts default to a $0 spending limit: when the allowance runs out, codespaces stop rather than charge. |

Tips: stop codespaces you are not using, delete old ones, and lower the idle timeout
under Settings → Codespaces.

### 6. First-run checklist

1. `docker compose ps` shows `db`, `backend`, `frontend` as healthy.
2. Port 8080 opens the login page over `https://…app.github.dev`.
3. A wrong password shows "Incorrect username or password."
4. `frontdesk` signs in and sees guest names; reloading keeps you signed in.
5. *Sign out* returns to the login page.
6. `housekeeping` signs in and sees "Guest details unavailable".
7. Hot-reload mode: editing `frontend/src/Home.tsx` updates the page on port 5173.
8. `DEMO_PASSWORD=… bash scripts/smoke-test.sh` prints "All checks passed."

### Claude Code in Codespaces

Claude Code is installed by the dev container (`ghcr.io/anthropics/devcontainer-features/claude-code`),
together with its VS Code extension.

```sh
claude            # start in the repository root
```

- **Sign in** the first time: either run `/login` and follow the prompts (Claude
  subscription), or set `ANTHROPIC_API_KEY` as a Codespaces secret (step 1). Never put
  the key in `.env`, code, or a commit.
- Sign-in lives in the codespace; a new codespace needs a new sign-in.
- Claude Code can read files in the workspace, including `.env`. Review the commands
  it proposes, especially `git push`, before approving them.
- Without the dev container feature, install manually with
  `npm install -g @anthropic-ai/claude-code`.

### Troubleshooting

| Symptom | Fix |
| --- | --- |
| `required variable JWT_SECRET is missing` | `.env` is missing: run `bash .devcontainer/init-env.sh` |
| Login works but you are signed out on the next request | Use the 8080/5173 URL over https, not port 8000; keep `COOKIE_SECURE=true` in Codespaces |
| Vite says "Blocked request. This host is not allowed" | `CODESPACES` must be `true` (set automatically in a codespace) |
| `address already in use` on port 8000 | The Docker backend is running: `docker compose stop backend` before using uvicorn |

---

## Quick start (local Docker)

Requires Docker Desktop (or Docker Engine with Compose v2). Unchanged by Codespaces support.

```sh
cp .env.example .env
# Edit .env: set JWT_SECRET (required), POSTGRES_PASSWORD, and DEMO_PASSWORD for demo logins.
# Keep COOKIE_SECURE=false for http://localhost.
docker compose up --build -d
```

- App: http://localhost:8080. Sign in as `manager`, `frontdesk`, or `housekeeping`
  with your `DEMO_PASSWORD`.
- API docs: http://localhost:8000/docs

On first start the backend runs database migrations and loads fictional demo data
(set `SEED_DEMO_DATA=false` to skip). Real staff accounts are created with
`docker compose exec backend python -m app.users create <username> --role <role>`.
Data is kept in the `pgdata` volume; `docker compose down -v` deletes it.

| Service | Image | Role |
| --- | --- | --- |
| `db` | postgres:16-alpine | Database |
| `backend` | built from `backend/` | FastAPI on port 8000; migrates and seeds on start |
| `frontend` | built from `frontend/` | nginx serving the React build and proxying `/api` to `backend` |

## Run without Docker (local development)

Requirements: Node 24, [uv](https://docs.astral.sh/uv/), and Docker for the database
(or a local PostgreSQL). Set `DATABASE_URL` in `.env` to match.

```sh
# Database on localhost:5432
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d db

# Backend: http://localhost:8000 (API docs at /docs); reads ../.env
cd backend
uv sync
uv run alembic upgrade head
DEMO_PASSWORD=pick-one uv run python -m app.seed
uv run uvicorn app.main:app --reload

# Frontend: http://localhost:8080 (proxies /api to the backend)
cd frontend
npm install
npm run dev
```

## Layout

| Path | Contents |
| --- | --- |
| `frontend/` | React 18 + TypeScript + Vite + TanStack Query |
| `backend/` | FastAPI + SQLAlchemy + Alembic (see [backend/README.md](backend/README.md)) |
| `.devcontainer/` | GitHub Codespaces / dev container configuration and setup scripts |
| `docker-compose.yml` | Full stack: PostgreSQL, backend, frontend (nginx) |
| `docker-compose.dev.yml` | Development override: publishes PostgreSQL on localhost |
| `scripts/smoke-test.sh` | End-to-end checks against a running stack |
| `scripts/git-hooks/pre-push-guard.sh` | Optional `pre-push` hook that limits what may be pushed to a remote |
| `docs/ARCHITECTURE.md` | Architecture, environments, configuration decisions |
| `docs/DATA.md` | The synthetic dataset: what is generated, how, and why |
| `docs/PUBLISHING.md` | Isolated-history publishing, push protection, security review |
| `docs/REUSABLE-PATTERNS.md` | Engineering patterns worth reusing in other projects |
| `docs/PRODUCT.md` | Views, roles, business rules, data model, and design |
| `THIRD_PARTY_NOTICES.md` | Attribution for template files and dependency notes |
| `.env.example` | Configuration template (real `.env` files are git-ignored) |

## Checks

```sh
cd backend && uv run pytest
cd frontend && npm run typecheck && npm run test && npm run lint && npm run build
DEMO_PASSWORD=... bash scripts/smoke-test.sh     # against a running stack
```

## Continuous integration

`.github/workflows/ci.yml` runs on every push to `main` and every pull request:

| Job | What it proves |
| --- | --- |
| Secret scan | gitleaks finds no secrets in the full history; no `.env` file is committed |
| Backend | pytest suite; Alembic migrations up → down → up and seeding on real PostgreSQL |
| Frontend | typecheck, lint, unit tests, production build |
| Docker | all images build, services become healthy, `scripts/smoke-test.sh` passes through nginx |

Actions and the gitleaks image are pinned to commit SHAs / digests. Dependabot
(`.github/dependabot.yml`) opens weekly update pull requests, waiting 14 days after each release.

## Security

- Secrets (`JWT_SECRET`, `DEMO_PASSWORD`, database password) live only in `.env`
  (git-ignored, mode 600) or in Codespaces secrets. CI fails if a `.env` file is committed.
- Sessions are JWTs in an httpOnly, SameSite=Lax cookie scoped to `/api`, marked
  `Secure` when served over HTTPS (`COOKIE_SECURE=true`).
- All demo data is synthetic and fictional, generated by `backend/app/seed.py`;
  see [docs/DATA.md](docs/DATA.md). No source-platform datasets are included.
