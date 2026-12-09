# Hotel Operations Console API (FastAPI)

Read-only REST API that replaces the Foundry Ontology for the React app.

## Layout

| Path | Purpose |
| --- | --- |
| `app/main.py` | FastAPI app, CORS, router registration |
| `app/config.py` | Settings from env vars (`DATABASE_URL`, `JWT_SECRET`, ...) |
| `app/security.py` | Password hashing (Argon2) and JWT create/verify |
| `app/auth.py` | `get_current_user` and `require_roles` dependencies |
| `app/users.py` | Command-line account management |
| `app/db.py` | SQLAlchemy engine and `get_db` per-request session |
| `app/models.py` | ORM tables: rooms, guests, reservations, housekeeping_tasks |
| `app/schemas.py` | Response models, serialized as camelCase |
| `app/rules.py` | Business rules (arrivals window, departures) |
| `app/pagination.py` | Opaque cursor pagination |
| `app/routers/` | One router per resource |
| `app/seed.py` | Fictional demo data |
| `alembic/` | Database migrations |
| `tests/` | pytest suite (in-memory SQLite) |

## Endpoints

| Method and path | Replaces (OSDK) |
| --- | --- |
| `GET /api/rooms?pageSize&cursor&ids` | `useOsdkObjects(Rooms)` |
| `GET /api/rooms/summary` | `useOsdkAggregation(Rooms, groupBy status)` |
| `GET /api/reservations/arrivals?day&windowDays&pageSize&cursor` | `useOsdkObjects(Reservations, arrivalsWhere)` |
| `GET /api/reservations/arrivals/count?day&windowDays` | `useOsdkAggregation(Reservations, arrivalsWhere)` |
| `GET /api/reservations/departures/count?day` | `useOsdkAggregation(Reservations, departures)` |
| `GET /api/guests?ids` | `useOsdkObjects(Guests, guestId $in)` |
| `GET /api/housekeeping-tasks?pageSize&cursor` | `useOsdkObjects(HousekeepingTasks)` |
| `GET /api/health` | — |

Interactive docs: `http://localhost:8000/docs` while the server runs (use **Authorize**
with a username and password to call protected endpoints).

## Authentication

| Path | Purpose |
| --- | --- |
| `POST /api/auth/login` | JSON `{username, password}` → sets an httpOnly `hoc_session` cookie (browser) |
| `POST /api/auth/token` | OAuth2 form → `{access_token, token_type}` (Swagger UI, scripts) |
| `POST /api/auth/logout` | Clears the cookie |
| `GET /api/auth/me` | The signed-in user |

- Tokens are HS256 JWTs signed with `JWT_SECRET` (required, ≥ 32 characters) and expire
  after `ACCESS_TOKEN_MINUTES` (default 480). They carry only the user id; role and
  active status are read from the database on every request.
- Passwords are hashed with Argon2.
- Roles: `manager` and `front_desk` see everything; `housekeeping` gets 403 on `/api/guests`.
  `/api/health` is public; every other data endpoint requires sign-in.

Manage accounts:

```sh
uv run python -m app.users create alice --role front_desk --name "Alice Example"
uv run python -m app.users list
uv run python -m app.users set-password alice
uv run python -m app.users deactivate alice
```

With `DEMO_PASSWORD` set, `python -m app.seed` also creates demo accounts
`manager`, `frontdesk`, and `housekeeping`.

## Run locally

Requires [uv](https://docs.astral.sh/uv/) and a PostgreSQL database (or Docker, from Phase 3).

```sh
uv sync                                  # install dependencies
export DATABASE_URL=postgresql+psycopg://hotelops:change-me@localhost:5432/hotelops
export JWT_SECRET="$(python -c 'import secrets; print(secrets.token_urlsafe(48))')"
uv run alembic upgrade head              # create tables
DEMO_PASSWORD=pick-a-demo-password uv run python -m app.seed   # demo data + logins
uv run uvicorn app.main:app --reload     # http://localhost:8000
```

## Test

```sh
uv run pytest
```
