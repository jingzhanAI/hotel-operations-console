"""Cursor pagination shared by all list endpoints.

The cursor is an opaque base64 token wrapping an offset. Clients must treat it
as opaque, which lets us switch to keyset pagination later without an API change.
"""

import base64
import binascii
from typing import TypeVar

from fastapi import HTTPException
from pydantic import BaseModel
from sqlalchemy import Select, func, select
from sqlalchemy.orm import Session

from app.schemas import Page

T = TypeVar("T", bound=BaseModel)

_PREFIX = "o:"


def encode_cursor(offset: int) -> str:
    return base64.urlsafe_b64encode(f"{_PREFIX}{offset}".encode()).decode()


def decode_cursor(cursor: str | None) -> int:
    if not cursor:
        return 0
    try:
        raw = base64.urlsafe_b64decode(cursor.encode()).decode()
        if not raw.startswith(_PREFIX):
            raise ValueError
        offset = int(raw[len(_PREFIX) :])
        if offset < 0:
            raise ValueError
        return offset
    except (ValueError, binascii.Error, UnicodeDecodeError):
        raise HTTPException(status_code=400, detail="Invalid cursor") from None


def paginate(
    db: Session, stmt: Select, schema: type[T], page_size: int, cursor: str | None
) -> Page[T]:
    """Run an ordered SELECT and return one page plus the next cursor.

    Fetches page_size + 1 rows: the extra row only tells us whether a next page exists.
    """
    offset = decode_cursor(cursor)
    rows = db.scalars(stmt.offset(offset).limit(page_size + 1)).all()
    has_more = len(rows) > page_size
    return Page[schema](
        items=[schema.model_validate(row) for row in rows[:page_size]],
        next_cursor=encode_cursor(offset + page_size) if has_more else None,
    )


def count(db: Session, stmt: Select) -> int:
    """Count the rows a SELECT would return."""
    return db.scalar(select(func.count()).select_from(stmt.order_by(None).subquery())) or 0
