from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Guest
from app.pagination import paginate
from app.routers.params import Cursor, Ids, PageSize
from app.schemas import GuestOut, Page

router = APIRouter(prefix="/guests", tags=["guests"])
Db = Annotated[Session, Depends(get_db)]


@router.get("", response_model=Page[GuestOut])
def list_guests(db: Db, ids: Ids = None, page_size: PageSize = 100, cursor: Cursor = None):
    """Guests (without email). Pass `ids` to fetch the guests referenced by arrivals."""
    stmt = select(Guest).order_by(Guest.guest_id)
    if ids:
        stmt = stmt.where(Guest.guest_id.in_(ids))
    return paginate(db, stmt, GuestOut, page_size, cursor)
