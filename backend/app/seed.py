"""Load FICTIONAL demo data. All names, emails and records are invented.

Usage:
    python -m app.seed            # seed only if the database is empty
    python -m app.seed --reset    # delete all hotel records, then seed (users are kept)

Set DEMO_PASSWORD to also create demo logins: manager, frontdesk, housekeeping.

Dates are generated relative to today so the Overview always has arrivals,
departures and in-house guests to show.
"""

import argparse
import os
import random
from datetime import date, datetime, time, timedelta

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.db import SessionLocal
from app.models import Guest, HousekeepingTask, Reservation, Room, User
from app.users import create_user

FIRST_NAMES = [
    "Ada", "Bruno", "Clara", "Dmitri", "Elena", "Felix", "Grace", "Hugo", "Iris", "Jonah",
    "Keiko", "Luca", "Maya", "Nico", "Olive", "Priya", "Quinn", "Rosa", "Silas", "Tess",
]
LAST_NAMES = [
    "Abbott", "Bellamy", "Castell", "Delacroix", "Ellery", "Fontaine", "Garrick", "Holloway",
    "Ingram", "Juniper", "Kestrel", "Lindqvist", "Marchetti", "Northcott", "Oakley",
]
STAFF = ["A. Rivera", "B. Okafor", "C. Lindgren", "D. Moreau", "E. Tanaka"]
ROOM_TYPES = ["STANDARD_QUEEN", "DELUXE_KING", "JUNIOR_SUITE", "GARDEN_SUITE"]
LOYALTY = [None, "MEMBER", "SILVER", "GOLD", "PLATINUM"]
TASK_TYPES = ["CHECKOUT_CLEAN", "STAYOVER_SERVICE", "TURNDOWN", "DEEP_CLEAN", "INSPECTION"]


def build(today: date, rng: random.Random) -> list[list]:
    """Return record groups in foreign-key order: rooms, guests, reservations, tasks."""
    rooms = [
        Room(
            room_id=f"ROOM-{floor}{n:02d}",
            room_number=f"{floor}{n:02d}",
            room_type=rng.choice(ROOM_TYPES),
            floor=floor,
            status=rng.choices(["OCCUPIED", "CLEAN", "DIRTY", "MAINTENANCE"], [45, 30, 18, 7])[0],
        )
        for floor in range(1, 6)
        for n in range(1, 9)
    ]

    guests = []
    for i in range(1, 61):
        first, last = rng.choice(FIRST_NAMES), rng.choice(LAST_NAMES)
        guests.append(
            Guest(
                guest_id=f"GUEST-{i:04d}",
                first_name=first,
                last_name=last,
                email=f"guest{i:04d}@example.com",
                loyalty_level=rng.choice(LOYALTY),
            )
        )

    reservations = []
    for i in range(1, 141):
        check_in = today + timedelta(days=rng.randint(-10, 30))
        check_out = check_in + timedelta(days=rng.randint(1, 7))
        if check_out < today:
            status = "CHECKED_OUT"
        elif check_in <= today:
            status = "CHECKED_IN"
        else:
            status = "CANCELLED" if rng.random() < 0.1 else "CONFIRMED"
        reservations.append(
            Reservation(
                reservation_id=f"RES-{i:05d}",
                check_in=check_in,
                check_out=check_out,
                guest_id=rng.choice(guests).guest_id,
                room_id=rng.choice(rooms).room_id,
                status=status,
            )
        )

    tasks = []
    start = datetime.combine(today, time(8, 0)).astimezone()
    for i in range(1, 36):
        status = rng.choices(["PENDING", "IN_PROGRESS", "COMPLETED"], [50, 20, 30])[0]
        tasks.append(
            HousekeepingTask(
                task_id=f"TASK-{i:04d}",
                room_id=rng.choice(rooms).room_id,
                task_type=rng.choice(TASK_TYPES),
                status=status,
                priority=rng.choices(["LOW", "NORMAL", "HIGH", "URGENT"], [20, 50, 22, 8])[0],
                assigned_to=rng.choice(STAFF) if rng.random() < 0.85 else None,
                due_time=start + timedelta(minutes=30 * rng.randint(0, 40)),
            )
        )

    return [rooms, guests, reservations, tasks]


def seed(session: Session, reset: bool = False, today: date | None = None) -> bool:
    """Insert demo data. Returns False when data already exists and reset is False."""
    if reset:
        for model in (HousekeepingTask, Reservation, Guest, Room):
            session.execute(delete(model))
    elif session.scalar(select(Room).limit(1)) is not None:
        return False
    # The models declare ForeignKey columns but no relationship(), so SQLAlchemy
    # does not know the insert order. Flush each group so parents exist first.
    for group in build(today or date.today(), random.Random(42)):
        session.add_all(group)
        session.flush()
    session.commit()
    return True


DEMO_USERS = [
    ("manager", "manager", "Demo Manager"),
    ("frontdesk", "front_desk", "Demo Front Desk"),
    ("housekeeping", "housekeeping", "Demo Housekeeping"),
]


def ensure_demo_users(session: Session, password: str) -> list[str]:
    """Create the demo accounts that do not exist yet. Returns the names created."""
    created = []
    for username, role, full_name in DEMO_USERS:
        if session.scalar(select(User).where(User.username == username)) is None:
            create_user(session, username, password, role, full_name)
            created.append(username)
    return created


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--reset", action="store_true", help="delete existing data first")
    args = parser.parse_args()
    with SessionLocal() as session:
        if seed(session, reset=args.reset):
            print("Seeded fictional demo data.")
        else:
            print("Database already has data; skipped. Use --reset to reseed.")

        # Demo logins exist only when DEMO_PASSWORD is set, so no default
        # password ever ships with the app.
        demo_password = os.environ.get("DEMO_PASSWORD", "")
        if demo_password:
            created = ensure_demo_users(session, demo_password)
            if created:
                print(f"Created demo users: {', '.join(created)} (password from DEMO_PASSWORD).")
        else:
            print("DEMO_PASSWORD not set; no demo users created. Use `python -m app.users create`.")


if __name__ == "__main__":
    main()
