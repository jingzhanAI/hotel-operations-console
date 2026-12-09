from datetime import date

from sqlalchemy import func, select

from app.models import Reservation, Room
from app.seed import seed

TODAY = date(2026, 12, 8)


def test_seed_is_idempotent_and_reset_works(db):
    assert seed(db, today=TODAY) is True
    assert seed(db, today=TODAY) is False
    assert seed(db, reset=True, today=TODAY) is True
    assert db.scalar(select(func.count()).select_from(Room)) == 40


def test_demo_users_are_created_once(db):
    from app.models import User
    from app.seed import ensure_demo_users

    assert ensure_demo_users(db, "demo-password-123") == ["manager", "frontdesk", "housekeeping"]
    assert ensure_demo_users(db, "demo-password-123") == []
    roles = {u.username: u.role for u in db.scalars(select(User))}
    assert roles == {"manager": "manager", "frontdesk": "front_desk", "housekeeping": "housekeeping"}


def _snapshot(groups):
    """Plain, comparable values of every generated record."""
    return [
        [{c.key: getattr(obj, c.key) for c in obj.__table__.columns} for obj in group]
        for group in groups
    ]


def test_dataset_is_deterministic_and_fictional():
    import random

    from app.seed import build

    first = _snapshot(build(TODAY, random.Random(42)))
    assert first == _snapshot(build(TODAY, random.Random(42)))
    assert [len(group) for group in first] == [40, 60, 140, 35]  # rooms, guests, reservations, tasks
    assert all(g["email"].endswith("@example.com") for g in first[1])


def test_seed_statuses_are_consistent_with_dates(db):
    seed(db, today=TODAY)
    for r in db.scalars(select(Reservation)):
        if r.status == "CHECKED_OUT":
            assert r.check_out < TODAY
        elif r.status == "CHECKED_IN":
            assert r.check_in <= TODAY <= r.check_out
        else:
            assert r.check_in > TODAY
