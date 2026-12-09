from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Reservation
from app.pagination import count, paginate
from app.routers.params import Cursor, PageSize
from app.rules import arrivals_condition, departures_condition
from app.schemas import CountOut, Page, ReservationOut

router = APIRouter(prefix="/reservations", tags=["reservations"])
Db = Annotated[Session, Depends(get_db)]
Day = Annotated[date, Query(description="Reference date, YYYY-MM-DD")]
WindowDays = Annotated[int, Query(ge=1, le=366, alias="windowDays")]


def _arrivals(day: date, window_days: int):
    return (
        select(Reservation)
        .where(arrivals_condition(day, window_days))
        .order_by(Reservation.check_in, Reservation.reservation_id)
    )


@router.get("/arrivals", response_model=Page[ReservationOut])
def list_arrivals(
    db: Db, day: Day, window_days: WindowDays = 7, page_size: PageSize = 25, cursor: Cursor = None
):
    """Confirmed arrivals in [day, day + windowDays), ordered by check-in."""
    return paginate(db, _arrivals(day, window_days), ReservationOut, page_size, cursor)


@router.get("/arrivals/count", response_model=CountOut)
def count_arrivals(db: Db, day: Day, window_days: WindowDays = 7):
    return CountOut(count=count(db, _arrivals(day, window_days)))


@router.get("/departures/count", response_model=CountOut)
def count_departures(db: Db, day: Day):
    """Checked-in reservations whose check-out is the reference day."""
    return CountOut(count=count(db, select(Reservation).where(departures_condition(day))))
