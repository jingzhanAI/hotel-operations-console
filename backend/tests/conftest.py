"""Test fixtures: an in-memory SQLite database per test, wired into the app.

SQLite keeps the unit tests fast and dependency-free. The queries use only
portable SQL, and the same code is exercised against PostgreSQL in Docker.
"""

import os

# Must be set before the app (and its settings) are imported.
os.environ["JWT_SECRET"] = "test-secret-" + "x" * 40
os.environ["COOKIE_SECURE"] = "false"

from collections.abc import Callable, Iterator  # noqa: E402

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import create_engine, event  # noqa: E402
from sqlalchemy.orm import Session  # noqa: E402
from sqlalchemy.pool import StaticPool  # noqa: E402

from app.db import get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.models import Base, User  # noqa: E402
from app.users import create_user  # noqa: E402

PASSWORD = "correct-horse-battery"


@pytest.fixture
def db() -> Iterator[Session]:
    engine = create_engine(
        "sqlite+pysqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    # SQLite ignores foreign keys unless asked; PostgreSQL always enforces them.
    event.listen(engine, "connect", lambda conn, _: conn.execute("PRAGMA foreign_keys=ON"))
    Base.metadata.create_all(engine)
    with Session(engine, expire_on_commit=False) as session:
        yield session
    engine.dispose()


@pytest.fixture
def make_user(db: Session) -> Callable[..., User]:
    def make(username: str = "manager", role: str = "manager", password: str = PASSWORD) -> User:
        return create_user(db, username, password, role, full_name=username.title())

    return make


@pytest.fixture
def anon_client(db: Session) -> Iterator[TestClient]:
    """A client that is not signed in."""
    app.dependency_overrides[get_db] = lambda: db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture
def login(db: Session) -> Iterator[Callable[[str], TestClient]]:
    """Factory: a new client signed in as `username` (session cookie set)."""
    app.dependency_overrides[get_db] = lambda: db
    clients: list[TestClient] = []

    def sign_in(username: str) -> TestClient:
        test_client = TestClient(app)
        test_client.__enter__()
        clients.append(test_client)
        response = test_client.post(
            "/api/auth/login", json={"username": username, "password": PASSWORD}
        )
        assert response.status_code == 200, response.text
        return test_client

    yield sign_in
    for test_client in clients:
        test_client.__exit__(None, None, None)
    app.dependency_overrides.clear()


@pytest.fixture
def client(make_user, login) -> TestClient:
    """A client signed in as a manager (can see everything)."""
    make_user("manager", "manager")
    return login("manager")
