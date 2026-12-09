"""Authentication dependencies used by the routers.

A request is authenticated by either:
- the httpOnly session cookie set by POST /api/auth/login (used by the browser), or
- an `Authorization: Bearer <token>` header (used by /docs and scripts).
"""

from collections.abc import Callable
from typing import Annotated

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import User
from app.security import decode_access_token

SESSION_COOKIE = "hoc_session"

# auto_error=False: a missing header is fine when the cookie is present.
_bearer = OAuth2PasswordBearer(tokenUrl="/api/auth/token", auto_error=False)

_UNAUTHORIZED = HTTPException(
    status_code=status.HTTP_401_UNAUTHORIZED,
    detail="Not authenticated",
    headers={"WWW-Authenticate": "Bearer"},
)


def get_current_user(
    request: Request,
    db: Annotated[Session, Depends(get_db)],
    bearer_token: Annotated[str | None, Depends(_bearer)],
) -> User:
    token = bearer_token or request.cookies.get(SESSION_COOKIE)
    if not token:
        raise _UNAUTHORIZED
    user_id = decode_access_token(token)
    user = db.get(User, user_id) if user_id is not None else None
    if user is None or not user.is_active:
        raise _UNAUTHORIZED
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


def require_roles(*roles: str) -> Callable[[User], User]:
    """Dependency factory: allow only users whose role is in `roles` (else 403)."""

    def check(user: CurrentUser) -> User:
        if user.role not in roles:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")
        return user

    return check
