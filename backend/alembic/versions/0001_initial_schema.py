"""Initial schema: rooms, guests, reservations, housekeeping_tasks

Revision ID: 0001
Revises:
Create Date: 2026-12-09
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0001"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "rooms",
        sa.Column("room_id", sa.String(64), primary_key=True),
        sa.Column("room_number", sa.String(32)),
        sa.Column("room_type", sa.String(64)),
        sa.Column("floor", sa.Integer()),
        sa.Column("status", sa.String(32)),
    )
    op.create_index("ix_rooms_status", "rooms", ["status"])

    op.create_table(
        "guests",
        sa.Column("guest_id", sa.String(64), primary_key=True),
        sa.Column("first_name", sa.String(100)),
        sa.Column("last_name", sa.String(100)),
        sa.Column("email", sa.String(255)),
        sa.Column("loyalty_level", sa.String(32)),
    )

    op.create_table(
        "reservations",
        sa.Column("reservation_id", sa.String(64), primary_key=True),
        sa.Column("check_in", sa.Date()),
        sa.Column("check_out", sa.Date()),
        sa.Column("guest_id", sa.String(64), sa.ForeignKey("guests.guest_id")),
        sa.Column("room_id", sa.String(64), sa.ForeignKey("rooms.room_id")),
        sa.Column("status", sa.String(32)),
    )
    op.create_index("ix_reservations_status_check_in", "reservations", ["status", "check_in"])
    op.create_index("ix_reservations_status_check_out", "reservations", ["status", "check_out"])

    op.create_table(
        "housekeeping_tasks",
        sa.Column("task_id", sa.String(64), primary_key=True),
        sa.Column("room_id", sa.String(64), sa.ForeignKey("rooms.room_id")),
        sa.Column("task_type", sa.String(64)),
        sa.Column("status", sa.String(32)),
        sa.Column("priority", sa.String(32)),
        sa.Column("assigned_to", sa.String(100)),
        sa.Column("due_time", sa.DateTime(timezone=True)),
    )
    op.create_index("ix_housekeeping_tasks_due_time", "housekeeping_tasks", ["due_time"])


def downgrade() -> None:
    op.drop_table("housekeeping_tasks")
    op.drop_table("reservations")
    op.drop_table("guests")
    op.drop_table("rooms")
