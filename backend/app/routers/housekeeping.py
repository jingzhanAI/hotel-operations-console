from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import HousekeepingTask
from app.pagination import paginate
from app.routers.params import Cursor, PageSize
from app.schemas import HousekeepingTaskOut, Page

router = APIRouter(prefix="/housekeeping-tasks", tags=["housekeeping"])
Db = Annotated[Session, Depends(get_db)]


@router.get("", response_model=Page[HousekeepingTaskOut])
def list_tasks(db: Db, page_size: PageSize = 25, cursor: Cursor = None):
    """Housekeeping tasks ordered by due time; unscheduled tasks come last."""
    stmt = select(HousekeepingTask).order_by(
        HousekeepingTask.due_time.asc().nulls_last(), HousekeepingTask.task_id
    )
    return paginate(db, stmt, HousekeepingTaskOut, page_size, cursor)
