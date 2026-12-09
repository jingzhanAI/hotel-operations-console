from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Room
from app.pagination import paginate
from app.routers.params import Cursor, Ids, PageSize
from app.schemas import Page, RoomOut, RoomStatusCount

router = APIRouter(prefix="/rooms", tags=["rooms"])
Db = Annotated[Session, Depends(get_db)]


@router.get("", response_model=Page[RoomOut])
def list_rooms(db: Db, ids: Ids = None, page_size: PageSize = 100, cursor: Cursor = None):
    """Rooms ordered by room number. Pass `ids` to fetch specific rooms."""
    stmt = select(Room).order_by(Room.room_number.asc().nulls_last(), Room.room_id)
    if ids:
        stmt = stmt.where(Room.room_id.in_(ids))
    return paginate(db, stmt, RoomOut, page_size, cursor)


@router.get("/summary", response_model=list[RoomStatusCount])
def room_status_summary(db: Db):
    """Room count per status (replaces the Ontology groupBy-status aggregation)."""
    rows = db.execute(
        select(Room.status, func.count()).group_by(Room.status).order_by(Room.status)
    ).all()
    return [RoomStatusCount(status=status, count=n) for status, n in rows]
