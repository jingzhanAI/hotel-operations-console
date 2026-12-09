"""Pydantic response models.

Fields are snake_case in Python but serialized as camelCase (roomId, checkIn, ...)
so the JSON matches the property names the React app already uses.
"""

from datetime import date, datetime
from typing import Generic, TypeVar

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel


class ApiModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, from_attributes=True)


T = TypeVar("T")


class Page(ApiModel, Generic[T]):
    items: list[T]
    # Opaque token for the next page; null when there are no more records.
    next_cursor: str | None


class RoomOut(ApiModel):
    room_id: str
    room_number: str | None
    room_type: str | None
    floor: int | None
    status: str | None


class RoomStatusCount(ApiModel):
    status: str | None
    count: int


class GuestOut(ApiModel):
    """Guest fields exposed to the UI. Email is intentionally excluded."""

    guest_id: str
    first_name: str | None
    last_name: str | None
    loyalty_level: str | None


class ReservationOut(ApiModel):
    reservation_id: str
    check_in: date | None
    check_out: date | None
    guest_id: str | None
    room_id: str | None
    status: str | None


class HousekeepingTaskOut(ApiModel):
    task_id: str
    room_id: str | None
    task_type: str | None
    status: str | None
    priority: str | None
    assigned_to: str | None
    due_time: datetime | None


class CountOut(ApiModel):
    count: int


class LoginIn(ApiModel):
    username: str = Field(min_length=1, max_length=64)
    password: str = Field(min_length=1, max_length=256)


class UserOut(ApiModel):
    """The signed-in user. The password hash is never included."""

    user_id: int
    username: str
    full_name: str | None
    role: str


class TokenOut(BaseModel):
    # OAuth2 requires these exact snake_case names, so no camelCase alias here.
    access_token: str
    token_type: str = "bearer"
