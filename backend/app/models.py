"""SQLAlchemy ORM models.

These replace the four Foundry Ontology object types (Rooms, Reservations,
Guests, HousekeepingTasks). Status-like fields are plain strings, as they
were in the Ontology, so new values do not require a schema change.
"""

from datetime import date, datetime

from sqlalchemy import Boolean, Date, DateTime, ForeignKey, Index, Integer, String, func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class Room(Base):
    __tablename__ = "rooms"

    room_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    room_number: Mapped[str | None] = mapped_column(String(32))
    room_type: Mapped[str | None] = mapped_column(String(64))
    floor: Mapped[int | None] = mapped_column(Integer)
    status: Mapped[str | None] = mapped_column(String(32), index=True)


class Guest(Base):
    __tablename__ = "guests"

    guest_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    first_name: Mapped[str | None] = mapped_column(String(100))
    last_name: Mapped[str | None] = mapped_column(String(100))
    # Stored but never returned by the API (see schemas.GuestOut).
    email: Mapped[str | None] = mapped_column(String(255))
    loyalty_level: Mapped[str | None] = mapped_column(String(32))


class Reservation(Base):
    __tablename__ = "reservations"
    __table_args__ = (
        # Supports the arrivals query: status = ? AND check_in in [day, day + window)
        Index("ix_reservations_status_check_in", "status", "check_in"),
        # Supports the departures query: status = ? AND check_out = ?
        Index("ix_reservations_status_check_out", "status", "check_out"),
    )

    reservation_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    check_in: Mapped[date | None] = mapped_column(Date)
    check_out: Mapped[date | None] = mapped_column(Date)
    guest_id: Mapped[str | None] = mapped_column(ForeignKey("guests.guest_id"))
    room_id: Mapped[str | None] = mapped_column(ForeignKey("rooms.room_id"))
    status: Mapped[str | None] = mapped_column(String(32))


class HousekeepingTask(Base):
    __tablename__ = "housekeeping_tasks"

    task_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    room_id: Mapped[str | None] = mapped_column(ForeignKey("rooms.room_id"))
    task_type: Mapped[str | None] = mapped_column(String(64))
    status: Mapped[str | None] = mapped_column(String(32))
    priority: Mapped[str | None] = mapped_column(String(32))
    assigned_to: Mapped[str | None] = mapped_column(String(100))
    due_time: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), index=True)


class User(Base):
    """A staff account. Replaces Foundry's user identity and permissions."""

    __tablename__ = "users"

    user_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    username: Mapped[str] = mapped_column(String(64), unique=True)
    full_name: Mapped[str | None] = mapped_column(String(120))
    # Argon2 hash; the plain password is never stored.
    password_hash: Mapped[str] = mapped_column(String(255))
    # One of app.security.ROLES.
    role: Mapped[str] = mapped_column(String(32))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
